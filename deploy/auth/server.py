#!/usr/bin/env python3
"""ieWorkspace Auth & User Service (PostgreSQL via DocumentServer DB config, with SQLite fallback)."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import shutil
import sqlite3
import subprocess
import time
import urllib.request
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PORT = int(os.environ.get("IE_AUTH_PORT", "3001"))
DATA_DIR = os.environ.get("IE_AUTH_DATA_DIR", "/var/www/elixiroffice/Data")
DB_PATH = os.path.join(DATA_DIR, "ieworkspace-auth.db")
SECRET_FILE = os.path.join(DATA_DIR, ".ie-auth-secret")
LOGIN_HTML_PATH = os.environ.get("IE_LOGIN_HTML", "/var/www/elixiroffice/ieworkspace-auth/login.html")
LANDING_HTML_PATH = os.environ.get("IE_LANDING_HTML", "/var/www/elixiroffice/ieworkspace-auth/landing.html")
DS_LOCAL_JSON = os.environ.get("DS_LOCAL_JSON", "/etc/elixiroffice/documentserver/local.json")
PSQL_BIN = shutil.which("psql") or "/usr/bin/psql"
COOKIE_NAME = "ie_session"
SESSION_TTL = 60 * 60 * 24 * 30  # 30 days
PG_READY = False
TMP_FILES = {}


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
    # Prune stale temp entries (> 2 min)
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
        # Rewrite external host if needed so container fetches cleanly over loopback
        parsed = urlparse(file_url)
        if parsed.hostname not in ("127.0.0.1", "localhost"):
            file_url = f"http://127.0.0.1:8000{parsed.path}" + (f"?{parsed.query}" if parsed.query else "")
        with urllib.request.urlopen(file_url, timeout=45) as dl:
            return dl.read()
    finally:
        TMP_FILES.pop(tok, None)


def get_pg_config():
    """Resolve PostgreSQL connection settings from env vars or DocumentServer local.json."""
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
    """Run a parameterized psql query using psql -v variables (safe :'var' quoting)."""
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
                subscription_status TEXT NOT NULL DEFAULT 'free',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            ALTER TABLE ie_users ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'free';
            """
        )
        PG_READY = True
        return True
    except Exception as e:
        print(f"ieWorkspace Auth: PostgreSQL init waiting ({e})", flush=True)
        return False


def init_db():
    # Initialize PostgreSQL ie_users table (retrying briefly during container boot)
    for _ in range(5):
        if ensure_pg_schema():
            print("ieWorkspace Auth: connected to PostgreSQL table ie_users", flush=True)
            return
        time.sleep(1)
    # Local SQLite fallback if no PostgreSQL is available
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


def db_create_user(name: str, email: str, pw_hash: str):
    if ensure_pg_schema():
        try:
            out = pg_exec(
                "INSERT INTO ie_users (name, email, password_hash) VALUES (:'name', :'email', :'pwhash') "
                "RETURNING json_build_object('id', id, 'name', name, 'email', email, 'subscription', subscription_status);",
                {"name": name, "email": email, "pwhash": pw_hash},
            )
            return json.loads(out), None
        except RuntimeError as e:
            msg = str(e)
            if "duplicate key" in msg.lower() or "unique" in msg.lower():
                return None, "duplicate"
            raise
    conn = sqlite3.connect(DB_PATH, timeout=10)
    try:
        cur = conn.execute(
            "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (name, email, pw_hash, int(time.time())),
        )
        conn.commit()
        return {"id": cur.lastrowid, "name": name, "email": email, "subscription": "free"}, None
    except sqlite3.IntegrityError:
        return None, "duplicate"
    finally:
        conn.close()


def db_find_user_by_email(email: str):
    if ensure_pg_schema():
        out = pg_exec(
            "SELECT json_build_object('id', id, 'name', name, 'email', email, 'password_hash', password_hash, 'subscription', subscription_status) "
            "FROM ie_users WHERE email = :'email' LIMIT 1;",
            {"email": email},
        )
        if not out:
            return None
        return json.loads(out)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    try:
        row = conn.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?", (email,)
        ).fetchone()
        if not row:
            return None
        return {"id": row[0], "name": row[1], "email": row[2], "password_hash": row[3], "subscription": "free"}
    finally:
        conn.close()


def db_find_user_by_id(uid: int):
    if ensure_pg_schema():
        out = pg_exec(
            "SELECT json_build_object('id', id, 'name', name, 'email', email, 'subscription', subscription_status) "
            "FROM ie_users WHERE id = :uid LIMIT 1;",
            {"uid": str(int(uid))},
        )
        if not out:
            return None
        return json.loads(out)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    try:
        row = conn.execute("SELECT id, name, email FROM users WHERE id = ?", (int(uid),)).fetchone()
        if not row:
            return None
        return {"id": row[0], "name": row[1], "email": row[2], "subscription": "free"}
    finally:
        conn.close()


