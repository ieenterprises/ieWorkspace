#!/usr/bin/env python3
"""ieWorkspace Auth, Admin & Subscription Service (PostgreSQL via DocumentServer DB config, with SQLite fallback)."""
import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import shutil
import sqlite3
import subprocess
import time
import urllib.error
import urllib.request
import uuid
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PORT = int(os.environ.get("IE_AUTH_PORT", "3001"))
DATA_DIR = os.environ.get("IE_AUTH_DATA_DIR", "/var/www/elixiroffice/Data")
RECEIPTS_DIR = os.path.join(DATA_DIR, "receipts")
DB_PATH = os.path.join(DATA_DIR, "ieworkspace-auth.db")
SECRET_FILE = os.path.join(DATA_DIR, ".ie-auth-secret")
AUTH_DIR = os.environ.get("IE_AUTH_DIR", "/var/www/elixiroffice/ieworkspace-auth")
LOGIN_HTML_PATH = os.environ.get("IE_LOGIN_HTML", os.path.join(AUTH_DIR, "login.html"))
LANDING_HTML_PATH = os.environ.get("IE_LANDING_HTML", os.path.join(AUTH_DIR, "landing.html"))
ADMIN_HTML_PATH = os.environ.get("IE_ADMIN_HTML", os.path.join(AUTH_DIR, "admin.html"))
SUBSCRIBE_HTML_PATH = os.environ.get("IE_SUBSCRIBE_HTML", os.path.join(AUTH_DIR, "subscribe.html"))
DS_LOCAL_JSON = os.environ.get("DS_LOCAL_JSON", "/etc/elixiroffice/documentserver/local.json")
PSQL_BIN = shutil.which("psql") or "/usr/bin/psql"
COOKIE_NAME = "ie_session"
SESSION_TTL = 60 * 60 * 24 * 30  # 30 days
PG_READY = False
TMP_FILES = {}


def _load_dotenv():
    """Load optional .env file from persistent Data dir or auth dir (never overrides OS env)."""
    for candidate in (os.path.join(DATA_DIR, ".env"), os.path.join(AUTH_DIR, ".env"), ".env"):
        if not os.path.isfile(candidate):
            continue
        try:
            with open(candidate, "r", encoding="utf-8") as f:
                for raw in f:
                    line = raw.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, v = line.split("=", 1)
                    k = k.strip()
                    v = v.strip().strip('"').strip("'")
                    if k and k not in os.environ:
                        os.environ[k] = v
        except Exception:
            pass


_load_dotenv()

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")
ADMIN_NAME = os.environ.get("ADMIN_NAME", "Administrator").strip() or "Administrator"

AVAILABLE_FEATURES = [
    {"id": "core_editors", "name": "Word, Sheet, Slide & PDF Editors", "category": "Editors"},
    {"id": "ai_assistant", "name": "ieWorkspace AI Assistant (All Models)", "category": "AI"},
    {"id": "doc_scanner", "name": "Document Scanner & All-Format Combiner", "category": "Tools"},
    {"id": "ocr_editable", "name": "OCR / Make Scanned PDF Editable", "category": "AI"},
    {"id": "priority_support", "name": "Priority Cloud & Support", "category": "Support"},
]
ALL_FEATURE_IDS = [f["id"] for f in AVAILABLE_FEATURES]

DEFAULT_PLANS = [
    {
        "id": "plan_1m",
        "name": "1 Month",
        "months": 1,
        "price": 15000,
        "badge": "",
        "subtitle": "Billed monthly",
        "features": list(ALL_FEATURE_IDS),
    },
    {
        "id": "plan_3m",
        "name": "3 Months",
        "months": 3,
        "price": 40000,
        "badge": "Popular",
        "subtitle": "Quarterly access · Save ₦5,000",
        "features": list(ALL_FEATURE_IDS),
    },
    {
        "id": "plan_12m",
        "name": "1 Year",
        "months": 12,
        "price": 140000,
        "badge": "Best Value",
        "subtitle": "Annual access · Save ₦40,000",
        "features": list(ALL_FEATURE_IDS),
    },
]


def get_ds_jwt_secret() -> str:
    env_sec = os.environ.get("JWT_SECRET")
    if env_sec:
        return env_sec
    try:
        if os.path.exists(DS_LOCAL_JSON):
            with open(DS_LOCAL_JSON, "r", encoding="utf-8") as f:
                cfg = json.load(f)
            s = cfg.get("services", {}).get("CoAuthoring", {}).get("secret", {}).get("inbox", {}).get("string")
            if s:
                return str(s)
    except Exception:
        pass
    return ""


def make_hs256_jwt(payload: dict, secret: str) -> str:
    hdr = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode()).rstrip(b"=")
    bdy = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).rstrip(b"=")
    sig = base64.urlsafe_b64encode(hmac.new(secret.encode("utf-8"), hdr + b"." + bdy, hashlib.sha256).digest()).rstrip(b"=")
    return (hdr + b"." + bdy + b"." + sig).decode("ascii")


