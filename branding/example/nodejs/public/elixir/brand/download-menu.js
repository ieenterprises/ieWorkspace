/* ieWorkspace Desktop & Mobile Download Dropdown — non-invasive Home header widget */
(function () {
  'use strict';

  // Ensure Home/non-editor pages use the round Business Logo, and /editor pages use the badged Document+Logo favicon (word/cell/slide/pdf)
  try {
    function applyIeFavicon() {
      if (document.getElementById('ie-scan-overlay')) return; // Scan modal owns favicon (/images/scan.ico) while open
      var head = document.head || document.getElementsByTagName('head')[0];
      if (!head) return;
      var isEditor = /^\/(?:example\/)?editor\b/.test(window.location.pathname);
      var desiredHref = '/elixir/brand/icon-192.png?v=3';
      var desiredType = 'image/png';
      if (isEditor) {
        var qs = new URLSearchParams(window.location.search || '');
        var fn = (qs.get('fileName') || qs.get('fileExt') || document.title || '').toLowerCase();
        var docKind = 'word';
        if (/\.(xlsx|xls|ods|csv)\b/.test(fn)) docKind = 'cell';
        else if (/\.(pptx|ppt|odp)\b/.test(fn)) docKind = 'slide';
        else if (/\.pdf\b/.test(fn)) docKind = 'pdf';
        desiredHref = '/images/' + docKind + '.ico?v=3';
        desiredType = 'image/x-icon';
      }
      var cur = head.querySelector('link[rel="icon"]');
      if (cur && cur.getAttribute('href') === desiredHref) return;
      var oldIcons = head.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]');
      for (var oi = 0; oi < oldIcons.length; oi++) oldIcons[oi].remove();
      var link = document.createElement('link');
      link.rel = 'icon';
      link.type = desiredType;
      link.href = desiredHref;
      head.appendChild(link);
      if (!isEditor && !head.querySelector('link[rel="apple-touch-icon"]')) {
        var appleIcon = document.createElement('link');
        appleIcon.rel = 'apple-touch-icon';
        appleIcon.href = '/elixir/brand/icon-192.png?v=3';
        head.appendChild(appleIcon);
      }
    }
    window._ieApplyFavicon = applyIeFavicon;
    applyIeFavicon();
    document.addEventListener('DOMContentLoaded', applyIeFavicon);
    setTimeout(applyIeFavicon, 800);
    setTimeout(applyIeFavicon, 2500);
  } catch (e) {}

  var RELEASE_BASE = 'https://github.com/ieenterprises/ieWorkspace/releases/latest/download';

  var DOWNLOADS = [
    {
      id: 'windows',
      label: 'Windows',
      detail: 'Windows (x64 / x86) · .exe installer',
      href: RELEASE_BASE + '/ieWorkspace-0.9.4-win-x64.exe',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.55 10.35 4.5v7.05H3V5.55zm8.25-1.18L21 3v8.55h-9.75V4.37zM3 12.45h7.35v7.05L3 18.45v-6zm8.25 0H21V21l-9.75-1.37V12.45z"/></svg>'
    },
    {
      id: 'macos',
      label: 'macOS',
      detail: 'Apple Silicon · .dmg disk image',
      href: RELEASE_BASE + '/ieWorkspace-0.9.4-mac-arm64.dmg',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.67-.81 1.12-1.94 1-3.08-.96.04-2.13.64-2.82 1.45-.61.7-.114 1.85-.99 2.96 1.07.08 2.15-.52 2.81-1.33z"/></svg>'
    },
    {
      id: 'linux',
      label: 'Linux',
      detail: 'Linux (64-bit) · .AppImage',
      href: RELEASE_BASE + '/ieWorkspace-0.9.4-x86_64.AppImage',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a4.5 4.5 0 0 0-4.5 4.5c0 1.4.4 2.7 1.1 3.8-.9 1.3-1.6 3-1.6 4.7 0 2.1 1.2 3.8 3 4.5-.2.5-.3 1-.3 1.5h4.6c0-.5-.1-1-.3-1.5 1.8-.7 3-2.4 3-4.5 0-1.7-.7-3.4-1.6-4.7.7-1.1 1.1-2.4 1.1-3.8A4.5 4.5 0 0 0 12 2zm-1.5 4.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm3 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM12 10c1.2 0 2 .6 2 1.2 0 .5-.9 1-2 1s-2-.5-2-1c0-.6.8-1.2 2-1.2z"/></svg>'
    },
    {
      id: 'android',
      label: 'Android',
      detail: 'Android · .apk installer',
      href: RELEASE_BASE + '/ieWorkspace-0.9.4-android.apk',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 9.48l1.84-3.18a.49.49 0 0 0-.18-.67.49.49 0 0 0-.67.18l-1.86 3.22A11.3 11.3 0 0 0 12 8c-1.72 0-3.33.38-4.73 1.03L5.41 5.81a.49.49 0 0 0-.67-.18.49.49 0 0 0-.18.67L6.4 9.48A10.7 10.7 0 0 0 1 18h22a10.7 10.7 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>'
    },
    {
      id: 'ios',
      label: 'iOS (iPhone / iPad)',
      detail: 'Apple iOS · .ipa package',
      href: RELEASE_BASE + '/ieWorkspace-0.9.4-ios.ipa',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.67-.81 1.12-1.94 1-3.08-.96.04-2.13.64-2.82 1.45-.61.7-.114 1.85-.99 2.96 1.07.08 2.15-.52 2.81-1.33z"/></svg>'
    }
  ];

  function injectStyles() {
    if (document.getElementById('ie-download-style')) return;
    var style = document.createElement('style');
    style.id = 'ie-download-style';
    style.textContent =
      '.topbar .account{display:inline-flex;align-items:center;gap:10px;}' +
      '.ie-dl-wrap{position:relative;display:inline-flex;align-items:center;}' +
      '.ie-dl-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border:1px solid #0082c9;border-radius:6px;background:#0082c9;color:#ffffff;font:600 13px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;transition:background .15s,border-color .15s,box-shadow .15s;white-space:nowrap;}' +
      '.ie-dl-btn:hover,.ie-dl-btn:focus-visible{background:#006da8;border-color:#006da8;outline:none;box-shadow:0 0 0 2px rgba(0,130,201,.22);}' +
      '.ie-dl-btn svg{flex-shrink:0;}' +
      '.ie-dl-caret{transition:transform .15s;}' +
      '.ie-dl-wrap.open .ie-dl-caret{transform:rotate(180deg);}' +
      '.ie-dl-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:255px;background:#ffffff;border:1px solid rgba(0,0,0,.12);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.14);padding:6px;z-index:1000;display:none;}' +
      '.ie-dl-wrap.open .ie-dl-menu{display:block;}' +
      '.ie-dl-header{padding:6px 10px 4px;font:600 11px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#666;}' +
      '.ie-dl-item{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:7px;text-decoration:none;color:#1d1d1f;transition:background .12s;}' +
      '.ie-dl-item:hover,.ie-dl-item:focus-visible{background:#f0f7fc;outline:none;}' +
      '.ie-dl-icon{width:30px;height:30px;border-radius:7px;background:#eef6fb;color:#0082c9;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.ie-dl-text{display:flex;flex-direction:column;gap:2px;min-width:0;}' +
      '.ie-dl-title{font:600 13px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;}' +
      '.ie-dl-sub{font:400 11.5px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#60656c;}' +
      '@media (max-width:600px){.ie-dl-btn span.ie-dl-label{display:none;}.ie-dl-btn{padding:0 10px;}}' +
      '.ie-bulk-bar{display:none;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;margin:8px 0 10px;border:1px solid #cfe4f5;border-radius:8px;background:#f0f7fc;font:500 13px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1f;}' +
      '.ie-bulk-bar.show{display:flex;flex-wrap:wrap;}' +
      '.ie-bulk-actions{display:inline-flex;align-items:center;gap:8px;}' +
      '.ie-bulk-btn{height:30px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#1d1d1f;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-bulk-btn:hover{background:#f3f4f6;}' +
      '.ie-bulk-btn.danger{border-color:#fca5a5;color:#b91c1c;}' +
      '.ie-bulk-btn.danger:hover{background:#fef2f2;}' +
      '.ie-chk-col{width:34px;text-align:center;padding:0 4px !important;}' +
      '.ie-row-chk,.ie-all-chk{width:15px;height:15px;cursor:pointer;accent-color:#0082c9;}' +
      'dialog#name-dialog,dialog.name-dialog,#connect-card,.connect-card{display:none!important;visibility:hidden!important;}' +
      '.ie-mob-meta{display:none;font:400 11.5px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#64748b;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      'html.ie-android-app #ie-dl-wrap{display:none!important;}' +
      /* Tablet (769px - 1024px) */
      '@media (min-width:769px) and (max-width:1024px){' +
        '#tiles.tiles{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(148px,1fr))!important;gap:14px!important;}' +
        '#tiles.tiles .tile{width:100%!important;min-width:0!important;}' +
        'table#files th.c-mod,table#files td.c-mod{width:128px!important;white-space:nowrap;}' +
        'table#files th.c-size,table#files td.c-size{width:76px!important;white-space:nowrap;}' +
        'table#files th.c-act,table#files td.c-act{width:40px!important;}' +
      '}' +
      /* Phone / Compact Mobile (<= 768px) — native Android/iOS app layout */
      '@media (max-width:768px){' +
        'body{overflow-x:hidden!important;}' +
        'header.topbar{display:flex!important;align-items:center!important;gap:8px!important;padding:8px 12px!important;height:54px!important;box-sizing:border-box!important;background:#ffffff!important;border-bottom:1px solid #e5e7eb!important;}' +
        'header.topbar .brand{flex-shrink:0!important;gap:6px!important;}' +
        'header.topbar .search{flex:1 1 auto!important;min-width:0!important;margin:0!important;}' +
        'header.topbar .search kbd,header.topbar .search .kbd{display:none!important;}' +
        'header.topbar .account{flex-shrink:0!important;gap:6px!important;}' +
        '.layout{display:block!important;grid-template-columns:1fr!important;padding-bottom:74px!important;min-height:calc(100dvh - 54px)!important;}' +
        'main{padding:14px 12px 20px!important;max-width:100%!important;box-sizing:border-box!important;}' +
        'nav.rail{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100%!important;height:60px!important;z-index:950!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-around!important;background:#ffffff!important;border-top:1px solid #e2e8f0!important;border-right:none!important;padding:4px 4px env(safe-area-inset-bottom,4px)!important;box-shadow:0 -2px 12px rgba(15,23,42,.06)!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;}' +
        'nav.rail::-webkit-scrollbar{display:none!important;}' +
        'nav.rail .rail-sep,nav.rail .rail-fill,nav.rail .rail-install,nav.rail #install-app{display:none!important;}' +
        'nav.rail .rail-item{flex:1 0 46px!important;min-width:44px!important;height:50px!important;padding:4px 2px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;border-radius:10px!important;font-size:10.5px!important;line-height:1.1!important;white-space:nowrap!important;}' +
        '#tiles.tiles{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important;width:100%!important;}' +
        '#tiles.tiles .tile{width:100%!important;min-width:0!important;max-width:none!important;}' +
        '#tiles.tiles .thumb{width:100%!important;aspect-ratio:3/3.6!important;height:auto!important;}' +
        '.recent-head{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;margin-bottom:10px!important;}' +
        '#recent-title{order:1!important;margin:0 auto 0 0!important;font-size:17px!important;}' +
        '.recent-head .recent-fill{display:none!important;}' +
        '.recent-head > button,.recent-head > label,.recent-head > .upload-wrap{order:2!important;}' +
        '#chips.chips{order:3!important;width:100%!important;display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:7px!important;padding:2px 0 4px!important;-webkit-overflow-scrolling:touch;scrollbar-width:none;}' +
        '#chips.chips::-webkit-scrollbar{display:none;}' +
        '#chips.chips .chip{flex:0 0 auto!important;white-space:nowrap!important;padding:5px 12px!important;font-size:12.5px!important;}' +
        'table#files{width:100%!important;table-layout:fixed!important;border-collapse:collapse!important;}' +
        'table#files th.c-mod,table#files td.c-mod,table#files th.c-size,table#files td.c-size{display:none!important;}' +
        'table#files th.ie-chk-col,table#files td.ie-chk-col{width:34px!important;}' +
        'table#files th.c-name,table#files td.c-name{width:auto!important;max-width:none!important;overflow:hidden!important;}' +
        'table#files td.c-name a,table#files td.c-name .file-link{display:flex!important;align-items:center!important;gap:10px!important;min-width:0!important;width:100%!important;}' +
        'table#files td.c-name .ie-name-wrap{min-width:0!important;flex:1 1 auto!important;overflow:hidden!important;}' +
        'table#files td.c-name .ie-name-title{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-weight:600!important;font-size:13.5px!important;color:#1d1d1f!important;}' +
        'table#files th.c-act,table#files td.c-act{width:40px!important;text-align:right!important;padding-right:6px!important;}' +
        '.ie-mob-meta{display:block!important;}' +
        '.account-panel{right:8px!important;left:8px!important;width:auto!important;max-width:calc(100vw - 16px)!important;}' +
      '}';
    document.head.appendChild(style);
  }

  function mount() {
    if (document.getElementById('ie-dl-wrap')) return;
    if (/;\s*wv\)/i.test(navigator.userAgent || '')) {
      document.documentElement.classList.add('ie-android-app');
    }
    var account = document.querySelector('header.topbar .account');
    if (!account) return;

    injectStyles();

    var wrap = document.createElement('div');
    wrap.id = 'ie-dl-wrap';
    wrap.className = 'ie-dl-wrap';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ie-dl-btn';
    btn.id = 'ie-dl-btn';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'ie-dl-menu');
    btn.title = 'Download ieWorkspace';
    btn.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
      '<span class="ie-dl-label">Download</span>' +
      '<svg class="ie-dl-caret" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

    var menu = document.createElement('div');
    menu.id = 'ie-dl-menu';
    menu.className = 'ie-dl-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-labelledby', 'ie-dl-btn');

    var header = document.createElement('div');
    header.className = 'ie-dl-header';
    header.textContent = 'Download ieWorkspace';
    menu.appendChild(header);

    DOWNLOADS.forEach(function (item) {
      var a = document.createElement('a');
      a.className = 'ie-dl-item';
      a.href = item.href;
      a.setAttribute('role', 'menuitem');
      a.setAttribute('download', '');
      a.setAttribute('rel', 'noopener noreferrer');
      a.innerHTML =
        '<span class="ie-dl-icon">' + item.icon + '</span>' +
        '<span class="ie-dl-text">' +
          '<span class="ie-dl-title">' + item.label + '</span>' +
          '<span class="ie-dl-sub">' + item.detail + '</span>' +
        '</span>';
      a.addEventListener('click', function () {
        closeMenu();
      });
      menu.appendChild(a);
    });

    function closeMenu() {
      wrap.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }

    function toggleMenu(e) {
      e.stopPropagation();
      var isOpen = wrap.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    btn.addEventListener('click', toggleMenu);
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    account.insertBefore(wrap, account.firstChild);

    // Also keep "Blank PDF form" visible under Start new on Home & New views
    function syncBlankPdfTile() {
      var pdfTile = document.querySelector('#tiles .tile-blank[data-type="pdf"]');
      if (!pdfTile) return;
      var h = (window.location.hash || '#home').toLowerCase();
      if (h === '' || h === '#' || h === '#home' || h === '#new' || h === '#pdf') {
        pdfTile.hidden = false;
        pdfTile.style.display = '';
      }
    }
    syncBlankPdfTile();
    window.addEventListener('hashchange', function () { setTimeout(syncBlankPdfTile, 30); });
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.rail-item')) {
        setTimeout(syncBlankPdfTile, 30);
      }
    });

    // Multi-select checkboxes + bulk actions (Open, Download, Delete) for Recent documents
    function setupRecentMultiSelect() {
      var tbody = document.getElementById('files-body');
      if (!tbody) return;
      var table = tbody.closest('table');
      if (!table || table.getAttribute('data-ie-multi') === '1') return;
      table.setAttribute('data-ie-multi', '1');

      var theadRow = table.querySelector('thead tr');
      var selectAll = null;
      if (theadRow && !theadRow.querySelector('.ie-chk-col')) {
        var th = document.createElement('th');
        th.className = 'ie-chk-col';
        th.innerHTML = '<input type="checkbox" class="ie-all-chk" aria-label="Select all documents" />';
        theadRow.insertBefore(th, theadRow.firstChild);
        selectAll = th.querySelector('.ie-all-chk');
      }

      var bar = document.createElement('div');
      bar.className = 'ie-bulk-bar';
      bar.id = 'ie-bulk-bar';
      bar.innerHTML =
        '<span id="ie-bulk-count">0 selected</span>' +
        '<div class="ie-bulk-actions">' +
          '<button type="button" class="ie-bulk-btn" data-bulk="open">Open</button>' +
          '<button type="button" class="ie-bulk-btn" data-bulk="download">Download</button>' +
          '<button type="button" class="ie-bulk-btn danger" data-bulk="delete">Delete</button>' +
          '<button type="button" class="ie-bulk-btn" data-bulk="clear">Clear</button>' +
        '</div>';
      table.parentNode.insertBefore(bar, table);

      function getRowName(tr) {
        if (tr.dataset && tr.dataset.name) return tr.dataset.name;
        var link = tr.querySelector('a[href*="fileName="]');
        if (link) {
          try {
            var u = new URL(link.getAttribute('href'), window.location.href);
            var fn = u.searchParams.get('fileName');
            if (fn) return fn;
          } catch (e) {}
        }
        var nameEl = tr.querySelector('.file-name, a, td:nth-child(2)');
        return nameEl ? nameEl.textContent.trim() : '';
      }

      function getSelectedNames() {
        var checks = tbody.querySelectorAll('.ie-row-chk:checked');
        var names = [];
        for (var i = 0; i < checks.length; i++) {
          var tr = checks[i].closest('tr');
          var n = tr ? getRowName(tr) : '';
          if (n) names.push(n);
        }
        return names;
      }

      function updateBar() {
        var names = getSelectedNames();
        bar.querySelector('#ie-bulk-count').textContent = names.length + ' document' + (names.length === 1 ? '' : 's') + ' selected';
        bar.classList.toggle('show', names.length > 0);
        if (selectAll) {
          var total = tbody.querySelectorAll('.ie-row-chk').length;
          selectAll.checked = total > 0 && names.length === total;
          selectAll.indeterminate = names.length > 0 && names.length < total;
        }
      }

      function decorateRows() {
        var rows = tbody.querySelectorAll('tr');
        for (var i = 0; i < rows.length; i++) {
          var tr = rows[i];
          if (!tr.querySelector('.ie-chk-col')) {
            var td = document.createElement('td');
            td.className = 'ie-chk-col';
            var chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'ie-row-chk';
            chk.setAttribute('aria-label', 'Select ' + (getRowName(tr) || 'document'));
            chk.addEventListener('click', function (e) { e.stopPropagation(); });
            chk.addEventListener('change', updateBar);
            td.appendChild(chk);
            tr.insertBefore(td, tr.firstChild);
          }
          var nameCell = tr.querySelector('td.c-name');
          if (nameCell && !nameCell.querySelector('.ie-mob-meta')) {
            var modText = (tr.querySelector('td.c-mod') && tr.querySelector('td.c-mod').textContent || '').trim();
            var sizeText = (tr.querySelector('td.c-size') && tr.querySelector('td.c-size').textContent || '').trim();
            var metaParts = [];
            if (modText) metaParts.push(modText);
            if (sizeText) metaParts.push(sizeText);
            var link = nameCell.querySelector('a, button');
            if (link && metaParts.length) {
              var textWrap = document.createElement('span');
              textWrap.className = 'ie-name-wrap';
              var titleSpan = document.createElement('span');
              titleSpan.className = 'ie-name-title';
              var kids = Array.prototype.slice.call(link.childNodes);
              kids.forEach(function (k) {
                if (k.nodeType === 1 && (k.tagName === 'SVG' || k.tagName === 'svg' || (k.classList && k.classList.contains('ic')))) return;
                titleSpan.appendChild(k);
              });
              var metaSpan = document.createElement('span');
              metaSpan.className = 'ie-mob-meta';
              metaSpan.textContent = metaParts.join(' · ');
              textWrap.appendChild(titleSpan);
              textWrap.appendChild(metaSpan);
              link.appendChild(textWrap);
            }
          }
        }
        updateBar();
      }

      if (selectAll) {
        selectAll.addEventListener('change', function () {
          var checks = tbody.querySelectorAll('.ie-row-chk');
          for (var i = 0; i < checks.length; i++) checks[i].checked = selectAll.checked;
          updateBar();
        });
      }

      bar.addEventListener('click', async function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-bulk]') : null;
        if (!b) return;
        var act = b.getAttribute('data-bulk');
        var names = getSelectedNames();
        if (act === 'clear') {
          var checks = tbody.querySelectorAll('.ie-row-chk');
          for (var i = 0; i < checks.length; i++) checks[i].checked = false;
          updateBar();
          return;
        }
        if (!names.length) return;
        if (act === 'open') {
          names.forEach(function (n) {
            window.open('editor?fileName=' + encodeURIComponent(n), '_blank', 'noopener');
          });
        } else if (act === 'download') {
          names.forEach(function (n, idx) {
            setTimeout(function () {
              var a = document.createElement('a');
              a.href = 'download?fileName=' + encodeURIComponent(n);
              a.download = n;
              document.body.appendChild(a);
              a.click();
              a.remove();
            }, idx * 250);
          });
        } else if (act === 'delete') {
          if (!window.confirm('Delete ' + names.length + ' selected document(s) permanently?')) return;
          for (var d = 0; d < names.length; d++) {
            try {
              await fetch('file?filename=' + encodeURIComponent(names[d]), { method: 'DELETE' });
            } catch (err) {}
          }
          window.location.reload();
        }
      });

      decorateRows();
      var mo = new MutationObserver(function () { decorateRows(); });
      mo.observe(tbody, { childList: true });
    }

    setupRecentMultiSelect();

    // Short, crisp labels for rail app icons (Doc, Sheet, Slide, PDF) & category filter chips (All, Docs, Sheets, Slides, PDFs)
    (function shortenMobileAndCategoryLabels() {
      var railMap = { word: 'Doc', cell: 'Sheet', slide: 'Slide', pdf: 'PDF' };
      var railItems = document.querySelectorAll('nav.rail .rail-item[data-type], nav.rail .rail-item[data-view]');
      for (var i = 0; i < railItems.length; i++) {
        var key = railItems[i].getAttribute('data-type') || railItems[i].getAttribute('data-view');
        if (railMap[key]) {
          var sp = railItems[i].querySelector('span');
          if (sp) sp.textContent = railMap[key];
        }
      }
      var chipMap = { word: 'Docs', cell: 'Sheets', slide: 'Slides', pdf: 'PDFs' };
      var chips = document.querySelectorAll('#chips .chip[data-filter]');
      for (var j = 0; j < chips.length; j++) {
        var fk = chips[j].getAttribute('data-filter');
        if (chipMap[fk]) chips[j].textContent = chipMap[fk];
      }
    })();

    // Open documents in the SAME tab on Web & Android (instead of spawning new tabs)
    (function setupSameTabNavigation() {
      function stripBlankTargets(root) {
        var links = (root || document).querySelectorAll('a[target="_blank"]');
        for (var i = 0; i < links.length; i++) {
          var a = links[i];
          if (a.closest('#ie-dl-wrap')) continue; // keep external GitHub installer downloads untouched
          var href = a.getAttribute('href') || '';
          if (/(^|\/)(editor|create)\b/i.test(href) || !/^https?:\/\//i.test(href)) {
            a.removeAttribute('target');
          }
        }
      }
      stripBlankTargets(document);
      var linkMo = new MutationObserver(function () { stripBlankTargets(document); });
      linkMo.observe(document.body, { childList: true, subtree: true });

      var origOpen = window.open;
      if (typeof origOpen === 'function') {
        window.open = function (url, target, features) {
          var s = String(url || '');
          if (s && (/(^|\/)(editor|create)\b/i.test(s) || s.indexOf(window.location.origin + '/editor') === 0)) {
            window.location.href = s;
            return window;
          }
          return origOpen.apply(this, arguments);
        };
      }
    })();

    // Sync signed-in ieWorkspace user, completely block anonymous "What's your name?" modal, and add Sign out
    (function setupWebAuthProfile() {
      // Block showModal() for the legacy name prompt so it never flashes
      if (window.HTMLDialogElement && HTMLDialogElement.prototype.showModal && !HTMLDialogElement.prototype._iePatched) {
        var origShowModal = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function () {
          var txt = (this && this.textContent) || '';
          if (this && (this.id === 'name-dialog' || /What.{1,3}s your name/i.test(txt))) {
            this.removeAttribute('open');
            this.style.display = 'none';
            return;
          }
          return origShowModal.apply(this, arguments);
        };
        HTMLDialogElement.prototype._iePatched = true;
      }

      function dismissNameDialog() {
        var dlgs = document.querySelectorAll('dialog');
        for (var i = 0; i < dlgs.length; i++) {
          var txt = dlgs[i].textContent || '';
          if (dlgs[i].id === 'name-dialog' || /What.{1,3}s your name/i.test(txt)) {
            dlgs[i].style.display = 'none';
            try { if (dlgs[i].open) dlgs[i].close(); } catch (e) { dlgs[i].removeAttribute('open'); }
          }
        }
      }
      dismissNameDialog();
      var mo = new MutationObserver(dismissNameDialog);
      mo.observe(document.body, { childList: true, attributes: true, subtree: true, attributeFilter: ['open'] });

      fetch('/api/auth/me', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !data.authenticated || !data.user) return;
          var currentUser = data.user;

          function applyUserToHeader(u) {
            currentUser = u;
            try { localStorage.setItem('ieworkspace-user', JSON.stringify(u)); } catch (e) {}
            var initials = (u.name || u.email || 'U').trim().split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
            var btn = document.getElementById('account-btn');
            if (btn) {
              btn.title = u.name + ' (' + u.email + ')';
              btn.setAttribute('aria-label', 'Account: ' + u.name);
              var av = btn.querySelector('.avatar');
              if (av) av.textContent = initials;
            }
            var panel = document.getElementById('account-panel');
            if (panel) {
              var bigAv = panel.querySelector('.avatar, .acct-avatar');
              if (bigAv) bigAv.textContent = initials;
              var nameEl = panel.querySelector('.acct-name, strong, h2, h3');
              if (nameEl) nameEl.textContent = u.name;
              var subEl = panel.querySelector('.acct-sub');
              if (subEl) subEl.textContent = u.email;
              var footName = panel.querySelector('#ie-web-signout-name');
              var footEmail = panel.querySelector('#ie-web-signout-email');
              if (footName) footName.textContent = u.name;
              if (footEmail) footEmail.textContent = u.email;
            }
          }

          function openSubscriptionModal() {
            var old = document.getElementById('ie-sub-modal');
            if (old) old.remove();
            var plan = (currentUser.subscription || 'free').toLowerCase();
            var isPro = plan !== 'free';
            var bg = document.createElement('div');
            bg.id = 'ie-sub-modal';
            bg.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.48);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
            bg.innerHTML =
              '<div style="width:440px;max-width:94vw;background:#fff;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.22);padding:24px;color:#1d1d1f;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
                  '<h2 style="margin:0;font-size:19px;font-weight:700;">ieWorkspace Subscription</h2>' +
                  '<button type="button" id="ie-sub-x" style="border:none;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">&times;</button>' +
                '</div>' +
                '<div style="padding:12px 14px;border-radius:10px;background:#f0f7fc;border:1px solid #cfe4f5;margin-bottom:14px;">' +
                  '<div style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#006da8;font-weight:700;">Current Plan</div>' +
                  '<div style="font-size:17px;font-weight:700;margin-top:2px;">' + (isPro ? 'ieWorkspace Pro (Active)' : 'Free — Web Access Only') + '</div>' +
                '</div>' +
                '<p style="margin:0 0 14px;font-size:13.5px;line-height:1.5;color:#475569;">' +
                  (isPro
                    ? 'Your subscription is active. You have full access to ieWorkspace on Web as well as offline apps for Windows, macOS, Linux, and Android.'
                    : 'Your account currently includes full Web access. An active subscription unlocks offline desktop & mobile apps (Windows, macOS, Linux, and Android) tied to your profile.') +
                '</p>' +
                '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
                  '<button type="button" id="ie-sub-close" style="height:36px;padding:0 16px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#1d1d1f;font-weight:600;font-size:13px;cursor:pointer;">Close</button>' +
                '</div>' +
              '</div>';
            bg.addEventListener('click', function (e) { if (e.target === bg) bg.remove(); });
            bg.querySelector('#ie-sub-x').addEventListener('click', function () { bg.remove(); });
            bg.querySelector('#ie-sub-close').addEventListener('click', function () { bg.remove(); });
            document.body.appendChild(bg);
          }

          function openEditProfileModal() {
            var old = document.getElementById('ie-profile-modal');
            if (old) old.remove();
            var bg = document.createElement('div');
            bg.id = 'ie-profile-modal';
            bg.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.48);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
            bg.innerHTML =
              '<div style="width:440px;max-width:94vw;background:#fff;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.22);padding:24px;color:#1d1d1f;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">' +
                  '<h2 style="margin:0;font-size:19px;font-weight:700;">Edit Profile</h2>' +
                  '<button type="button" id="ie-prof-x" style="border:none;background:transparent;font-size:20px;cursor:pointer;color:#64748b;">&times;</button>' +
                '</div>' +
                '<div id="ie-prof-msg" style="display:none;padding:9px 11px;border-radius:8px;font-size:12.5px;margin-bottom:12px;"></div>' +
                '<form id="ie-prof-form" style="display:flex;flex-direction:column;gap:12px;">' +
                  '<label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:#334155;">Full Name' +
                    '<input id="ie-prof-name" type="text" required style="height:38px;padding:0 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;" />' +
                  '</label>' +
                  '<label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:#334155;">Email Address' +
                    '<input id="ie-prof-email" type="email" required style="height:38px;padding:0 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;" />' +
                  '</label>' +
                  '<label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;color:#334155;">New Password <span style="font-weight:400;color:#64748b;">(optional — leave blank to keep current)</span>' +
                    '<input id="ie-prof-pass" type="password" minlength="6" placeholder="At least 6 characters" style="height:38px;padding:0 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;" />' +
                  '</label>' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;margin-top:2px;">' +
                    '<div style="font-size:12.5px;"><strong style="color:#1d1d1f;">Subscription:</strong> <span style="color:#006da8;font-weight:600;">' + ((currentUser.subscription || 'free').toLowerCase() === 'free' ? 'Free (Web)' : 'Pro (Web + Offline)') + '</span></div>' +
                    '<button type="button" id="ie-prof-sub" style="height:30px;padding:0 12px;border:1px solid #0082c9;border-radius:6px;background:#fff;color:#0082c9;font-weight:600;font-size:12px;cursor:pointer;">Subscription</button>' +
                  '</div>' +
                  '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">' +
                    '<button type="button" id="ie-prof-cancel" style="height:36px;padding:0 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#1d1d1f;font-weight:600;font-size:13px;cursor:pointer;">Cancel</button>' +
                    '<button type="submit" id="ie-prof-save" style="height:36px;padding:0 18px;border:none;border-radius:8px;background:#0082c9;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Save changes</button>' +
                  '</div>' +
                '</form>' +
              '</div>';
            bg.querySelector('#ie-prof-name').value = currentUser.name || '';
            bg.querySelector('#ie-prof-email').value = currentUser.email || '';
            bg.addEventListener('click', function (e) { if (e.target === bg) bg.remove(); });
            bg.querySelector('#ie-prof-x').addEventListener('click', function () { bg.remove(); });
            bg.querySelector('#ie-prof-cancel').addEventListener('click', function () { bg.remove(); });
            bg.querySelector('#ie-prof-sub').addEventListener('click', function () { bg.remove(); window.location.href = '/subscribe'; });

            bg.querySelector('#ie-prof-form').addEventListener('submit', async function (e) {
              e.preventDefault();
              var msgEl = bg.querySelector('#ie-prof-msg');
              var saveBtn = bg.querySelector('#ie-prof-save');
              msgEl.style.display = 'none';
              saveBtn.disabled = true;
              saveBtn.textContent = 'Saving…';
              try {
                var payload = {
                  name: bg.querySelector('#ie-prof-name').value.trim(),
                  email: bg.querySelector('#ie-prof-email').value.trim(),
                  password: bg.querySelector('#ie-prof-pass').value
                };
                var res = await fetch('/api/auth/profile', {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload)
                });
                var out = await res.json();
                if (!res.ok || !out.ok) throw new Error((out && out.error) || 'Could not update profile.');
                applyUserToHeader(out.user);
                msgEl.style.background = '#ecfdf5';
                msgEl.style.color = '#065f46';
                msgEl.style.border = '1px solid #a7f3d0';
                msgEl.textContent = 'Profile updated successfully!';
                msgEl.style.display = 'block';
                bg.querySelector('#ie-prof-pass').value = '';
                setTimeout(function () { bg.remove(); }, 900);
              } catch (err) {
                msgEl.style.background = '#fef2f2';
                msgEl.style.color = '#b91c1c';
                msgEl.style.border = '1px solid #fecaca';
                msgEl.textContent = err && err.message ? err.message : 'Update failed.';
                msgEl.style.display = 'block';
              } finally {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save changes';
              }
            });
            document.body.appendChild(bg);
          }

          function customizeAccountAndCloudUI() {
            // 1. Hide the "Open and save your files in your cloud" Home banner card (Connect ieCloud is in Profile)
            var cards = document.querySelectorAll('.nc-card, section, div');
            for (var c = 0; c < cards.length; c++) {
              var el = cards[c];
              if (el.querySelector && el.querySelector('[data-connect="1"]') && /Open and save your files in your cloud/i.test(el.textContent || '')) {
                if (el.children.length <= 5 && el.offsetHeight < 220) el.style.display = 'none';
              }
            }

            // 2. Clean up Connect ieCloud dialog text & default server URL
            var cTitle = document.getElementById('connect-dialog-title');
            if (cTitle) {
              cTitle.textContent = 'Connect ieCloud';
              var dlg = cTitle.closest('dialog, form, div');
              if (dlg) {
                var ps = dlg.querySelectorAll('p');
                for (var pi = 0; pi < ps.length; pi++) {
                  if (/Nextcloud|Murena|murena\.io/i.test(ps[pi].textContent || '')) {
                    ps[pi].textContent = 'Enter the address of your ieCloud server.';
                  }
                }
                var inp = dlg.querySelector('input[type="url"], input[type="text"]');
                if (inp && /murena\.io/i.test(inp.value || '')) {
                  inp.value = 'https://iecloud.apps.iecloudbase.com';
                  inp.placeholder = 'https://iecloud.apps.iecloudbase.com';
                }
              }
            }

            // 3. Clean up Profile dropdown (#account-panel)
            var panel = document.getElementById('account-panel');
            if (!panel) return;
            var items = panel.querySelectorAll('button, label, a, div');
            for (var i = 0; i < items.length; i++) {
              var it = items[i];
              var txt = (it.textContent || '').replace(/\s+/g, ' ').trim();
              if (/^Developer mode$/i.test(txt) && it.tagName !== 'DIV') {
                var row = it.closest('label, button, .acct-row, .acct-item') || it;
                row.style.display = 'none';
                if (row.previousElementSibling && /sep|divider|hr/i.test(row.previousElementSibling.className + ' ' + row.previousElementSibling.tagName)) {
                  row.previousElementSibling.style.display = 'none';
                }
              } else if (/^Connect (Murena Workspace \/ Nextcloud|ieCloud)$/i.test(txt)) {
                var sp = it.querySelector('span');
                if (sp) sp.textContent = 'Connect ieCloud';
              } else if (/^Change name$/i.test(txt) && it.tagName === 'BUTTON' && !it.getAttribute('data-ie-profile-hooked')) {
                it.setAttribute('data-ie-profile-hooked', '1');
                var sp2 = it.querySelector('span');
                if (sp2) sp2.textContent = 'Edit profile';
                it.addEventListener('click', function (ev) {
                  ev.preventDefault();
                  ev.stopPropagation();
                  ev.stopImmediatePropagation();
                  panel.hidden = true;
                  openEditProfileModal();
                }, true);
                // Add Subscription button right after Edit profile
                if (!document.getElementById('ie-acct-sub-btn')) {
                  var subBtn = it.cloneNode(true);
                  subBtn.id = 'ie-acct-sub-btn';
                  subBtn.removeAttribute('data-ie-profile-hooked');
                  subBtn.innerHTML =
                    '<svg class="ic-sm" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>' +
                    '<span>Subscription</span>';
                  subBtn.addEventListener('click', function (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    panel.hidden = true;
                    window.location.href = '/subscribe';
                  });
                  it.parentNode.insertBefore(subBtn, it.nextSibling);
                }
                if (currentUser && currentUser.role === 'admin' && !document.getElementById('ie-acct-admin-btn')) {
                  var admBtn = it.cloneNode(true);
                  admBtn.id = 'ie-acct-admin-btn';
                  admBtn.removeAttribute('data-ie-profile-hooked');
                  admBtn.innerHTML =
                    '<svg class="ic-sm" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0082c9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' +
                    '<span style="color:#0082c9;font-weight:700;">Admin Dashboard</span>';
                  admBtn.addEventListener('click', function (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    panel.hidden = true;
                    window.location.href = '/admin';
                  });
                  var afterSub = document.getElementById('ie-acct-sub-btn') || it;
                  afterSub.parentNode.insertBefore(admBtn, afterSub.nextSibling);
                }
              }
            }

            if (!document.getElementById('ie-web-signout')) {
              var box = document.createElement('div');
              box.id = 'ie-web-signout';
              box.style.cssText = 'margin-top:10px;padding-top:10px;border-top:1px solid #e5e7eb;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;';
              box.innerHTML =
                '<div style="min-width:0;overflow:hidden;"><div id="ie-web-signout-name" style="font-weight:600;color:#1d1d1f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div><div id="ie-web-signout-email" style="color:#64748b;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div></div>' +
                '<button type="button" style="flex-shrink:0;height:30px;padding:0 12px;border:1px solid #fca5a5;border-radius:6px;background:#fff;color:#b91c1c;font-weight:600;font-size:12px;cursor:pointer;">Sign out</button>';
              box.querySelector('button').addEventListener('click', function () {
                fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
                  .finally(function () {
                    try { localStorage.removeItem('ieworkspace-user'); } catch (e) {}
                    window.location.replace(/;\s*wv\)/i.test(navigator.userAgent || '') ? '/login' : '/welcome');
                  });
              });
              panel.appendChild(box);
            }
          }

          customizeAccountAndCloudUI();
          applyUserToHeader(currentUser);
        })
        .catch(function () {});
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
