/* ieWorkspace AI —
   1. File -> AI Settings (multi-provider + multi-model + OpenRouter OAuth PKCE) across Word, Excel, Presentation & PDF
   2. Complete UI rebrand observer (Ask Elixir / Search or ask Elixir / Elixir tab / Type / for commands -> ieWorkspace AI)
   3. Round, movable Business-Logo AI bubble + movable floating chat window
   4. Smart Document-Aware Direct Editing (reads highlighted text OR full document text, performs in-place SearchAndReplace, cell edits, or inserts) */
(function () {
  'use strict';

  var STORAGE_KEY = 'ieworkspace-ai-config-v1';
  var ELIXIR_KEY = 'elixir-ai-settings';
  var PKCE_VERIFIER_KEY = 'ieworkspace-or-pkce-verifier';
  var POS_KEY = 'ieworkspace-ai-pos-v1';
  var JOURNAL_KEY = 'ieworkspace-ai-journal-v1';
  var lastModalIntent = 'settings'; // 'settings' or 'journal'

  function loadJournal() {
    var combined = [];
    try {
      var ieList = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]');
      if (Array.isArray(ieList)) combined = combined.concat(ieList);
    } catch (e) {}
    try {
      // Also include any entries from Word's native Elixir AI journal so nothing is lost
      var nativeRaw = localStorage.getItem('elixir-ai-journal');
      if (nativeRaw) {
        var nList = JSON.parse(nativeRaw);
        if (Array.isArray(nList)) {
          nList.forEach(function (item) {
            combined.push({
              when: item.time || item.when || (item.ts ? new Date(item.ts).toLocaleString() : ''),
              editor: item.editor || 'Word AI',
              model: item.model || '',
              instruction: item.instruction || item.prompt || '',
              result: item.result || item.status || ''
            });
          });
        }
      }
    } catch (e) {}
    return combined;
  }
  function appendJournal(entry) {
    try {
      var list = [];
      try { list = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'); } catch (e) {}
      if (!Array.isArray(list)) list = [];
      list.unshift(entry);
      localStorage.setItem(JOURNAL_KEY, JSON.stringify(list.slice(0, 100)));
    } catch (e) {}
  }
  function clearJournal() {
    try {
      localStorage.removeItem(JOURNAL_KEY);
      localStorage.removeItem('elixir-ai-journal');
    } catch (e) {}
  }

  var PROVIDERS = [
    {
      id: 'openrouter',
      name: 'OpenRouter (Sign in with OpenRouter — OpenAI, Gemini, Claude, DeepSeek…)',
      baseUrl: 'https://openrouter.ai/api/v1',
      keyPlaceholder: 'sk-or-v1-… (or click Sign in with OpenRouter)',
      oauth: 'openrouter',
      models: [
        'openai/gpt-6.3-astra',
        'openai/gpt-6.2-sol',
        'openai/gpt-6.1-terra',
        'openai/gpt-6-luna',
        'openai/gpt-5.2',
        'openai/gpt-5',
        'openai/gpt-4.1',
        'google/gemini-4-carbon',
        'google/gemini-4-neon',
        'google/gemini-4-hydrogen',
        'google/gemini-3.8-flash',
        'google/gemini-2.5-pro',
        'anthropic/claude-opus-5-5',
        'anthropic/claude-sonnet-5-5',
        'anthropic/claude-haiku-5-5',
        'deepseek/deepseek-v4-pro',
        'deepseek/deepseek-flash',
        'x-ai/grok-4-7',
        'mistralai/mistral-large-2610'
      ]
    },
    {
      id: 'openai',
      name: 'OpenAI (ChatGPT API)',
      baseUrl: 'https://api.openai.com/v1',
      keyPlaceholder: 'sk-…',
      models: [
        'gpt-6.3-astra',
        'gpt-6.2-sol',
        'gpt-6.1-terra',
        'gpt-6-luna',
        'gpt-5.5-pro',
        'gpt-5.5',
        'gpt-5.2',
        'gpt-5',
        'gpt-4.1',
        'gpt-4.1-mini',
        'gpt-4.1-nano',
        'gpt-4o',
        'o4-mini'
      ]
    },
    {
      id: 'gemini',
      name: 'Google Gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      keyPlaceholder: 'AIza…',
      models: [
        'gemini-4-carbon',
        'gemini-4-neon',
        'gemini-4-hydrogen',
        'gemini-3.8-flash',
        'gemini-3.6-flash',
        'gemini-3.5-flash-lite',
        'gemini-3.1-pro-preview',
        'gemini-2.5-pro',
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite'
      ]
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com/v1',
      keyPlaceholder: 'sk-…',
      models: ['deepseek-v4-pro', 'deepseek-flash', 'deepseek-chat', 'deepseek-reasoner']
    },
    {
      id: 'groq',
      name: 'Groq (Fast Inference)',
      baseUrl: 'https://api.groq.com/openai/v1',
      keyPlaceholder: 'gsk_…',
      models: [
        'qwen/qwen3.8-27b',
        'meta-llama/llama-4-maverick-17b-128e-instruct',
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'llama-3.3-70b-versatile',
        'llama-3.1-8b-instant'
      ]
    },
    {
      id: 'mistral',
      name: 'Mistral AI',
      baseUrl: 'https://api.mistral.ai/v1',
      keyPlaceholder: 'Mistral API key',
      models: [
        'mistral-large-2610',
        'mistral-small-2603',
        'ministral-3-14b',
        'mistral-large-latest',
        'mistral-medium-latest',
        'mistral-small-latest',
        'codestral-latest'
      ]
    },
    {
      id: 'xai',
      name: 'xAI (Grok)',
      baseUrl: 'https://api.x.ai/v1',
      keyPlaceholder: 'xai-…',
      models: ['grok-4-7', 'grok-4.3', 'grok-4.20', 'grok-3', 'grok-3-mini']
    },
    {
      id: 'anthropic',
      name: 'Anthropic Claude (via OpenAI-compatible proxy)',
      baseUrl: 'https://api.anthropic.com/v1',
      keyPlaceholder: 'sk-ant-…',
      models: [
        'claude-opus-5-5',
        'claude-sonnet-5-5',
        'claude-haiku-5-5',
        'claude-fable-5-2',
        'claude-sonnet-4-20250514'
      ]
    },
    {
      id: 'ollama',
      name: 'Ollama (Local / Offline)',
      baseUrl: 'http://localhost:11434/v1',
      keyPlaceholder: 'ollama (optional for local)',
      noKeyRequired: true,
      models: ['llama4', 'qwen3', 'gemma3', 'deepseek-r1', 'mistral', 'llama3.2']
    },
    {
      id: 'custom',
      name: 'Custom OpenAI-compatible service',
      baseUrl: 'https://api.openai.com/v1',
      keyPlaceholder: 'API key',
      models: ['gpt-6.2-sol']
    }
  ];

  function getProvider(id) {
    for (var i = 0; i < PROVIDERS.length; i++) {
      if (PROVIDERS[i].id === id) return PROVIDERS[i];
    }
    return PROVIDERS[1];
  }

  function loadConfig() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { provider: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', apiKey: '' };
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      // Keep legacy Word-only ElixirAI disabled so Word, Excel, Presentation, and PDF stay 100% uniform
      localStorage.removeItem(ELIXIR_KEY);
    } catch (e) {}
  }

  function clearConfig() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ELIXIR_KEY);
    } catch (e) {}
  }

  function disableLegacyWordAI(frameWin) {
    try { localStorage.removeItem(ELIXIR_KEY); } catch (e) {}
    try {
      if (frameWin && frameWin.localStorage) frameWin.localStorage.removeItem(ELIXIR_KEY);
      if (frameWin && frameWin.Common && frameWin.Common.NotificationCenter) {
        frameWin.Common.NotificationCenter.trigger('elixir:ai-state', false);
      }
      var app = frameWin && (frameWin.DE || frameWin.SSE || frameWin.PE);
      var ctrl = app && app.getController && app.getController('Common.Controllers.ElixirAI');
      if (ctrl && ctrl.refreshState) ctrl.refreshState();
    } catch (e) {}
  }

  /* ---- OpenRouter PKCE OAuth ---- */
  function base64Url(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function startOpenRouterOAuth() {
    var rand = new Uint8Array(32);
    crypto.getRandomValues(rand);
    var verifier = base64Url(rand);
    sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
    var hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    var challenge = base64Url(new Uint8Array(hash));
    var callback = window.location.href.split('#')[0];
    window.location.href = 'https://openrouter.ai/auth?callback_url=' + encodeURIComponent(callback) +
      '&code_challenge=' + encodeURIComponent(challenge) + '&code_challenge_method=S256';
  }

  async function handleOpenRouterCallback() {
    try {
      var params = new URLSearchParams(window.location.search);
      var code = params.get('code');
      var verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
      if (!code || !verifier) return;
      sessionStorage.removeItem(PKCE_VERIFIER_KEY);
      var res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, code_verifier: verifier, code_challenge_method: 'S256' })
      });
      var data = await res.json();
      if (res.ok && data && data.key) {
        var cur = loadConfig();
        saveConfig({
          provider: 'openrouter',
          baseUrl: 'https://openrouter.ai/api/v1',
          model: cur.provider === 'openrouter' && cur.model ? cur.model : 'openai/gpt-4.1-mini',
          apiKey: data.key
        });
      }
      params.delete('code');
      var clean = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
      window.history.replaceState({}, '', clean);
    } catch (e) {}
  }

  /* ---- Runtime UI Rebrand Observer (removes every visible "Elixir" / "Ask Elixir" string in editor iframe) ---- */
  function rebrandString(str) {
    if (!str || !/elixir/i.test(str)) return str;
    return str
      .replace(/ElixirOffice/gi, 'ieWorkspace')
      .replace(/Elixir AI/gi, 'ieWorkspace AI')
      .replace(/Ask Elixir/g, 'Ask ieWorkspace AI')
      .replace(/ask Elixir/g, 'ask ieWorkspace AI')
      .replace(/\bElixir\b/g, 'ieWorkspace AI');
  }

  function rebrandSubtree(root) {
    if (!root) return;
    try {
      if (root.nodeType === 3) {
        var nv = rebrandString(root.nodeValue);
        if (nv !== root.nodeValue) root.nodeValue = nv;
        return;
      }
      if (root.nodeType !== 1 && root.nodeType !== 9) return;
      var doc = root.nodeType === 9 ? root : root.ownerDocument;
      var walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
      var node;
      while ((node = walker.nextNode())) {
        if (node.parentNode && /^(SCRIPT|STYLE)$/i.test(node.parentNode.nodeName)) continue;
        var v = rebrandString(node.nodeValue);
        if (v !== node.nodeValue) node.nodeValue = v;
      }
      var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
          var av = el.getAttribute(attr);
          if (av && /elixir/i.test(av)) {
            var rv = rebrandString(av);
            if (rv !== av) el.setAttribute(attr, rv);
          }
        });
      }
    } catch (e) {}
  }

  function buildJournalView(doc) {
    var wrap = doc.createElement('div');
    wrap.id = 'ie-modal-journal';
    wrap.style.cssText = 'padding:4px 0 12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;';
    wrap.innerHTML =
      '<h1 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#1d1d1f;">AI journal</h1>' +
      '<p style="margin:0 0 12px;font-size:13px;color:#555;">Stored locally in this browser. History of your ieWorkspace AI requests across Word, Excel, Presentation, and PDF.</p>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px;">' +
        '<button type="button" id="ie-j-export" style="height:32px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:12.5px;cursor:pointer;">Export JSON</button>' +
        '<button type="button" id="ie-j-clear" style="height:32px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:12.5px;cursor:pointer;">Clear journal</button>' +
      '</div>' +
      '<div style="max-height:320px;overflow:auto;border:1px solid #e5e7eb;border-radius:8px;">' +
        '<table style="width:100%;border-collapse:collapse;font-size:12px;">' +
          '<thead><tr style="background:#f8fafc;text-align:left;border-bottom:1px solid #e5e7eb;">' +
            '<th style="padding:8px;">When</th><th style="padding:8px;">Editor</th><th style="padding:8px;">Model</th><th style="padding:8px;">Instruction</th><th style="padding:8px;">Result</th>' +
          '</tr></thead>' +
          '<tbody id="ie-j-body"></tbody>' +
        '</table>' +
      '</div>';

    function render() {
      var body = wrap.querySelector('#ie-j-body');
      var list = loadJournal();
      if (!list.length) {
        body.innerHTML = '<tr><td colspan="5" style="padding:14px;text-align:center;color:#666;">No AI requests recorded yet.</td></tr>';
        return;
      }
      body.innerHTML = '';
      list.forEach(function (r) {
        var tr = doc.createElement('tr');
        tr.style.borderBottom = '1px solid #f1f5f9';
        [r.when || '', r.editor || '', r.model || '', r.instruction || '', r.result || ''].forEach(function (val) {
          var td = doc.createElement('td');
          td.style.padding = '7px 8px';
          td.textContent = String(val).slice(0, 120);
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
    }

    wrap.querySelector('#ie-j-export').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(loadJournal(), null, 2)], { type: 'application/json' });
      var a = doc.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ieworkspace-ai-journal.json';
      a.click();
    });
    wrap.querySelector('#ie-j-clear').addEventListener('click', function () {
      clearJournal();
      render();
    });
    render();
    wrap._refresh = render;
    return wrap;
  }

  function openStandaloneModal(doc, frameWin, mode) {
    var existing = doc.getElementById('ie-standalone-modal-bg');
    if (existing) existing.remove();
    var bg = doc.createElement('div');
    bg.id = 'ie-standalone-modal-bg';
    bg.style.cssText = 'position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.38);display:flex;align-items:center;justify-content:center;padding:16px;';
    var card = doc.createElement('div');
    card.style.cssText = 'width:620px;max-width:95vw;max-height:88vh;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.28);padding:20px 24px;display:flex;flex-direction:column;';
    card.appendChild(mode === 'journal' ? buildJournalView(doc) : buildBackstageSettingsPanel(doc, frameWin, true));
    var foot = doc.createElement('div');
    foot.style.cssText = 'display:flex;justify-content:flex-end;margin-top:12px;';
    var closeBtn = doc.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.style.cssText = 'height:34px;padding:0 16px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#1d1d1f;font-size:13px;cursor:pointer;';
    closeBtn.addEventListener('click', function () { bg.remove(); });
    foot.appendChild(closeBtn);
    card.appendChild(foot);
    bg.appendChild(card);
    bg.addEventListener('click', function (e) { if (e.target === bg) bg.remove(); });
    doc.body.appendChild(bg);
  }

  function upgradeNativeAiSettingsModal(doc, frameWin) {
    try {
      var selects = doc.querySelectorAll('select');
      for (var i = 0; i < selects.length; i++) {
        var sel = selects[i];
        if (sel.id === 'ie-bs-provider' || sel.id === 'ie-bs-model') continue;
        var cur = sel.parentElement;
        var host = null;
        for (var depth = 0; depth < 8 && cur && cur !== doc.body; depth++) {
          var txt = cur.textContent || '';
          if (txt.indexOf('Service URL') !== -1 && txt.indexOf('API key') !== -1) {
            host = cur;
            if (txt.indexOf('AI settings') !== -1 || txt.indexOf('AI journal') !== -1) break;
          }
          cur = cur.parentElement;
        }
        if (!host || host.getAttribute('data-ie-modal-upgraded') === '1') continue;
        host.setAttribute('data-ie-modal-upgraded', '1');

        var children = Array.prototype.slice.call(host.children);
        var closeNode = null;
        var inJournal = false;
        for (var c = 0; c < children.length; c++) {
          var ch = children[c];
          var ctxt = ch.textContent || '';
          if (/^\s*Close\s*$/i.test(ctxt) || ch.querySelector && ch.querySelector('button') && /^\s*Close\s*$/i.test(ch.textContent)) {
            closeNode = ch;
            continue;
          }
          if (ctxt.indexOf('AI journal') !== -1) inJournal = true;
          if (lastModalIntent === 'journal') {
            // Show ONLY the native journal section, hide the settings section
            if (!inJournal) ch.style.display = 'none';
          } else {
            // Show ONLY our upgraded settings panel, hide both old settings and journal clutter
            ch.style.display = 'none';
          }
        }

        if (lastModalIntent !== 'journal') {
          var panel = buildBackstageSettingsPanel(doc, frameWin, true);
          if (closeNode) host.insertBefore(panel, closeNode);
          else host.insertBefore(panel, host.firstChild);
        }
      }
    } catch (e) {}
  }

  function attachRibbonTab(frameWin) {
    try {
      var doc = frameWin && frameWin.document;
      if (!doc || !doc.body) return;

      // 1. Hook ribbon buttons across ALL editors (including Word!):
      //    - "AI settings" ALWAYS opens ONLY the Settings modal
      //    - "AI journal"  ALWAYS opens ONLY the Journal modal
      //    - "Ask ieWorkspace AI" toggles the Ask bar closed on repeat click
      if (!doc.body.getAttribute('data-ie-ribbon-clicks')) {
        doc.body.setAttribute('data-ie-ribbon-clicks', '1');
        doc.body.addEventListener('click', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest('button, .btn, [role="button"], li, a') : null;
          if (!btn || btn.getAttribute('data-ie-custom-tab-btn')) return;
          if (btn.closest('#ie-standalone-modal-bg, #ie-backstage-ai')) return;
          var label = (btn.textContent || btn.getAttribute('title') || btn.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
          if (/^AI\s+journal$/i.test(label)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            openStandaloneModal(doc, frameWin, 'journal');
            return;
          }
          if (/^AI\s+settings$/i.test(label)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            openStandaloneModal(doc, frameWin, 'settings');
            return;
          }
          if (/^Ask\s+ieWorkspace\s+AI$/i.test(label)) {
            var bars = doc.querySelectorAll('.elx-ai-bar, [class*="elixir-ai"], [class*="elx-ai"]');
            for (var i = 0; i < bars.length; i++) {
              var b = bars[i];
              if (b.querySelector && b.querySelector('input, textarea') && b.offsetParent !== null && !b.closest('[role="dialog"]')) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                b.style.display = 'none';
                var esc = new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true });
                doc.dispatchEvent(esc);
                return;
              }
            }
          }
        }, true);
      }

      // 2. Unified native-looking "ieWorkspace AI" ribbon tab across ALL 4 editors (Word, Excel, Presentation, AND PDF)!
      var toolbarEl = doc.querySelector('#toolbar, .toolbar, .box-tabs');
      if (!toolbarEl) return;

      // Always keep Word's legacy built-in Elixir / ieWorkspace AI tab hidden (even if Word unhides it after API key load!)
      function hideLegacyAiTabs(host) {
        if (!host) return;
        var kids = host.children;
        for (var s = 0; s < kids.length; s++) {
          var sib = kids[s];
          if (sib.id === 'ie-ribbon-tab-ai') continue;
          var stxt = (sib.textContent || '').replace(/\s+/g, ' ').trim();
          if (/^(Elixir|ieWorkspace AI)$/i.test(stxt)) {
            sib.style.setProperty('display', 'none', 'important');
            sib.setAttribute('data-ie-hidden-legacy-tab', '1');
          }
        }
      }

      var existingOurTab = doc.getElementById('ie-ribbon-tab-ai');
      if (existingOurTab) {
        hideLegacyAiTabs(existingOurTab.parentElement);
        return;
      }

      // Find the ribbon tab strip universally across Word, Excel, Presentation, and PDF by locating the Home/View tab
      var refTabItem = null;
      var candidates = toolbarEl.querySelectorAll('li, a, button');
      for (var c = 0; c < candidates.length; c++) {
        var el = candidates[c];
        var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt === 'View' || txt === 'Home') {
          var parentLi = el.tagName === 'LI' ? el : el.closest('li');
          if (parentLi && parentLi.parentElement) {
            refTabItem = parentLi;
            if (txt === 'View') break; // prefer View as our reference clone
          }
        }
      }
      if (!refTabItem || !refTabItem.parentElement) return;

      var tabHost = refTabItem.parentElement;
      hideLegacyAiTabs(tabHost);

      // Clone the exact sibling tab (e.g. View) so font, spacing, and SINGLE active underline match 100% natively!
      var li = refTabItem.cloneNode(true);
      li.id = 'ie-ribbon-tab-ai';
      li.classList.remove('active');
      li.removeAttribute('data-tab');
      li.style.display = '';
      var innerLink = li.querySelector('a, button, span');
      if (innerLink) {
        innerLink.removeAttribute('id');
        innerLink.removeAttribute('data-tab');
        innerLink.removeAttribute('href');
        innerLink.classList.remove('active');
        innerLink.textContent = 'ieWorkspace AI';
      } else {
        li.textContent = 'ieWorkspace AI';
      }
      tabHost.appendChild(li);

      // Mount INSIDE the ribbon's own panel container (never below the ribbon)
      var panelHost =
        toolbarEl.querySelector('.box-panels, .toolbar-panels, .panels') ||
        (toolbarEl.querySelector('section.panel') && toolbarEl.querySelector('section.panel').parentElement) ||
        toolbarEl;

      var strip = doc.createElement('div');
      strip.id = 'ie-ribbon-ai-strip';
      strip.style.cssText = 'display:none;position:absolute;inset:0;z-index:500;background:#ffffff;padding:4px 16px;align-items:center;gap:12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-sizing:border-box;';
      strip.innerHTML =
        '<button type="button" data-ie-custom-tab-btn="ask" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:66px;padding:6px 14px;border:1px solid transparent;border-radius:6px;background:transparent;cursor:pointer;color:#1d1d1f;font-size:12px;line-height:1.2;">' +
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#444444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5L11.2 8.8L16.5 10.5L11.2 12.2L9.5 17.5L7.8 12.2L2.5 10.5L7.8 8.8L9.5 3.5Z"/><path d="M18 13.5L19 16.5L22 17.5L19 18.5L18 21.5L17 18.5L14 17.5L17 16.5L18 13.5Z"/></svg><span>Ask<br/>ieWorkspace AI</span>' +
        '</button>' +
        '<div style="width:1px;height:48px;background:#e5e7eb;"></div>' +
        '<button type="button" data-ie-custom-tab-btn="settings" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:66px;padding:6px 14px;border:1px solid transparent;border-radius:6px;background:transparent;cursor:pointer;color:#1d1d1f;font-size:12px;line-height:1.2;">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#444444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>AI<br/>settings</span>' +
        '</button>' +
        '<button type="button" data-ie-custom-tab-btn="journal" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:66px;padding:6px 14px;border:1px solid transparent;border-radius:6px;background:transparent;cursor:pointer;color:#1d1d1f;font-size:12px;line-height:1.2;">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#444444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg><span>AI<br/>journal</span>' +
        '</button>';

      if (panelHost) {
        if (getComputedStyle(panelHost).position === 'static') panelHost.style.position = 'relative';
        if (panelHost === toolbarEl) {
          var tabRect = tabHost.getBoundingClientRect();
          var hostRect = panelHost.getBoundingClientRect();
          var topOffset = Math.max(28, Math.round(tabRect.bottom - hostRect.top));
          strip.style.top = topOffset + 'px';
        }
        panelHost.appendChild(strip);
      }

      var prevActiveTab = null;

      function deactivateAiTab() {
        strip.style.display = 'none';
        li.classList.remove('active');
        if (innerLink) innerLink.classList.remove('active');
        if (prevActiveTab) {
          prevActiveTab.classList.add('active');
          var prevA = prevActiveTab.querySelector('a, button');
          if (prevA) prevA.classList.add('active');
          prevActiveTab = null;
        }
      }

      function activateAiTab() {
        var activeTabs = tabHost.querySelectorAll('.active');
        prevActiveTab = null;
        for (var k = 0; k < activeTabs.length; k++) {
          var at = activeTabs[k];
          if (at !== li && !li.contains(at)) {
            if (at.tagName === 'LI') prevActiveTab = at;
            at.classList.remove('active');
          }
        }
        li.classList.add('active');
        if (innerLink) innerLink.classList.add('active');
        strip.style.display = 'flex';
      }

      li.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (strip.style.display === 'none') activateAiTab();
        else deactivateAiTab();
      });

      tabHost.addEventListener('click', function (e) {
        if (!e.target.closest('#ie-ribbon-tab-ai')) {
          prevActiveTab = null;
          deactivateAiTab();
        }
      }, true);

      strip.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-ie-custom-tab-btn]') : null;
        if (!b) return;
        var act = b.getAttribute('data-ie-custom-tab-btn');
        if (act === 'ask') {
          if (typeof window._ieToggleAIWin === 'function') window._ieToggleAIWin();
        } else if (act === 'settings') {
          openStandaloneModal(doc, frameWin, 'settings');
        } else if (act === 'journal') {
          openStandaloneModal(doc, frameWin, 'journal');
        }
      });
    } catch (e) {}
  }

  /* ---- Context Menu "Ask ieWorkspace AI" + Quick Popover (Word, Excel, Presentation, PDF) + Click-outside-to-close ---- */
  function closeQuickPopovers(doc) {
    try {
      var custom = doc && doc.getElementById('ie-ctx-ai-popover');
      if (custom) custom.remove();
      // Also close Word's native "Ask ieWorkspace AI about this..." popover if open
      if (doc) {
        var inputs = doc.querySelectorAll('input[placeholder*="about this"], input[placeholder*="Ask ieWorkspace AI"]');
        for (var i = 0; i < inputs.length; i++) {
          var pop = inputs[i].closest('.elx-ask-menu, .elx-ai-menu, [role="menu"], div');
          var cur = inputs[i].parentElement;
          for (var d = 0; d < 5 && cur && cur !== doc.body; d++) {
            var st = getComputedStyle(cur);
            if (st.position === 'fixed' || st.position === 'absolute') { pop = cur; break; }
            cur = cur.parentElement;
          }
          if (pop && pop.id !== 'ie-ctx-ai-popover' && !pop.closest('#ie-ai-win')) {
            pop.style.display = 'none';
            try { doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })); } catch (e) {}
          }
        }
      }
    } catch (e) {}
  }

  function openQuickAiPopover(doc, x, y) {
    closeQuickPopovers(doc);
    var kind = detectEditorType();
    var itemsByKind = {
      word: [
        { label: 'Rewrite', prompt: 'Rewrite this highlighted text to be clearer and more professional.' },
        { label: 'Shorten', prompt: 'Shorten this highlighted text while keeping the key points.' },
        { label: 'Fix spelling and grammar', prompt: 'Fix spelling and grammar in this highlighted text without changing its meaning.' },
        { label: 'Translate…', prefill: 'Translate to ' }
      ],
      cell: [
        { label: 'Write formula', prefill: 'Write an Excel formula to ' },
        { label: 'Explain formula', prompt: 'Explain what this selected Excel formula does.' },
        { label: 'Clean & format cell', prompt: 'Clean and format the selected cell text.' },
        { label: 'Translate…', prefill: 'Translate to ' }
      ],
      slide: [
        { label: 'Rewrite slide text', prompt: 'Rewrite this highlighted slide text into crisp, punchy bullets.' },
        { label: 'Shorten bullets', prompt: 'Shorten this slide text so it fits cleanly on one slide.' },
        { label: 'Fix spelling and grammar', prompt: 'Fix spelling and grammar in this slide text.' },
        { label: 'Translate…', prefill: 'Translate to ' }
      ],
      pdf: [
        { label: 'Rewrite', prompt: 'Rewrite this highlighted PDF text clearly and concisely.' },
        { label: 'Simplify text', prompt: 'Rewrite this highlighted PDF section in plain, simple English.' },
        { label: 'Fix spelling and grammar', prompt: 'Fix spelling and grammar in this highlighted PDF text.' },
        { label: 'Translate…', prefill: 'Translate to ' }
      ]
    };
    var items = itemsByKind[kind] || itemsByKind.word;

    var pop = doc.createElement('div');
    pop.id = 'ie-ctx-ai-popover';
    pop.style.cssText =
      'position:fixed;z-index:2147483550;width:280px;background:#ffffff;border:1px solid rgba(0,0,0,.14);' +
      'border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:8px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;';

    var maxL = Math.max(8, (doc.defaultView ? doc.defaultView.innerWidth : 900) - 296);
    var maxT = Math.max(8, (doc.defaultView ? doc.defaultView.innerHeight : 600) - 230);
    pop.style.left = Math.min(Math.max(8, x), maxL) + 'px';
    pop.style.top = Math.min(Math.max(8, y), maxT) + 'px';

    pop.innerHTML =
      '<div style="display:flex;align-items:center;gap:7px;border:1px solid #cbd5e1;border-radius:7px;padding:6px 9px;margin-bottom:6px;background:#fff;">' +
        '<span style="color:#6d4aff;font-size:15px;line-height:1;">&#10024;</span>' +
        '<input id="ie-ctx-ai-input" type="text" placeholder="Ask ieWorkspace AI about this…" style="border:none;outline:none;flex:1;font:13px/1.3 system-ui,sans-serif;color:#1d1d1f;background:transparent;" />' +
      '</div>' +
      '<div id="ie-ctx-ai-list" style="display:flex;flex-direction:column;"></div>';

    var list = pop.querySelector('#ie-ctx-ai-list');
    var input = pop.querySelector('#ie-ctx-ai-input');

    function runInstruction(txt) {
      var val = String(txt || '').trim();
      if (!val) return;
      pop.remove();
      if (typeof window._ieRunAIInstruction === 'function') {
        window._ieRunAIInstruction(val);
      }
    }

    items.forEach(function (it) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.textContent = it.label;
      btn.style.cssText = 'text-align:left;padding:8px 10px;border:none;border-radius:6px;background:transparent;color:#1d1d1f;font:400 13px/1.25 system-ui,sans-serif;cursor:pointer;';
      btn.addEventListener('mouseenter', function () { btn.style.background = '#f1f3f5'; });
      btn.addEventListener('mouseleave', function () { btn.style.background = 'transparent'; });
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (it.prefill) {
          input.value = it.prefill;
          input.focus();
        } else {
          runInstruction(it.prompt);
        }
      });
      list.appendChild(btn);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        runInstruction(input.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        pop.remove();
      }
    });

    doc.body.appendChild(pop);
    setTimeout(function () { input.focus(); }, 20);
  }

  function hideLegacyWordContextEntries(doc) {
    try {
      // Hide any legacy Word-only right-click "Ask ieWorkspace AI" / "Ask Elixir" item and mini-toolbar sparkle for 100% uniformity
      var items = doc.querySelectorAll('ul.dropdown-menu li, ul[role="menu"] li, #mini-toolbar button, #mini-toolbar .btn');
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        var t = (el.textContent || el.getAttribute('title') || el.getAttribute('aria-label') || '').trim();
        if (/^Ask\s+(ieWorkspace\s+AI|Elixir)$/i.test(t)) {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    } catch (e) {}
  }

  function attachRebrandObserver(frameWin) {
    if (!frameWin || !frameWin.document || !frameWin.document.body) return;
    var doc = frameWin.document;
    if (doc.body.getAttribute('data-ie-rebrand') === '1') return;
    doc.body.setAttribute('data-ie-rebrand', '1');
    disableLegacyWordAI(frameWin);
    rebrandSubtree(doc.body);
    upgradeNativeAiSettingsModal(doc, frameWin);
    attachRibbonTab(frameWin);
    hideLegacyWordContextEntries(doc);

    doc.addEventListener('contextmenu', function () {
      setTimeout(function () { hideLegacyWordContextEntries(doc); }, 30);
    }, true);

    // Click/tap anywhere on empty space outside quick AI popovers closes them immediately
    doc.addEventListener('pointerdown', function (e) {
      var target = e.target;
      if (target && target.closest && (target.closest('#ie-ctx-ai-popover') || target.closest('.elx-ask-menu'))) return;
      var inNativePop = false;
      var cur = target;
      for (var d = 0; d < 6 && cur && cur !== doc.body; d++) {
        if (cur.querySelector && cur.querySelector('input[placeholder*="about this"]')) { inNativePop = true; break; }
        cur = cur.parentElement;
      }
      if (!inNativePop) closeQuickPopovers(doc);
    }, true);

    var mo = new MutationObserver(function (muts) {
      var added = false;
      var styleChanged = false;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') {
          rebrandSubtree(m.target);
        } else if (m.type === 'attributes') {
          if (m.attributeName === 'style' || m.attributeName === 'class') styleChanged = true;
          else rebrandSubtree(m.target);
        } else if (m.addedNodes && m.addedNodes.length) {
          added = true;
          for (var j = 0; j < m.addedNodes.length; j++) rebrandSubtree(m.addedNodes[j]);
        }
      }
      if (added) {
        upgradeNativeAiSettingsModal(doc, frameWin);
        attachRibbonTab(frameWin);
      }
      if (added || styleChanged) hideLegacyWordContextEntries(doc);
    });
    mo.observe(doc.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'style', 'class']
    });
  }

  /* ---- Editor Detection & Smart Document Bridge ---- */
  function getEditorFrameWin() {
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++) {
      try {
        var w = frames[i].contentWindow;
        if (w && w.Asc && w.Asc.editor) return w;
      } catch (e) {}
    }
    return null;
  }

  function detectEditorType() {
    var href = (window.location.href || '').toLowerCase();
    var title = (document.title || '').toLowerCase();
    var icon = document.querySelector('link[rel="icon"]');
    var iconHref = icon ? (icon.getAttribute('href') || '').toLowerCase() : '';
    var combined = href + ' ' + title + ' ' + iconHref;

    // Check PDF first because PDF forms run inside window.DE as well as window.PDFE
    if (/(\.pdf\b|fileext=pdf|pdf\.ico)/.test(combined)) return 'pdf';

    var w = getEditorFrameWin();
    if (w) {
      if (w.PDFE) return 'pdf';
      if (w.SSE) return 'cell';
      if (w.PE) return 'slide';
      if (w.DE) return 'word';
    }
    if (/(\.xlsx|\.xls|\.ods|\.csv|cell\.ico|spreadsheet|workbook)/.test(combined)) return 'cell';
    if (/(\.pptx|\.ppt|\.odp|slide\.ico|presentation)/.test(combined)) return 'slide';
    if (/(\.docx|\.doc|\.odt|\.rtf|word\.ico|document)/.test(combined)) return 'word';
    return 'general';
  }

  function ensurePdfEditMode(w, ed) {
    return new Promise(function (resolve) {
      try {
        if (!w || !ed) return resolve();
        if (w.PDFE && w.Common && w.Common.NotificationCenter) {
          var app = w.PDFE;
          var isEdit = false;
          try {
            var mc = app.getController && app.getController('Main');
            if (mc && mc.mode && mc.mode.isPDFEdit) isEdit = true;
          } catch (e) {}
          if (isEdit) {
            return resolve();
          }
          var done = false;
          var t = setTimeout(function () { if (!done) { done = true; resolve(); } }, 1200);
          try {
            w.Common.NotificationCenter.trigger('pdf:mode-apply', 'edit', undefined, function () {
              try { if (typeof ed.asc_EditPage === 'function') ed.asc_EditPage(); } catch (e) {}
              if (!done) { done = true; clearTimeout(t); setTimeout(resolve, 180); }
            });
            return;
          } catch (e) {
            clearTimeout(t);
          }
        }
      } catch (e) {}
      resolve();
    });
  }

  function readDocumentSelection() {
    return new Promise(function (resolve) {
      var w = getEditorFrameWin();
      if (!w || !w.Asc || !w.Asc.editor) return resolve('');
      var ed = w.Asc.editor;
      try {
        if (w.SSE && typeof ed.callCommand === 'function') {
          var done = false;
          var t = setTimeout(function () { if (!done) { done = true; resolve(''); } }, 1200);
          ed.callCommand(
            '(function(){var s=Api.GetActiveSheet().GetSelection();if(!s)return "";var v=s.GetValue2();return typeof v==="string"?v:JSON.stringify(v);})()',
            true,
            function (val) {
              if (!done) { done = true; clearTimeout(t); resolve(val ? String(val).trim() : ''); }
            }
          );
          return;
        }
        if (typeof ed.asc_GetSelectedText === 'function') {
          var sel = ed.asc_GetSelectedText();
          if (sel && String(sel).trim()) return resolve(String(sel).trim());
        }
      } catch (e) {}
      resolve('');
    });
  }

  function readSlideOrPdfDirect(ed) {
    try {
      var ld = ed && ed.WordControl && ed.WordControl.m_oLogicDocument;
      if (!ld) return '';
      var slides = [];
      if (Array.isArray(ld.Slides)) slides = ld.Slides;
      else if (Array.isArray(ld.arrSlides)) slides = ld.arrSlides;
      else if (typeof ld.GetCurrentSlide === 'function') {
        var cur = ld.GetCurrentSlide();
        if (cur) slides = [cur];
      }
      var out = [];
      var maxSlides = Math.min(slides.length, 25);
      for (var si = 0; si < maxSlides; si++) {
        var sl = slides[si];
        if (!sl) continue;
        var objs = sl.arrObjectSpTrees || sl.arrObjects || sl.Objects || [];
        var lines = [];
        for (var oi = 0; oi < objs.length; oi++) {
          var obj = objs[oi];
          var content = obj && (obj.Content || obj.docContent || (typeof obj.GetDocContent === 'function' && obj.GetDocContent()));
          if (!content) continue;
          var paras = content.Content || content.arrParagraphs || [];
          for (var pi = 0; pi < paras.length; pi++) {
            var pa = paras[pi];
            if (pa && typeof pa.GetText === 'function') {
              var t = pa.GetText();
              if (t && String(t).trim()) lines.push(String(t).trim());
            } else if (pa && Array.isArray(pa.Content)) {
              var buf = '';
              for (var ri = 0; ri < pa.Content.length; ri++) {
                var run = pa.Content[ri];
                if (run && typeof run.GetText === 'function') buf += run.GetText();
                else if (run && typeof run.Text === 'string') buf += run.Text;
              }
              if (buf.trim()) lines.push(buf.trim());
            }
          }
        }
        if (lines.length) out.push('[Page/Slide ' + (si + 1) + ']\n' + lines.join('\n'));
      }
      return out.join('\n\n').slice(0, 6500);
    } catch (e) {
      return '';
    }
  }

  function readDocumentContext(kind) {
    return new Promise(function (resolve) {
      var w = getEditorFrameWin();
      if (!w || !w.Asc || !w.Asc.editor) return resolve('');
      var ed = w.Asc.editor;
      if (kind === 'pdf' || kind === 'slide') {
        var directText = readSlideOrPdfDirect(ed);
        if (directText) return resolve(directText);
      }
      if (typeof ed.callCommand !== 'function') return resolve('');
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(''); } }, 2200);
      var script = '';
      if (kind === 'word') {
        script = '(function(){try{var d=Api.GetDocument();var n=Math.min(d.GetElementsCount(),120);var out=[];for(var i=0;i<n;i++){var el=d.GetElement(i);if(el&&el.GetText){var tx=el.GetText();if(tx&&tx.trim())out.push(tx);}else if(el&&el.GetRowsCount){for(var r=0;r<el.GetRowsCount();r++){var row=el.GetRow(r);var cells=[];for(var c=0;c<row.GetCellsCount();c++){var tc=row.GetCell(c).GetContent();if(tc&&tc.GetText)cells.push(tc.GetText().trim());}if(cells.length)out.push(cells.join(" | "));}}}return out.join("\\n").slice(0,6500);}catch(e){return "";}})()';
      } else if (kind === 'cell') {
        script = '(function(){try{var sh=Api.GetActiveSheet();var r=sh.GetUsedRange();if(!r)return "Sheet: "+sh.GetName()+" (empty)";return "Sheet: "+sh.GetName()+"\\nAddress: "+r.GetAddress()+"\\nValues: "+JSON.stringify(r.GetValue2()).slice(0,5500);}catch(e){return "";}})()';
      } else if (kind === 'slide' || kind === 'pdf') {
        script = '(function(){try{var out=[];if(typeof Api.GetPresentation==="function"){var p=Api.GetPresentation();if(p){var cnt=Math.min(p.GetSlidesCount?p.GetSlidesCount():1,25);for(var si=0;si<cnt;si++){var s=p.GetSlideByIndex?p.GetSlideByIndex(si):p.GetCurrentSlide();if(!s)continue;var sh=s.GetAllShapes?s.GetAllShapes():[];var pageLines=[];for(var i=0;i<sh.length;i++){var dc=sh[i].GetDocContent&&sh[i].GetDocContent();if(dc){for(var j=0;j<dc.GetElementsCount();j++){var el=dc.GetElement(j);if(el&&el.GetText){var tx=el.GetText();if(tx&&tx.trim())pageLines.push(tx);}}}}if(pageLines.length)out.push("[Page/Slide "+(si+1)+"]\\n"+pageLines.join("\\n"));}}}if(!out.length&&typeof Api.GetDocument==="function"){var d=Api.GetDocument();if(d){var n=Math.min(d.GetElementsCount(),120);for(var k=0;k<n;k++){var el2=d.GetElement(k);if(el2&&el2.GetText){var tx2=el2.GetText();if(tx2&&tx2.trim())out.push(tx2);}}}}return out.join("\\n\\n").slice(0,6500);}catch(e){return "";}})()';
      } else {
        clearTimeout(t);
        return resolve('');
      }
      try {
        ed.callCommand(script, true, function (val) {
          if (!done) { done = true; clearTimeout(t); resolve(val ? String(val).trim() : ''); }
        });
      } catch (e) {
        if (!done) { done = true; clearTimeout(t); resolve(''); }
      }
    });
  }

  function captureDocumentVisual() {
    try {
      var w = getEditorFrameWin();
      if (!w || !w.document) return '';
      var canvases = w.document.querySelectorAll('canvas');
      var best = null;
      var bestArea = 0;
      for (var i = 0; i < canvases.length; i++) {
        var cv = canvases[i];
        var rect = cv.getBoundingClientRect();
        var area = rect.width * rect.height;
        if (cv.width > 120 && cv.height > 120 && area > bestArea && rect.width > 0 && rect.height > 0) {
          best = cv;
          bestArea = area;
        }
      }
      if (!best) return '';
      var maxW = 1024;
      var scale = best.width > maxW ? (maxW / best.width) : 1;
      var off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(best.width * scale));
      off.height = Math.max(1, Math.round(best.height * scale));
      var ctx = off.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, off.width, off.height);
      ctx.drawImage(best, 0, 0, off.width, off.height);
      return off.toDataURL('image/jpeg', 0.8);
    } catch (e) {
      return '';
    }
  }

  function makeSearchSettings(w, needle) {
    var CSearch = (w && w.AscCommon && w.AscCommon.CSearchSettings) || (w && w.Asc && w.Asc.CSearchSettings);
    if (typeof CSearch === 'function') {
      var inst = new CSearch();
      if (typeof inst.put_Text === 'function') inst.put_Text(needle);
      else if (typeof inst.SetText === 'function') inst.SetText(needle);
      if (typeof inst.put_MatchCase === 'function') inst.put_MatchCase(false);
      else if (typeof inst.SetMatchCase === 'function') inst.SetMatchCase(false);
      if (typeof inst.put_WholeWords === 'function') inst.put_WholeWords(false);
      else if (typeof inst.SetWholeWords === 'function') inst.SetWholeWords(false);
      return inst;
    }
    return {
      Text: needle,
      MatchCase: false,
      Word: false,
      WholeWords: false,
      GetText: function () { return this.Text; },
      SetText: function (v) { this.Text = v; },
      get_Text: function () { return this.Text; },
      put_Text: function (v) { this.Text = v; },
      IsMatchCase: function () { return this.MatchCase; },
      SetMatchCase: function (v) { this.MatchCase = !!v; },
      get_MatchCase: function () { return this.MatchCase; },
      put_MatchCase: function (v) { this.MatchCase = !!v; },
      IsWholeWords: function () { return this.Word; },
      SetWholeWords: function (v) { this.Word = !!v; this.WholeWords = !!v; },
      get_WholeWords: function () { return this.Word; },
      put_WholeWords: function (v) { this.Word = !!v; this.WholeWords = !!v; }
    };
  }

  function findMatchCount(ed, s, needle) {
    var count = 0;
    var found = false;
    try {
      if (typeof ed.asc_findText === 'function') {
        var ret = ed.asc_findText(s, true);
        if (ret === true) { found = true; count = Math.max(count, 1); }
        else if (typeof ret === 'number' && ret > 0) { found = true; count = Math.max(count, ret); }
      }
      var se = ed.WordControl && ed.WordControl.m_oLogicDocument && ed.WordControl.m_oLogicDocument.SearchEngine;
      if (!found && ed.WordControl && ed.WordControl.m_oLogicDocument && typeof ed.WordControl.m_oLogicDocument.Search === 'function') {
        se = ed.WordControl.m_oLogicDocument.Search(s);
      }
      if (se) {
        var elemCount = se.Elements ? Object.keys(se.Elements).length : 0;
        if (elemCount > 0) { found = true; count = Math.max(count, elemCount); }
        if (Number(se.Count) > 0) { found = true; count = Math.max(count, Number(se.Count)); }
        if (se.CurId != null && se.CurId !== -1) { found = true; count = Math.max(count, 1); }
      }
      if (!found && typeof ed.asc_GetSelectedText === 'function') {
        var selNow = String(ed.asc_GetSelectedText() || '').trim().toLowerCase();
        if (selNow && selNow.indexOf(needle.toLowerCase()) !== -1) {
          found = true;
          count = Math.max(count, 1);
        }
      }
    } catch (e) {}
    return { found: found, count: count };
  }

  function refreshEditorCanvas(ed) {
    try { if (typeof ed.asc_endFindText === 'function') ed.asc_endFindText(); } catch (e1) {}
    try {
      if (ed.WordControl && ed.WordControl.m_oLogicDocument) {
        if (typeof ed.WordControl.m_oLogicDocument.Document_UpdateInterfaceState === 'function') ed.WordControl.m_oLogicDocument.Document_UpdateInterfaceState();
        if (typeof ed.WordControl.m_oLogicDocument.Document_UpdateSelectionState === 'function') ed.WordControl.m_oLogicDocument.Document_UpdateSelectionState();
      }
      if (ed.WordControl && typeof ed.WordControl.OnUpdateOverlay === 'function') ed.WordControl.OnUpdateOverlay();
    } catch (e2) {}
  }

  async function replaceViaNativeSearch(w, ed, findStr, repStr) {
    try {
      var candidates = [String(findStr)];
      var trimmed = String(findStr).trim();
      if (trimmed && trimmed !== candidates[0]) candidates.push(trimmed);
      var collapsed = trimmed.replace(/\s+/g, ' ');
      if (collapsed && candidates.indexOf(collapsed) === -1) candidates.push(collapsed);

      for (var i = 0; i < candidates.length; i++) {
        var needle = candidates[i];
        if (!needle) continue;
        var s = makeSearchSettings(w, needle);
        var info = findMatchCount(ed, s, needle);

        // Strategy 1: Native asc_replaceText(..., true)
        if (info.found && typeof ed.asc_replaceText === 'function') {
          try {
            ed.asc_replaceText(s, repStr, true);
            refreshEditorCanvas(ed);
          } catch (e1) {}
          // Verify whether asc_replaceText actually replaced the occurrences (if repStr doesn't contain needle)
          var repContainsNeedle = repStr && repStr.toLowerCase().indexOf(needle.toLowerCase()) !== -1;
          if (repContainsNeedle) {
            return { ok: true, count: info.count || 1 };
          }
          var after = findMatchCount(ed, makeSearchSettings(w, needle), needle);
          if (!after.found) {
            refreshEditorCanvas(ed);
            return { ok: true, count: info.count || 1 };
          }
        }

        // Strategy 2: Find-Select-Replace loop (works in PDF Edit mode where asc_findText selects each text-box occurrence!)
        if (info.found) {
          var replaced = 0;
          var repHasNeedle = repStr && repStr.toLowerCase().indexOf(needle.toLowerCase()) !== -1;
          var maxLoops = repHasNeedle ? 1 : 50;
          for (var iter = 0; iter < maxLoops; iter++) {
            var step = findMatchCount(ed, makeSearchSettings(w, needle), needle);
            if (!step.found) break;
            if (repStr === '') {
              if (typeof ed.asc_Remove === 'function') ed.asc_Remove();
              else await pasteTextUniversal(w, ed, '');
            } else {
              await pasteTextUniversal(w, ed, repStr);
            }
            replaced++;
            await new Promise(function (r) { setTimeout(r, 70); });
          }
          refreshEditorCanvas(ed);
          if (replaced > 0) return { ok: true, count: replaced };
        }
      }

      // Strategy 3: Invoke editor's native SearchPanel controller directly
      var app = w && (w.PDFE || w.PE || w.DE);
      var ctrl = app && app.getController && app.getController('Common.Controllers.SearchPanel');
      if (ctrl && typeof ctrl.onQueryReplaceAll === 'function' && trimmed) {
        ctrl.onQueryReplaceAll(trimmed, repStr);
        refreshEditorCanvas(ed);
        return { ok: true, count: 1 };
      }

      refreshEditorCanvas(ed);
      return { ok: false, count: 0 };
    } catch (e) {
      return { ok: false, count: 0 };
    }
  }

  function pasteTextUniversal(w, ed, text) {
    return new Promise(function (resolve) {
      try {
        if (typeof ed.asc_PasteText === 'function') {
          ed.asc_PasteText(text);
          return resolve(true);
        }
        if (typeof ed.asc_PasteData === 'function' && w && w.AscCommon && w.AscCommon.c_oAscClipboardDataFormat) {
          var done = false;
          var t = setTimeout(function () { if (!done) { done = true; resolve(true); } }, 1200);
          ed.asc_PasteData(w.AscCommon.c_oAscClipboardDataFormat.Text, text, undefined, undefined, undefined, function () {
            if (!done) { done = true; clearTimeout(t); resolve(true); }
          });
          return;
        }
      } catch (e) {}
      resolve(false);
    });
  }

  function insertImageToDocument(dataUrl, kind) {
    return new Promise(function (resolve) {
      var w = getEditorFrameWin();
      if (!w || !w.Asc || !w.Asc.editor) return resolve({ ok: false, summary: 'Editor is still loading.' });
      var ed = w.Asc.editor;
      var run = function () {
        if (typeof ed.callCommand !== 'function') {
          return resolve({ ok: false, summary: 'Direct image insertion is not available in this view.' });
        }
        var done = false;
        var t = setTimeout(function () { if (!done) { done = true; resolve({ ok: true, summary: 'Inserted image into document.' }); } }, 2500);
        var script = '';
        if (kind === 'word') {
          script = '(function(){try{var d=Api.GetDocument();var p=Api.CreateParagraph();var img=Api.CreateImage(' + JSON.stringify(dataUrl) + ',120*36000,90*36000);p.AddDrawing(img);d.InsertContent([p]);return true;}catch(e){return false;}})()';
        } else if (kind === 'cell') {
          script = '(function(){try{var sh=Api.GetActiveSheet();sh.AddImage(' + JSON.stringify(dataUrl) + ',120*36000,90*36000,0,0,0,0);return true;}catch(e){return false;}})()';
        } else {
          script = '(function(){try{var p=Api.GetPresentation();var s=p&&p.GetCurrentSlide();if(s){var img=Api.CreateImage(' + JSON.stringify(dataUrl) + ',120*36000,90*36000);img.SetPosition(1200000,1200000);s.AddObject(img);return true;}if(typeof Api.GetDocument==="function"){var d=Api.GetDocument();var pa=Api.CreateParagraph();pa.AddDrawing(Api.CreateImage(' + JSON.stringify(dataUrl) + ',120*36000,90*36000));d.InsertContent([pa]);return true;}return false;}catch(e){return false;}})()';
        }
        try {
          ed.callCommand(script, false, function (res) {
            if (!done) { done = true; clearTimeout(t); resolve({ ok: res !== false, summary: res !== false ? 'Inserted image into document.' : 'Could not insert image directly.' }); }
          });
        } catch (e) {
          if (!done) { done = true; clearTimeout(t); resolve({ ok: false, summary: e && e.message ? e.message : String(e) }); }
        }
      };
      if (kind === 'pdf') ensurePdfEditMode(w, ed).then(run);
      else run();
    });
  }

  function executeEditAction(actionObj, kind) {
    return new Promise(async function (resolve) {
      var w = getEditorFrameWin();
      if (!w || !w.Asc || !w.Asc.editor) return resolve({ ok: false, summary: 'Editor is still loading.' });
      var ed = w.Asc.editor;

      try {
        if (kind === 'pdf') await ensurePdfEditMode(w, ed);

        // Action 0: Delete content (specific text across document OR current selection / shape / image / cell)
        if (actionObj.action === 'delete') {
          if (actionObj.find) {
            var delRes = await executeEditAction({ action: 'replace', find: actionObj.find, replace: '' }, kind);
            return resolve({ ok: delRes.ok, summary: delRes.ok ? ('Deleted "' + actionObj.find + '".') : delRes.summary });
          }
          if (kind === 'cell' && typeof ed.callCommand === 'function') {
            var cellRef = actionObj.cell ? JSON.stringify(String(actionObj.cell)) : '';
            var dDone = false;
            var dt = setTimeout(function () { if (!dDone) { dDone = true; resolve({ ok: true, summary: 'Deleted cell contents.' }); } }, 2000);
            ed.callCommand(
              '(function(){var sh=Api.GetActiveSheet();var r=' + (cellRef ? 'sh.GetRange(' + cellRef + ')' : 'sh.GetSelection()') + ';if(r){r.Clear();return true;}return false;})()',
              false,
              function (res) {
                if (!dDone) { dDone = true; clearTimeout(dt); resolve({ ok: res !== false, summary: 'Deleted cell contents.' }); }
              }
            );
            return;
          }
          if (typeof ed.asc_Remove === 'function') {
            ed.asc_Remove();
            return resolve({ ok: true, summary: 'Deleted selected content.' });
          }
          return resolve({ ok: false, summary: 'Select the text, shape, or image to delete, or specify the text to remove.' });
        }

        // Action 1: Search & Replace in-place across ALL 4 formats (Word, Excel, Presentation, AND PDF!)
        if (actionObj.action === 'replace') {
          var pairs = [];
          if (Array.isArray(actionObj.edits) && actionObj.edits.length) {
            actionObj.edits.forEach(function (it) {
              if (it && it.find) pairs.push({ find: String(it.find), replace: String(it.replace != null ? it.replace : '') });
            });
          } else if (actionObj.find) {
            pairs.push({ find: String(actionObj.find), replace: String(actionObj.replace != null ? actionObj.replace : '') });
          }
          if (!pairs.length) return resolve({ ok: false, summary: 'Nothing to replace.' });

          var summaryLabel = pairs.length === 1
            ? (pairs[0].replace === '' ? ('Deleted "' + pairs[0].find + '".') : ('Replaced "' + pairs[0].find + '" with "' + pairs[0].replace + '".'))
            : ('Applied ' + pairs.length + ' replacements across the document.');

          if (kind === 'word' && typeof ed.callCommand === 'function') {
            var wDone = false;
            var wt = setTimeout(function () { if (!wDone) { wDone = true; resolve({ ok: true, summary: summaryLabel }); } }, 2200);
            var wScript = '(function(){var d=Api.GetDocument();var pairs=' + JSON.stringify(pairs) + ';for(var i=0;i<pairs.length;i++){d.SearchAndReplace({searchString:pairs[i].find,replaceString:pairs[i].replace,matchCase:false});}return true;})()';
            ed.callCommand(wScript, false, function () {
              if (!wDone) { wDone = true; clearTimeout(wt); resolve({ ok: true, summary: summaryLabel }); }
            });
            return;
          }
          if (kind === 'cell' && typeof ed.callCommand === 'function') {
            var cDone = false;
            var ct = setTimeout(function () { if (!cDone) { cDone = true; resolve({ ok: true, summary: summaryLabel }); } }, 2200);
            var cScript = '(function(){var sh=Api.GetActiveSheet();var r=sh.GetUsedRange();var pairs=' + JSON.stringify(pairs) + ';if(r){for(var i=0;i<pairs.length;i++){r.Replace({What:pairs[i].find,Replacement:pairs[i].replace,MatchCase:false});}}return true;})()';
            ed.callCommand(cScript, false, function () {
              if (!cDone) { cDone = true; clearTimeout(ct); resolve({ ok: true, summary: summaryLabel }); }
            });
            return;
          }
          // Presentation (.pptx) & PDF (.pdf in Edit PDF mode) — scan every text box on every page via AscCommon.CSearchSettings + asc_replaceText / Find-Select-Replace loop!
          var totalReplaced = 0;
          for (var pi = 0; pi < pairs.length; pi++) {
            var rInfo = await replaceViaNativeSearch(w, ed, pairs[pi].find, pairs[pi].replace);
            if (rInfo && rInfo.ok) totalReplaced += (rInfo.count || 1);
          }
          if (totalReplaced > 0) {
            var detailedSummary = pairs.length === 1
              ? (pairs[0].replace === ''
                  ? ('Deleted ' + totalReplaced + ' occurrence' + (totalReplaced === 1 ? '' : 's') + ' of "' + pairs[0].find + '".')
                  : ('Replaced ' + totalReplaced + ' occurrence' + (totalReplaced === 1 ? '' : 's') + ' of "' + pairs[0].find + '" with "' + pairs[0].replace + '".'))
              : ('Replaced ' + totalReplaced + ' occurrence' + (totalReplaced === 1 ? '' : 's') + ' across the document.');
            return resolve({ ok: true, summary: detailedSummary });
          }
          return resolve({ ok: false, summary: 'Could not find "' + pairs[0].find + '" in the editable text boxes (make sure Edit PDF is enabled).' });
        }

        // Action 2: Replace highlighted selection or insert/write text at cursor (or specific Excel cell)
        var text = String(actionObj.text != null ? actionObj.text : (actionObj.replace != null ? actionObj.replace : '')).trim();
        if (!text) return resolve({ ok: false, summary: 'Nothing to apply.' });

        if (kind === 'cell' && typeof ed.callCommand === 'function') {
          var firstLine = text.split(/\r?\n/)[0].trim();
          var targetCell = actionObj.cell ? JSON.stringify(String(actionObj.cell)) : '';
          var xDone = false;
          var xt = setTimeout(function () { if (!xDone) { xDone = true; resolve({ ok: true, summary: targetCell ? ('Updated ' + actionObj.cell + '.') : 'Updated selected cell.' }); } }, 2000);
          ed.callCommand(
            '(function(){var sh=Api.GetActiveSheet();var s=' + (targetCell ? 'sh.GetRange(' + targetCell + ')' : 'sh.GetSelection()') + ';if(s){s.SetValue(' + JSON.stringify(firstLine) + ');return true;}return false;})()',
            false,
            function (res) {
              if (!xDone) { xDone = true; clearTimeout(xt); resolve({ ok: !!res, summary: res ? (targetCell ? ('Updated ' + actionObj.cell + '.') : 'Updated selected cell.') : 'Select a cell first.' }); }
            }
          );
          return;
        }

        var hasSel = false;
        try {
          if (typeof ed.asc_GetSelectedText === 'function') hasSel = String(ed.asc_GetSelectedText() || '').trim().length > 0;
        } catch (e) {}

        if (hasSel || kind === 'word') {
          var pasted = await pasteTextUniversal(w, ed, text);
          if (pasted) {
            return resolve({ ok: true, summary: hasSel ? 'Replaced highlighted selection.' : 'Inserted into document.' });
          }
        }

        if ((kind === 'slide' || kind === 'pdf') && typeof ed.callCommand === 'function') {
          // Try pasting at active text cursor first if inside a text box; otherwise add a clean text box on the current slide/page
          var pastedInBox = await pasteTextUniversal(w, ed, text);
          if (pastedInBox) {
            return resolve({ ok: true, summary: kind === 'pdf' ? 'Inserted into PDF.' : 'Inserted into slide.' });
          }
          var sDone = false;
          var st = setTimeout(function () { if (!sDone) { sDone = true; resolve({ ok: true, summary: kind === 'pdf' ? 'Added text to current PDF page.' : 'Added text to current slide.' }); } }, 2000);
          ed.callCommand(
            '(function(){var p=Api.GetPresentation();var s=p&&p.GetCurrentSlide();if(!s)return false;' +
            'var sh=Api.CreateShape("rect",5500000,2600000,Api.CreateNoFill(),Api.CreateStroke(0,Api.CreateNoFill()));' +
            'sh.SetPosition(1200000,1500000);var dc=sh.GetDocContent();var lines=' + JSON.stringify(text) + '.split(/\\r?\\n/);' +
            'for(var i=0;i<lines.length;i++){var para=i===0?dc.GetElement(0):Api.CreateParagraph();para.AddText(lines[i]);if(i>0)dc.Push(para);}' +
            's.AddObject(sh);return true;})()',
            false,
            function (res) {
              if (!sDone) { sDone = true; clearTimeout(st); resolve({ ok: !!res, summary: kind === 'pdf' ? 'Added text to current PDF page.' : 'Added text to current slide.' }); }
            }
          );
          return;
        }

        var fallbackPaste = await pasteTextUniversal(w, ed, text);
        if (fallbackPaste) {
          return resolve({ ok: true, summary: 'Inserted into document.' });
        }
      } catch (err) {
        return resolve({ ok: false, summary: err && err.message ? err.message : String(err) });
      }
      resolve({ ok: false, summary: 'Could not modify directly. Use Copy instead.' });
    });
  }

  function parseAiAction(rawReply, hasSelection) {
    var trimmed = String(rawReply || '').trim().replace(/^```(?:json)?\r?\n?/i, '').replace(/\r?\n?```$/i, '').trim();
    if (!hasSelection && trimmed.charAt(0) === '{') {
      try {
        var obj = JSON.parse(trimmed);
        if (obj && (obj.action === 'replace' || obj.action === 'delete' || obj.action === 'insert' || obj.action === 'reply')) {
          return obj;
        }
      } catch (e) {}
    }
    return { action: 'insert', text: trimmed };
  }

  var PROMPTS = {
    word: {
      badge: 'Word AI',
      selectionSystem: 'You are ieWorkspace AI modifying a highlighted section of a Word document. Return ONLY the exact replacement text to substitute for the highlighted selection—no quotes, no preamble, no markdown fences.',
      docSystem: 'You are ieWorkspace AI editing a Word document (and can also see page/attached images when provided). Respond with a single JSON object (no markdown fences):\n- To change/replace specific word(s) or phrases anywhere in the document: {"action":"replace","find":"exact existing text","replace":"new text"} (or multiple: {"action":"replace","edits":[{"find":"old1","replace":"new1"}]})\n- To delete specific text anywhere in the document: {"action":"delete","find":"exact text to delete"} (or {"action":"delete"} to delete the currently selected text/image/object)\n- To write/draft/insert new content: {"action":"insert","text":"new text to insert"}\n- To answer a question or read/describe content or images: {"action":"reply","text":"your answer"}',
      chatSystem: 'You are ieWorkspace AI, an expert Word document assistant that can also read images.',
      quick: [
        { label: 'Rewrite selection', prompt: 'Rewrite this highlighted text to be clearer and more professional.' },
        { label: 'Fix grammar', prompt: 'Fix spelling and grammar in this highlighted text without changing its meaning.' },
        { label: 'Delete text', prompt: 'Delete the text: ' },
        { label: 'Draft section', prompt: 'Draft a professional section about: ' }
      ]
    },
    cell: {
      badge: 'Excel AI',
      selectionSystem: 'You are ieWorkspace AI editing an Excel cell directly. If asked for a formula, return ONLY the single Excel formula starting with = (no backticks, no explanation). Otherwise return ONLY the concise cell value.',
      docSystem: 'You are ieWorkspace AI editing an Excel spreadsheet (and can also read attached/sheet images when provided). Respond with a single JSON object (no markdown fences):\n- To replace text across the sheet: {"action":"replace","find":"exact text","replace":"new text"}\n- To delete text across the sheet: {"action":"delete","find":"exact text"} or clear a cell/selection: {"action":"delete","cell":"B2"}\n- To set a formula or value in the active cell (or a specific cell): {"action":"insert","text":"=SUM(A1:A10) or value","cell":"optional A1"}\n- To answer a question: {"action":"reply","text":"your answer"}',
      chatSystem: 'You are ieWorkspace AI, an expert Excel spreadsheet assistant that can also read images.',
      quick: [
        { label: 'Write formula', prompt: 'Write an Excel formula to: ' },
        { label: 'SUM formula', prompt: 'Write a SUM formula for A1:A10' },
        { label: 'Replace value', prompt: 'Replace ' },
        { label: 'Clear cell', prompt: 'Delete the selected cell contents' }
      ]
    },
    slide: {
      badge: 'Presentation AI',
      selectionSystem: 'You are ieWorkspace AI editing a highlighted section of a Presentation slide. Return ONLY the concise replacement text—no preamble or markdown fences.',
      docSystem: 'You are ieWorkspace AI editing a Presentation (and can also see slide/attached images when provided). Respond with a single JSON object (no markdown fences):\n- To change/replace specific text anywhere in the presentation: {"action":"replace","find":"exact existing text","replace":"new text"}\n- To delete specific text: {"action":"delete","find":"exact text to delete"} (or {"action":"delete"} to delete the selected text/shape/image)\n- To insert new slide content/bullets: {"action":"insert","text":"concise slide text"}\n- To answer a question or describe visuals: {"action":"reply","text":"your answer"}',
      chatSystem: 'You are ieWorkspace AI, an expert Presentation designer that can also read slide images.',
      quick: [
        { label: 'Rewrite slide', prompt: 'Rewrite this highlighted slide text into crisp, punchy bullets.' },
        { label: 'Replace text', prompt: 'Change ' },
        { label: 'Add bullets', prompt: 'Write 4 concise bullet points for a slide about: ' },
        { label: 'Delete text', prompt: 'Delete the text: ' }
      ]
    },
    pdf: {
      badge: 'PDF AI',
      selectionSystem: 'You are ieWorkspace AI editing highlighted text in a PDF document. Return ONLY the clean replacement text—no preamble or markdown fences.',
      docSystem: 'You are ieWorkspace AI directly editing a PDF document (and can also see PDF page/attached images when provided). Respond with a single JSON object (no markdown fences):\n- To change/replace specific word(s), names, numbers, or phrases anywhere in the PDF: {"action":"replace","find":"exact existing text from PDF","replace":"new replacement text"} (or multiple: {"action":"replace","edits":[{"find":"old1","replace":"new1"}]})\n- To delete specific text anywhere in the PDF: {"action":"delete","find":"exact text to delete"} (or {"action":"delete"} to delete the selected text/image/object)\n- To write/insert new text into the PDF: {"action":"insert","text":"clean text to insert"}\n- To answer a question or read/describe the PDF or its images: {"action":"reply","text":"your answer"}',
      chatSystem: 'You are ieWorkspace AI, an expert PDF document assistant that can also read PDF page images.',
      quick: [
        { label: 'Rewrite selection', prompt: 'Rewrite this highlighted PDF text clearly and concisely.' },
        { label: 'Replace text', prompt: 'Change ' },
        { label: 'Delete text', prompt: 'Delete the text: ' },
        { label: 'Read & summarize', prompt: 'Read this PDF and summarize the key details.' }
      ]
    },
    general: {
      badge: 'ieWorkspace AI',
      selectionSystem: 'You are ieWorkspace AI editing a document directly. Return ONLY the exact replacement text.',
      docSystem: 'You are ieWorkspace AI. Respond with JSON: {"action":"replace","find":"...","replace":"..."}, {"action":"delete","find":"..."}, {"action":"insert","text":"..."}, or {"action":"reply","text":"..."}',
      chatSystem: 'You are ieWorkspace AI, a helpful assistant for documents, spreadsheets, presentations, PDFs, and images.',
      quick: [
        { label: 'Rewrite selection', prompt: 'Rewrite the selected text clearly and professionally.' },
        { label: 'Replace text', prompt: 'Change ' },
        { label: 'Delete text', prompt: 'Delete the text: ' },
        { label: 'Summarize', prompt: 'Summarize this document into concise bullet points.' }
      ]
    }
  };

  /* ---- Build File -> AI & Ribbon AI Settings UI inside editor iframe ---- */
  function buildBackstageSettingsPanel(doc, frameWin, compact) {
    var wrap = doc.createElement('div');
    wrap.id = compact ? 'ie-modal-ai' : 'ie-backstage-ai';
    wrap.style.cssText = compact
      ? 'padding:4px 0 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;'
      : 'max-width:660px;padding:28px 36px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;';

    wrap.innerHTML =
      '<h1 style="margin:0 0 8px;font-size:' + (compact ? '20px' : '28px') + ';font-weight:600;color:#1d1d1f;">' + (compact ? 'AI settings' : 'ieWorkspace AI') + '</h1>' +
      '<p style="margin:0 0 20px;font-size:14px;color:#555;line-height:1.45;">ieWorkspace AI works across Word, Excel, Presentation, and PDF. It stays off until you connect a model or sign in with OpenRouter.</p>' +
      '<div style="display:flex;flex-direction:column;gap:14px;">' +
        '<div>' +
          '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:5px;color:#222;">Provider</label>' +
          '<select id="ie-bs-provider" style="width:100%;height:38px;padding:0 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:13.5px;color:#111;"></select>' +
        '</div>' +
        '<div id="ie-bs-oauth-row" style="display:none;padding:10px 12px;border:1px solid #cfe4f5;border-radius:8px;background:#f2f8fd;align-items:center;justify-content:space-between;gap:12px;">' +
          '<div style="font-size:12.5px;color:#1f3b52;">Sign in with your OpenRouter account to use OpenAI/ChatGPT, Gemini, Claude, DeepSeek, and more without pasting a key manually.</div>' +
          '<button type="button" id="ie-bs-or-signin" style="flex-shrink:0;height:34px;padding:0 14px;border:none;border-radius:6px;background:#0082c9;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Sign in with OpenRouter</button>' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:5px;color:#222;">Service URL (OpenAI-compatible)</label>' +
          '<input id="ie-bs-url" type="url" style="width:100%;box-sizing:border-box;height:38px;padding:0 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13.5px;color:#111;background:#fff;" />' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:5px;color:#222;">Model</label>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<select id="ie-bs-model" style="flex:1;min-width:0;height:38px;padding:0 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:13.5px;color:#111;"></select>' +
            '<button type="button" id="ie-bs-fetch-models" title="Fetch the latest models directly from this provider API" style="flex-shrink:0;height:38px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#0f172a;font-weight:600;font-size:12.5px;cursor:pointer;white-space:nowrap;">&#8635; Fetch Latest</button>' +
          '</div>' +
          '<input id="ie-bs-custom-model" type="text" placeholder="Enter custom model ID (e.g. gpt-6.2-sol or gemini-4-carbon)" style="display:none;margin-top:8px;width:100%;box-sizing:border-box;height:38px;padding:0 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13.5px;color:#111;background:#fff;" />' +
        '</div>' +
        '<div>' +
          '<label style="display:block;font-size:13px;font-weight:600;margin-bottom:5px;color:#222;">API key (stored locally in this browser)</label>' +
          '<input id="ie-bs-key" type="password" autocomplete="off" style="width:100%;box-sizing:border-box;height:38px;padding:0 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:13.5px;color:#111;background:#fff;" />' +
        '</div>' +
        '<div id="ie-bs-status" style="padding:10px 12px;border-left:3px solid #0082c9;background:#f4f8fb;font-size:13px;color:#1d1d1f;"></div>' +
        '<p style="margin:0;font-size:12px;color:#666;">Stored locally in this browser (localStorage). Your key is sent only to the provider URL above, never logged or shared.</p>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;">' +
          '<button type="button" id="ie-bs-save" style="height:36px;padding:0 18px;border:none;border-radius:6px;background:#0082c9;color:#fff;font-weight:600;font-size:13.5px;cursor:pointer;">Save</button>' +
          '<button type="button" id="ie-bs-test" style="height:36px;padding:0 16px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#1d1d1f;font-weight:500;font-size:13.5px;cursor:pointer;">Test connection</button>' +
          '<button type="button" id="ie-bs-remove" style="height:36px;padding:0 16px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#1d1d1f;font-weight:500;font-size:13.5px;cursor:pointer;">Remove settings</button>' +
        '</div>' +
      '</div>';

    var provSel = wrap.querySelector('#ie-bs-provider');
    var oauthRow = wrap.querySelector('#ie-bs-oauth-row');
    var orBtn = wrap.querySelector('#ie-bs-or-signin');
    var urlIn = wrap.querySelector('#ie-bs-url');
    var modelSel = wrap.querySelector('#ie-bs-model');
    var customModelIn = wrap.querySelector('#ie-bs-custom-model');
    var keyIn = wrap.querySelector('#ie-bs-key');
    var statusEl = wrap.querySelector('#ie-bs-status');

    PROVIDERS.forEach(function (p) {
      var opt = doc.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      provSel.appendChild(opt);
    });

    function populateModels(providerId, selectedModel) {
      var p = getProvider(providerId);
      modelSel.innerHTML = '';
      var found = false;
      p.models.forEach(function (m) {
        var opt = doc.createElement('option');
        opt.value = m;
        opt.textContent = m;
        if (m === selectedModel) { opt.selected = true; found = true; }
        modelSel.appendChild(opt);
      });
      var customOpt = doc.createElement('option');
      customOpt.value = '__custom__';
      customOpt.textContent = 'Custom model ID…';
      modelSel.appendChild(customOpt);

      if (selectedModel && !found) {
        modelSel.value = '__custom__';
        customModelIn.style.display = 'block';
        customModelIn.value = selectedModel;
      } else {
        customModelIn.style.display = 'none';
        customModelIn.value = '';
      }
      keyIn.placeholder = p.keyPlaceholder || 'API key';
      oauthRow.style.display = p.oauth === 'openrouter' ? 'flex' : 'none';
    }

    function refreshFromStorage() {
      var cfg = loadConfig();
      var p = getProvider(cfg.provider || 'openai');
      provSel.value = p.id;
      urlIn.value = cfg.baseUrl || p.baseUrl;
      populateModels(p.id, cfg.model || p.models[0]);
      keyIn.value = cfg.apiKey || '';
      if (cfg.apiKey || p.noKeyRequired) {
        statusEl.textContent = 'AI is active: ' + p.name.split(' (')[0] + ' · ' + (cfg.model || p.models[0]);
      } else {
        statusEl.textContent = 'AI is off. No text leaves your computer until you save a provider key or sign in.';
      }
    }

    provSel.addEventListener('change', function () {
      var p = getProvider(provSel.value);
      urlIn.value = p.baseUrl;
      populateModels(p.id, p.models[0]);
    });

    modelSel.addEventListener('change', function () {
      customModelIn.style.display = modelSel.value === '__custom__' ? 'block' : 'none';
      if (modelSel.value === '__custom__') customModelIn.focus();
    });

    var fetchBtn = wrap.querySelector('#ie-bs-fetch-models');
    if (fetchBtn) {
      fetchBtn.addEventListener('click', async function () {
        var cfg = readForm();
        var p = getProvider(cfg.provider);
        var needsKey = !p.noKeyRequired && p.id !== 'openrouter';
        if (!cfg.apiKey && needsKey) {
          statusEl.textContent = 'Enter your API key first to fetch live models from ' + p.name.split(' (')[0] + '.';
          return;
        }
        fetchBtn.disabled = true;
        statusEl.textContent = 'Fetching latest live models from ' + cfg.baseUrl + '/models…';
        try {
          var headers = { 'Accept': 'application/json' };
          if (cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;
          var res = await fetch(cfg.baseUrl + '/models', { method: 'GET', headers: headers });
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok) throw new Error((data && data.error && (data.error.message || data.error)) || ('HTTP ' + res.status));
          var rawList = Array.isArray(data.data) ? data.data : (Array.isArray(data.models) ? data.models : []);
          var liveIds = [];
          for (var i = 0; i < rawList.length; i++) {
            var mid = String((rawList[i] && (rawList[i].id || rawList[i].name)) || '').replace(/^models\//, '').trim();
            if (!mid) continue;
            // Filter out embedding/whisper/tts/dall-e/moderation-only utility models
            if (/embedding|whisper|tts-|dall-e|moderation|babbage|davinci|audio-|realtime-|transcribe/i.test(mid)) continue;
            if (liveIds.indexOf(mid) === -1) liveIds.push(mid);
          }
          if (!liveIds.length) throw new Error('Provider returned 0 chat models.');
          // Merge live models with curated defaults (keeping curated top models first if also in live list, plus all newly released live models)
          var merged = [];
          p.models.forEach(function (m) { if (merged.indexOf(m) === -1) merged.push(m); });
          liveIds.sort().reverse().forEach(function (m) { if (merged.indexOf(m) === -1) merged.push(m); });
          p.models = merged;
          populateModels(p.id, cfg.model || merged[0]);
          statusEl.textContent = 'Loaded ' + liveIds.length + ' live models from ' + p.name.split(' (')[0] + '!';
        } catch (err) {
          statusEl.textContent = 'Could not fetch live models: ' + (err && err.message ? err.message : String(err));
        } finally {
          fetchBtn.disabled = false;
        }
      });
    }

    orBtn.addEventListener('click', function () { startOpenRouterOAuth(); });

    function readForm() {
      var p = getProvider(provSel.value);
      var model = modelSel.value === '__custom__' ? customModelIn.value.trim() : modelSel.value;
      return {
        provider: p.id,
        baseUrl: (urlIn.value || p.baseUrl).trim().replace(/\/+$/, ''),
        model: model || p.models[0],
        apiKey: (keyIn.value || '').trim()
      };
    }

    function notifyNativeAI() {
      disableLegacyWordAI(frameWin || getEditorFrameWin());
    }

    wrap.querySelector('#ie-bs-save').addEventListener('click', function () {
      var cfg = readForm();
      saveConfig(cfg);
      notifyNativeAI();
      refreshFromStorage();
      statusEl.textContent = 'Saved! ieWorkspace AI is ready (' + cfg.model + ').';
    });

    wrap.querySelector('#ie-bs-remove').addEventListener('click', function () {
      clearConfig();
      notifyNativeAI();
      refreshFromStorage();
      statusEl.textContent = 'Settings removed. AI is off.';
    });

    wrap.querySelector('#ie-bs-test').addEventListener('click', async function () {
      var cfg = readForm();
      var p = getProvider(cfg.provider);
      if (!cfg.apiKey && !p.noKeyRequired) {
        statusEl.textContent = 'Enter an API key first (or sign in with OpenRouter).';
        return;
      }
      statusEl.textContent = 'Testing connection to ' + cfg.baseUrl + '…';
      try {
        var headers = { 'Content-Type': 'application/json' };
        if (cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;
        var res = await fetch(cfg.baseUrl + '/chat/completions', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({ model: cfg.model, max_tokens: 12, messages: [{ role: 'user', content: 'Reply with OK' }] })
        });
        var data = await res.json();
        if (!res.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
        statusEl.textContent = 'Connection succeeded! Model "' + cfg.model + '" responded.';
      } catch (err) {
        statusEl.textContent = 'Connection failed: ' + (err && err.message ? err.message : String(err));
      }
    });

    refreshFromStorage();
    wrap._refresh = refreshFromStorage;
    return wrap;
  }

  function attachToBackstage(frameWin) {
    if (!frameWin || !frameWin.document) return false;
    attachRebrandObserver(frameWin);
    var doc = frameWin.document;
    var rail = doc.querySelector('.panel-menu');
    var ctx = doc.querySelector('.panel-context');
    if (!rail || !ctx) return false;
    if (rail.getAttribute('data-ie-ai-hooked') === '1') return true;
    rail.setAttribute('data-ie-ai-hooked', '1');

    var aiBtn = doc.getElementById('fm-btn-elx-ai');
    if (!aiBtn) {
      aiBtn = doc.createElement('li');
      aiBtn.id = 'fm-btn-elx-ai';
      aiBtn.className = 'fm-btn';
      aiBtn.setAttribute('role', 'menuitem');
      aiBtn.setAttribute('tabindex', '0');
      aiBtn.innerHTML =
        '<a href="#" style="display:flex;align-items:center;gap:14px;padding:8px 16px;text-decoration:none;color:inherit;font-size:13.5px;line-height:1.3;">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#444444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">' +
            '<path d="M9.5 3.5L11.2 8.8L16.5 10.5L11.2 12.2L9.5 17.5L7.8 12.2L2.5 10.5L7.8 8.8L9.5 3.5Z"/>' +
            '<path d="M18 13.5L19 16.5L22 17.5L19 18.5L18 21.5L17 18.5L14 17.5L17 16.5L18 13.5Z"/>' +
          '</svg>' +
          '<span>AI</span>' +
        '</a>';
      var optBtn = doc.getElementById('fm-btn-settings');
      if (optBtn && optBtn.parentNode === rail) rail.insertBefore(aiBtn, optBtn);
      else rail.appendChild(aiBtn);
    } else {
      aiBtn.style.display = '';
      aiBtn.hidden = false;
    }

    var aiPanel = doc.getElementById('panel-ie-ai');
    if (!aiPanel) {
      aiPanel = doc.createElement('div');
      aiPanel.id = 'panel-ie-ai';
      aiPanel.className = 'content-box elx-page';
      aiPanel.style.cssText = 'display:none;overflow-y:auto;height:100%;background:#fff;';
      aiPanel.appendChild(buildBackstageSettingsPanel(doc, frameWin, false));
      ctx.appendChild(aiPanel);
    }

    function showAiPanel(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
      var boxes = ctx.querySelectorAll('.content-box');
      for (var i = 0; i < boxes.length; i++) boxes[i].style.display = 'none';
      aiPanel.style.display = 'block';
      var items = rail.querySelectorAll('.fm-btn');
      for (var j = 0; j < items.length; j++) items[j].classList.remove('active');
      aiBtn.classList.add('active');
      var view = aiPanel.querySelector('#ie-backstage-ai');
      if (view && view._refresh) view._refresh();
    }

    aiBtn.addEventListener('click', showAiPanel, true);
    rail.addEventListener('click', function (e) {
      var li = e.target && e.target.closest ? e.target.closest('.fm-btn') : null;
      if (li && li.id !== 'fm-btn-elx-ai') {
        aiPanel.style.display = 'none';
        aiBtn.classList.remove('active');
      }
    }, true);

    var mo = new MutationObserver(function () {
      if (aiBtn.style.display === 'none' || aiBtn.hidden) {
        aiBtn.style.display = '';
        aiBtn.hidden = false;
      }
    });
    mo.observe(aiBtn, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });

    // On Web & Android (non-Desktop), ensure File -> Close exists across Word, Excel, Presentation, AND PDF and returns straight to Home ("/")
    if (!document.getElementById('workspace')) {
      var closeBtn = doc.getElementById('fm-btn-close') || doc.getElementById('fm-btn-ie-close');
      if (!closeBtn) {
        var allItems = rail.querySelectorAll('li');
        for (var ci = 0; ci < allItems.length; ci++) {
          if (/^\s*Close\s*$/i.test(allItems[ci].textContent || '')) { closeBtn = allItems[ci]; break; }
        }
      }
      if (!closeBtn) {
        closeBtn = doc.createElement('li');
        closeBtn.id = 'fm-btn-ie-close';
        closeBtn.className = 'fm-btn';
        closeBtn.setAttribute('role', 'menuitem');
        closeBtn.setAttribute('tabindex', '0');
        closeBtn.innerHTML =
          '<a href="/" style="display:flex;align-items:center;gap:14px;padding:8px 16px;text-decoration:none;color:inherit;font-size:13.5px;line-height:1.3;">' +
            '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="#444444" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">' +
              '<path d="M5.5 2.5h5.8L15.5 6.7V16.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z"/>' +
              '<path d="M11.2 2.5V6.8h4.3"/>' +
              '<circle cx="6.2" cy="14.2" r="3.4" fill="#444444" stroke="none"/>' +
              '<path d="M4.9 12.9l2.6 2.6M7.5 12.9l-2.6 2.6" stroke="#ffffff" stroke-width="1.15"/>' +
            '</svg>' +
            '<span>Close</span>' +
          '</a>';
        // Place Close right AFTER "Open File Location" (above the bottom spacer before AI / Advanced Settings)
        var anchor = null;
        var lis = rail.querySelectorAll('li');
        for (var ai = 0; ai < lis.length; ai++) {
          if (/Open File Location/i.test(lis[ai].textContent || '')) { anchor = lis[ai]; break; }
        }
        if (!anchor) {
          anchor = doc.getElementById('fm-btn-open-location') || doc.getElementById('fm-btn-history') || doc.getElementById('fm-btn-info');
        }
        if (!anchor) {
          for (var aj = 0; aj < lis.length; aj++) {
            if (/Version History|Rename|Info/i.test(lis[aj].textContent || '')) anchor = lis[aj];
          }
        }
        if (anchor && anchor.parentNode === rail) {
          rail.insertBefore(closeBtn, anchor.nextSibling);
        } else if (aiBtn && aiBtn.parentNode === rail) {
          rail.insertBefore(closeBtn, aiBtn);
        } else {
          rail.appendChild(closeBtn);
        }
      } else {
        closeBtn.style.display = '';
        closeBtn.hidden = false;
      }
      closeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        try { (window.top || window).location.href = '/'; } catch (err) { window.location.href = '/'; }
      }, true);
    }

    window._ieOpenFileAI = function () {
      try {
        var fileTab = doc.querySelector('#file-menu-btn, [data-tab="file"], .ribtab-file, a[href="#file"]');
        if (fileTab) fileTab.click();
        setTimeout(function () { showAiPanel(); }, 80);
      } catch (e) {}
    };
    return true;
  }

  function startBackstageWatcher() {
    // Run continuously so Desktop (Windows/macOS/Linux) re-attaches whenever a new document iframe is opened or switched!
    setInterval(function () {
      var frames = document.querySelectorAll('iframe');
      for (var i = 0; i < frames.length; i++) {
        try {
          var fw = frames[i].contentWindow;
          if (!fw || !fw.document || !fw.document.body) continue;
          attachRebrandObserver(fw);
          attachToBackstage(fw);
          attachRibbonTab(fw);
        } catch (e) {}
      }
      // On Desktop shell (#workspace exists), show the round AI bubble only while a document is open
      var ws = document.getElementById('workspace');
      var fabEl = document.getElementById('ie-ai-fab');
      var winEl = document.getElementById('ie-ai-win');
      if (ws && fabEl) {
        var visible = !ws.hidden;
        fabEl.style.display = visible ? 'inline-flex' : 'none';
        if (!visible && winEl) winEl.classList.remove('open');
      }
    }, 500);
  }

  /* ---- Draggable Utility ---- */
  function makeDraggable(el, handle, onMoved, onClickIfNoDrag) {
    var dragging = false, moved = false, startX = 0, startY = 0, origL = 0, origT = 0;
    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target && e.target.closest && e.target.closest('button,input,textarea,select,label') && handle !== el) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      var rect = el.getBoundingClientRect();
      origL = rect.left;
      origT = rect.top;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.left = origL + 'px';
      el.style.top = origT + 'px';
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (!moved) return;
      var maxL = Math.max(0, window.innerWidth - el.offsetWidth);
      var maxT = Math.max(0, window.innerHeight - el.offsetHeight);
      el.style.left = Math.min(maxL, Math.max(0, origL + dx)) + 'px';
      el.style.top = Math.min(maxT, Math.max(0, origT + dy)) + 'px';
    });
    function finish(e) {
      if (!dragging) return;
      dragging = false;
      try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved) {
        if (onMoved) onMoved(parseFloat(el.style.left) || 0, parseFloat(el.style.top) || 0);
      } else if (onClickIfNoDrag) {
        onClickIfNoDrag();
      }
    }
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  }

  function injectStyles() {
    if (document.getElementById('ie-ai-style')) return;
    var s = document.createElement('style');
    s.id = 'ie-ai-style';
    s.textContent =
      '#ie-ai-fab{position:fixed;right:20px;bottom:34px;z-index:2147483600;width:54px;height:54px;padding:0;border:2.5px solid #0082c9;border-radius:50%;background:#ffffff;box-shadow:0 6px 22px rgba(0,0,0,.22);cursor:grab;display:inline-flex;align-items:center;justify-content:center;touch-action:none;user-select:none;transition:box-shadow .15s,transform .15s;}' +
      '#ie-ai-fab:active{cursor:grabbing;}' +
      '#ie-ai-fab:hover{box-shadow:0 8px 26px rgba(0,130,201,.42);transform:scale(1.04);}' +
      '#ie-ai-fab img{width:100%;height:100%;border-radius:50%;object-fit:contain;pointer-events:none;}' +
      '#ie-ai-fab .ie-spark{position:absolute;top:-4px;right:-4px;width:20px;height:20px;border-radius:50%;background:#0082c9;color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.25);pointer-events:none;}' +
      '#ie-ai-win{position:fixed;right:20px;bottom:98px;width:368px;max-width:94vw;height:490px;max-height:80vh;z-index:2147483601;background:#ffffff;color:#1d1d1f;border:1px solid rgba(0,0,0,.14);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.22);display:none;flex-direction:column;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}' +
      '#ie-ai-win.open{display:flex;}' +
      '.ie-ai-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #e5e7eb;background:#f8fafc;cursor:move;touch-action:none;user-select:none;}' +
      '.ie-ai-title{display:flex;align-items:center;gap:8px;font:700 13.5px/1.2 system-ui,sans-serif;}' +
      '.ie-ai-title img{width:24px;height:24px;border-radius:50%;object-fit:contain;border:1px solid #d1d5db;background:#fff;}' +
      '.ie-ai-pill{font:600 11px/1 system-ui,sans-serif;padding:3px 8px;border-radius:999px;background:#e6f3fb;color:#0072b1;}' +
      '.ie-ai-iconbtn{width:26px;height:26px;border:1px solid #d1d5db;border-radius:6px;background:#fff;color:#374151;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px;}' +
      '.ie-ai-iconbtn:hover{background:#f3f4f6;}' +
      '.ie-ai-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;border-bottom:1px solid #eef0f3;background:#fbfdff;font-size:11.5px;color:#374151;}' +
      '.ie-ai-sel-badge{display:inline-flex;align-items:center;gap:5px;color:#006da8;font-weight:600;max-width:215px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.ie-ai-toggle{display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:600;color:#1d1d1f;white-space:nowrap;}' +
      '.ie-ai-quick{display:flex;flex-wrap:wrap;gap:5px;padding:8px 12px;border-bottom:1px solid #eef0f3;}' +
      '.ie-ai-chip{padding:4px 9px;border:1px solid #d0e4f2;border-radius:999px;background:#f4f9fd;color:#006da8;font:500 11.5px/1.2 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-ai-chip:hover{background:#e2f1fb;}' +
      '.ie-ai-msgs{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px;font-size:12.8px;line-height:1.45;}' +
      '.ie-ai-msg{padding:8px 10px;border-radius:10px;white-space:pre-wrap;word-break:break-word;}' +
      '.ie-ai-msg.user{background:#0082c9;color:#fff;align-self:flex-end;max-width:88%;}' +
      '.ie-ai-msg.bot{background:#f3f4f6;color:#111827;align-self:flex-start;max-width:95%;border:1px solid #e5e7eb;}' +
      '.ie-ai-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}' +
      '.ie-ai-act{padding:3px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;color:#1d1d1f;font:600 11px/1.3 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-ai-act.primary{background:#0082c9;border-color:#0082c9;color:#fff;}' +
      '.ie-ai-act:hover{opacity:.9;}' +
      '.ie-ai-foot{padding:8px 10px;border-top:1px solid #e5e7eb;display:flex;gap:7px;align-items:flex-end;background:#fff;}' +
      '#ie-ai-input{flex:1;min-height:38px;max-height:110px;resize:vertical;padding:7px 9px;border:1px solid #cbd5e1;border-radius:8px;font:12.8px/1.35 system-ui,sans-serif;}' +
      '#ie-ai-send{height:36px;padding:0 13px;border:none;border-radius:8px;background:#0082c9;color:#fff;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer;}' +
      '#ie-ai-send:disabled{opacity:.55;cursor:not-allowed;}';
    document.head.appendChild(s);
  }

  function mount() {
    var isEditor = /\/editor(\b|\?|#|$)/i.test(window.location.pathname) || !!document.getElementById('workspace');
    if (!isEditor || document.getElementById('ie-ai-fab')) return;

    disableLegacyWordAI(null);
    handleOpenRouterCallback();
    injectStyles();
    startBackstageWatcher();

    var logoSrc = document.getElementById('workspace') ? '/icon.png' : '/elixir/brand/icon-192.png';
    var kind = detectEditorType();
    var preset = PROMPTS[kind] || PROMPTS.general;
    var history = [];
    var serverManaged = false;
    var cachedSelection = '';
    var pendingImageDataUrl = '';
    var pendingImageName = '';

    fetch('/elixir-ai/config.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data && data.enabled) serverManaged = true; })
      .catch(function () {});

    var fab = document.createElement('button');
    fab.id = 'ie-ai-fab';
    fab.type = 'button';
    fab.title = 'ieWorkspace AI (drag to move, click to open)';
    fab.innerHTML = '<img src="' + logoSrc + '" alt="ieWorkspace AI" /><span class="ie-spark"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5L11.2 8.8L16.5 10.5L11.2 12.2L9.5 17.5L7.8 12.2L2.5 10.5L7.8 8.8L9.5 3.5Z"/><path d="M18 13.5L19 16.5L22 17.5L19 18.5L18 21.5L17 18.5L14 17.5L17 16.5L18 13.5Z"/></svg></span>';

    try {
      var savedPos = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (savedPos && typeof savedPos.x === 'number' && typeof savedPos.y === 'number') {
        fab.style.right = 'auto';
        fab.style.bottom = 'auto';
        fab.style.left = Math.min(Math.max(8, savedPos.x), Math.max(8, window.innerWidth - 62)) + 'px';
        fab.style.top = Math.min(Math.max(8, savedPos.y), Math.max(8, window.innerHeight - 62)) + 'px';
      }
    } catch (e) {}

    var win = document.createElement('aside');
    win.id = 'ie-ai-win';
    win.setAttribute('aria-label', 'ieWorkspace AI Assistant');
    win.innerHTML =
      '<div class="ie-ai-head" id="ie-ai-drag-head" title="Drag to move anywhere">' +
        '<div class="ie-ai-title"><img src="' + logoSrc + '" alt="" /><span>ieWorkspace AI</span><span class="ie-ai-pill" id="ie-ai-badge"></span></div>' +
        '<button type="button" class="ie-ai-iconbtn" id="ie-ai-close" title="Close">&times;</button>' +
      '</div>' +
      '<div class="ie-ai-bar">' +
        '<span class="ie-ai-sel-badge" id="ie-ai-sel-status">Document-aware mode</span>' +
        '<label class="ie-ai-toggle" title="Automatically apply AI edits directly into the document"><input type="checkbox" id="ie-ai-direct" checked /> Direct edit</label>' +
      '</div>' +
      '<div class="ie-ai-quick" id="ie-ai-quick"></div>' +
      '<div class="ie-ai-msgs" id="ie-ai-msgs"></div>' +
      '<div id="ie-ai-img-preview" style="display:none;padding:6px 10px;border-top:1px solid #eef0f3;background:#f8fafc;align-items:center;gap:8px;font-size:12px;">' +
        '<img id="ie-ai-img-thumb" src="" alt="" style="width:36px;height:36px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;" />' +
        '<span id="ie-ai-img-name" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#1d1d1f;"></span>' +
        '<button type="button" id="ie-ai-img-insert" class="ie-ai-act primary" title="Insert this image directly into the document">Insert</button>' +
        '<button type="button" id="ie-ai-img-clear" class="ie-ai-act" title="Remove attached image">&times;</button>' +
      '</div>' +
      '<div class="ie-ai-foot">' +
        '<input type="file" id="ie-ai-file" accept="image/*" style="display:none;" />' +
        '<button type="button" id="ie-ai-attach" class="ie-ai-iconbtn" style="height:36px;width:34px;flex-shrink:0;" title="Attach an image to read, transcribe, or insert into the document">&#128444;</button>' +
        '<textarea id="ie-ai-input" placeholder="Read, edit, replace, or delete anything (e.g. Change A to B, Delete X)…"></textarea>' +
        '<button type="button" id="ie-ai-send">Apply</button>' +
      '</div>';

    document.body.appendChild(fab);
    document.body.appendChild(win);

    var badgeEl = win.querySelector('#ie-ai-badge');
    var selStatusEl = win.querySelector('#ie-ai-sel-status');
    var directChk = win.querySelector('#ie-ai-direct');
    var quickBox = win.querySelector('#ie-ai-quick');
    var msgsBox = win.querySelector('#ie-ai-msgs');
    var inputEl = win.querySelector('#ie-ai-input');
    var sendBtn = win.querySelector('#ie-ai-send');
    var attachBtn = win.querySelector('#ie-ai-attach');
    var fileInput = win.querySelector('#ie-ai-file');
    var imgPrevBar = win.querySelector('#ie-ai-img-preview');
    var imgThumb = win.querySelector('#ie-ai-img-thumb');
    var imgNameEl = win.querySelector('#ie-ai-img-name');
    var imgInsertBtn = win.querySelector('#ie-ai-img-insert');
    var imgClearBtn = win.querySelector('#ie-ai-img-clear');

    function clearPendingImage() {
      pendingImageDataUrl = '';
      pendingImageName = '';
      imgPrevBar.style.display = 'none';
      imgThumb.src = '';
      fileInput.value = '';
    }

    attachBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        pendingImageDataUrl = String(reader.result || '');
        pendingImageName = f.name || 'image';
        imgThumb.src = pendingImageDataUrl;
        imgNameEl.textContent = pendingImageName;
        imgPrevBar.style.display = 'flex';
        inputEl.focus();
      };
      reader.readAsDataURL(f);
    });
    imgClearBtn.addEventListener('click', clearPendingImage);
    imgInsertBtn.addEventListener('click', async function () {
      if (!pendingImageDataUrl) return;
      var res = await insertImageToDocument(pendingImageDataUrl, detectEditorType());
      addMsg('bot', res.summary || (res.ok ? 'Inserted image into document.' : 'Could not insert image.'));
      if (res.ok) clearPendingImage();
    });

    function renderQuickChips() {
      quickBox.innerHTML = '';
      preset.quick.forEach(function (q) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ie-ai-chip';
        chip.textContent = q.label;
        chip.addEventListener('click', function () {
          inputEl.value = q.prompt;
          inputEl.focus();
        });
        quickBox.appendChild(chip);
      });
    }

    badgeEl.textContent = preset.badge;
    renderQuickChips();

    function refreshSelectionBadge() {
      var nextKind = detectEditorType();
      if (nextKind !== kind) {
        kind = nextKind;
        preset = PROMPTS[kind] || PROMPTS.general;
        renderQuickChips();
      }
      badgeEl.textContent = preset.badge;
      return readDocumentSelection().then(function (sel) {
        cachedSelection = sel;
        if (sel) {
          selStatusEl.textContent = 'Selected: "' + (sel.length > 26 ? sel.slice(0, 26) + '…' : sel) + '"';
        } else {
          selStatusEl.textContent = 'Document-aware edit mode';
        }
        return sel;
      });
    }

    // Keep selection fresh while the floating window is open (before focus moves to textarea)
    setInterval(function () {
      if (win.classList.contains('open') && document.activeElement !== inputEl) {
        refreshSelectionBadge();
      }
    }, 900);

    directChk.addEventListener('change', function () {
      sendBtn.textContent = directChk.checked ? 'Apply' : 'Send';
    });

    function toggleWin() {
      var opening = !win.classList.contains('open');
      win.classList.toggle('open');
      if (opening) {
        refreshSelectionBadge();
        inputEl.focus();
      }
    }
    window._ieToggleAIWin = toggleWin;

    makeDraggable(fab, fab, function (x, y) {
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: x, y: y })); } catch (e) {}
    }, toggleWin);

    makeDraggable(win, win.querySelector('#ie-ai-drag-head'), null, null);

    win.querySelector('#ie-ai-close').addEventListener('click', function () {
      win.classList.remove('open');
    });

    function addMsg(role, text, opts) {
      opts = opts || {};
      var div = document.createElement('div');
      div.className = 'ie-ai-msg ' + (role === 'user' ? 'user' : 'bot');
      var body = document.createElement('div');
      body.textContent = text;
      div.appendChild(body);

      if (role !== 'user' && (opts.actionObj || opts.showOpenSettings)) {
        var acts = document.createElement('div');
        acts.className = 'ie-ai-actions';
        if (opts.actionObj && opts.actionObj.action !== 'reply') {
          var applyBtn = document.createElement('button');
          applyBtn.type = 'button';
          applyBtn.className = 'ie-ai-act primary';
          applyBtn.textContent = opts.applied ? 'Applied ✓ (Re-apply)' : 'Apply to document';
          applyBtn.addEventListener('click', async function () {
            var res = await executeEditAction(opts.actionObj, detectEditorType());
            applyBtn.textContent = res.ok ? 'Applied ✓' : ('Could not apply: ' + (res.summary || 'try Copy'));
          });
          acts.appendChild(applyBtn);

          var copyText = opts.actionObj.replace != null ? opts.actionObj.replace : (opts.actionObj.text || body.textContent);
          var cp = document.createElement('button');
          cp.type = 'button';
          cp.className = 'ie-ai-act';
          cp.textContent = 'Copy';
          cp.addEventListener('click', function () {
            navigator.clipboard.writeText(copyText).then(function () {
              cp.textContent = 'Copied!';
              setTimeout(function () { cp.textContent = 'Copy'; }, 1500);
            }).catch(function () {});
          });
          acts.appendChild(cp);
        }
        if (opts.showOpenSettings) {
          var openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'ie-ai-act primary';
          openBtn.textContent = 'Open File → AI Settings';
          openBtn.addEventListener('click', function () {
            win.classList.remove('open');
            if (typeof window._ieOpenFileAI === 'function') window._ieOpenFileAI();
          });
          acts.appendChild(openBtn);
        }
        div.appendChild(acts);
      }

      msgsBox.appendChild(div);
      msgsBox.scrollTop = msgsBox.scrollHeight;
      return { div: div, body: body };
    }

    addMsg('bot', 'Read, edit, replace, or delete anything across Word, Excel, Presentation, PDF, and Images (e.g. "Change Erhuhu Otega to Kelly Ibama" or "Delete …"). Press Ctrl+Z anytime to undo!');

    async function send() {
      var instruction = inputEl.value.trim();
      var attachedUrl = pendingImageDataUrl;
      var attachedLabel = pendingImageName;
      if (!instruction && !attachedUrl) return;
      inputEl.value = '';
      if (attachedUrl) clearPendingImage();

      kind = detectEditorType();
      preset = PROMPTS[kind] || PROMPTS.general;
      badgeEl.textContent = preset.badge;

      // Direct image insertion shortcut if user attached an image and asks to insert/add/place it
      if (attachedUrl && (!instruction || /^(insert|add|place|put)\b/i.test(instruction))) {
        addMsg('user', (instruction || 'Insert image') + ' [' + attachedLabel + ']');
        var insRes = await insertImageToDocument(attachedUrl, kind);
        addMsg('bot', insRes.summary || (insRes.ok ? 'Inserted image into document.' : 'Could not insert image.'));
        return;
      }

      var liveSel = await readDocumentSelection();
      var sel = liveSel || cachedSelection;
      addMsg('user', instruction + (sel ? '\n[Selection: "' + (sel.length > 60 ? sel.slice(0, 60) + '…' : sel) + '"]' : '') + (attachedUrl ? '\n[Image: ' + attachedLabel + ']' : ''));

      var cfg = loadConfig();
      var p = getProvider(cfg.provider || 'openai');
      var useManaged = serverManaged && !cfg.apiKey && !p.noKeyRequired;

      if (!useManaged && !cfg.apiKey && !p.noKeyRequired) {
        addMsg('bot', 'No AI provider is configured yet. Open File → AI to choose a provider or sign in with OpenRouter.', { showOpenSettings: true });
        return;
      }

      var endpoint = useManaged ? '/elixir-ai/v1/chat/completions' : (cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions');
      var isLocalProvider = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(endpoint);
      if (!isLocalProvider && typeof navigator !== 'undefined' && navigator.onLine === false) {
        addMsg('bot', 'You are currently offline. ieWorkspace lets you edit documents offline, but cloud AI features require an internet connection (or a local Ollama model in File → AI).');
        return;
      }

      var directMode = directChk.checked;
      // If the user explicitly asks to rename/replace/change/delete across the document, ALWAYS use full-document scan mode (even if text was previously highlighted)
      var isDocWideEdit = /\b(rename|replace|change|swap|substitute|update|delete|remove)\b/i.test(instruction);
      var useSelectionMode = !!sel && !isDocWideEdit;
      var docContext = !useSelectionMode ? await readDocumentContext(kind) : '';
      var sysPrompt = !directMode ? preset.chatSystem : (useSelectionMode ? preset.selectionSystem : preset.docSystem);
      var userText = useSelectionMode
        ? ('Highlighted text:\n"""\n' + sel + '\n"""\n\nInstruction: ' + instruction)
        : (docContext
            ? ('Current document text:\n"""\n' + docContext + '\n"""\n\nInstruction: ' + instruction + (sel ? ('\n(Currently selected text: "' + sel + '")') : ''))
            : (instruction + (sel ? ('\n(Currently selected text: "' + sel + '")') : '')));

      // Include visual page/image context when user attached an image, asks about visuals/images, or page has little selectable text (scanned PDF)
      var wantsVisual = !!attachedUrl ||
        /\b(image|photo|picture|logo|chart|diagram|screenshot|scan|scanned|visual|banner|letterhead|color|colour|look|see|read this)\b/i.test(instruction) ||
        (!sel && docContext.length < 40);
      var visualDataUrl = attachedUrl || (wantsVisual ? captureDocumentVisual() : '');

      var currentUserMessage = visualDataUrl
        ? {
            role: 'user',
            content: [
              { type: 'text', text: userText },
              { type: 'image_url', image_url: { url: visualDataUrl } }
            ]
          }
        : { role: 'user', content: userText };

      history.push({ role: 'user', content: userText });
      var thinking = addMsg('bot', directMode ? 'Editing document…' : 'Thinking…');
      sendBtn.disabled = true;

      try {
        var headers = { 'Content-Type': 'application/json' };
        if (!useManaged && cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;

        var priorHistory = history.slice(-6, -1);
        var modelName = cfg.model || p.models[0];

        async function callAi(msgObj) {
          var r = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({
              model: modelName,
              messages: [{ role: 'system', content: sysPrompt }].concat(priorHistory).concat([msgObj])
            })
          });
          var d = await r.json().catch(function () { return {}; });
          return { res: r, data: d };
        }

        var out = await callAi(currentUserMessage);
        // Graceful fallback if the selected model is text-only and rejects image_url
        if (!out.res.ok && visualDataUrl && (out.res.status === 400 || out.res.status === 422)) {
          out = await callAi({ role: 'user', content: userText });
        }

        if (!out.res.ok) throw new Error((out.data && out.data.error && out.data.error.message) || ('HTTP ' + out.res.status));
        var rawReply = (out.data.choices && out.data.choices[0] && out.data.choices[0].message && out.data.choices[0].message.content) || '';
        history.push({ role: 'assistant', content: rawReply });

        thinking.div.remove();

        if (!directMode) {
          appendJournal({ when: new Date().toLocaleString(), editor: preset.badge, model: modelName, instruction: instruction, result: 'chat' });
          addMsg('bot', rawReply.trim() || 'No response received.', { actionObj: { action: 'insert', text: rawReply.trim() }, applied: false });
          return;
        }

        var actionObj = parseAiAction(rawReply, useSelectionMode);
        // In PDF and Presentation, clicking into the AI chat box blurs the text box, so replacing a selection MUST use in-place text-box search-and-replace instead of pasting a floating box!
        if (useSelectionMode && (kind === 'pdf' || kind === 'slide') && actionObj.action === 'insert' && sel) {
          actionObj = { action: 'replace', find: sel, replace: actionObj.text || '' };
        }
        if (actionObj.action === 'reply') {
          appendJournal({ when: new Date().toLocaleString(), editor: preset.badge, model: modelName, instruction: instruction, result: 'replied' });
          addMsg('bot', actionObj.text || rawReply.trim());
        } else {
          var applyRes = await executeEditAction(actionObj, kind);
          appendJournal({ when: new Date().toLocaleString(), editor: preset.badge, model: modelName, instruction: instruction, result: applyRes.ok ? 'applied' : 'failed' });
          var displayMsg = (actionObj.action === 'replace' || actionObj.action === 'delete')
            ? (applyRes.summary || (actionObj.action === 'delete' ? 'Deleted content.' : ('Replaced "' + actionObj.find + '" → "' + actionObj.replace + '"')))
            : (actionObj.text || rawReply.trim());
          addMsg('bot', displayMsg, { actionObj: actionObj, applied: !!applyRes.ok });
        }
      } catch (err) {
        var msg = err && err.message ? err.message : String(err);
        if (!isLocalProvider && /failed to fetch|networkerror|load failed/i.test(msg)) {
          thinking.body.textContent = 'Could not reach the AI service. Please check your internet connection (offline document editing still works, and local Ollama works offline).';
        } else {
          thinking.body.textContent = 'AI request failed: ' + msg;
        }
      } finally {
        sendBtn.disabled = false;
        msgsBox.scrollTop = msgsBox.scrollHeight;
      }
    }

    sendBtn.addEventListener('click', send);
    window._ieRunAIInstruction = function (text) {
      if (!win.classList.contains('open')) {
        win.classList.add('open');
        refreshSelectionBadge();
      }
      inputEl.value = String(text || '');
      send();
    };
    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