def convert_via_docserver(raw_bytes: bytes, from_ext: str, to_ext: str, filename: str) -> bytes:
    now = time.time()
    for k in list(TMP_FILES.keys()):
        if now - TMP_FILES[k][2] > 120:
            TMP_FILES.pop(k, None)
    tok = secrets.token_hex(16)
    TMP_FILES[tok] = (raw_bytes, from_ext, now)
    try:
        payload = {
            "async": False,
            "filetype": from_ext.lower(),
            "key": "ieconv_" + tok,
            "outputtype": to_ext.lower(),
            "title": filename or ("doc." + from_ext.lower()),
            "url": f"http://127.0.0.1:{PORT}/api/auth/_tmp/{tok}",
        }
        ds_secret = get_ds_jwt_secret()
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if ds_secret:
            token = make_hs256_jwt(payload, ds_secret)
            payload["token"] = token
            headers["Authorization"] = "Bearer " + token
        req = urllib.request.Request(
            "http://127.0.0.1:8000/ConvertService.ashx",
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            res_data = json.loads(resp.read().decode("utf-8"))
        if res_data.get("error"):
            raise RuntimeError(f"DocumentServer conversion error {res_data.get('error')}")
        file_url = res_data.get("fileUrl")
        if not file_url:
            raise RuntimeError("Conversion did not return a fileUrl")
        parsed = urlparse(file_url)
        if parsed.hostname not in ("127.0.0.1", "localhost"):
            file_url = f"http://127.0.0.1:8000{parsed.path}" + (f"?{parsed.query}" if parsed.query else "")
        with urllib.request.urlopen(file_url, timeout=45) as dl:
            return dl.read()
    finally:
        TMP_FILES.pop(tok, None)


def get_pg_config():
    host = os.environ.get("DB_HOST")
    name = os.environ.get("DB_NAME")
    user = os.environ.get("DB_USER")
    pwd = os.environ.get("DB_PWD")
    port = os.environ.get("DB_PORT") or "5432"
    if host and name and user:
        return {"host": host, "port": str(port), "name": name, "user": user, "pwd": pwd or ""}
    try:
        if os.path.exists(DS_LOCAL_JSON):
            with open(DS_LOCAL_JSON, "r", encoding="utf-8") as f:
                cfg = json.load(f)
            sql = cfg.get("services", {}).get("CoAuthoring", {}).get("sql", {})
            if sql.get("type", "postgres").lower() in ("postgres", "postgresql") and sql.get("dbHost") and sql.get("dbName") and sql.get("dbUser"):
                return {
                    "host": str(sql.get("dbHost")),
                    "port": str(sql.get("dbPort") or "5432"),
                    "name": str(sql.get("dbName")),
                    "user": str(sql.get("dbUser")),
                    "pwd": str(sql.get("dbPass") or ""),
                }
    except Exception:
        pass
    return None


def pg_exec(sql_query: str, variables: dict = None):
    cfg = get_pg_config()
    if not cfg or not os.path.exists(PSQL_BIN):
        raise RuntimeError("PostgreSQL not configured")
    env = os.environ.copy()
    if cfg["pwd"]:
        env["PGPASSWORD"] = cfg["pwd"]
    cmd = [
        PSQL_BIN,
        "-h", cfg["host"],
        "-p", cfg["port"],
        "-U", cfg["user"],
        "-d", cfg["name"],
        "-v", "ON_ERROR_STOP=1",
        "-X", "-q", "-t", "-A",
    ]
    if variables:
        for k, v in variables.items():
            cmd.extend(["-v", f"{k}={v}"])
    res = subprocess.run(cmd, input=sql_query, text=True, capture_output=True, env=env, timeout=15)
    if res.returncode != 0:
        raise RuntimeError((res.stderr or res.stdout or "psql error").strip())
    return res.stdout.strip()


def get_secret() -> bytes:
    env_sec = os.environ.get("IE_AUTH_SECRET") or os.environ.get("JWT_SECRET")
    if env_sec:
        return env_sec.encode("utf-8")
    try:
        if os.path.exists(DS_LOCAL_JSON):
            with open(DS_LOCAL_JSON, "r", encoding="utf-8") as f:
                cfg = json.load(f)
            jwt_sec = cfg.get("services", {}).get("CoAuthoring", {}).get("secret", {}).get("inbox", {}).get("string")
            if jwt_sec:
                return str(jwt_sec).encode("utf-8")
    except Exception:
        pass
    os.makedirs(DATA_DIR, exist_ok=True)
    if os.path.exists(SECRET_FILE):
        with open(SECRET_FILE, "rb") as f:
            raw = f.read().strip()
            if raw:
                return raw
    new_sec = secrets.token_hex(32).encode("utf-8")
    with open(SECRET_FILE, "wb") as f:
        f.write(new_sec)
    try:
        os.chmod(SECRET_FILE, 0o600)
    except OSError:
        pass
    return new_sec


SECRET = get_secret()


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return base64.b64encode(salt).decode("ascii") + "$" + base64.b64encode(dk).decode("ascii")


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_b64, dk_b64 = stored.split("$", 1)
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(dk_b64)
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def ensure_pg_schema() -> bool:
    global PG_READY
    if PG_READY:
        return True
    if not get_pg_config():
        return False
    try:
        pg_exec(
            """
            CREATE TABLE IF NOT EXISTS ie_users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                subscription_status TEXT NOT NULL DEFAULT 'inactive',
                subscription_expiry BIGINT DEFAULT NULL,
                plan_id TEXT DEFAULT NULL,
                plan_name TEXT DEFAULT NULL,
                features_json TEXT DEFAULT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'inactive';
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS subscription_expiry BIGINT DEFAULT NULL;
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS plan_id TEXT DEFAULT NULL;
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS plan_name TEXT DEFAULT NULL;
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS features_json TEXT DEFAULT NULL;

            CREATE TABLE IF NOT EXISTS ie_subscription_requests (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                email TEXT NOT NULL,
                months_requested INTEGER NOT NULL,
                receipt_url TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at BIGINT NOT NULL,
                plan_id TEXT DEFAULT NULL,
                plan_name TEXT DEFAULT NULL,
                features_json TEXT DEFAULT NULL
            );

            CREATE TABLE IF NOT EXISTS ie_settings (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL
            );
            """
        )
        PG_READY = True
        return True
    except Exception as e:
        print(f"ieWorkspace Auth: PostgreSQL init waiting ({e})", flush=True)
        return False


def _sqlite_conn():
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


def _init_sqlite():
    conn = _sqlite_conn()
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            subscription_status TEXT NOT NULL DEFAULT 'inactive',
            subscription_expiry INTEGER DEFAULT NULL,
            plan_id TEXT DEFAULT NULL,
            plan_name TEXT DEFAULT NULL,
            features_json TEXT DEFAULT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )
    cols = {r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()}
    for col, ddl in (
        ("role", "TEXT NOT NULL DEFAULT 'user'"),
        ("subscription_status", "TEXT NOT NULL DEFAULT 'inactive'"),
        ("subscription_expiry", "INTEGER DEFAULT NULL"),
        ("plan_id", "TEXT DEFAULT NULL"),
        ("plan_name", "TEXT DEFAULT NULL"),
        ("features_json", "TEXT DEFAULT NULL"),
    ):
        if col not in cols:
            conn.execute(f"ALTER TABLE users ADD COLUMN {col} {ddl}")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS subscription_requests (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            email TEXT NOT NULL,
            months_requested INTEGER NOT NULL,
            receipt_url TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at INTEGER NOT NULL,
            plan_id TEXT DEFAULT NULL,
            plan_name TEXT DEFAULT NULL,
            features_json TEXT DEFAULT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def ensure_env_admin_account():
    """Auto-provision Master Admin from .env and demote any other admin email."""
    if not ADMIN_EMAIL or not ADMIN_PASSWORD:
        return None
    pw_hash = hash_password(ADMIN_PASSWORD)
    if ensure_pg_schema():
        pg_exec(
            "UPDATE ie_users SET role = 'user' WHERE role = 'admin' AND LOWER(email) != :'email';",
            {"email": ADMIN_EMAIL},
        )
        out = pg_exec(
            "SELECT id FROM ie_users WHERE LOWER(email) = :'email' LIMIT 1;",
            {"email": ADMIN_EMAIL},
        )
        if out:
            uid = int(out)
            pg_exec(
                "UPDATE ie_users SET name = :'name', password_hash = :'pwhash', role = 'admin', "
                "subscription_status = 'active', subscription_expiry = NULL, plan_id = 'admin', plan_name = 'Master Admin' "
                "WHERE id = :uid;",
                {"name": ADMIN_NAME, "pwhash": pw_hash, "uid": str(uid)},
            )
            return uid
        out2 = pg_exec(
            "INSERT INTO ie_users (name, email, password_hash, role, subscription_status, subscription_expiry, plan_id, plan_name) "
            "VALUES (:'name', :'email', :'pwhash', 'admin', 'active', NULL, 'admin', 'Master Admin') RETURNING id;",
            {"name": ADMIN_NAME, "email": ADMIN_EMAIL, "pwhash": pw_hash},
        )
        return int(out2)

    conn = _sqlite_conn()
    try:
        conn.execute("UPDATE users SET role = 'user' WHERE role = 'admin' AND LOWER(email) != ?", (ADMIN_EMAIL,))
        row = conn.execute("SELECT id FROM users WHERE LOWER(email) = ?", (ADMIN_EMAIL,)).fetchone()
        if row:
            uid = int(row["id"])
            conn.execute(
                "UPDATE users SET name = ?, password_hash = ?, role = 'admin', subscription_status = 'active', "
                "subscription_expiry = NULL, plan_id = 'admin', plan_name = 'Master Admin' WHERE id = ?",
                (ADMIN_NAME, pw_hash, uid),
            )
        else:
            cur = conn.execute(
                "INSERT INTO users (name, email, password_hash, role, subscription_status, subscription_expiry, plan_id, plan_name, created_at) "
                "VALUES (?, ?, ?, 'admin', 'active', NULL, 'admin', 'Master Admin', ?)",
                (ADMIN_NAME, ADMIN_EMAIL, pw_hash, int(time.time())),
            )
            uid = int(cur.lastrowid)
        conn.commit()
        return uid
    finally:
        conn.close()


def init_db():
    os.makedirs(RECEIPTS_DIR, exist_ok=True)
    for _ in range(5):
        if ensure_pg_schema():
            print("ieWorkspace Auth: connected to PostgreSQL (ie_users, ie_subscription_requests, ie_settings)", flush=True)
            try:
                if ADMIN_EMAIL and ADMIN_PASSWORD:
                    ensure_env_admin_account()
                    print(f"ieWorkspace Auth: Master Admin provisioned ({ADMIN_EMAIL})", flush=True)
            except Exception as e:
                print(f"ieWorkspace Auth: Admin provision warning ({e})", flush=True)
            return
        time.sleep(1)
    _init_sqlite()
    if ADMIN_EMAIL and ADMIN_PASSWORD:
        ensure_env_admin_account()
        print(f"ieWorkspace Auth: Master Admin provisioned in SQLite ({ADMIN_EMAIL})", flush=True)


# ===== Settings & Plans Helpers =====
def db_get_setting(key: str):
    if ensure_pg_schema():
        out = pg_exec("SELECT value_json FROM ie_settings WHERE key = :'k' LIMIT 1;", {"k": key})
        return json.loads(out) if out else None
    conn = _sqlite_conn()
    try:
        row = conn.execute("SELECT value_json FROM settings WHERE key = ?", (key,)).fetchone()
        return json.loads(row["value_json"]) if row and row["value_json"] else None
    finally:
        conn.close()


def db_set_setting(key: str, value):
    raw = json.dumps(value)
    if ensure_pg_schema():
        pg_exec(
            "INSERT INTO ie_settings (key, value_json) VALUES (:'k', :'v') "
            "ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json;",
            {"k": key, "v": raw},
        )
        return
    conn = _sqlite_conn()
    try:
        conn.execute("INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)", (key, raw))
        conn.commit()
    finally:
        conn.close()


def get_subscription_plans():
    saved = db_get_setting("plans")
    if isinstance(saved, list) and len(saved) > 0:
        return saved
    return json.loads(json.dumps(DEFAULT_PLANS))


def get_payment_settings():
    defaults = {
        "bankName": "Access Bank",
        "accountName": "Innovative Euforia Enterprises",
        "accountNo": "0123456789",
        "contactEmail": ADMIN_EMAIL or "billing@ieworkspace.com",
        "contactPhone": "+2348000000000",
        "paystackPublicKey": os.environ.get("PAYSTACK_PUBLIC_KEY", ""),
        "paystackSecretKey": os.environ.get("PAYSTACK_SECRET_KEY", ""),
        "instantPaymentEnabled": True,
    }
    saved = db_get_setting("payment")
    if isinstance(saved, dict):
        defaults.update(saved)
    return defaults


# ===== User & Subscription DB Helpers =====
def _user_json_sql():
    return (
        "json_build_object('id', id, 'name', name, 'email', email, 'password_hash', password_hash, "
        "'role', role, 'subscription_status', subscription_status, 'subscription_expiry', subscription_expiry, "
        "'plan_id', plan_id, 'plan_name', plan_name, 'features_json', features_json, "
        "'created_at', extract(epoch from created_at)::bigint * 1000)"
    )


def db_create_user(name: str, email: str, pw_hash: str):
    if ensure_pg_schema():
        try:
            out = pg_exec(
                f"INSERT INTO ie_users (name, email, password_hash, role, subscription_status) "
                f"VALUES (:'name', :'email', :'pwhash', 'user', 'inactive') RETURNING {_user_json_sql()};",
                {"name": name, "email": email, "pwhash": pw_hash},
            )
            u = json.loads(out)
            u.pop("password_hash", None)
            return u, None
        except RuntimeError as e:
            if "duplicate key" in str(e).lower() or "unique" in str(e).lower():
                return None, "duplicate"
            raise
    conn = _sqlite_conn()
    try:
        cur = conn.execute(
            "INSERT INTO users (name, email, password_hash, role, subscription_status, created_at) VALUES (?, ?, ?, 'user', 'inactive', ?)",
            (name, email, pw_hash, int(time.time())),
        )
        conn.commit()
        return {
            "id": cur.lastrowid,
            "name": name,
            "email": email,
            "role": "user",
            "subscription_status": "inactive",
            "subscription_expiry": None,
            "plan_id": None,
            "plan_name": None,
            "features_json": None,
        }, None
    except sqlite3.IntegrityError:
        return None, "duplicate"
    finally:
        conn.close()


def db_find_user_by_email(email: str):
    if ensure_pg_schema():
        out = pg_exec(
            f"SELECT {_user_json_sql()} FROM ie_users WHERE LOWER(email) = :'email' LIMIT 1;",
            {"email": email.lower()},
        )
        return json.loads(out) if out else None
    conn = _sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM users WHERE LOWER(email) = ?", (email.lower(),)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def db_find_user_by_id(uid):
    try:
        uid_int = int(uid)
    except Exception:
        return db_find_user_by_email(str(uid))
    if ensure_pg_schema():
        out = pg_exec(
            f"SELECT {_user_json_sql()} FROM ie_users WHERE id = :uid LIMIT 1;",
            {"uid": str(uid_int)},
        )
        return json.loads(out) if out else None
    conn = _sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid_int,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def db_update_user(uid: int, name: str, email: str, pw_hash: str = None):
    if ensure_pg_schema():
        try:
            if pw_hash:
                out = pg_exec(
                    f"UPDATE ie_users SET name = :'name', email = :'email', password_hash = :'pwhash' "
                    f"WHERE id = :uid RETURNING {_user_json_sql()};",
                    {"name": name, "email": email, "pwhash": pw_hash, "uid": str(int(uid))},
                )
            else:
                out = pg_exec(
                    f"UPDATE ie_users SET name = :'name', email = :'email' "
                    f"WHERE id = :uid RETURNING {_user_json_sql()};",
                    {"name": name, "email": email, "uid": str(int(uid))},
                )
            if not out:
                return None, "not_found"
            u = json.loads(out)
            u.pop("password_hash", None)
            return u, None
        except RuntimeError as e:
            if "duplicate key" in str(e).lower() or "unique" in str(e).lower():
                return None, "duplicate"
            raise
    conn = _sqlite_conn()
    try:
        if pw_hash:
            conn.execute("UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?", (name, email, pw_hash, int(uid)))
        else:
            conn.execute("UPDATE users SET name = ?, email = ? WHERE id = ?", (name, email, int(uid)))
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (int(uid),)).fetchone()
        if not row:
            return None, "not_found"
        u = dict(row)
        u.pop("password_hash", None)
        return u, None
    except sqlite3.IntegrityError:
        return None, "duplicate"
    finally:
        conn.close()


