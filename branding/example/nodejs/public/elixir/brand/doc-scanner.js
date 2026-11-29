/* ieWorkspace Document Scanner (Web & Android ONLY — Microsoft Office Scan style)
   - Adds "Scan Document" (desktop web) / "Scan" (phone) button in nav.rail right after PDF
   - Live rear camera viewfinder + native phone camera/gallery fallback
   - Interactive 4-handle touch/mouse cropping, 90° rotation, and Document / B&W / Grayscale / Original filters
   - Multi-page scan tray (Add page, reorder, delete)
   - Pure-JS multi-page PDF 1.4 & Word (.docx) builders -> uploads directly to ieWorkspace or downloads as Image */
(function () {
  'use strict';

  // Never run inside Desktop Electron shell (#workspace)
  if (document.getElementById('workspace')) return;

  function injectScannerStyles() {
    if (document.getElementById('ie-scanner-style')) return;
    var s = document.createElement('style');
    s.id = 'ie-scanner-style';
    s.textContent =
      '#ie-scan-rail-btn .ie-scan-lbl-short{display:none;}' +
      '@media (max-width:768px){' +
        '#ie-scan-rail-btn .ie-scan-lbl-full{display:none!important;}' +
        '#ie-scan-rail-btn .ie-scan-lbl-short{display:inline!important;}' +
      '}' +
      '#ie-scan-overlay{position:fixed;inset:0;z-index:2147483640;background:#0b1220;color:#fff;display:flex;flex-direction:column;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;overscroll-behavior:contain;}' +
      '.ie-sc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:rgba(15,23,42,.95);border-bottom:1px solid rgba(255,255,255,.1);flex-shrink:0;}' +
      '.ie-sc-title{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;}' +
      '.ie-sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 13px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}' +
      '.ie-sc-btn:hover{background:rgba(255,255,255,.16);}' +
      '.ie-sc-btn.primary{background:#0082c9;border-color:#0082c9;color:#fff;}' +
      '.ie-sc-btn.primary:hover{background:#006da8;}' +
      '.ie-sc-btn:disabled{opacity:.5;cursor:not-allowed;}' +
      '.ie-sc-stage{flex:1 1 auto;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#050811;padding:12px;}' +
      '.ie-sc-video{max-width:100%;max-height:100%;border-radius:12px;background:#000;object-fit:contain;}' +
      '.ie-sc-guide{position:absolute;inset:10% 10%;border:2px dashed rgba(56,189,248,.65);border-radius:14px;pointer-events:none;box-shadow:0 0 0 9999px rgba(0,0,0,.22);}' +
      '.ie-sc-crop-wrap{position:relative;display:inline-block;max-width:100%;max-height:100%;touch-action:none;user-select:none;}' +
      '.ie-sc-crop-wrap canvas{display:block;max-width:100%;max-height:calc(100dvh - 260px);border-radius:6px;}' +
      '.ie-sc-crop-rect{position:absolute;border:2px solid #38bdf8;box-shadow:0 0 0 9999px rgba(0,0,0,.52);cursor:move;touch-action:none;}' +
      '.ie-sc-handle{position:absolute;width:24px;height:24px;border-radius:50%;background:#0082c9;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45);transform:translate(-50%,-50%);touch-action:none;}' +
      '.ie-sc-handle.nw{left:0;top:0;cursor:nwse-resize;}' +
      '.ie-sc-handle.ne{left:100%;top:0;cursor:nesw-resize;}' +
      '.ie-sc-handle.sw{left:0;top:100%;cursor:nesw-resize;}' +
      '.ie-sc-handle.se{left:100%;top:100%;cursor:nwse-resize;}' +
      '.ie-sc-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:10px 12px;background:rgba(15,23,42,.96);border-top:1px solid rgba(255,255,255,.1);flex-shrink:0;}' +
      '.ie-sc-shutter{width:62px;height:62px;border-radius:50%;border:4px solid #fff;background:#0082c9;cursor:pointer;box-shadow:0 4px 18px rgba(0,130,201,.5);display:inline-flex;align-items:center;justify-content:center;transition:transform .12s;}' +
      '.ie-sc-shutter:active{transform:scale(.93);}' +
      '.ie-sc-filter{padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#cbd5e1;font:600 12px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-sc-filter.active{background:#0082c9;border-color:#0082c9;color:#fff;}' +
      '.ie-sc-tray{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#111827;border-top:1px solid rgba(255,255,255,.08);overflow-x:auto;flex-shrink:0;}' +
      '.ie-sc-thumb{position:relative;flex:0 0 auto;width:62px;height:82px;border-radius:8px;overflow:hidden;border:2px solid rgba(255,255,255,.22);background:#1e293b;}' +
      '.ie-sc-thumb img{width:100%;height:100%;object-fit:cover;display:block;}' +
      '.ie-sc-thumb-num{position:absolute;left:3px;bottom:3px;background:rgba(0,0,0,.72);color:#fff;font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;}' +
      '.ie-sc-thumb-del{position:absolute;right:2px;top:2px;width:18px;height:18px;border:none;border-radius:50%;background:rgba(220,38,38,.9);color:#fff;font-size:12px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;}' +
      '.ie-sc-save-panel{width:100%;max-width:460px;background:#fff;color:#0f172a;border-radius:16px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.4);}' +
      '.ie-sc-save-panel h3{margin:0 0 12px;font-size:18px;font-weight:700;}' +
      '.ie-sc-save-panel label{display:block;font-size:12.5px;font-weight:600;color:#334155;margin-bottom:5px;}' +
      '.ie-sc-save-panel input,.ie-sc-save-panel select{width:100%;height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;box-sizing:border-box;margin-bottom:12px;}' +
      '.ie-sc-status{font-size:12.5px;color:#0369a1;margin-bottom:10px;min-height:18px;}';
    document.head.appendChild(s);
  }

  /* ---- Image Enhancement Filters ---- */
  function applyScanFilter(canvas, filterMode) {
    if (filterMode === 'original') return;
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i], g = d[i + 1], b = d[i + 2];
      if (filterMode === 'grayscale') {
        var gr = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        d[i] = d[i + 1] = d[i + 2] = gr;
      } else if (filterMode === 'bw') {
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        var v = lum > 148 ? 255 : (lum < 95 ? 0 : Math.round((lum - 95) * (255 / 53)));
        d[i] = d[i + 1] = d[i + 2] = v;
      } else if (filterMode === 'doc') {
        // Office Lens-style crisp document enhancement: brighten paper & boost ink contrast
        var nr = Math.min(255, Math.max(0, Math.round((r - 128) * 1.28 + 142)));
        var ng = Math.min(255, Math.max(0, Math.round((g - 128) * 1.28 + 142)));
        var nb = Math.min(255, Math.max(0, Math.round((b - 128) * 1.28 + 142)));
        if (nr > 218 && ng > 218 && nb > 218) { nr = ng = nb = 255; }
        d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function dataUrlToBytes(dataUrl) {
    var b64 = dataUrl.split(',')[1] || '';
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function concatUint8(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += chunks[i].length;
    var out = new Uint8Array(total);
    var pos = 0;
    for (var j = 0; j < chunks.length; j++) {
      out.set(chunks[j], pos);
      pos += chunks[j].length;
    }
    return out;
  }

  function asciiBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  /* ---- Pure-JS Multi-Page PDF 1.4 Builder (embeds JPEG pages cleanly) ---- */
  function buildMultiPagePdf(pages) {
    // pages: [{ jpegBytes, width, height }]
    var chunks = [asciiBytes('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')];
    var offsets = [0];
    var curLen = chunks[0].length;

    function addObj(parts) {
      offsets.push(curLen);
      for (var i = 0; i < parts.length; i++) {
        var b = typeof parts[i] === 'string' ? asciiBytes(parts[i]) : parts[i];
        chunks.push(b);
        curLen += b.length;
      }
    }

    // Object 1: Catalog, Object 2: Pages
    var pageObjIds = [];
    for (var p = 0; p < pages.length; p++) pageObjIds.push(3 + p * 3);

    addObj(['1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n']);
    addObj(['2 0 obj\n<< /Type /Pages /Kids [' + pageObjIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pages.length + ' >>\nendobj\n']);

    for (var i = 0; i < pages.length; i++) {
      var pg = pages[i];
      var pageId = 3 + i * 3;
      var imgId = pageId + 1;
      var contId = pageId + 2;

      // Fit page onto A4 portrait/landscape (595 x 842 pt) preserving aspect ratio
      var landscape = pg.width > pg.height;
      var pageW = landscape ? 842 : 595;
      var pageH = landscape ? 595 : 842;
      var scale = Math.min((pageW - 24) / pg.width, (pageH - 24) / pg.height);
      var drawW = Math.round(pg.width * scale);
      var drawH = Math.round(pg.height * scale);
      var offX = Math.round((pageW - drawW) / 2);
      var offY = Math.round((pageH - drawH) / 2);

      var streamStr = 'q\n' + drawW + ' 0 0 ' + drawH + ' ' + offX + ' ' + offY + ' cm\n/Im0 Do\nQ\n';

      addObj([
        pageId + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH + '] ' +
        '/Resources << /XObject << /Im0 ' + imgId + ' 0 R >> >> /Contents ' + contId + ' 0 R >>\nendobj\n'
      ]);
      addObj([
        imgId + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pg.width + ' /Height ' + pg.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpegBytes.length + ' >>\nstream\n',
        pg.jpegBytes,
        '\nendstream\nendobj\n'
      ]);
      addObj([
        contId + ' 0 obj\n<< /Length ' + streamStr.length + ' >>\nstream\n' + streamStr + 'endstream\nendobj\n'
      ]);
    }

    var xrefPos = curLen;
    var xref = 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n';
    for (var k = 1; k < offsets.length; k++) {
      xref += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
    }
    xref += 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    chunks.push(asciiBytes(xref));
    return new Blob([concatUint8(chunks)], { type: 'application/pdf' });
  }

  /* ---- Pure-JS Multi-Page Word (.docx) Builder (minimal valid OOXML ZIP) ---- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    // entries: [{ name: string, data: Uint8Array }]
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    for (var i = 0; i < entries.length; i++) {
      var nameBytes = new TextEncoder().encode(entries[i].name);
      var data = entries[i].data;
      var crc = crc32(data);

      var lh = new ArrayBuffer(30);
      var lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true); // store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localParts.push(new Uint8Array(lh), nameBytes, data);

      var ch = new ArrayBuffer(46);
      var cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralParts.push(new Uint8Array(ch), nameBytes);

      offset += 30 + nameBytes.length + data.length;
    }

    var centralBlob = concatUint8(centralParts);
    var eocd = new ArrayBuffer(22);
    var ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralBlob.length, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return concatUint8(localParts.concat([centralBlob, new Uint8Array(eocd)]));
  }

  function buildMultiPageDocx(pages) {
    var enc = new TextEncoder();
    var rels = [];
    var paras = [];
    var files = [];

    for (var i = 0; i < pages.length; i++) {
      var idx = i + 1;
      var rid = 'rId' + idx;
      var imgName = 'media/scan' + idx + '.jpg';
      files.push({ name: 'word/' + imgName, data: pages[i].jpegBytes });
      rels.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + imgName + '"/>');

      // Fit within 6.2 in x 8.8 in (1 inch = 914400 EMU)
      var maxW = 5669280;
      var maxH = 8046720;
      var ratio = Math.min(maxW / pages[i].width, maxH / pages[i].height);
      var cx = Math.round(pages[i].width * ratio);
      var cy = Math.round(pages[i].height * ratio);

      paras.push(
        '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
        '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
        '<wp:docPr id="' + idx + '" name="Scan ' + idx + '"/>' +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
        '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<pic:nvPicPr><pic:cNvPr id="' + idx + '" name="scan' + idx + '.jpg"/><pic:cNvPicPr/></pic:nvPicPr>' +
        '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
        '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' +
        (i < pages.length - 1 ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '')
      );
    }

    var contentTypes =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>';
    var rootRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';
    var docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      rels.join('') +
      '</Relationships>';
    var docXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">' +
      '<w:body>' + paras.join('') + '<w:sectPr/></w:body></w:document>';

    files.unshift(
      { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
      { name: '_rels/.rels', data: enc.encode(rootRels) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
      { name: 'word/document.xml', data: enc.encode(docXml) }
    );
    return new Blob([buildZip(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---- Interactive Scanner Modal ---- */
  function openScannerModal() {
    var existing = document.getElementById('ie-scan-overlay');
    if (existing) existing.remove();

    var scannedPages = []; // [{ dataUrl, jpegBytes, width, height }]
    var activeStream = null;
    var facingMode = 'environment';
    var currentSourceImg = null; // HTMLImageElement for cropping
    var currentRotation = 0;
    var currentFilter = 'doc';
    var crop = { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };

    function stopStream() {
      if (activeStream) {
        try { activeStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        activeStream = null;
      }
    }

    var ov = document.createElement('div');
    ov.id = 'ie-scan-overlay';
    ov.innerHTML =
      '<div class="ie-sc-top">' +
        '<div class="ie-sc-title">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5a2 2 0 0 1 2-2h2"/><path d="M16 3h2a2 2 0 0 1 2 2v2"/><path d="M20 17v2a2 2 0 0 1-2 2h-2"/><path d="M8 21H6a2 2 0 0 1-2-2v-2"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
          '<span>ieWorkspace Scanner</span>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<button type="button" class="ie-sc-btn primary" id="ie-sc-done" style="display:none;">Done (0)</button>' +
          '<button type="button" class="ie-sc-btn" id="ie-sc-close">&times; Close</button>' +
        '</div>' +
      '</div>' +
      '<div class="ie-sc-stage" id="ie-sc-stage"></div>' +
      '<div class="ie-sc-bar" id="ie-sc-bar"></div>' +
      '<div class="ie-sc-tray" id="ie-sc-tray" style="display:none;"></div>' +
      '<input type="file" id="ie-sc-file-cam" accept="image/*" capture="environment" style="display:none;" />' +
      '<input type="file" id="ie-sc-file-gal" accept="image/*" multiple style="display:none;" />';

    document.body.appendChild(ov);

    var stageEl = ov.querySelector('#ie-sc-stage');
    var barEl = ov.querySelector('#ie-sc-bar');
    var trayEl = ov.querySelector('#ie-sc-tray');
    var doneBtn = ov.querySelector('#ie-sc-done');
    var fileCam = ov.querySelector('#ie-sc-file-cam');
    var fileGal = ov.querySelector('#ie-sc-file-gal');

    function closeAll() {
      stopStream();
      ov.remove();
    }
    ov.querySelector('#ie-sc-close').addEventListener('click', closeAll);

    function renderTray() {
      if (!scannedPages.length) {
        trayEl.style.display = 'none';
        doneBtn.style.display = 'none';
        return;
      }
      trayEl.style.display = 'flex';
      doneBtn.style.display = 'inline-flex';
      doneBtn.textContent = 'Save (' + scannedPages.length + ' ' + (scannedPages.length === 1 ? 'page' : 'pages') + ')';
      trayEl.innerHTML = '';
      scannedPages.forEach(function (pg, idx) {
        var card = document.createElement('div');
        card.className = 'ie-sc-thumb';
        card.innerHTML = '<img src="' + pg.dataUrl + '" alt="Page ' + (idx + 1) + '" /><span class="ie-sc-thumb-num">' + (idx + 1) + '</span><button type="button" class="ie-sc-thumb-del" title="Remove page">&times;</button>';
        card.querySelector('.ie-sc-thumb-del').addEventListener('click', function () {
          scannedPages.splice(idx, 1);
          renderTray();
        });
        trayEl.appendChild(card);
      });
    }

    function loadFileForCrop(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          currentSourceImg = img;
          currentRotation = 0;
          currentFilter = 'doc';
          crop = { x: 0.05, y: 0.05, w: 0.90, h: 0.90 };
          showCropView();
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }

    fileCam.addEventListener('change', function () {
      if (fileCam.files && fileCam.files[0]) loadFileForCrop(fileCam.files[0]);
      fileCam.value = '';
    });
    fileGal.addEventListener('change', function () {
      if (fileGal.files && fileGal.files[0]) loadFileForCrop(fileGal.files[0]);
      fileGal.value = '';
    });

    /* ---- Stage 1: Live Camera View ---- */
    function showCameraView() {
      stopStream();
      stageEl.innerHTML = '<video class="ie-sc-video" id="ie-sc-video" autoplay playsinline muted></video><div class="ie-sc-guide"></div>';
      barEl.innerHTML =
        '<button type="button" class="ie-sc-btn" id="ie-sc-pick-gal">Gallery</button>' +
        '<button type="button" class="ie-sc-shutter" id="ie-sc-snap" title="Capture page"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-flip">Flip Camera</button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-native-cam">Phone Camera</button>';

      var video = stageEl.querySelector('#ie-sc-video');
      barEl.querySelector('#ie-sc-pick-gal').addEventListener('click', function () { fileGal.click(); });
      barEl.querySelector('#ie-sc-native-cam').addEventListener('click', function () { fileCam.click(); });
      barEl.querySelector('#ie-sc-flip').addEventListener('click', function () {
        facingMode = facingMode === 'environment' ? 'user' : 'environment';
        showCameraView();
      });

      barEl.querySelector('#ie-sc-snap').addEventListener('click', function () {
        if (!video || !video.videoWidth) {
          fileCam.click();
          return;
        }
        var c = document.createElement('canvas');
        c.width = video.videoWidth;
        c.height = video.videoHeight;
        c.getContext('2d').drawImage(video, 0, 0);
        var img = new Image();
        img.onload = function () {
          stopStream();
          currentSourceImg = img;
          currentRotation = 0;
          currentFilter = 'doc';
          crop = { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };
          showCropView();
        };
        img.src = c.toDataURL('image/jpeg', 0.92);
      });

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false
        }).then(function (stream) {
          activeStream = stream;
          video.srcObject = stream;
        }).catch(function () {
          stageEl.innerHTML =
            '<div style="text-align:center;max-width:360px;padding:24px;">' +
              '<div style="font-size:40px;margin-bottom:10px;">&#128247;</div>' +
              '<h3 style="margin:0 0 8px;font-size:18px;">Camera Preview Unavailable</h3>' +
              '<p style="margin:0 0 18px;font-size:13.5px;color:#94a3b8;line-height:1.5;">Tap <strong>Phone Camera</strong> to snap a document directly or choose a photo from your <strong>Gallery</strong>.</p>' +
              '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
                '<button type="button" class="ie-sc-btn primary" id="ie-sc-fb-cam">Open Phone Camera</button>' +
                '<button type="button" class="ie-sc-btn" id="ie-sc-fb-gal">Choose from Gallery</button>' +
              '</div>' +
            '</div>';
          stageEl.querySelector('#ie-sc-fb-cam').addEventListener('click', function () { fileCam.click(); });
          stageEl.querySelector('#ie-sc-fb-gal').addEventListener('click', function () { fileGal.click(); });
        });
      } else {
        barEl.querySelector('#ie-sc-native-cam').click();
      }
    }

    /* ---- Stage 2: Interactive 4-Handle Crop, Rotate & Filter ---- */
    function showCropView() {
      stopStream();
      stageEl.innerHTML =
        '<div class="ie-sc-crop-wrap" id="ie-sc-crop-wrap">' +
          '<canvas id="ie-sc-preview-cv"></canvas>' +
          '<div class="ie-sc-crop-rect" id="ie-sc-crop-rect">' +
            '<div class="ie-sc-handle nw" data-h="nw"></div>' +
            '<div class="ie-sc-handle ne" data-h="ne"></div>' +
            '<div class="ie-sc-handle sw" data-h="sw"></div>' +
            '<div class="ie-sc-handle se" data-h="se"></div>' +
          '</div>' +
        '</div>';

      barEl.innerHTML =
        '<button type="button" class="ie-sc-btn" id="ie-sc-retake">Retake</button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-rotate">&#8635; Rotate</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'doc' ? 'active' : '') + '" data-f="doc">Document</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'bw' ? 'active' : '') + '" data-f="bw">B&amp;W</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'grayscale' ? 'active' : '') + '" data-f="grayscale">Gray</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'original' ? 'active' : '') + '" data-f="original">Original</button>' +
        '<button type="button" class="ie-sc-btn primary" id="ie-sc-confirm">&#10003; Add Page</button>';

      var cv = stageEl.querySelector('#ie-sc-preview-cv');
      var rectEl = stageEl.querySelector('#ie-sc-crop-rect');

      function drawRotatedPreview() {
        var img = currentSourceImg;
        var swap = currentRotation % 180 !== 0;
        var maxDim = 1200;
        var rawW = swap ? img.naturalHeight : img.naturalWidth;
        var rawH = swap ? img.naturalWidth : img.naturalHeight;
        var sc = Math.min(1, maxDim / Math.max(rawW, rawH));
        cv.width = Math.max(1, Math.round(rawW * sc));
        cv.height = Math.max(1, Math.round(rawH * sc));
        var ctx = cv.getContext('2d');
        ctx.save();
        ctx.translate(cv.width / 2, cv.height / 2);
        ctx.rotate((currentRotation * Math.PI) / 180);
        var dw = swap ? cv.height : cv.width;
        var dh = swap ? cv.width : cv.height;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        applyScanFilter(cv, currentFilter);
        syncCropRect();
      }

      function syncCropRect() {
        rectEl.style.left = (crop.x * 100) + '%';
        rectEl.style.top = (crop.y * 100) + '%';
        rectEl.style.width = (crop.w * 100) + '%';
        rectEl.style.height = (crop.h * 100) + '%';
      }

      // Drag crop box or any of the 4 corner handles
      var dragMode = null, startX = 0, startY = 0, origCrop = null, boxRect = null;
      rectEl.addEventListener('pointerdown', function (e) {
        var h = e.target && e.target.getAttribute ? e.target.getAttribute('data-h') : null;
        dragMode = h || 'move';
        startX = e.clientX;
        startY = e.clientY;
        origCrop = { x: crop.x, y: crop.y, w: crop.w, h: crop.h };
        boxRect = cv.getBoundingClientRect();
        try { rectEl.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });
      rectEl.addEventListener('pointermove', function (e) {
        if (!dragMode || !boxRect || !boxRect.width || !boxRect.height) return;
        var dx = (e.clientX - startX) / boxRect.width;
        var dy = (e.clientY - startY) / boxRect.height;
        var minSize = 0.12;
        if (dragMode === 'move') {
          crop.x = Math.min(1 - origCrop.w, Math.max(0, origCrop.x + dx));
          crop.y = Math.min(1 - origCrop.h, Math.max(0, origCrop.y + dy));
        } else {
          var nx = origCrop.x, ny = origCrop.y, nw = origCrop.w, nh = origCrop.h;
          if (dragMode.indexOf('w') !== -1) {
            var maxDx = origCrop.w - minSize;
            var cdx = Math.min(maxDx, Math.max(-origCrop.x, dx));
            nx = origCrop.x + cdx; nw = origCrop.w - cdx;
          }
          if (dragMode.indexOf('e') !== -1) {
            nw = Math.min(1 - origCrop.x, Math.max(minSize, origCrop.w + dx));
          }
          if (dragMode.indexOf('n') !== -1) {
            var maxDy = origCrop.h - minSize;
            var cdy = Math.min(maxDy, Math.max(-origCrop.y, dy));
            ny = origCrop.y + cdy; nh = origCrop.h - cdy;
          }
          if (dragMode.indexOf('s') !== -1) {
            nh = Math.min(1 - origCrop.y, Math.max(minSize, origCrop.h + dy));
          }
          crop = { x: nx, y: ny, w: nw, h: nh };
        }
        syncCropRect();
      });
      function endDrag(e) {
        if (!dragMode) return;
        dragMode = null;
        try { rectEl.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      rectEl.addEventListener('pointerup', endDrag);
      rectEl.addEventListener('pointercancel', endDrag);

      barEl.querySelector('#ie-sc-retake').addEventListener('click', showCameraView);
      barEl.querySelector('#ie-sc-rotate').addEventListener('click', function () {
        currentRotation = (currentRotation + 90) % 360;
        drawRotatedPreview();
      });
      barEl.querySelectorAll('.ie-sc-filter').forEach(function (fb) {
        fb.addEventListener('click', function () {
          currentFilter = fb.getAttribute('data-f');
          barEl.querySelectorAll('.ie-sc-filter').forEach(function (b) { b.classList.remove('active'); });
          fb.classList.add('active');
          drawRotatedPreview();
        });
      });

      barEl.querySelector('#ie-sc-confirm').addEventListener('click', function () {
        var sx = Math.round(crop.x * cv.width);
        var sy = Math.round(crop.y * cv.height);
        var sw = Math.max(10, Math.round(crop.w * cv.width));
        var sh = Math.max(10, Math.round(crop.h * cv.height));
        var outCv = document.createElement('canvas');
        outCv.width = sw;
        outCv.height = sh;
        outCv.getContext('2d').drawImage(cv, sx, sy, sw, sh, 0, 0, sw, sh);
        var dataUrl = outCv.toDataURL('image/jpeg', 0.88);
        scannedPages.push({
          dataUrl: dataUrl,
          jpegBytes: dataUrlToBytes(dataUrl),
          width: sw,
          height: sh
        });
        renderTray();
        showCameraView();
      });

      drawRotatedPreview();
    }

    /* ---- Stage 3: Save As PDF / Word (.docx) / Image ---- */
    function showSaveView() {
      stopStream();
      var stamp = new Date().toISOString().slice(0, 10);
      stageEl.innerHTML =
        '<div class="ie-sc-save-panel">' +
          '<h3>Save Scanned Document (' + scannedPages.length + ' ' + (scannedPages.length === 1 ? 'page' : 'pages') + ')</h3>' +
          '<label for="ie-sc-fname">Document Name</label>' +
          '<input id="ie-sc-fname" type="text" value="Scan_' + stamp + '" />' +
          '<label for="ie-sc-fmt">Format</label>' +
          '<select id="ie-sc-fmt">' +
            '<option value="pdf">PDF Document (.pdf) — Save &amp; Open in ieWorkspace</option>' +
            '<option value="docx">Word Document (.docx) — Save &amp; Open in ieWorkspace</option>' +
            '<option value="jpg">Image (.jpg) — Download Page(s)</option>' +
            '<option value="png">Image (.png) — Download Page(s)</option>' +
          '</select>' +
          '<div class="ie-sc-status" id="ie-sc-status"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">' +
            '<button type="button" class="ie-sc-btn" id="ie-sc-add-more" style="color:#0f172a;border-color:#cbd5e1;background:#fff;">+ Add More Pages</button>' +
            '<button type="button" class="ie-sc-btn primary" id="ie-sc-export">Save Document</button>' +
          '</div>' +
        '</div>';
      barEl.innerHTML = '';

      stageEl.querySelector('#ie-sc-add-more').addEventListener('click', showCameraView);
      stageEl.querySelector('#ie-sc-export').addEventListener('click', async function () {
        var btn = stageEl.querySelector('#ie-sc-export');
        var st = stageEl.querySelector('#ie-sc-status');
        var baseName = (stageEl.querySelector('#ie-sc-fname').value || ('Scan_' + stamp)).trim().replace(/[\\/:*?"<>|]+/g, '_');
        var fmt = stageEl.querySelector('#ie-sc-fmt').value;
        btn.disabled = true;

        try {
          if (fmt === 'jpg' || fmt === 'png') {
            st.textContent = 'Downloading ' + scannedPages.length + ' image(s)…';
            scannedPages.forEach(function (pg, idx) {
              var a = document.createElement('a');
              if (fmt === 'png') {
                var c = document.createElement('canvas');
                c.width = pg.width; c.height = pg.height;
                var im = new Image();
                im.onload = function () {
                  c.getContext('2d').drawImage(im, 0, 0);
                  a.href = c.toDataURL('image/png');
                  a.download = baseName + (scannedPages.length > 1 ? ('_page' + (idx + 1)) : '') + '.png';
                  a.click();
                };
                im.src = pg.dataUrl;
              } else {
                a.href = pg.dataUrl;
                a.download = baseName + (scannedPages.length > 1 ? ('_page' + (idx + 1)) : '') + '.jpg';
                a.click();
              }
            });
            st.textContent = 'Downloaded!';
            setTimeout(closeAll, 700);
            return;
          }

          st.textContent = 'Building ' + fmt.toUpperCase() + ' (' + scannedPages.length + ' page' + (scannedPages.length === 1 ? '' : 's') + ')…';
          var blob = fmt === 'docx' ? buildMultiPageDocx(scannedPages) : buildMultiPagePdf(scannedPages);
          var fileName = baseName + '.' + fmt;

          st.textContent = 'Saving to ieWorkspace…';
          var fd = new FormData();
          fd.append('uploadedFile', blob, fileName);
          var res = await fetch('/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok || data.error) {
            // Fallback: trigger direct download if server upload is unavailable
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(blob);
            dl.download = fileName;
            dl.click();
            st.textContent = 'Downloaded ' + fileName + ' to your device.';
            setTimeout(closeAll, 900);
            return;
          }
          var savedName = data.filename || fileName;
          st.textContent = 'Opening ' + savedName + '…';
          window.location.href = '/editor?fileName=' + encodeURIComponent(savedName);
        } catch (err) {
          st.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
          btn.disabled = false;
        }
      });
    }

    doneBtn.addEventListener('click', showSaveView);
    showCameraView();
  }

  /* ---- Mount "Scan Document" / "Scan" button in nav.rail right after PDF ---- */
  function mountRailButton() {
    if (document.getElementById('ie-scan-rail-btn')) return;
    var rail = document.querySelector('nav.rail');
    if (!rail) return;
    injectScannerStyles();

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ie-scan-rail-btn';
    btn.className = 'rail-item';
    btn.title = 'Scan Document (Camera / Multi-Page PDF & Word)';
    btn.style.cssText = 'border:none;background:transparent;cursor:pointer;';
    btn.innerHTML =
      '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0082c9" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 7V5a2 2 0 0 1 2-2h2"/>' +
        '<path d="M16 3h2a2 2 0 0 1 2 2v2"/>' +
        '<path d="M20 17v2a2 2 0 0 1-2 2h-2"/>' +
        '<path d="M8 21H6a2 2 0 0 1-2-2v-2"/>' +
        '<line x1="5" y1="12" x2="19" y2="12"/>' +
      '</svg>' +
      '<span class="ie-scan-lbl-full">Scan Document</span>' +
      '<span class="ie-scan-lbl-short">Scan</span>';

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openScannerModal();
    });

    var pdfItem = rail.querySelector('[data-type="pdf"], [data-view="pdf"]');
    if (pdfItem && pdfItem.parentNode === rail) {
      rail.insertBefore(btn, pdfItem.nextSibling);
    } else {
      rail.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountRailButton);
  } else {
    mountRailButton();
  }
})();