def db_update_user(uid: int, name: str, email: str, pw_hash: str = None):
    if ensure_pg_schema():
        try:
            if pw_hash:
                out = pg_exec(
                    "UPDATE ie_users SET name = :'name', email = :'email', password_hash = :'pwhash' "
                    "WHERE id = :uid "
                    "RETURNING json_build_object('id', id, 'name', name, 'email', email, 'subscription', subscription_status);",
                    {"uid": str(int(uid)), "name": name, "email": email, "pwhash": pw_hash},
                )
            else:
                out = pg_exec(
                    "UPDATE ie_users SET name = :'name', email = :'email' "
                    "WHERE id = :uid "
                    "RETURNING json_build_object('id', id, 'name', name, 'email', email, 'subscription', subscription_status);",
                    {"uid": str(int(uid)), "name": name, "email": email},
                )
            if not out:
                return None, "not_found"
            return json.loads(out), None
        except RuntimeError as e:
            msg = str(e)
            if "duplicate key" in msg.lower() or "unique" in msg.lower():
                return None, "duplicate"
            raise
    conn = sqlite3.connect(DB_PATH, timeout=10)
    try:
        if pw_hash:
            conn.execute(
                "UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?",
                (name, email, pw_hash, int(uid)),
            )
        else:
            conn.execute(
                "UPDATE users SET name = ?, email = ? WHERE id = ?",
                (name, email, int(uid)),
            )
        conn.commit()
        return {"id": int(uid), "name": name, "email": email, "subscription": "free"}, None
    except sqlite3.IntegrityError:
        return None, "duplicate"
    finally:
        conn.close()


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


def sign_token(user: dict) -> str:
    payload = {
        "uid": user["id"],
        "name": user["name"],
        "email": user["email"],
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
        return {"id": payload["uid"], "name": payload["name"], "email": payload["email"]}
    except Exception:
        return None


class AuthHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _cors_headers(self):
        origin = self.headers.get("Origin")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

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

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 65536:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def _current_user(self):
        # 1. Check Authorization: Bearer <token> (used by Desktop apps)
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            u = verify_token(auth[7:].strip())
            if u:
                return u
        # 2. Check HttpOnly cookie (used by Web & Android)
        cookie_hdr = self.headers.get("Cookie", "")
        if cookie_hdr:
            c = SimpleCookie()
            try:
                c.load(cookie_hdr)
                if COOKIE_NAME in c:
                    return verify_token(c[COOKIE_NAME].value)
            except Exception:
                pass
        return None

    def _make_cookie(self, token: str, clear: bool = False) -> str:
        proto = (self.headers.get("X-Forwarded-Proto") or "").lower()
        secure = "; Secure" if proto == "https" else ""
        if clear:
            return f"{COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0{secure}"
        return f"{COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL}{secure}"

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors_headers()
        self.end_headers()

    def do_HEAD(self):
        path = urlparse(self.path).path
        if path == "/welcome":
            ua = self.headers.get("User-Agent", "")
            if "; wv)" in ua.lower():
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
            self.send_response(204 if self._current_user() else 401)
            self.end_headers()
            return
        self.send_response(404)
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/welcome":
            # Web-only landing page: Android WebView ("; wv)") always goes straight to /login
            ua = self.headers.get("User-Agent", "")
            if "; wv)" in ua.lower():
                self.send_response(302)
                self.send_header("Location", "/login")
                self.end_headers()
                return
            try:
                with open(LANDING_HTML_PATH, "rb") as f:
                    html = f.read()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(html)))
                self.end_headers()
                self.wfile.write(html)
            except Exception:
                self.send_response(302)
                self.send_header("Location", "/login")
                self.end_headers()
            return
        if path in ("/login", "/signup"):
            if self._current_user():
                self.send_response(302)
                self.send_header("Location", "/")
                self.end_headers()
                return
            try:
                with open(LOGIN_HTML_PATH, "rb") as f:
                    html = f.read()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(html)))
                self.end_headers()
                self.wfile.write(html)
            except Exception:
                self._send_json(500, {"error": "Login page missing"})
            return

        if path == "/api/auth/check":
            user = self._current_user()
            if user:
                self.send_response(204)
                self.send_header("X-IE-User-Name", user["name"])
                self.send_header("X-IE-User-Email", user["email"])
                self.end_headers()
            else:
                self.send_response(401)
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
            if user:
                try:
                    fresh = db_find_user_by_id(user["id"])
                    if fresh:
                        user = fresh
                except Exception:
                    pass
                self._send_json(200, {"authenticated": True, "user": user})
            else:
                self._send_json(401, {"authenticated": False})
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
                self._send_json(400, {"error": "Please enter your full name (at least 2 characters)."})
                return
            if "@" not in email or "." not in email.split("@")[-1] or len(email) > 254:
                self._send_json(400, {"error": "Please enter a valid email address."})
                return
            if len(password) < 6:
                self._send_json(400, {"error": "Password must be at least 6 characters."})
                return

            pw_hash = hash_password(password)
            try:
                user, err_code = db_create_user(name, email, pw_hash)
            except Exception as e:
                self._send_json(500, {"error": f"Database error: {e}"})
                return
            if err_code == "duplicate":
                self._send_json(409, {"error": "An account with this email already exists. Please sign in."})
                return

            token = sign_token(user)
            self._send_json(201, {"ok": True, "user": user, "token": token}, set_cookie=self._make_cookie(token))
            return

        if path == "/api/auth/login":
            body = self._read_json()
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            if not email or not password:
                self._send_json(400, {"error": "Email and password are required."})
                return

            try:
                row = db_find_user_by_email(email)
            except Exception as e:
                self._send_json(500, {"error": f"Database error: {e}"})
                return

            if not row or not verify_password(password, row["password_hash"]):
                self._send_json(401, {"error": "Invalid email or password."})
                return

            user = {"id": row["id"], "name": row["name"], "email": row["email"], "subscription": row.get("subscription", "free")}
            token = sign_token(user)
            self._send_json(200, {"ok": True, "user": user, "token": token}, set_cookie=self._make_cookie(token))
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
            self._send_json(200, {"ok": True}, set_cookie=self._make_cookie("", clear=True))
            return

        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), AuthHandler)
    print(f"ieWorkspace Auth listening on 127.0.0.1:{PORT} (db={DB_PATH})", flush=True)
    server.serve_forever()