def db_set_user_subscription(uid, status: str, expiry=None, plan_id=None, plan_name=None, features_json=None):
    uid_int = int(uid)
    if ensure_pg_schema():
        exp_sql = "NULL" if expiry is None else str(int(expiry))
        pid_sql = "NULL" if plan_id is None else ":'pid'"
        pnm_sql = "NULL" if plan_name is None else ":'pnm'"
        fj_sql = "NULL" if features_json is None else ":'fj'"
        vars_map = {"st": status, "uid": str(uid_int)}
        if plan_id is not None:
            vars_map["pid"] = str(plan_id)
        if plan_name is not None:
            vars_map["pnm"] = str(plan_name)
        if features_json is not None:
            vars_map["fj"] = str(features_json)
        pg_exec(
            f"UPDATE ie_users SET subscription_status = :'st', subscription_expiry = {exp_sql}, "
            f"plan_id = {pid_sql}, plan_name = {pnm_sql}, features_json = {fj_sql} WHERE id = :uid;",
            vars_map,
        )
        return
    conn = _sqlite_conn()
    try:
        conn.execute(
            "UPDATE users SET subscription_status = ?, subscription_expiry = ?, plan_id = ?, plan_name = ?, features_json = ? WHERE id = ?",
            (status, expiry, plan_id, plan_name, features_json, uid_int),
        )
        conn.commit()
    finally:
        conn.close()


def db_list_users():
    if ensure_pg_schema():
        out = pg_exec(
            "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
            "SELECT id, name, email, role, subscription_status, subscription_expiry, plan_id, plan_name, "
            "extract(epoch from created_at)::bigint * 1000 AS created_at "
            "FROM ie_users ORDER BY created_at DESC"
            ") t;"
        )
        return json.loads(out) if out else []
    conn = _sqlite_conn()
    try:
        rows = conn.execute(
            "SELECT id, name, email, role, subscription_status, subscription_expiry, plan_id, plan_name, created_at "
            "FROM users ORDER BY created_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def db_create_sub_request(req_id, user_id, email, months, receipt_url, plan_id, plan_name, features_json):
    now_ms = int(time.time() * 1000)
    if ensure_pg_schema():
        pg_exec(
            "INSERT INTO ie_subscription_requests (id, user_id, email, months_requested, receipt_url, status, created_at, plan_id, plan_name, features_json) "
            "VALUES (:'rid', :'uid', :'email', :months, :'rurl', 'pending', :ts, :'pid', :'pnm', :'fj');",
            {
                "rid": req_id,
                "uid": str(user_id),
                "email": email,
                "months": str(int(months)),
                "rurl": receipt_url,
                "ts": str(now_ms),
                "pid": str(plan_id or ""),
                "pnm": str(plan_name or ""),
                "fj": str(features_json or json.dumps(ALL_FEATURE_IDS)),
            },
        )
        pg_exec("UPDATE ie_users SET subscription_status = 'pending' WHERE id = :uid;", {"uid": str(int(user_id))})
        return
    conn = _sqlite_conn()
    try:
        conn.execute(
            "INSERT INTO subscription_requests (id, user_id, email, months_requested, receipt_url, status, created_at, plan_id, plan_name, features_json) "
            "VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)",
            (req_id, str(user_id), email, int(months), receipt_url, now_ms, plan_id, plan_name, features_json),
        )
        conn.execute("UPDATE users SET subscription_status = 'pending' WHERE id = ?", (int(user_id),))
        conn.commit()
    finally:
        conn.close()


def db_list_sub_requests():
    if ensure_pg_schema():
        out = pg_exec(
            "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM ("
            "SELECT * FROM ie_subscription_requests ORDER BY created_at DESC"
            ") t;"
        )
        return json.loads(out) if out else []
    conn = _sqlite_conn()
    try:
        rows = conn.execute("SELECT * FROM subscription_requests ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def db_get_sub_request(req_id: str):
    if ensure_pg_schema():
        out = pg_exec("SELECT row_to_json(r) FROM ie_subscription_requests r WHERE id = :'rid' LIMIT 1;", {"rid": req_id})
        return json.loads(out) if out else None
    conn = _sqlite_conn()
    try:
        row = conn.execute("SELECT * FROM subscription_requests WHERE id = ?", (req_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def db_set_sub_request_status(req_id: str, status: str):
    if ensure_pg_schema():
        pg_exec("UPDATE ie_subscription_requests SET status = :'st' WHERE id = :'rid';", {"st": status, "rid": req_id})
        return
    conn = _sqlite_conn()
    try:
        conn.execute("UPDATE subscription_requests SET status = ? WHERE id = ?", (status, req_id))
        conn.commit()
    finally:
        conn.close()


def get_user_subscription(user_id):
    row = db_find_user_by_id(user_id)
    if not row:
        return {"role": "user", "status": "inactive", "expiry": None, "is_active": False, "planId": None, "planName": None, "features": []}
    email = str(row.get("email") or "").strip().lower()
    role = "admin" if (ADMIN_EMAIL and email == ADMIN_EMAIL) else "user"
    if role == "admin":
        return {
            "role": "admin",
            "status": "active",
            "expiry": None,
            "is_active": True,
            "planId": "admin",
            "planName": "Master Admin",
            "features": ["all"] + list(ALL_FEATURE_IDS),
        }
    status = row.get("subscription_status") or "inactive"
    expiry = row.get("subscription_expiry")
    now_ms = int(time.time() * 1000)
    if status == "active" and expiry is not None and int(expiry) < now_ms:
        status = "inactive"
        try:
            db_set_user_subscription(row["id"], "inactive", expiry, row.get("plan_id"), row.get("plan_name"), row.get("features_json"))
        except Exception:
            pass
    is_active = status == "active"
    raw_feat = row.get("features_json")
    try:
        features = json.loads(raw_feat) if (is_active and raw_feat) else (list(ALL_FEATURE_IDS) if is_active else [])
    except Exception:
        features = list(ALL_FEATURE_IDS) if is_active else []
    return {
        "role": "user",
        "status": status,
        "expiry": expiry,
        "is_active": is_active,
        "planId": row.get("plan_id"),
        "planName": row.get("plan_name"),
        "features": features,
    }


def user_has_feature(user_id, feature_id: str) -> bool:
    sub = get_user_subscription(user_id)
    if not sub.get("is_active"):
        return False
    if sub.get("role") == "admin" or "all" in sub.get("features", []):
        return True
    return feature_id in sub.get("features", [])


def sign_token(user: dict) -> str:
    payload = {
        "uid": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user.get("role", "user"),
        "exp": int(time.time()) + SESSION_TTL,
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8")).rstrip(b"=")
    sig = base64.urlsafe_b64encode(hmac.new(SECRET, raw, hashlib.sha256).digest()).rstrip(b"=")
    return raw.decode("ascii") + "." + sig.decode("ascii")


def verify_token(token: str):
    if not token or "." not in token:
        return None
    try:
        raw_str, sig_str = token.split(".", 1)
        raw = raw_str.encode("ascii")
        expected_sig = base64.urlsafe_b64encode(hmac.new(SECRET, raw, hashlib.sha256).digest()).rstrip(b"=").decode("ascii")
        if not hmac.compare_digest(sig_str, expected_sig):
            return None
        padded = raw_str + "=" * ((4 - len(raw_str) % 4) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return {"id": payload["uid"], "name": payload["name"], "email": payload["email"], "role": payload.get("role", "user")}
    except Exception:
        return None


def _safe_filename(name: str) -> str:
    base = os.path.basename(name or "receipt.png")
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned or "receipt.png"


def _parse_multipart(content_type: str, body: bytes):
    """Minimal stdlib multipart/form-data parser for receipt uploads."""
    m = re.search(r'boundary=(?:"([^"]+)"|([^;\s]+))', content_type or "", re.I)
    if not m:
        return {}, {}
    boundary = (m.group(1) or m.group(2)).encode("latin1")
    delim = b"--" + boundary
    fields = {}
    files = {}
    for part in body.split(delim)[1:]:
        if part.startswith(b"--"):
            break
        if part.startswith(b"\r\n"):
            part = part[2:]
        if b"\r\n\r\n" not in part:
            continue
        hdr_raw, payload = part.split(b"\r\n\r\n", 1)
        if payload.endswith(b"\r\n"):
            payload = payload[:-2]
        hdr_text = hdr_raw.decode("utf-8", "ignore")
        name_m = re.search(r'name="([^"]+)"', hdr_text)
        if not name_m:
            continue
        field_name = name_m.group(1)
        fn_m = re.search(r'filename="([^"]*)"', hdr_text)
        if fn_m is not None:
            files[field_name] = (fn_m.group(1), payload)
        else:
            fields[field_name] = payload.decode("utf-8", "ignore")
    return fields, files


def _verify_paystack_tx(reference: str, secret_key: str):
    req = urllib.request.Request(
        f"https://api.paystack.co/transaction/verify/{urllib.request.quote(reference)}",
        headers={
            "Authorization": f"Bearer {secret_key}",
            "Accept": "application/json",
            "User-Agent": "ieWorkspace/0.9.4",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


class AuthHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _cors_headers(self):
        origin = self.headers.get("Origin")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")

    def _send_json(self, code: int, data: dict, set_cookie: str = None):
        body = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self._cors_headers()
        if set_cookie is not None:
            self.send_header("Set-Cookie", set_cookie)
        self.end_headers()
        self.wfile.write(body)

    def _send_html_file(self, path: str, fallback_redirect: str = None):
        try:
            with open(path, "rb") as f:
                html = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            self.wfile.write(html)
        except Exception:
            if fallback_redirect:
                self.send_response(302)
                self.send_header("Location", fallback_redirect)
                self.end_headers()
            else:
                self._send_json(500, {"error": f"Page missing: {os.path.basename(path)}"})

    def _read_json(self, max_bytes: int = 262144):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > max_bytes:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def _current_user(self):
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            u = verify_token(auth[7:].strip())
            if u:
                return u
        raw_cookie = self.headers.get("Cookie", "")
        if raw_cookie:
            c = SimpleCookie()
            try:
                c.load(raw_cookie)
                if COOKIE_NAME in c:
                    return verify_token(c[COOKIE_NAME].value)
            except Exception:
                pass
        return None

    def _require_admin(self, html_redirect: bool = False):
        user = self._current_user()
        if not user:
            if html_redirect:
                self.send_response(302)
                self.send_header("Location", "/login?next=/admin")
                self.end_headers()
            else:
                self._send_json(401, {"success": False, "error": "Authentication required."})
            return None
        sub = get_user_subscription(user["id"])
        if sub.get("role") != "admin":
            self._send_json(403, {"success": False, "error": "Administrator privileges required."})
            return None
        return user

    def _make_cookie(self, token: str, clear: bool = False) -> str:
        proto = (self.headers.get("X-Forwarded-Proto") or "").lower()
        secure = "; Secure" if proto == "https" else ""
        if clear:
            return f"{COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0{secure}"
        return f"{COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL}{secure}"

    def _auth_check_status(self):
        user = self._current_user()
        if not user:
            return 401, None, None
        sub = get_user_subscription(user["id"])
        # If no ADMIN_EMAIL is configured at all, keep legacy open-workspace behavior unless explicitly subscribed
        if sub.get("role") == "admin" or sub.get("is_active"):
            return 204, user, sub
        # Logged in but subscription inactive/pending -> 403 tells Nginx to redirect to /subscribe
        return 403, user, sub

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors_headers()
        self.end_headers()

    def do_HEAD(self):
        path = urlparse(self.path).path
        if path == "/welcome":
            if "; wv)" in (self.headers.get("User-Agent", "")).lower():
                self.send_response(302)
                self.send_header("Location", "/login")
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return
        if path in ("/login", "/signup"):
            if self._current_user():
                self.send_response(302)
                self.send_header("Location", "/")
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return
        if path == "/api/auth/check":
            code, _, _ = self._auth_check_status()
            self.send_response(code)
            self.end_headers()
            return
        self.send_response(404)
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/welcome":
            if "; wv)" in (self.headers.get("User-Agent", "")).lower():
                self.send_response(302)
                self.send_header("Location", "/login")
                self.end_headers()
                return
            self._send_html_file(LANDING_HTML_PATH, fallback_redirect="/login")
            return

        if path in ("/login", "/signup"):
            user = self._current_user()
            if user:
                sub = get_user_subscription(user["id"])
                dest = "/admin" if sub.get("role") == "admin" else ("/" if sub.get("is_active") else "/subscribe")
                self.send_response(302)
                self.send_header("Location", dest)
                self.end_headers()
                return
            self._send_html_file(LOGIN_HTML_PATH)
            return

        if path == "/admin":
            if not self._require_admin(html_redirect=True):
                return
            self._send_html_file(ADMIN_HTML_PATH)
            return

        if path == "/subscribe":
            user = self._current_user()
            if not user:
                self.send_response(302)
                self.send_header("Location", "/login?next=/subscribe")
                self.end_headers()
                return
            self._send_html_file(SUBSCRIBE_HTML_PATH)
            return

        if path.startswith("/uploads/receipts/"):
            user = self._current_user()
            if not user:
                self._send_json(401, {"error": "Authentication required"})
                return
            fname = _safe_filename(path.split("/uploads/receipts/", 1)[1])
            sub = get_user_subscription(user["id"])
            if sub.get("role") != "admin" and not fname.startswith(f"{user['id']}_"):
                self._send_json(403, {"error": "Forbidden"})
                return
            full_path = os.path.join(RECEIPTS_DIR, fname)
            if not os.path.isfile(full_path):
                self._send_json(404, {"error": "Receipt not found"})
                return
            ctype = mimetypes.guess_type(full_path)[0] or "application/octet-stream"
            with open(full_path, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Cache-Control", "private, max-age=300")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if path == "/api/auth/check":
            code, user, sub = self._auth_check_status()
            self.send_response(code)
            if code == 204 and user:
                self.send_header("X-IE-User-Name", user["name"])
                self.send_header("X-IE-User-Email", user["email"])
                self.send_header("X-IE-User-Role", sub.get("role", "user"))
            self.end_headers()
            return

        if path.startswith("/api/auth/_tmp/"):
            if self.client_address[0] not in ("127.0.0.1", "::1"):
                self._send_json(403, {"error": "Forbidden"})
                return
            tok = path.split("/api/auth/_tmp/", 1)[1].strip("/")
            item = TMP_FILES.get(tok)
            if not item:
                self._send_json(404, {"error": "Expired"})
                return
            raw_bytes = item[0]
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(len(raw_bytes)))
            self.end_headers()
            self.wfile.write(raw_bytes)
            return

        if path == "/api/auth/me":
            user = self._current_user()
            if not user:
                self._send_json(401, {"authenticated": False})
                return
            fresh = db_find_user_by_id(user["id"]) or user
            fresh.pop("password_hash", None)
            sub = get_user_subscription(user["id"])
            fresh["role"] = sub["role"]
            fresh["subscription"] = sub["status"]
            fresh["subscription_status"] = sub["status"]
            fresh["subscription_expiry"] = sub["expiry"]
            fresh["is_active"] = sub["is_active"]
            fresh["plan_id"] = sub.get("planId")
            fresh["plan_name"] = sub.get("planName")
            fresh["features"] = sub.get("features", [])
            self._send_json(200, {"authenticated": True, "user": fresh, "subscription": sub})
            return

        if path == "/api/plans":
            self._send_json(200, {"success": True, "plans": get_subscription_plans(), "availableFeatures": AVAILABLE_FEATURES})
            return

        if path == "/api/settings/payment":
            cfg = get_payment_settings()
            user = self._current_user()
            is_admin = bool(user and get_user_subscription(user["id"]).get("role") == "admin")
            if not is_admin:
                cfg.pop("paystackSecretKey", None)
            else:
                # Indicate whether secret key is set without leaking full value unless updated
                cfg["hasPaystackSecret"] = bool(cfg.get("paystackSecretKey"))
                cfg["paystackSecretKey"] = ""
            self._send_json(200, {"success": True, "settings": cfg})
            return

        if path == "/api/admin/requests":
            if not self._require_admin():
                return
            self._send_json(200, {"success": True, "requests": db_list_sub_requests()})
            return

        if path == "/api/admin/users":
            if not self._require_admin():
                return
            self._send_json(200, {"success": True, "users": db_list_users()})
            return

        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path

        if path == "/api/auth/signup":
            body = self._read_json()
            name = str(body.get("name", "")).strip()
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            if len(name) < 2:
                self._send_json(400, {"success": False, "error": "Please enter your full name (at least 2 characters)."})
                return
            if "@" not in email or "." not in email.split("@")[-1] or len(email) > 254:
                self._send_json(400, {"success": False, "error": "Please enter a valid email address."})
                return
            if len(password) < 6:
                self._send_json(400, {"success": False, "error": "Password must be at least 6 characters."})
                return
            if ADMIN_EMAIL and email == ADMIN_EMAIL:
                self._send_json(403, {"success": False, "error": "This email is reserved. Please sign in instead."})
                return

            pw_hash = hash_password(password)
            try:
                user, err_code = db_create_user(name, email, pw_hash)
            except Exception as e:
                self._send_json(500, {"success": False, "error": f"Database error: {e}"})
                return
            if err_code == "duplicate":
                self._send_json(409, {"success": False, "error": "An account with this email already exists. Please sign in."})
                return

            token = sign_token(user)
            self._send_json(
                201,
                {"ok": True, "success": True, "role": "user", "redirect": "/subscribe", "user": user, "token": token},
                set_cookie=self._make_cookie(token),
            )
            return

        if path == "/api/auth/login":
            body = self._read_json()
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            if not email or not password:
                self._send_json(400, {"success": False, "error": "Email and password are required."})
                return

            # 1. Check .env Master Admin credentials first
            if ADMIN_EMAIL and ADMIN_PASSWORD and email == ADMIN_EMAIL and hmac.compare_digest(password, ADMIN_PASSWORD):
                uid = ensure_env_admin_account()
                admin_user = {
                    "id": uid,
                    "name": ADMIN_NAME,
                    "email": ADMIN_EMAIL,
                    "role": "admin",
                    "subscription": "active",
                    "subscription_status": "active",
                    "plan_name": "Master Admin",
                }
                token = sign_token(admin_user)
                self._send_json(
                    200,
                    {"ok": True, "success": True, "role": "admin", "redirect": "/admin", "user": admin_user, "token": token},
                    set_cookie=self._make_cookie(token),
                )
                return

            # 2. Authenticate normal user
            try:
                row = db_find_user_by_email(email)
            except Exception as e:
                self._send_json(500, {"success": False, "error": f"Database error: {e}"})
                return

            if not row or not verify_password(password, row["password_hash"]):
                self._send_json(401, {"success": False, "error": "Invalid email or password."})
                return

            sub = get_user_subscription(row["id"])
            user = {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "role": sub["role"],
                "subscription": sub["status"],
                "subscription_status": sub["status"],
                "subscription_expiry": sub["expiry"],
                "plan_name": sub.get("planName"),
            }
            token = sign_token(user)
            redirect_to = "/admin" if sub["role"] == "admin" else ("/" if sub["is_active"] else "/subscribe")
            self._send_json(
                200,
                {"ok": True, "success": True, "role": sub["role"], "subscription": sub, "redirect": redirect_to, "user": user, "token": token},
                set_cookie=self._make_cookie(token),
            )
            return

        if path == "/api/auth/profile":
            cur_user = self._current_user()
            if not cur_user:
                self._send_json(401, {"error": "Please sign in first."})
                return
            body = self._read_json()
            name = str(body.get("name", "")).strip()
            email = str(body.get("email", "")).strip().lower()
            new_password = str(body.get("password", ""))
            if len(name) < 2:
                self._send_json(400, {"error": "Please enter your full name (at least 2 characters)."})
                return
            if "@" not in email or "." not in email.split("@")[-1] or len(email) > 254:
                self._send_json(400, {"error": "Please enter a valid email address."})
                return
            pw_hash = None
            if new_password:
                if len(new_password) < 6:
                    self._send_json(400, {"error": "New password must be at least 6 characters."})
                    return
                pw_hash = hash_password(new_password)
            try:
                updated, err_code = db_update_user(cur_user["id"], name, email, pw_hash)
            except Exception as e:
                self._send_json(500, {"error": f"Database error: {e}"})
                return
            if err_code == "duplicate":
                self._send_json(409, {"error": "Another account already uses this email address."})
                return
            if not updated:
                self._send_json(404, {"error": "Account not found."})
                return
            token = sign_token(updated)
            self._send_json(200, {"ok": True, "user": updated, "token": token}, set_cookie=self._make_cookie(token))
            return

        if path == "/api/auth/convert":
            if not self._current_user():
                self._send_json(401, {"error": "Please sign in first."})
                return
            qs = parse_qs(urlparse(self.path).query)
            from_ext = (qs.get("from", [""])[0] or "").strip().lower().lstrip(".")
            to_ext = (qs.get("to", ["pdf"])[0] or "pdf").strip().lower().lstrip(".")
            fname = (qs.get("name", ["document." + (from_ext or "docx")])[0] or "document.docx").strip()
            length = int(self.headers.get("Content-Length", "0") or "0")
            if not from_ext or length <= 0 or length > 50 * 1024 * 1024:
                self._send_json(400, {"error": "Invalid file or format for conversion."})
                return
            raw_bytes = self.rfile.read(length)
            try:
                out_bytes = convert_via_docserver(raw_bytes, from_ext, to_ext, fname)
            except Exception as e:
                self._send_json(500, {"error": str(e)})
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/pdf" if to_ext == "pdf" else "application/octet-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(out_bytes)))
            self._cors_headers()
            self.end_headers()
            self.wfile.write(out_bytes)
            return

        if path == "/api/auth/logout":
            self._send_json(200, {"ok": True, "success": True}, set_cookie=self._make_cookie("", clear=True))
            return

        # ===== User Subscription Submission (Bank Receipt Upload) =====
        if path == "/api/subscribe":
            user = self._current_user()
            if not user:
                self._send_json(401, {"success": False, "error": "Authentication required."})
                return
            if get_user_subscription(user["id"]).get("role") == "admin":
                self._send_json(403, {"success": False, "error": "Admins already have lifetime access."})
                return
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length <= 0 or length > 15 * 1024 * 1024:
                self._send_json(400, {"success": False, "error": "Receipt file must be under 15 MB."})
                return
            raw_body = self.rfile.read(length)
            ct = self.headers.get("Content-Type", "")
            fields, files = _parse_multipart(ct, raw_body)
            plan_id = (fields.get("planId") or "").strip()
            matched = next((p for p in get_subscription_plans() if p.get("id") == plan_id), None)
            if not matched:
                self._send_json(400, {"success": False, "error": "Invalid plan selected."})
                return
            receipt = files.get("receipt")
            if not receipt or not receipt[0] or not receipt[1]:
                self._send_json(400, {"success": False, "error": "Payment receipt file is required."})
                return
            os.makedirs(RECEIPTS_DIR, exist_ok=True)
            safe_name = f"{user['id']}_{int(time.time())}_{_safe_filename(receipt[0])}"
            with open(os.path.join(RECEIPTS_DIR, safe_name), "wb") as f:
                f.write(receipt[1])
            receipt_url = f"/uploads/receipts/{safe_name}"
            req_id = str(uuid.uuid4())
            db_create_sub_request(
                req_id,
                user["id"],
                user["email"],
                int(matched.get("months", 1)),
                receipt_url,
                plan_id,
                matched.get("name"),
                json.dumps(matched.get("features", ALL_FEATURE_IDS)),
            )
            self._send_json(200, {"success": True, "requestId": req_id, "receiptUrl": receipt_url})
            return

        # ===== Instant Paystack Verification & Auto-Activation =====
        if path == "/api/subscribe/paystack/verify":
            user = self._current_user()
            if not user:
                self._send_json(401, {"success": False, "error": "Authentication required."})
                return
            body = self._read_json()
            reference = str(body.get("reference", "")).strip()
            plan_id = str(body.get("planId", "")).strip()
            if not reference or not plan_id:
                self._send_json(400, {"success": False, "error": "Payment reference and planId are required."})
                return
            matched = next((p for p in get_subscription_plans() if p.get("id") == plan_id), None)
            if not matched:
                self._send_json(400, {"success": False, "error": "Invalid plan selected."})
                return
            cfg = get_payment_settings()
            secret_key = cfg.get("paystackSecretKey") or os.environ.get("PAYSTACK_SECRET_KEY", "")
            if not secret_key:
                self._send_json(400, {"success": False, "error": "Paystack secret key is not configured on the server."})
                return
            try:
                vdata = _verify_paystack_tx(reference, secret_key)
            except Exception as e:
                self._send_json(502, {"success": False, "error": f"Could not verify payment with Paystack: {e}"})
                return
            tx = vdata.get("data") or {}
            expected_kobo = int(matched.get("price", 0)) * 100
            if not vdata.get("status") or tx.get("status") != "success" or int(tx.get("amount", 0)) < expected_kobo:
                self._send_json(400, {"success": False, "error": "Payment was not completed or amount did not match plan."})
                return
            now_ms = int(time.time() * 1000)
            curr = get_user_subscription(user["id"])
            base_ms = curr["expiry"] if (curr.get("expiry") and int(curr["expiry"]) > now_ms) else now_ms
            new_expiry = base_ms + (int(matched.get("months", 1)) * 30 * 24 * 60 * 60 * 1000)
            db_set_user_subscription(
                user["id"],
                "active",
                new_expiry,
                plan_id,
                matched.get("name"),
                json.dumps(matched.get("features", ALL_FEATURE_IDS)),
            )
            self._send_json(200, {"success": True, "newExpiry": new_expiry, "redirect": "/"})
            return

        # ===== Admin Payment Settings Update =====
        if path == "/api/settings/payment":
            if not self._require_admin():
                return
            body = self._read_json()
            cfg = get_payment_settings()
            for k in ("bankName", "accountName", "accountNo", "contactEmail", "contactPhone", "paystackPublicKey", "instantPaymentEnabled"):
                if k in body:
                    cfg[k] = body[k]
            if body.get("paystackSecretKey"):
                cfg["paystackSecretKey"] = str(body["paystackSecretKey"]).strip()
            db_set_setting("payment", cfg)
            safe_cfg = dict(cfg)
            safe_cfg["hasPaystackSecret"] = bool(safe_cfg.get("paystackSecretKey"))
            safe_cfg["paystackSecretKey"] = ""
            self._send_json(200, {"success": True, "settings": safe_cfg})
            return

        # ===== Admin Plans Create =====
        if path == "/api/admin/plans":
            if not self._require_admin():
                return
            body = self._read_json()
            plans = get_subscription_plans()
            new_plan = {
                "id": f"plan_{uuid.uuid4().hex[:8]}",
                "name": str(body.get("name", "New Plan")).strip() or "New Plan",
                "months": max(1, int(body.get("months", 1))),
                "price": max(0, int(body.get("price", 0))),
                "badge": str(body.get("badge", "")).strip(),
                "subtitle": str(body.get("subtitle", "")).strip(),
                "features": body.get("features") if isinstance(body.get("features"), list) else list(ALL_FEATURE_IDS),
            }
            plans.append(new_plan)
            db_set_setting("plans", plans)
            self._send_json(200, {"success": True, "plan": new_plan, "plans": plans})
            return

        # ===== Admin Approve / Reject Request =====
        m_app = re.match(r"^/api/admin/requests/([^/]+)/approve$", path)
        if m_app:
            if not self._require_admin():
                return
            req_id = m_app.group(1)
            req = db_get_sub_request(req_id)
            if not req:
                self._send_json(404, {"success": False, "error": "Request not found"})
                return
            now_ms = int(time.time() * 1000)
            curr = get_user_subscription(req["user_id"])
            base_ms = curr["expiry"] if (curr.get("expiry") and int(curr["expiry"]) > now_ms) else now_ms
            new_expiry = base_ms + (int(req.get("months_requested") or 1) * 30 * 24 * 60 * 60 * 1000)
            db_set_sub_request_status(req_id, "approved")
            db_set_user_subscription(
                req["user_id"],
                "active",
                new_expiry,
                req.get("plan_id"),
                req.get("plan_name"),
                req.get("features_json") or json.dumps(ALL_FEATURE_IDS),
            )
            self._send_json(200, {"success": True, "newExpiry": new_expiry})
            return

        m_rej = re.match(r"^/api/admin/requests/([^/]+)/reject$", path)
        if m_rej:
            if not self._require_admin():
                return
            req_id = m_rej.group(1)
            req = db_get_sub_request(req_id)
            if not req:
                self._send_json(404, {"success": False, "error": "Request not found"})
                return
            db_set_sub_request_status(req_id, "rejected")
            db_set_user_subscription(req["user_id"], "inactive", None, None, None, None)
            self._send_json(200, {"success": True})
            return

        # ===== Admin Manual User Subscription Control =====
        m_usub = re.match(r"^/api/admin/users/([^/]+)/subscription$", path)
        if m_usub:
            if not self._require_admin():
                return
            target_uid = m_usub.group(1)
            body = self._read_json()
            action = body.get("action", "activate")
            if action == "deactivate":
                db_set_user_subscription(target_uid, "inactive", None, None, None, None)
            else:
                months = int(body.get("months", 1))
                new_expiry = None if months == 0 else int(time.time() * 1000) + (months * 30 * 24 * 60 * 60 * 1000)
                plan_name = body.get("planName") or ("Lifetime Access" if months == 0 else f"{months} Month(s)")
                features = body.get("features") if isinstance(body.get("features"), list) else list(ALL_FEATURE_IDS)
                db_set_user_subscription(
                    target_uid,
                    "active",
                    new_expiry,
                    body.get("planId", "manual"),
                    plan_name,
                    json.dumps(features),
                )
            self._send_json(200, {"success": True})
            return

        self._send_json(404, {"error": "Not found"})

    def do_PUT(self):
        path = urlparse(self.path).path
        m = re.match(r"^/api/admin/plans/([^/]+)$", path)
        if m:
            if not self._require_admin():
                return
            plan_id = m.group(1)
            body = self._read_json()
            plans = get_subscription_plans()
            for p in plans:
                if p.get("id") == plan_id:
                    for k in ("name", "months", "price", "badge", "subtitle", "features"):
                        if k in body:
                            p[k] = int(body[k]) if k in ("months", "price") else body[k]
            db_set_setting("plans", plans)
            self._send_json(200, {"success": True, "plans": plans})
            return
        self._send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        path = urlparse(self.path).path
        m = re.match(r"^/api/admin/plans/([^/]+)$", path)
        if m:
            if not self._require_admin():
                return
            plan_id = m.group(1)
            plans = [p for p in get_subscription_plans() if p.get("id") != plan_id]
            db_set_setting("plans", plans)
            self._send_json(200, {"success": True, "plans": plans})
            return
        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), AuthHandler)
    print(f"ieWorkspace Auth listening on 127.0.0.1:{PORT} (db={DB_PATH})", flush=True)
    server.serve_forever()
