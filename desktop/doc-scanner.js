/* ieWorkspace Scan & Combine Suite (Web & Android ONLY — Microsoft Lens style)
   - Nav rail button: scanner icon + "Scan" directly underneath (right after PDF)
   - Tab 1 ("Scan"): Live camera / gallery, 4-point free-angle perspective cropper + projective warp straightener,
     90° rotate, Document/B&W/Gray/Original filters, multi-page tray, save as PDF / Word (.docx) / Image
   - Tab 2 ("Combine"): Combine multiple PDFs, Images, and Text files (from device or My Files),
     reorder with Move Up / Move Down, and save/open directly in ieWorkspace */
(function () {
  'use strict';

  // Never run inside Desktop Electron shell (#workspace)
  if (document.getElementById('workspace')) return;

  function injectScannerStyles() {
    if (document.getElementById('ie-scanner-style')) return;
    var s = document.createElement('style');
    s.id = 'ie-scanner-style';
    s.textContent =
      '#ie-scan-rail-btn{cursor:pointer;text-decoration:none;}' +
      '#ie-scan-overlay{position:fixed;inset:0;z-index:2147483640;background:#f5f7fa;color:#1d1d1f;display:flex;flex-direction:column;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;overscroll-behavior:contain;}' +
      '.ie-sc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;background:#ffffff;border-bottom:1px solid #e2e8f0;flex-shrink:0;flex-wrap:wrap;}' +
      '.ie-sc-title{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px;color:#1d1d1f;}' +
      '.ie-sc-tabs{display:inline-flex;background:#f1f5f9;padding:3px;border-radius:10px;gap:3px;border:1px solid #e2e8f0;}' +
      '.ie-sc-tab{height:32px;padding:0 16px;border:none;border-radius:8px;background:transparent;color:#475569;font:600 13px/1 system-ui,sans-serif;cursor:pointer;transition:background .15s,color .15s;}' +
      '.ie-sc-tab.active{background:#0082c9;color:#fff;box-shadow:0 2px 8px rgba(0,130,201,.28);}' +
      '.ie-sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 13px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#1d1d1f;font:600 13px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}' +
      '.ie-sc-btn:hover{background:#f1f5f9;}' +
      '.ie-sc-btn.primary{background:#0082c9;border-color:#0082c9;color:#fff;}' +
      '.ie-sc-btn.primary:hover{background:#006da8;}' +
      '.ie-sc-btn:disabled{opacity:.5;cursor:not-allowed;}' +
      '.ie-sc-stage{flex:1 1 auto;position:relative;overflow:auto;display:flex;align-items:center;justify-content:center;background:#f5f7fa;padding:14px;}' +
      '.ie-sc-cam-frame{position:relative;overflow:hidden;border-radius:14px;background:#0f172a;box-shadow:0 10px 30px rgba(15,23,42,.14);display:flex;align-items:center;justify-content:center;transition:width .2s ease,height .2s ease;}' +
      '.ie-sc-cam-frame.portrait{aspect-ratio:210/297;height:min(calc(100dvh - 180px),760px);max-width:100%;width:auto;}' +
      '.ie-sc-cam-frame.landscape{aspect-ratio:297/210;width:min(calc(100vw - 48px),820px);max-height:calc(100dvh - 180px);height:auto;}' +
      '.ie-sc-video{width:100%;height:100%;object-fit:cover;display:block;}' +
      '.ie-sc-guide{position:absolute;inset:5.5% 6.5%;border:2px dashed rgba(0,130,201,.88);border-radius:10px;pointer-events:none;}' +
      '.ie-sc-orient-badge{position:absolute;top:10px;left:10px;padding:4px 9px;border-radius:999px;background:rgba(15,23,42,.62);color:#fff;font:600 11px/1 system-ui,sans-serif;letter-spacing:.02em;pointer-events:none;backdrop-filter:blur(4px);}' +
      '.ie-sc-crop-wrap{position:relative;display:inline-block;max-width:100%;max-height:100%;touch-action:none;user-select:none;box-shadow:0 10px 30px rgba(15,23,42,.14);border-radius:8px;}' +
      '.ie-sc-crop-wrap canvas{display:block;max-width:100%;max-height:calc(100dvh - 260px);border-radius:8px;}' +
      '.ie-sc-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:8px;}' +
      '.ie-sc-pt{position:absolute;width:28px;height:28px;border-radius:50%;background:rgba(0,130,201,.94);border:3px solid #fff;box-shadow:0 3px 12px rgba(0,0,0,.35);transform:translate(-50%,-50%);cursor:grab;touch-action:none;z-index:5;}' +
      '.ie-sc-pt:active{cursor:grabbing;transform:translate(-50%,-50%) scale(1.18);background:#006da8;}' +
      '.ie-sc-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:10px 12px;background:#ffffff;border-top:1px solid #e2e8f0;flex-shrink:0;}' +
      '.ie-sc-shutter{width:62px;height:62px;border-radius:50%;border:4px solid #e0f2fe;background:#0082c9;cursor:pointer;box-shadow:0 6px 18px rgba(0,130,201,.38);display:inline-flex;align-items:center;justify-content:center;transition:transform .12s;}' +
      '.ie-sc-shutter:active{transform:scale(.93);}' +
      '.ie-sc-filter{padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font:600 12px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-sc-filter.active{background:#0082c9;border-color:#0082c9;color:#fff;}' +
      '.ie-sc-tray{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#ffffff;border-top:1px solid #e2e8f0;overflow-x:auto;flex-shrink:0;}' +
      '.ie-sc-thumb{position:relative;flex:0 0 auto;width:62px;height:82px;border-radius:8px;overflow:hidden;border:2px solid #cbd5e1;background:#f8fafc;}' +
      '.ie-sc-thumb img{width:100%;height:100%;object-fit:cover;display:block;}' +
      '.ie-sc-thumb-num{position:absolute;left:3px;bottom:3px;background:rgba(15,23,42,.78);color:#fff;font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;}' +
      '.ie-sc-thumb-del{position:absolute;right:2px;top:2px;width:18px;height:18px;border:none;border-radius:50%;background:rgba(220,38,38,.9);color:#fff;font-size:12px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;}' +
      '.ie-sc-card{width:100%;max-width:560px;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 12px 32px rgba(15,23,42,.08);max-height:calc(100dvh - 120px);overflow-y:auto;}' +
      '.ie-sc-card h3{margin:0 0 8px;font-size:18px;font-weight:700;}' +
      '.ie-sc-card p.sub{margin:0 0 14px;font-size:13px;color:#64748b;line-height:1.45;}' +
      '.ie-sc-card label{display:block;font-size:12.5px;font-weight:600;color:#334155;margin-bottom:5px;}' +
      '.ie-sc-card input,.ie-sc-card select{width:100%;height:40px;padding:0 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;box-sizing:border-box;margin-bottom:12px;}' +
      '.ie-sc-status{font-size:12.5px;color:#0369a1;margin-bottom:10px;min-height:18px;}' +
      '.ie-cb-list{display:flex;flex-direction:column;gap:8px;margin:12px 0 16px;max-height:240px;overflow-y:auto;}' +
      '.ie-cb-item{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;}' +
      '.ie-cb-num{width:24px;height:24px;border-radius:6px;background:#e0f2fe;color:#0369a1;font-weight:700;font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.ie-cb-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:600;color:#1e293b;}' +
      '.ie-cb-tag{font-size:10.5px;font-weight:700;text-transform:uppercase;padding:2px 6px;border-radius:5px;background:#e2e8f0;color:#475569;flex-shrink:0;}' +
      '.ie-cb-act{width:28px;height:28px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#334155;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;justify-content:center;}' +
      '.ie-cb-act:hover{background:#f1f5f9;}' +
      '.ie-cb-act.del{color:#b91c1c;border-color:#fecaca;}' +
      '.ie-ocr-drop{padding:22px 16px;text-align:center;border:2px dashed #cbd5e1;border-radius:12px;background:#f8fafc;margin-bottom:14px;cursor:pointer;transition:border-color .15s,background .15s;}' +
      '.ie-ocr-drop:hover{border-color:#0082c9;background:#f0f9ff;}' +
      '.ie-ocr-prog-wrap{height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin:8px 0 12px;display:none;}' +
      '.ie-ocr-prog-bar{height:100%;width:0%;background:#0082c9;transition:width .2s ease;}' +
      '.ie-ocr-sheet{flex:1;overflow-y:auto;padding:20px;background:#e2e8f0;color:#0f172a;font:14px/1.5 "Segoe UI",Calibri,Arial,sans-serif;outline:none;}' +
      '.ie-ocr-sheet .ie-ocr-page{max-width:794px;margin:0 auto 18px;background:#ffffff;box-shadow:0 4px 18px rgba(15,23,42,.12);border-radius:4px;overflow:hidden;}' +
      '.ie-ocr-split{flex:1;display:flex;min-height:0;overflow:hidden;}' +
      '.ie-ocr-orig-pane{width:46%;min-width:260px;overflow-y:auto;padding:16px;background:#f1f5f9;border-right:1px solid #cbd5e1;display:flex;flex-direction:column;gap:12px;align-items:center;}' +
      '.ie-ocr-page-card{position:relative;flex:0 0 auto;width:100%;max-width:720px;border-radius:8px;overflow:hidden;border:2px solid #cbd5e1;background:#fff;box-shadow:0 4px 16px rgba(15,23,42,.12);transition:border-color .25s,box-shadow .25s;}' +
      '.ie-ocr-page-card.scanning{border-color:#0082c9;box-shadow:0 0 0 4px rgba(0,130,201,.20),0 10px 28px rgba(0,130,201,.18);}' +
      '.ie-ocr-page-card.done{border-color:#10b981;}' +
      '.ie-ocr-page-card img{width:100%;height:auto;display:block;background:#fff;}' +
      '.ie-ocr-pager{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:2px 6px;height:36px;box-sizing:border-box;}' +
      '.ie-ocr-pager button{height:28px;padding:0 9px;border:none;border-radius:6px;background:#f1f5f9;color:#0f172a;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer;}' +
      '.ie-ocr-pager button:hover:not(:disabled){background:#e2e8f0;}' +
      '.ie-ocr-pager button:disabled{opacity:.4;cursor:not-allowed;}' +
      '.ie-ocr-pager span{font:700 12.5px/1 system-ui,sans-serif;color:#0369a1;padding:0 4px;white-space:nowrap;}' +
      '.ie-ocr-page-badge{position:absolute;top:10px;right:10px;z-index:6;padding:4px 10px;border-radius:999px;font:700 11px/1 system-ui,sans-serif;letter-spacing:.02em;background:rgba(15,23,42,.72);color:#fff;backdrop-filter:blur(4px);box-shadow:0 2px 8px rgba(0,0,0,.18);}' +
      '.ie-ocr-page-card.scanning .ie-ocr-page-badge{background:#0082c9;}' +
      '.ie-ocr-page-card.done .ie-ocr-page-badge{background:#059669;}' +
      '.ie-ocr-scan-veil{position:absolute;left:0;right:0;top:0;height:0%;z-index:3;pointer-events:none;background:linear-gradient(180deg,rgba(14,165,233,.10) 0%,rgba(56,189,248,.22) 78%,rgba(0,130,201,.34) 100%);transition:height 80ms linear,opacity .6s ease;}' +
      '.ie-ocr-scan-cloud{position:absolute;left:-8%;right:-8%;top:0%;height:68px;z-index:4;pointer-events:none;transform:translateY(-50%);opacity:0;background:radial-gradient(ellipse at center,rgba(56,189,248,.62) 0%,rgba(0,130,201,.34) 48%,rgba(0,130,201,0) 80%);border-bottom:2px solid rgba(0,130,201,.92);border-top:2px solid rgba(56,189,248,.45);box-shadow:0 0 26px rgba(56,189,248,.65);transition:top 80ms linear,opacity .25s ease;}' +
      '.ie-ocr-page-card.scanning .ie-ocr-scan-cloud{opacity:1;}' +
      '.ie-ocr-page-card.done .ie-ocr-scan-cloud{opacity:0;}' +
      '.ie-ocr-page-card.done .ie-ocr-scan-veil{background:rgba(16,185,129,.10);opacity:0;}' +
      '.ie-ocr-page-cap{padding:8px 12px;background:#f8fafc;border-top:1px solid #e2e8f0;font:600 11.5px/1.4 system-ui,sans-serif;color:#334155;display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '.ie-ocr-cap-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:700;}' +
      '.ie-ocr-cap-chip.ok{background:#dcfce7;color:#15803d;}' +
      '.ie-ocr-skeleton{max-width:794px;margin:0 auto 18px;padding:24px 28px;background:#fff;border-radius:10px;border:1.5px dashed #93c5fd;box-shadow:0 6px 18px rgba(15,23,42,.08);color:#0f172a;font:13.5px/1.5 system-ui,sans-serif;}' +
      '.ie-ocr-skel-bar{height:8px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin:10px 0 12px;}' +
      '.ie-ocr-skel-fill{height:100%;width:5%;background:linear-gradient(90deg,#0082c9,#38bdf8);transition:width .25s ease;}' +
      '.ie-ocr-skel-feed{display:flex;flex-direction:column;gap:6px;margin-top:8px;font-size:12.5px;color:#475569;}' +
      '.ie-ocr-skel-step{display:flex;align-items:center;gap:8px;opacity:.45;transition:opacity .25s,color .25s;}' +
      '.ie-ocr-skel-step.active{opacity:1;color:#0369a1;font-weight:600;}' +
      '.ie-ocr-skel-step.done{opacity:1;color:#15803d;}' +
      '@keyframes ieOcrPulse{0%,100%{opacity:.45;}50%{opacity:1;}}' +
      '.ie-ocr-dot{width:10px;height:10px;border-radius:50%;background:#0082c9;animation:ieOcrPulse 1s infinite ease-in-out;flex-shrink:0;}' +
      '.ie-ocr-page-sep{margin:16px 0;border:none;border-top:1.5px dashed #cbd5e1;}';
    document.head.appendChild(s);
  }

  /* ---- Projective Homography Perspective Straightener (Microsoft Lens style!) ---- */
  function solveLinear8(A, b) {
    var n = 8;
    var M = [];
    for (var i = 0; i < n; i++) M.push(A[i].slice().concat([b[i]]));
    for (var col = 0; col < n; col++) {
      var piv = col;
      for (var r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      var div = M[col][col] || 1e-12;
      for (var c = col; c <= n; c++) M[col][c] /= div;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === col) continue;
        var f = M[r2][col];
        for (var c2 = col; c2 <= n; c2++) M[r2][c2] -= f * M[col][c2];
      }
    }
    return M.map(function (row) { return row[n]; });
  }

  function computeHomography(dstPts, srcPts) {
    // Maps destination rectangle (dx,dy) -> source quad (sx,sy) for crisp inverse sampling
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var dx = dstPts[i].x, dy = dstPts[i].y;
      var sx = srcPts[i].x, sy = srcPts[i].y;
      A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
      b.push(sx);
      A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
      b.push(sy);
    }
    var h = solveLinear8(A, b);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function warpPerspective(srcCanvas, ptsNorm) {
    // ptsNorm: [TL, TR, BR, BL] in [0..1]
    var sw = srcCanvas.width, sh = srcCanvas.height;
    var srcPts = ptsNorm.map(function (p) { return { x: p.x * sw, y: p.y * sh }; });
    var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
    var outW = Math.max(40, Math.round(Math.max(dist(srcPts[0], srcPts[1]), dist(srcPts[3], srcPts[2]))));
    var outH = Math.max(40, Math.round(Math.max(dist(srcPts[0], srcPts[3]), dist(srcPts[1], srcPts[2]))));
    var cap = 1500;
    if (Math.max(outW, outH) > cap) {
      var sc = cap / Math.max(outW, outH);
      outW = Math.round(outW * sc);
      outH = Math.round(outH * sc);
    }

    var dstPts = [
      { x: 0, y: 0 },
      { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 },
      { x: 0, y: outH - 1 }
    ];
    var H = computeHomography(dstPts, srcPts);

    var srcCtx = srcCanvas.getContext('2d');
    var srcData = srcCtx.getImageData(0, 0, sw, sh).data;
    var outCv = document.createElement('canvas');
    outCv.width = outW;
    outCv.height = outH;
    var outCtx = outCv.getContext('2d');
    var outImg = outCtx.createImageData(outW, outH);
    var od = outImg.data;

    for (var y = 0; y < outH; y++) {
      for (var x = 0; x < outW; x++) {
        var denom = H[6] * x + H[7] * y + 1;
        var sx = (H[0] * x + H[1] * y + H[2]) / denom;
        var sy = (H[3] * x + H[4] * y + H[5]) / denom;
        var oi = (y * outW + x) * 4;
        if (sx >= 0 && sx < sw - 1 && sy >= 0 && sy < sh - 1) {
          var x0 = sx | 0, y0 = sy | 0;
          var fx = sx - x0, fy = sy - y0;
          var i00 = (y0 * sw + x0) * 4;
          var i10 = i00 + 4;
          var i01 = i00 + sw * 4;
          var i11 = i01 + 4;
          var w00 = (1 - fx) * (1 - fy);
          var w10 = fx * (1 - fy);
          var w01 = (1 - fx) * fy;
          var w11 = fx * fy;
          od[oi]     = (srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11) | 0;
          od[oi + 1] = (srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11) | 0;
          od[oi + 2] = (srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11) | 0;
          od[oi + 3] = 255;
        } else {
          od[oi] = od[oi + 1] = od[oi + 2] = od[oi + 3] = 255;
        }
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCv;
  }

  /* ---- Scan Filters ---- */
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
    for (var j = 0; j < chunks.length; j++) { out.set(chunks[j], pos); pos += chunks[j].length; }
    return out;
  }

  function asciiBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  /* ---- Pure-JS Multi-Page PDF 1.4 Builder ---- */
  function buildMultiPagePdf(pages) {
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
    var pageObjIds = [];
    for (var p = 0; p < pages.length; p++) pageObjIds.push(3 + p * 3);
    addObj(['1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n']);
    addObj(['2 0 obj\n<< /Type /Pages /Kids [' + pageObjIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pages.length + ' >>\nendobj\n']);
    for (var i = 0; i < pages.length; i++) {
      var pg = pages[i];
      var pageId = 3 + i * 3, imgId = pageId + 1, contId = pageId + 2;
      var landscape = pg.width > pg.height;
      var pageW = landscape ? 842 : 595, pageH = landscape ? 595 : 842;
      var scale = Math.min((pageW - 24) / pg.width, (pageH - 24) / pg.height);
      var drawW = Math.round(pg.width * scale), drawH = Math.round(pg.height * scale);
      var offX = Math.round((pageW - drawW) / 2), offY = Math.round((pageH - drawH) / 2);
      var streamStr = 'q\n' + drawW + ' 0 0 ' + drawH + ' ' + offX + ' ' + offY + ' cm\n/Im0 Do\nQ\n';
      addObj([pageId + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageW + ' ' + pageH + '] /Resources << /XObject << /Im0 ' + imgId + ' 0 R >> >> /Contents ' + contId + ' 0 R >>\nendobj\n']);
      addObj([imgId + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pg.width + ' /Height ' + pg.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.jpegBytes.length + ' >>\nstream\n', pg.jpegBytes, '\nendstream\nendobj\n']);
      addObj([contId + ' 0 obj\n<< /Length ' + streamStr.length + ' >>\nstream\n' + streamStr + 'endstream\nendobj\n']);
    }
    var xrefPos = curLen;
    var xref = 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n';
    for (var k = 1; k < offsets.length; k++) xref += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
    xref += 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    chunks.push(asciiBytes(xref));
    return new Blob([concatUint8(chunks)], { type: 'application/pdf' });
  }

  /* ---- Pure-JS Multi-Page Word (.docx) Builder ---- */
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
    var localParts = [], centralParts = [], offset = 0;
    for (var i = 0; i < entries.length; i++) {
      var nameBytes = new TextEncoder().encode(entries[i].name);
      var data = entries[i].data, crc = crc32(data);
      var lh = new ArrayBuffer(30), lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      localParts.push(new Uint8Array(lh), nameBytes, data);
      var ch = new ArrayBuffer(46), cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true); cv.setUint32(42, offset, true);
      centralParts.push(new Uint8Array(ch), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    }
    var centralBlob = concatUint8(centralParts);
    var eocd = new ArrayBuffer(22), ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralBlob.length, true); ev.setUint32(16, offset, true);
    return concatUint8(localParts.concat([centralBlob, new Uint8Array(eocd)]));
  }
  function buildMultiPageDocx(pages) {
    var enc = new TextEncoder(), rels = [], paras = [], files = [];
    for (var i = 0; i < pages.length; i++) {
      var idx = i + 1, rid = 'rId' + idx, imgName = 'media/scan' + idx + '.jpg';
      files.push({ name: 'word/' + imgName, data: pages[i].jpegBytes });
      rels.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + imgName + '"/>');
      var ratio = Math.min(5669280 / pages[i].width, 8046720 / pages[i].height);
      var cx = Math.round(pages[i].width * ratio), cy = Math.round(pages[i].height * ratio);
      paras.push(
        '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
        '<wp:docPr id="' + idx + '" name="Scan ' + idx + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
        '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<pic:nvPicPr><pic:cNvPr id="' + idx + '" name="scan' + idx + '.jpg"/><pic:cNvPicPr/></pic:nvPicPr>' +
        '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
        '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' +
        (i < pages.length - 1 ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '')
      );
    }
    var contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    var docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels.join('') + '</Relationships>';
    var docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + paras.join('') + '<w:sectPr/></w:body></w:document>';
    files.unshift(
      { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
      { name: '_rels/.rels', data: enc.encode(rootRels) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
      { name: 'word/document.xml', data: enc.encode(docXml) }
    );
    return new Blob([buildZip(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---- Lazy pdf-lib Loader for Lossless Multi-PDF + Image Combining ---- */
  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    return new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
      sc.onload = function () { resolve(window.PDFLib); };
      sc.onerror = function () { reject(new Error('Could not load PDF merge library (check internet connection).')); };
      document.head.appendChild(sc);
    });
  }

  function fileToJpegPage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var cv = document.createElement('canvas');
          var sc = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
          cv.width = Math.max(1, Math.round(img.naturalWidth * sc));
          cv.height = Math.max(1, Math.round(img.naturalHeight * sc));
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          var url = cv.toDataURL('image/jpeg', 0.9);
          resolve({ dataUrl: url, jpegBytes: dataUrlToBytes(url), width: cv.width, height: cv.height });
        };
        img.onerror = function () { reject(new Error('Invalid image: ' + file.name)); };
        img.src = String(reader.result || '');
      };
      reader.onerror = function () { reject(new Error('Could not read ' + file.name)); };
      reader.readAsDataURL(file);
    });
  }

  function textToJpegPage(text, title) {
    var cv = document.createElement('canvas');
    cv.width = 1190; cv.height = 1684;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px Segoe UI, Arial, sans-serif';
    ctx.fillText(title || 'Document', 72, 92);
    ctx.font = '22px Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#1e293b';
    var lines = String(text || '').split(/\r?\n/);
    var y = 148;
    for (var i = 0; i < lines.length && y < 1600; i++) {
      var words = lines[i].split(' ');
      var line = '';
      for (var w = 0; w < words.length; w++) {
        var test = line ? (line + ' ' + words[w]) : words[w];
        if (ctx.measureText(test).width > 1046 && line) {
          ctx.fillText(line, 72, y);
          y += 32;
          line = words[w];
          if (y >= 1600) break;
        } else {
          line = test;
        }
      }
      if (line && y < 1600) { ctx.fillText(line, 72, y); y += 32; }
    }
    var url = cv.toDataURL('image/jpeg', 0.9);
    return { dataUrl: url, jpegBytes: dataUrlToBytes(url), width: cv.width, height: cv.height };
  }

  async function uploadAndOpen(blob, fileName, targetExt, statusEl, onDone) {
    // On Electron Desktop (eoapp:), save directly to the user's computer (no remote /upload server)
    if (window.location.protocol === 'eoapp:') {
      var dlDesktop = document.createElement('a');
      dlDesktop.href = URL.createObjectURL(blob);
      dlDesktop.download = fileName;
      dlDesktop.click();
      statusEl.textContent = 'Saved ' + fileName + ' to your computer. Open it from Open in ieWorkspace.';
      setTimeout(onDone, 1100);
      return;
    }
    // If user requested another format (e.g. DOCX/ODT/RTF), convert cleanly via DocumentServer /api/auth/convert before uploading!
    if (targetExt && !fileName.toLowerCase().endsWith('.' + targetExt.toLowerCase())) {
      var fromExt = (fileName.split('.').pop() || 'pdf').toLowerCase();
      statusEl.textContent = 'Converting to .' + targetExt.toUpperCase() + '…';
      try {
        var convResp = await fetch('/api/auth/convert?from=' + encodeURIComponent(fromExt) + '&to=' + encodeURIComponent(targetExt) + '&name=' + encodeURIComponent(fileName), {
          method: 'POST',
          body: blob,
          credentials: 'same-origin'
        });
        if (convResp.ok) {
          blob = await convResp.blob();
          fileName = fileName.replace(/\.[^.]+$/, '') + '.' + targetExt.toLowerCase();
        }
      } catch (e) {}
    }
    statusEl.textContent = 'Saving ' + fileName + ' to ieWorkspace…';
    var fd = new FormData();
    fd.append('uploadedFile', blob, fileName);
    var res = await fetch('/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || data.error) {
      var dl = document.createElement('a');
      dl.href = URL.createObjectURL(blob);
      dl.download = fileName;
      dl.click();
      statusEl.textContent = 'Downloaded ' + fileName + ' to your device.';
      setTimeout(onDone, 900);
      return;
    }
    var savedName = data.filename || fileName;
    statusEl.textContent = 'Opening ' + savedName + '…';
    window.location.href = '/editor?fileName=' + encodeURIComponent(savedName);
  }

  /* ---- Lazy loaders & OCR Helpers (PDF.js + AI Vision + Built-in Tesseract.js) ---- */
  function loadScriptOnce(id, urls, checkFn) {
    return new Promise(function (resolve, reject) {
      if (checkFn()) { resolve(); return; }
      var idx = 0;
      function tryNext() {
        if (idx >= urls.length) { reject(new Error('Could not load required library (' + id + '). Check internet connection.')); return; }
        var sc = document.createElement('script');
        sc.src = urls[idx++];
        sc.async = true;
        sc.onload = function () { if (checkFn()) resolve(); else tryNext(); };
        sc.onerror = tryNext;
        document.head.appendChild(sc);
      }
      tryNext();
    });
  }

  function ensurePdfJs() {
    return loadScriptOnce('pdfjs', [
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'
    ], function () { return !!window.pdfjsLib; }).then(function () {
      if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      return window.pdfjsLib;
    });
  }

  function ensureTesseract() {
    return loadScriptOnce('tesseract', [
      'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
      'https://unpkg.com/tesseract.js@5/dist/tesseract.min.js'
    ], function () { return !!window.Tesseract; }).then(function () { return window.Tesseract; });
  }

  function loadIeAiConfig() {
    try {
      var raw = localStorage.getItem('ieworkspace-ai-config-v1');
      if (raw) {
        var c = JSON.parse(raw);
        if (c && c.apiKey && c.baseUrl && c.model) return c;
      }
    } catch (e) {}
    return null;
  }

  function sanitizeOcrHtml(html) {
    var clean = String(html || '')
      .replace(/^```(?:html)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return clean.trim();
  }

  function escapeHtmlText(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function plainTextToHtml(text) {
    var blocks = String(text || '').trim().split(/\n{2,}/);
    var out = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i].trim();
      if (!b) continue;
      var lines = b.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) continue;
      if (lines.length === 1 && lines[0].length < 72 && /^[A-Z0-9\s\-:&.,()\/]+$/.test(lines[0])) {
        out.push('<h3>' + escapeHtmlText(lines[0]) + '</h3>');
      } else {
        out.push('<p>' + lines.map(escapeHtmlText).join('<br/>') + '</p>');
      }
    }
    return out.join('\n') || '<p></p>';
  }

  function wrapEditableHtmlDoc(innerHtml, title) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + escapeHtmlText(title || 'Editable Document') + '</title>' +
      '<style>' +
        '@page{size:A4;margin:10mm 12mm;}' +
        '*{box-sizing:border-box;-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;color-adjust:exact !important;}' +
        'body{font-family:Carlito,"Liberation Sans","DejaVu Sans",sans-serif;font-size:10pt;line-height:1.38;color:#111827;margin:0;padding:0;background:#ffffff;-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;}' +
        'img{max-width:100%;height:auto;}' +
        'table{border-collapse:collapse;}' +
        '.ie-ocr-page{width:100%;background:#ffffff;}' +
        '.ie-ocr-page-sep{page-break-after:always;border:none;height:0;margin:0;}' +
      '</style></head><body>' + innerHtml + '</body></html>';
  }

  function rgbToHexColor(val) {
    if (!val || val === 'transparent' || val === 'rgba(0, 0, 0, 0)') return '';
    var m = String(val).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!m) return /^#[0-9a-f]{3,6}$/i.test(val.trim()) ? val.trim() : '';
    if (m[4] !== undefined && parseFloat(m[4]) < 0.05) return '';
    function hex(n) { var s = Math.max(0, Math.min(255, parseInt(n, 10) || 0)).toString(16); return s.length === 1 ? '0' + s : s; }
    return '#' + hex(m[1]) + hex(m[2]) + hex(m[3]);
  }

  function getEffectiveBgHex(el, stopAt) {
    var cur = el;
    while (cur && cur !== stopAt && cur.nodeType === 1) {
      var h = rgbToHexColor(window.getComputedStyle(cur).backgroundColor);
      if (h && h !== '#ffffff') return h;
      var t = (cur.tagName || '').toLowerCase();
      if (t === 'table') break;
      cur = cur.parentElement;
    }
    return '';
  }

  function applyWordSafeBorders(lEl, cEl, cs) {
    // CRITICAL: ONLYOFFICE x2t treats CSS "border:none" / "border-top:none" as a 3pt black border (w:sz="24")!
    // Clear any border shorthand first and ONLY emit explicit border-side rules when width > 0.
    cEl.style.border = '';
    cEl.style.borderTop = '';
    cEl.style.borderRight = '';
    cEl.style.borderBottom = '';
    cEl.style.borderLeft = '';
    var anyBorder = false;
    ['Top', 'Right', 'Bottom', 'Left'].forEach(function (side) {
      var bw = parseFloat(cs['border' + side + 'Width']);
      var bs = cs['border' + side + 'Style'];
      var bc = rgbToHexColor(cs['border' + side + 'Color']);
      if (bw > 0.2 && bs && bs !== 'none' && bs !== 'hidden' && bc) {
        cEl.style['border' + side] = Math.max(1, Math.round(bw)) + 'px ' + bs + ' ' + bc;
        anyBorder = true;
      }
    });
    if (!anyBorder) {
      cEl.style.border = '0';
    }
  }

  function pxToPtStr(pxStr, scale) {
    var n = parseFloat(pxStr);
    if (isNaN(n) || n <= 0) return '';
    return (Math.round(n * (scale || 1) * 0.75 * 10) / 10) + 'pt';
  }

  function rasterizeSvgElement(svgEl, scale) {
    return new Promise(function (resolve) {
      try {
        var rect = svgEl.getBoundingClientRect();
        var w = Math.max(8, Math.round((rect.width || parseFloat(svgEl.getAttribute('width')) || 16) * (scale || 1)));
        var h = Math.max(8, Math.round((rect.height || parseFloat(svgEl.getAttribute('height')) || 16) * (scale || 1)));
        var cloneSvg = svgEl.cloneNode(true);
        if (!cloneSvg.getAttribute('xmlns')) cloneSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        cloneSvg.setAttribute('width', String(w));
        cloneSvg.setAttribute('height', String(h));
        var xml = new XMLSerializer().serializeToString(cloneSvg);
        var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        var im = new Image();
        im.onload = function () {
          try {
            var cv = document.createElement('canvas');
            cv.width = w * 2; cv.height = h * 2;
            var ctx = cv.getContext('2d');
            ctx.scale(2, 2);
            ctx.drawImage(im, 0, 0, w, h);
            resolve({ dataUrl: cv.toDataURL('image/png'), width: w, height: h });
          } catch (e) { resolve(null); }
        };
        im.onerror = function () { resolve(null); };
        im.src = svgUrl;
      } catch (e) { resolve(null); }
    });
  }

  // Lift-and-Place Office Normalizer:
  // Reads exact rendered styles, colors, column widths, images, SVGs, flex rows, and shaded boxes
  // from the live preview DOM and outputs 100% Word/ONLYOFFICE-native HTML (<table>, bgcolor, align, valign, explicit img dims, pt fonts).
  async function normalizeHtmlForOfficeExport(liveSheetEl) {
    var pageEls = liveSheetEl.querySelectorAll('.ie-ocr-page');
    var roots = pageEls.length ? Array.prototype.slice.call(pageEls) : [liveSheetEl];
    var outPages = [];

    for (var pi = 0; pi < roots.length; pi++) {
      var liveRoot = roots[pi];
      var liveRect = liveRoot.getBoundingClientRect();
      // Target printable A4 content width (~690px at 96dpi)
      var targetW = 690;
      var scale = (liveRect.width > 180) ? Math.min(1.15, Math.max(0.85, targetW / liveRect.width)) : 1;

      var cloneRoot = liveRoot.cloneNode(true);
      // Pairwise map live elements -> cloned elements
      var liveAll = [liveRoot].concat(Array.prototype.slice.call(liveRoot.querySelectorAll('*')));
      var cloneAll = [cloneRoot].concat(Array.prototype.slice.call(cloneRoot.querySelectorAll('*')));

      // 1. Pre-rasterize any inline <svg> so icons/shapes never disappear in Word (.docx)
      var svgJobs = [];
      for (var si = 0; si < liveAll.length && si < cloneAll.length; si++) {
        if (liveAll[si].tagName && liveAll[si].tagName.toLowerCase() === 'svg') {
          (function (lSvg, cSvg) {
            svgJobs.push(rasterizeSvgElement(lSvg, scale).then(function (res) {
              if (res && cSvg.parentNode) {
                var imgEl = document.createElement('img');
                imgEl.src = res.dataUrl;
                imgEl.setAttribute('width', String(res.width));
                imgEl.setAttribute('height', String(res.height));
                imgEl.style.cssText = 'display:inline-block;vertical-align:middle;width:' + res.width + 'px;height:' + res.height + 'px;';
                cSvg.parentNode.replaceChild(imgEl, cSvg);
              }
            }));
          })(liveAll[si], cloneAll[si]);
        }
      }
      if (svgJobs.length) await Promise.all(svgJobs);

      // 2. Bake exact computed styles & Word-native attributes (walk bottom-up so replacements don't break child indices)
      for (var i = liveAll.length - 1; i >= 1; i--) {
        var lEl = liveAll[i];
        var cEl = cloneAll[i];
        if (!lEl || !cEl || !cEl.parentNode) continue;
        var tag = (lEl.tagName || '').toLowerCase();
        if (tag === 'svg' || tag === 'style' || tag === 'script') continue;

        var cs = window.getComputedStyle(lEl);
        var rect = lEl.getBoundingClientRect();
        var bgHex = rgbToHexColor(cs.backgroundColor);
        var fgHex = rgbToHexColor(cs.color);

        if (tag === 'img') {
          var iw = Math.max(8, Math.round((rect.width || lEl.naturalWidth || 80) * scale));
          var ih = Math.max(8, Math.round((rect.height || lEl.naturalHeight || 40) * scale));
          if (iw > targetW) { ih = Math.round(ih * (targetW / iw)); iw = targetW; }
          cEl.setAttribute('width', String(iw));
          cEl.setAttribute('height', String(ih));
          cEl.style.width = iw + 'px';
          cEl.style.height = ih + 'px';
          cEl.style.maxWidth = '100%';
          continue;
        }

        if (tag === 'table') {
          cEl.setAttribute('cellspacing', '0');
          if (!cEl.getAttribute('width')) {
            var pRect = lEl.parentElement ? lEl.parentElement.getBoundingClientRect() : liveRect;
            var pct = (pRect.width > 0) ? Math.min(100, Math.round((rect.width / pRect.width) * 100)) : 100;
            cEl.setAttribute('width', (pct >= 92 ? '100%' : (pct + '%')));
          }
          cEl.style.borderCollapse = 'collapse';
          applyWordSafeBorders(lEl, cEl, cs);
          if (bgHex && bgHex !== '#ffffff') {
            cEl.setAttribute('bgcolor', bgHex);
            cEl.style.backgroundColor = bgHex;
          }
          continue;
        }

        if (tag === 'td' || tag === 'th') {
          // Inherit background from parent <tr> / <thead> / <tbody> so x2t ALWAYS preserves yellow/colored headers & zebra rows!
          var cellBg = getEffectiveBgHex(lEl, liveRoot);
          if (cellBg && cellBg !== '#ffffff') {
            cEl.setAttribute('bgcolor', cellBg);
            cEl.style.backgroundColor = cellBg;
          }
          var ta = cs.textAlign || 'left';
          if (ta === 'start') ta = 'left';
          if (ta === 'end') ta = 'right';
          if (ta === 'left' || ta === 'center' || ta === 'right' || ta === 'justify') {
            cEl.setAttribute('align', ta);
            cEl.style.textAlign = ta;
          }
          var va = cs.verticalAlign || 'top';
          if (va === 'middle' || va === 'bottom' || va === 'top') {
            cEl.setAttribute('valign', va);
            cEl.style.verticalAlign = va;
          } else {
            cEl.setAttribute('valign', 'top');
          }
          var tbl = lEl.closest('table');
          if (tbl) {
            var tRect = tbl.getBoundingClientRect();
            if (tRect.width > 20 && rect.width > 5) {
              var colPct = Math.max(4, Math.min(100, Math.round((rect.width / tRect.width) * 100)));
              cEl.setAttribute('width', colPct + '%');
              cEl.style.width = colPct + '%';
            }
          }
          applyWordSafeBorders(lEl, cEl, cs);
          cEl.style.padding = cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft;
          if (fgHex) cEl.style.color = fgHex;
          var fsTd = pxToPtStr(cs.fontSize, scale);
          if (fsTd) cEl.style.fontSize = fsTd;
          if (cs.fontWeight) cEl.style.fontWeight = cs.fontWeight;
          cEl.style.fontFamily = 'Carlito, Liberation Sans, DejaVu Sans, sans-serif';
          continue;
        }

        // Convert horizontal display:flex / display:grid rows into Word-safe <table> columns!
        if ((cs.display === 'flex' || cs.display === 'inline-flex' || cs.display === 'grid') &&
            cs.flexDirection !== 'column' && lEl.children.length >= 2 && rect.width > 60) {
          // Verify children are actually laid out horizontally (not wrapped vertically)
          var firstTop = lEl.children[0].getBoundingClientRect().top;
          var secondTop = lEl.children[1].getBoundingClientRect().top;
          if (Math.abs(firstTop - secondTop) < Math.max(40, rect.height * 0.6)) {
            var flexTbl = document.createElement('table');
            flexTbl.setAttribute('width', '100%');
            flexTbl.setAttribute('cellpadding', '0');
            flexTbl.setAttribute('cellspacing', '0');
            flexTbl.style.cssText = 'border-collapse:collapse;border:0;width:100%;margin-top:' + cs.marginTop + ';margin-bottom:' + cs.marginBottom + ';';
            if (bgHex && bgHex !== '#ffffff') {
              flexTbl.setAttribute('bgcolor', bgHex);
              flexTbl.style.backgroundColor = bgHex;
            }
            var tr = document.createElement('tr');
            var cKids = Array.prototype.slice.call(cEl.children);
            var lKids = Array.prototype.slice.call(lEl.children);
            for (var k = 0; k < cKids.length; k++) {
              var td = document.createElement('td');
              var kRect = lKids[k] ? lKids[k].getBoundingClientRect() : null;
              var kCs = lKids[k] ? window.getComputedStyle(lKids[k]) : null;
              var kPct = (kRect && rect.width > 0) ? Math.max(5, Math.round((kRect.width / rect.width) * 100)) : Math.round(100 / cKids.length);
              td.setAttribute('width', kPct + '%');
              td.setAttribute('valign', 'top');
              var kAlign = (kCs && kCs.textAlign && kCs.textAlign !== 'start') ? kCs.textAlign : (k === cKids.length - 1 && cs.justifyContent === 'space-between' ? 'right' : 'left');
              if (kAlign === 'end') kAlign = 'right';
              td.setAttribute('align', kAlign);
              td.style.cssText = 'border:0;vertical-align:top;text-align:' + kAlign + ';padding:' + (bgHex && bgHex !== '#ffffff' ? '6px 8px' : '2px 4px') + ';';
              if (bgHex && bgHex !== '#ffffff') {
                td.setAttribute('bgcolor', bgHex);
                td.style.backgroundColor = bgHex;
              }
              td.appendChild(cKids[k]);
              tr.appendChild(td);
            }
            flexTbl.appendChild(tr);
            cEl.parentNode.replaceChild(flexTbl, cEl);
            continue;
          }
        }

        // Convert shaded or bordered <div> callout/banner boxes (EVEN inside <td>, e.g. "DELIVERY NOTE/WAYBILL" navy banner!)
        // into a 1-cell Word-safe <table> so Word & ONLYOFFICE x2t ALWAYS preserve the exact background color & borders!
        var hasBorder = (parseFloat(cs.borderTopWidth) > 0.2 && cs.borderTopStyle !== 'none') ||
                        (parseFloat(cs.borderBottomWidth) > 0.2 && cs.borderBottomStyle !== 'none') ||
                        (parseFloat(cs.borderLeftWidth) > 0.2 && cs.borderLeftStyle !== 'none') ||
                        (parseFloat(cs.borderRightWidth) > 0.2 && cs.borderRightStyle !== 'none');
        if (tag === 'div' && ((bgHex && bgHex !== '#ffffff') || hasBorder) && cEl.parentNode) {
          var boxTbl = document.createElement('table');
          boxTbl.setAttribute('width', '100%');
          boxTbl.setAttribute('cellpadding', '0');
          boxTbl.setAttribute('cellspacing', '0');
          boxTbl.style.cssText = 'border-collapse:collapse;border:0;width:100%;margin-top:' + cs.marginTop + ';margin-bottom:' + cs.marginBottom + ';';
          var bTr = document.createElement('tr');
          var bTd = document.createElement('td');
          if (bgHex && bgHex !== '#ffffff') {
            bTd.setAttribute('bgcolor', bgHex);
            bTd.style.backgroundColor = bgHex;
          }
          applyWordSafeBorders(lEl, bTd, cs);
          bTd.style.padding = cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft;
          if (fgHex) bTd.style.color = fgHex;
          var fsBox = pxToPtStr(cs.fontSize, scale);
          if (fsBox) bTd.style.fontSize = fsBox;
          if (cs.fontWeight && cs.fontWeight !== '400' && cs.fontWeight !== 'normal') bTd.style.fontWeight = cs.fontWeight;
          if (cs.textAlign && cs.textAlign !== 'start') {
            var bAlign = cs.textAlign === 'end' ? 'right' : cs.textAlign;
            bTd.setAttribute('align', bAlign);
            bTd.style.textAlign = bAlign;
          }
          bTd.style.fontFamily = 'Carlito, Liberation Sans, DejaVu Sans, sans-serif';
          while (cEl.firstChild) bTd.appendChild(cEl.firstChild);
          bTr.appendChild(bTd);
          boxTbl.appendChild(bTr);
          cEl.parentNode.replaceChild(boxTbl, cEl);
          continue;
        }

        // Standard typography baking on headings, paragraphs, spans, lists
        if (fgHex) cEl.style.color = fgHex;
        if (bgHex && bgHex !== '#ffffff') cEl.style.backgroundColor = bgHex;
        var fs = pxToPtStr(cs.fontSize, scale);
        if (fs) cEl.style.fontSize = fs;
        if (cs.fontWeight && cs.fontWeight !== '400' && cs.fontWeight !== 'normal') cEl.style.fontWeight = cs.fontWeight;
        if (cs.fontStyle && cs.fontStyle !== 'normal') cEl.style.fontStyle = cs.fontStyle;
        if (cs.textAlign && cs.textAlign !== 'start') {
          cEl.style.textAlign = cs.textAlign === 'end' ? 'right' : cs.textAlign;
        }
        cEl.style.fontFamily = 'Carlito, Liberation Sans, DejaVu Sans, sans-serif';
      }

      // Clean outer page wrapper (remove preview box-shadow / border-radius / extra outer padding that doubles Word's @page margin)
      cloneRoot.style.boxShadow = 'none';
      cloneRoot.style.borderRadius = '0';
      cloneRoot.style.margin = '0';
      cloneRoot.style.maxWidth = 'none';
      cloneRoot.style.width = '100%';
      cloneRoot.style.padding = '0';
      outPages.push(cloneRoot.outerHTML);
    }

    return outPages.join('\n<hr class="ie-ocr-page-sep" />\n');
  }

  function stripGraphicBackground(cv, kind) {
    var w = cv.width, h = cv.height;
    if (w < 4 || h < 4) return cv;
    var ctx = cv.getContext('2d');
    var imgData = ctx.getImageData(0, 0, w, h);
    var d = imgData.data;

    // 1. Sample border pixels to estimate the exact background color (works on white, cream, gray, or colored banners)
    var br = [], bg = [], bb = [];
    function sample(x, y) {
      var p = (y * w + x) * 4;
      br.push(d[p]); bg.push(d[p + 1]); bb.push(d[p + 2]);
    }
    for (var x = 0; x < w; x += Math.max(1, Math.floor(w / 40))) { sample(x, 0); sample(x, h - 1); }
    for (var y = 0; y < h; y += Math.max(1, Math.floor(h / 40))) { sample(0, y); sample(w - 1, y); }
    br.sort(function (a, b) { return a - b; });
    bg.sort(function (a, b) { return a - b; });
    bb.sort(function (a, b) { return a - b; });
    var mid = Math.floor(br.length / 2);
    var bgR = br[mid] || 255, bgG = bg[mid] || 255, bgB = bb[mid] || 255;

    function colorDist(r, g, b) {
      var dr = r - bgR, dg = g - bgG, db = b - bgB;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    }

    if (kind === 'signature') {
      // Global paper-removal + smooth anti-aliased ink extraction for handwritten signatures
      var bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i + 1], b = d[i + 2];
        var dist = colorDist(r, g, b);
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        var sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (dist < 34 || (bgLum > 180 && lum > 224 && sat < 24)) {
          d[i + 3] = 0;
        } else if (dist < 72) {
          // Smooth anti-aliased edge feathering around ink strokes
          var alpha = Math.round(((dist - 34) / 38) * 255);
          d[i + 3] = Math.max(0, Math.min(255, alpha));
          // Slightly deepen ink contrast so signature looks crisp and professional
          d[i] = Math.max(0, Math.round(r * 0.88));
          d[i + 1] = Math.max(0, Math.round(g * 0.88));
          d[i + 2] = Math.max(0, Math.round(b * 0.88));
        }
      }
    } else {
      // Border-seeded BFS flood-fill for logos/stamps/seals:
      // Strips outer background cleanly while 100% preserving interior white shapes/letters inside the logo!
      var total = w * h;
      var visited = new Uint8Array(total);
      var queue = new Int32Array(total);
      var qHead = 0, qTail = 0;
      var hardThresh = 38;
      var softThresh = 74;

      function trySeed(x, y) {
        var idx = y * w + x;
        if (visited[idx]) return;
        var p = idx * 4;
        if (colorDist(d[p], d[p + 1], d[p + 2]) <= hardThresh) {
          visited[idx] = 1;
          queue[qTail++] = idx;
        }
      }
      for (var sx = 0; sx < w; sx++) { trySeed(sx, 0); trySeed(sx, h - 1); }
      for (var sy = 0; sy < h; sy++) { trySeed(0, sy); trySeed(w - 1, sy); }

      while (qHead < qTail) {
        var cur = queue[qHead++];
        var cx = cur % w;
        var cy = (cur - cx) / w;
        d[cur * 4 + 3] = 0;
        var nbrs = [
          cx > 0 ? cur - 1 : -1,
          cx < w - 1 ? cur + 1 : -1,
          cy > 0 ? cur - w : -1,
          cy < h - 1 ? cur + w : -1
        ];
        for (var n = 0; n < 4; n++) {
          var ni = nbrs[n];
          if (ni < 0 || visited[ni]) continue;
          var np = ni * 4;
          var nd = colorDist(d[np], d[np + 1], d[np + 2]);
          if (nd <= hardThresh) {
            visited[ni] = 1;
            queue[qTail++] = ni;
          } else if (nd < softThresh) {
            // Soft anti-aliased halo removal right along the logo boundary
            visited[ni] = 1;
            d[np + 3] = Math.round(((nd - hardThresh) / (softThresh - hardThresh)) * 255);
          }
        }
      }

      // Also clear enclosed paper/scan-background holes inside letters like O, A, B, D, P, R, e
      // when the sampled page background is neutral light paper (high luminance, low saturation)
      var logoBgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
      var logoBgSat = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
      if (logoBgLum > 145 && logoBgSat < 32) {
        for (var hi = 0; hi < total; hi++) {
          if (visited[hi]) continue;
          var hp = hi * 4;
          var hr = d[hp], hg = d[hp + 1], hb = d[hp + 2];
          var hSat = Math.max(hr, hg, hb) - Math.min(hr, hg, hb);
          var hDist = colorDist(hr, hg, hb);
          if (hSat < 26 && hDist <= 36) {
            d[hp + 3] = 0;
          } else if (hSat < 32 && hDist < 62) {
            var hAlpha = Math.round(((hDist - 36) / 26) * 255);
            d[hp + 3] = Math.min(d[hp + 3], Math.max(0, Math.min(255, hAlpha)));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // 2. Trim empty transparent margins tightly so the logo/signature aligns seamlessly
    var minX = w, minY = h, maxX = -1, maxY = -1;
    for (var ty = 0; ty < h; ty++) {
      for (var tx = 0; tx < w; tx++) {
        if (d[(ty * w + tx) * 4 + 3] > 12) {
          if (tx < minX) minX = tx;
          if (tx > maxX) maxX = tx;
          if (ty < minY) minY = ty;
          if (ty > maxY) maxY = ty;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      var pad = 2;
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(w - 1, maxX + pad);
      maxY = Math.min(h - 1, maxY + pad);
      var tw = maxX - minX + 1, th = maxY - minY + 1;
      if (tw >= 4 && th >= 4 && (tw < w || th < h)) {
        var trimmed = document.createElement('canvas');
        trimmed.width = tw;
        trimmed.height = th;
        trimmed.getContext('2d').drawImage(cv, minX, minY, tw, th, 0, 0, tw, th);
        return trimmed;
      }
    }
    return cv;
  }

  function hydrateCroppedImages(html, page) {
    if (!html || html.indexOf('data-crop=') === -1 || !page || !page.dataUrl) {
      return Promise.resolve(html);
    }
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var tmp = document.createElement('div');
          tmp.innerHTML = html;
          var nodes = tmp.querySelectorAll('img[data-crop]');
          for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var raw = String(el.getAttribute('data-crop') || '').split(/[\s,]+/).map(Number);
            if (raw.length === 4 && raw.every(function (n) { return !isNaN(n); })) {
              var xPct = Math.max(0, Math.min(99, raw[0]));
              var yPct = Math.max(0, Math.min(99, raw[1]));
              var wPct = Math.max(1, Math.min(100 - xPct, raw[2]));
              var hPct = Math.max(1, Math.min(100 - yPct, raw[3]));
              var sx = Math.round((xPct / 100) * img.width);
              var sy = Math.round((yPct / 100) * img.height);
              var sw = Math.max(4, Math.round((wPct / 100) * img.width));
              var sh = Math.max(4, Math.round((hPct / 100) * img.height));
              var cv = document.createElement('canvas');
              cv.width = sw;
              cv.height = sh;
              cv.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

              var kind = (el.getAttribute('data-kind') || '').toLowerCase().trim();
              var altTxt = (el.getAttribute('alt') || '').toLowerCase();
              if (!kind) {
                if (/sign|autograph/i.test(altTxt)) kind = 'signature';
                else if (/logo|emblem|brand|icon|seal|stamp|badge|crest/i.test(altTxt)) kind = 'logo';
                else if (/photo|portrait|product|picture/i.test(altTxt)) kind = 'photo';
                else kind = 'logo';
              }
              if (kind !== 'photo') {
                cv = stripGraphicBackground(cv, kind);
              }
              el.setAttribute('src', cv.toDataURL('image/png'));
              el.style.background = 'transparent';
              el.removeAttribute('data-crop');
              el.removeAttribute('data-kind');
            }
          }
          resolve(tmp.innerHTML);
        } catch (e) {
          resolve(html);
        }
      };
      img.onerror = function () { resolve(html); };
      img.src = page.dataUrl;
    });
  }

  async function renderSourceToPageImages(bytes, name, ext, onStatus) {
    if (ext === 'pdf') {
      onStatus('Loading PDF renderer…');
      var pdfjs = await ensurePdfJs();
      onStatus('Opening ' + name + '…');
      var pdf = await pdfjs.getDocument({ data: bytes }).promise;
      var pages = [];
      for (var p = 1; p <= pdf.numPages; p++) {
        onStatus('Rendering page ' + p + ' of ' + pdf.numPages + '…');
        var page = await pdf.getPage(p);
        var vp0 = page.getViewport({ scale: 1 });
        var scale = Math.min(2.0, 1700 / Math.max(vp0.width, vp0.height));
        if (scale < 1.2) scale = 1.2;
        var vp = page.getViewport({ scale: scale });
        var cv = document.createElement('canvas');
        cv.width = Math.round(vp.width);
        cv.height = Math.round(vp.height);
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        pages.push({ pageNum: p, dataUrl: cv.toDataURL('image/jpeg', 0.90), width: cv.width, height: cv.height });
      }
      return pages;
    }
    // Single image file (.jpg, .png, .webp)
    onStatus('Preparing image ' + name + '…');
    var blob = new Blob([bytes]);
    var jpg = await fileToJpegPage(new File([blob], name));
    return [{ pageNum: 1, dataUrl: jpg.dataUrl, width: jpg.width, height: jpg.height }];
  }

  async function ocrPageWithAiVision(page, aiCfg, totalPages) {
    var base = String(aiCfg.baseUrl || '').replace(/\/+$/, '');
    var headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + aiCfg.apiKey };
    if (base.indexOf('openrouter.ai') !== -1) {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'ieWorkspace OCR';
    }
    var pgLabel = 'Page ' + (page.pageNum || 1) + (totalPages ? (' of ' + totalPages) : '');
    var prompt =
      'You are an elite document designer and pixel-faithful HTML+CSS reconstruction engine.\n' +
      'You are reconstructing ' + pgLabel + ' as ONE COMPLETE, STANDALONE FULL PAGE from its very top edge to its very bottom edge.\n' +
      'Your mission: Recreate this ENTIRE scanned page as an EXACT VISUAL REPLICA in clean, self-contained HTML with rich INLINE CSS so it looks identical to the original image while EVERY piece of text, number, and table cell is 100% editable.\n\n' +
      'STRICT FULL-PAGE VISUAL FIDELITY RULES:\n' +
      '1. FULL PAGE START-TO-END: Capture EVERY SINGLE element from the very top header/logo all the way down through the full body, EVERY table row, totals, notes, signature lines, stamps, and the very bottom footer of ' + pgLabel + '. NEVER truncate, stop halfway, or omit the bottom half of the page.\n' +
      '2. EXACT COLORS & DESIGN: Match every exact hex color (#RRGGBB) — header banners, accent bars, colored blocks, table header fills, alternating row shades, border colors/widths, badges, callouts, footer strips, and text colors.\n' +
      '3. EXACT LAYOUT (Word/DOCX-Compatible): Use HTML <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;"> for multi-column headers, logo+title rows, Bill-To/Invoice-Info side-by-side blocks, and summary/totals boxes so Microsoft Word & ONLYOFFICE preserve the exact column alignment.\n' +
      '4. EXACT TYPOGRAPHY: Replicate font families (sans-serif/serif), font sizes (in pt or px), bold/italic weights, uppercase/letter-spacing, left/center/right text alignment, and spacing.\n' +
      '5. REAL LOGOS, STAMPS, SIGNATURES & PHOTOS (TRANSPARENT BACKGROUND): Whenever the page contains a real logo, emblem, company seal, stamp, QR code, photo, or handwritten signature, insert:\n' +
      '   <img data-crop="x,y,w,h" data-kind="logo|signature|stamp|photo" alt="Logo" style="display:block;max-width:160px;height:auto;background:transparent;" />\n' +
      '   where x,y,w,h are the exact percentages (0 to 100) of that graphic\'s tight bounding box on the page (left%, top%, width%, height%), and data-kind is "logo", "signature", "stamp", or "photo". Our engine will automatically crop the exact graphic from the original page, strip its paper/box background to a clean transparent PNG, trim margins, and place it seamlessly on the editable document!\n' +
      '6. SHAPES & DIVIDERS: Replicate colored header bars, horizontal rules, rounded boxes, accent borders, and geometric dividers using inline CSS (or clean inline <svg> for diagonal/curved banner shapes).\n' +
      '7. COMPLETE TEXT: Transcribe EVERY single word, number, currency symbol, line item, date, email, phone, address, handwritten fill-in, and footer note accurately. Do NOT summarize, omit, or add commentary.\n' +
      '8. WRAPPER: Wrap the entire single page inside ONE <div class="ie-ocr-page" style="background:#ffffff;padding:28px 34px;font-family:Carlito,Liberation Sans,sans-serif;color:#111827;">...</div>.\n' +
      '9. OUTPUT ONLY the HTML fragment (no <html>, no <head>, no <body>, no markdown ``` fences).';
    var res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        model: aiCfg.model,
        temperature: 0.1,
        max_tokens: 8192,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: page.dataUrl } }
          ]
        }]
      })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      throw new Error((data.error && (data.error.message || data.error)) || ('AI Vision HTTP ' + res.status));
    }
    var content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('AI Vision returned empty content.');
    var sanitized = sanitizeOcrHtml(content);
    return await hydrateCroppedImages(sanitized, page);
  }

  async function ocrPageWithTesseract(page, onProgress) {
    var Tesseract = await ensureTesseract();
    var res = await Tesseract.recognize(page.dataUrl, 'eng', {
      logger: function (m) {
        if (m && m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
          onProgress(m.progress);
        }
      }
    });
    var txt = (res && res.data && res.data.text) ? res.data.text : '';
    return plainTextToHtml(txt);
  }

  /* ---- Main Modal with Three Tabs: "Scan", "Combine", and "OCR / Editable" ---- */
  function openScannerModal(initialTab) {
    var existing = document.getElementById('ie-scan-overlay');
    if (existing) existing.remove();

    var activeTab = initialTab === 'combine' ? 'combine' : (initialTab === 'ocr' ? 'ocr' : 'scan');
    var scannedPages = [];
    var combineItems = []; // [{ name, ext, file?, serverName? }]
    var activeStream = null;
    var facingMode = 'environment';
    var camOrientation = 'portrait'; // 'portrait' (A4 210x297) or 'landscape' (A4 297x210)
    var currentSourceImg = null;
    var currentRotation = 0;
    var currentFilter = 'doc';
    // 4 independent corner points [TL, TR, BR, BL] for free-angle perspective cropping
    var quadPts = [
      { x: 0.08, y: 0.08 },
      { x: 0.92, y: 0.08 },
      { x: 0.92, y: 0.92 },
      { x: 0.08, y: 0.92 }
    ];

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
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0082c9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5a2 2 0 0 1 2-2h2"/><path d="M16 3h2a2 2 0 0 1 2 2v2"/><path d="M20 17v2a2 2 0 0 1-2 2h-2"/><path d="M8 21H6a2 2 0 0 1-2-2v-2"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
          '<span>ieWorkspace</span>' +
        '</div>' +
        '<div class="ie-sc-tabs" role="tablist">' +
          '<button type="button" class="ie-sc-tab active" data-tab="scan">Scan</button>' +
          '<button type="button" class="ie-sc-tab" data-tab="combine">Combine</button>' +
          '<button type="button" class="ie-sc-tab" data-tab="ocr">OCR / Editable</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<button type="button" class="ie-sc-btn primary" id="ie-sc-done" style="display:none;">Save (0)</button>' +
          '<button type="button" class="ie-sc-btn" id="ie-sc-close">&times; Close</button>' +
        '</div>' +
      '</div>' +
      '<div class="ie-sc-stage" id="ie-sc-stage"></div>' +
      '<div class="ie-sc-bar" id="ie-sc-bar"></div>' +
      '<div class="ie-sc-tray" id="ie-sc-tray" style="display:none;"></div>' +
      '<input type="file" id="ie-sc-file-cam" accept="image/*" capture="environment" style="display:none;" />' +
      '<input type="file" id="ie-sc-file-gal" accept="image/*" style="display:none;" />' +
      '<input type="file" id="ie-cb-files" accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.odt,.ods,.odp,.rtf,.csv,.txt,.md,.jpg,.jpeg,.png,.webp" multiple style="display:none;" />' +
      '<input type="file" id="ie-ocr-file" accept=".pdf,.jpg,.jpeg,.png,.webp" style="display:none;" />';

    document.body.appendChild(ov);

    var stageEl = ov.querySelector('#ie-sc-stage');
    var barEl = ov.querySelector('#ie-sc-bar');
    var trayEl = ov.querySelector('#ie-sc-tray');
    var doneBtn = ov.querySelector('#ie-sc-done');
    var fileCam = ov.querySelector('#ie-sc-file-cam');
    var fileGal = ov.querySelector('#ie-sc-file-gal');
    var combineInput = ov.querySelector('#ie-cb-files');
    var ocrInput = ov.querySelector('#ie-ocr-file');
    var tabBtns = ov.querySelectorAll('.ie-sc-tab');

    var prevTitle = document.title;
    function setTabFavicon(href, type) {
      try {
        var head = document.head || document.getElementsByTagName('head')[0];
        if (!head) return;
        var olds = head.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]');
        for (var oi = 0; oi < olds.length; oi++) olds[oi].remove();
        var l = document.createElement('link');
        l.rel = 'icon';
        l.type = type || 'image/x-icon';
        l.href = href;
        head.appendChild(l);
      } catch (e) {}
    }
    setTabFavicon('/images/scan.ico?v=3', 'image/x-icon');
    document.title = 'Scan - ieWorkspace';

    function closeAll() {
      stopStream();
      ov.remove();
      document.title = prevTitle || 'ieWorkspace';
      if (typeof window._ieApplyFavicon === 'function') {
        window._ieApplyFavicon();
      } else {
        setTabFavicon('/elixir/brand/icon-192.png?v=3', 'image/png');
      }
    }
    ov.querySelector('#ie-sc-close').addEventListener('click', closeAll);

    function setTab(next) {
      activeTab = next;
      tabBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === activeTab); });
      if (activeTab === 'combine') {
        stopStream();
        trayEl.style.display = 'none';
        doneBtn.style.display = 'none';
        barEl.style.display = 'none';
        showCombineView();
      } else if (activeTab === 'ocr') {
        stopStream();
        trayEl.style.display = 'none';
        doneBtn.style.display = 'none';
        barEl.style.display = 'none';
        showOcrView();
      } else {
        barEl.style.display = 'flex';
        renderTray();
        showCameraView();
      }
    }
    tabBtns.forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    });

    function renderTray() {
      if (activeTab !== 'scan' || !scannedPages.length) {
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
        card.innerHTML = '<img src="' + pg.dataUrl + '" alt="Page ' + (idx + 1) + '" /><span class="ie-sc-thumb-num">' + (idx + 1) + '</span><button type="button" class="ie-sc-thumb-del" title="Remove">&times;</button>';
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
          quadPts = [{ x: 0.08, y: 0.08 }, { x: 0.92, y: 0.08 }, { x: 0.92, y: 0.92 }, { x: 0.08, y: 0.92 }];
          showCropView();
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }

    fileCam.addEventListener('change', function () { if (fileCam.files && fileCam.files[0]) loadFileForCrop(fileCam.files[0]); fileCam.value = ''; });
    fileGal.addEventListener('change', function () { if (fileGal.files && fileGal.files[0]) loadFileForCrop(fileGal.files[0]); fileGal.value = ''; });

    /* ---- TAB 1: SCAN (Camera -> 4-Point Perspective Crop & Straighten -> Save) ---- */
    function orientBtnHtml() {
      if (camOrientation === 'portrait') {
        return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="2"/></svg><span>Portrait</span>';
      }
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/></svg><span>Landscape</span>';
    }

    function showCameraView() {
      stopStream();
      stageEl.innerHTML =
        '<div class="ie-sc-cam-frame ' + camOrientation + '" id="ie-sc-cam-frame">' +
          '<video class="ie-sc-video" id="ie-sc-video" autoplay playsinline muted></video>' +
          '<div class="ie-sc-guide"></div>' +
          '<span class="ie-sc-orient-badge" id="ie-sc-orient-badge">' + (camOrientation === 'portrait' ? 'A4 Portrait' : 'A4 Landscape') + '</span>' +
        '</div>';
      barEl.innerHTML =
        '<button type="button" class="ie-sc-btn" id="ie-sc-pick-gal">Gallery</button>' +
        '<button type="button" class="ie-sc-shutter" id="ie-sc-snap" title="Capture page"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-flip">Flip Camera</button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-orient" title="Switch A4 Portrait / Landscape">' + orientBtnHtml() + '</button>';

      var frameEl = stageEl.querySelector('#ie-sc-cam-frame');
      var badgeEl = stageEl.querySelector('#ie-sc-orient-badge');
      var video = stageEl.querySelector('#ie-sc-video');
      var orientBtn = barEl.querySelector('#ie-sc-orient');

      barEl.querySelector('#ie-sc-pick-gal').addEventListener('click', function () { fileGal.click(); });
      barEl.querySelector('#ie-sc-flip').addEventListener('click', function () {
        facingMode = facingMode === 'environment' ? 'user' : 'environment';
        showCameraView();
      });
      orientBtn.addEventListener('click', function () {
        camOrientation = camOrientation === 'portrait' ? 'landscape' : 'portrait';
        if (frameEl) {
          frameEl.className = 'ie-sc-cam-frame ' + camOrientation;
        }
        if (badgeEl) {
          badgeEl.textContent = camOrientation === 'portrait' ? 'A4 Portrait' : 'A4 Landscape';
        }
        orientBtn.innerHTML = orientBtnHtml();
      });

      barEl.querySelector('#ie-sc-snap').addEventListener('click', function () {
        if (!video || !video.videoWidth) { fileCam.click(); return; }
        // Crop the captured video frame to match the exact visible A4 Portrait or Landscape frame
        var vw = video.videoWidth, vh = video.videoHeight;
        var vidRatio = vw / vh;
        var targetRatio = camOrientation === 'portrait' ? (210 / 297) : (297 / 210);
        var sx = 0, sy = 0, sw = vw, sh = vh;
        if (vidRatio > targetRatio) {
          sw = Math.round(vh * targetRatio);
          sx = Math.round((vw - sw) / 2);
        } else {
          sh = Math.round(vw / targetRatio);
          sy = Math.round((vh - sh) / 2);
        }
        var c = document.createElement('canvas');
        c.width = sw; c.height = sh;
        c.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
        var img = new Image();
        img.onload = function () {
          stopStream();
          currentSourceImg = img;
          currentRotation = 0;
          currentFilter = 'doc';
          quadPts = [{ x: 0.08, y: 0.08 }, { x: 0.92, y: 0.08 }, { x: 0.92, y: 0.92 }, { x: 0.08, y: 0.92 }];
          showCropView();
        };
        img.src = c.toDataURL('image/jpeg', 0.92);
      });

      function showCameraFallback() {
        stageEl.innerHTML =
          '<div style="text-align:center;max-width:360px;padding:24px;">' +
            '<div style="font-size:40px;margin-bottom:10px;">&#128247;</div>' +
            '<h3 style="margin:0 0 8px;font-size:18px;">Scan a Document</h3>' +
            '<p style="margin:0 0 18px;font-size:13.5px;color:#475569;line-height:1.5;">Allow camera access or tap <strong>Open Camera</strong> to snap a photo, or choose an image from your <strong>Gallery</strong>.</p>' +
            '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
              '<button type="button" class="ie-sc-btn primary" id="ie-sc-fb-cam">Open Camera</button>' +
              '<button type="button" class="ie-sc-btn" id="ie-sc-fb-retry">Retry Live Camera</button>' +
              '<button type="button" class="ie-sc-btn" id="ie-sc-fb-gal">Gallery</button>' +
            '</div>' +
          '</div>';
        stageEl.querySelector('#ie-sc-fb-cam').addEventListener('click', function () { fileCam.click(); });
        stageEl.querySelector('#ie-sc-fb-retry').addEventListener('click', function () { showCameraView(); });
        stageEl.querySelector('#ie-sc-fb-gal').addEventListener('click', function () { fileGal.click(); });
      }

      function startStreamWithFallback(constraintsList, idx) {
        if (idx >= constraintsList.length) { showCameraFallback(); return; }
        navigator.mediaDevices.getUserMedia(constraintsList[idx]).then(function (stream) {
          activeStream = stream;
          video.srcObject = stream;
          video.onloadedmetadata = function () {
            try { video.play().catch(function () {}); } catch (e) {}
          };
          try { video.play().catch(function () {}); } catch (e) {}
        }).catch(function (err) {
          if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
            showCameraFallback();
          } else {
            startStreamWithFallback(constraintsList, idx + 1);
          }
        });
      }

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        var idealW = camOrientation === 'portrait' ? 1080 : 1920;
        var idealH = camOrientation === 'portrait' ? 1920 : 1080;
        startStreamWithFallback([
          { video: { facingMode: { ideal: facingMode }, width: { ideal: idealW }, height: { ideal: idealH } }, audio: false },
          { video: { facingMode: facingMode }, audio: false },
          { video: true, audio: false }
        ], 0);
      } else {
        showCameraFallback();
      }
    }

    function showCropView() {
      stopStream();
      stageEl.innerHTML =
        '<div class="ie-sc-crop-wrap" id="ie-sc-crop-wrap">' +
          '<canvas id="ie-sc-preview-cv"></canvas>' +
          '<svg class="ie-sc-svg" id="ie-sc-svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
            '<defs><mask id="ie-sc-mask"><rect width="100" height="100" fill="white"/><polygon id="ie-sc-mask-poly" fill="black"/></mask></defs>' +
            '<rect width="100" height="100" fill="rgba(0,0,0,0.5)" mask="url(#ie-sc-mask)"/>' +
            '<polygon id="ie-sc-poly" fill="none" stroke="#38bdf8" stroke-width="0.65" vector-effect="non-scaling-stroke"/>' +
          '</svg>' +
          '<div class="ie-sc-pt" data-i="0" title="Top-left corner"></div>' +
          '<div class="ie-sc-pt" data-i="1" title="Top-right corner"></div>' +
          '<div class="ie-sc-pt" data-i="2" title="Bottom-right corner"></div>' +
          '<div class="ie-sc-pt" data-i="3" title="Bottom-left corner"></div>' +
        '</div>';

      barEl.innerHTML =
        '<button type="button" class="ie-sc-btn" id="ie-sc-retake">Retake</button>' +
        '<button type="button" class="ie-sc-btn" id="ie-sc-rotate">&#8635; Rotate</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'doc' ? 'active' : '') + '" data-f="doc">Document</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'bw' ? 'active' : '') + '" data-f="bw">B&amp;W</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'grayscale' ? 'active' : '') + '" data-f="grayscale">Gray</button>' +
        '<button type="button" class="ie-sc-filter ' + (currentFilter === 'original' ? 'active' : '') + '" data-f="original">Original</button>' +
        '<button type="button" class="ie-sc-btn primary" id="ie-sc-confirm">&#10003; Straighten &amp; Add Page</button>';

      var cv = stageEl.querySelector('#ie-sc-preview-cv');
      var poly = stageEl.querySelector('#ie-sc-poly');
      var maskPoly = stageEl.querySelector('#ie-sc-mask-poly');
      var handles = stageEl.querySelectorAll('.ie-sc-pt');
      var rawCanvas = document.createElement('canvas'); // unfiltered rotated source for lossless warp

      function drawPreview() {
        var img = currentSourceImg;
        var swap = currentRotation % 180 !== 0;
        var rawW = swap ? img.naturalHeight : img.naturalWidth;
        var rawH = swap ? img.naturalWidth : img.naturalHeight;
        var sc = Math.min(1, 1400 / Math.max(rawW, rawH));
        var w = Math.max(1, Math.round(rawW * sc));
        var h = Math.max(1, Math.round(rawH * sc));
        rawCanvas.width = w; rawCanvas.height = h;
        var rctx = rawCanvas.getContext('2d');
        rctx.save();
        rctx.translate(w / 2, h / 2);
        rctx.rotate((currentRotation * Math.PI) / 180);
        var dw = swap ? h : w, dh = swap ? w : h;
        rctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        rctx.restore();

        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(rawCanvas, 0, 0);
        applyScanFilter(cv, currentFilter);
        syncQuadUI();
      }

      function syncQuadUI() {
        var ptsStr = quadPts.map(function (p) { return (p.x * 100).toFixed(2) + ',' + (p.y * 100).toFixed(2); }).join(' ');
        poly.setAttribute('points', ptsStr);
        maskPoly.setAttribute('points', ptsStr);
        for (var i = 0; i < 4; i++) {
          handles[i].style.left = (quadPts[i].x * 100) + '%';
          handles[i].style.top = (quadPts[i].y * 100) + '%';
        }
      }

      handles.forEach(function (hEl) {
        var idx = Number(hEl.getAttribute('data-i'));
        var dragging = false, rect = null;
        hEl.addEventListener('pointerdown', function (e) {
          dragging = true;
          rect = cv.getBoundingClientRect();
          try { hEl.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        });
        hEl.addEventListener('pointermove', function (e) {
          if (!dragging || !rect || !rect.width || !rect.height) return;
          quadPts[idx] = {
            x: Math.min(0.99, Math.max(0.01, (e.clientX - rect.left) / rect.width)),
            y: Math.min(0.99, Math.max(0.01, (e.clientY - rect.top) / rect.height))
          };
          syncQuadUI();
        });
        function up(e) {
          if (!dragging) return;
          dragging = false;
          try { hEl.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        hEl.addEventListener('pointerup', up);
        hEl.addEventListener('pointercancel', up);
      });

      barEl.querySelector('#ie-sc-retake').addEventListener('click', showCameraView);
      barEl.querySelector('#ie-sc-rotate').addEventListener('click', function () {
        currentRotation = (currentRotation + 90) % 360;
        drawPreview();
      });
      barEl.querySelectorAll('.ie-sc-filter').forEach(function (fb) {
        fb.addEventListener('click', function () {
          currentFilter = fb.getAttribute('data-f');
          barEl.querySelectorAll('.ie-sc-filter').forEach(function (b) { b.classList.remove('active'); });
          fb.classList.add('active');
          drawPreview();
        });
      });

      barEl.querySelector('#ie-sc-confirm').addEventListener('click', function () {
        var confirmBtn = barEl.querySelector('#ie-sc-confirm');
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Straightening…';
        setTimeout(function () {
          var warped = warpPerspective(rawCanvas, quadPts);
          applyScanFilter(warped, currentFilter);
          var dataUrl = warped.toDataURL('image/jpeg', 0.88);
          scannedPages.push({
            dataUrl: dataUrl,
            jpegBytes: dataUrlToBytes(dataUrl),
            width: warped.width,
            height: warped.height
          });
          renderTray();
          showCameraView();
        }, 20);
      });

      drawPreview();
    }

    function showSaveScanView() {
      stopStream();
      var stamp = new Date().toISOString().slice(0, 10);
      stageEl.innerHTML =
        '<div class="ie-sc-card">' +
          '<h3>Save Scanned Document (' + scannedPages.length + ' ' + (scannedPages.length === 1 ? 'page' : 'pages') + ')</h3>' +
          '<label for="ie-sc-fname">Document Name</label>' +
          '<input id="ie-sc-fname" type="text" value="Scan_' + stamp + '" />' +
          '<label for="ie-sc-fmt">Format</label>' +
          '<select id="ie-sc-fmt">' +
            '<option value="pdf">PDF Document (.pdf)</option>' +
            '<option value="docx">Word Document (.docx)</option>' +
            '<option value="odt">OpenDocument Text (.odt)</option>' +
            '<option value="rtf">Rich Text (.rtf)</option>' +
            '<option value="jpg">Image (.jpg)</option>' +
            '<option value="png">Image (.png)</option>' +
          '</select>' +
          '<div class="ie-sc-status" id="ie-sc-status"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">' +
            '<button type="button" class="ie-sc-btn" id="ie-sc-add-more" style="color:#0f172a;border-color:#cbd5e1;background:#fff;">+ Add More Pages</button>' +
            '<button type="button" class="ie-sc-btn primary" id="ie-sc-export">Save &amp; Open</button>' +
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
            scannedPages.forEach(function (pg, idx) {
              var a = document.createElement('a');
              a.href = pg.dataUrl;
              a.download = baseName + (scannedPages.length > 1 ? ('_page' + (idx + 1)) : '') + '.' + fmt;
              a.click();
            });
            st.textContent = 'Downloaded!';
            setTimeout(closeAll, 700);
            return;
          }
          var buildAsDocx = (fmt === 'docx' || fmt === 'odt' || fmt === 'rtf');
          var blob = buildAsDocx ? buildMultiPageDocx(scannedPages) : buildMultiPagePdf(scannedPages);
          var uploadName = baseName + (buildAsDocx ? '.docx' : '.pdf');
          await uploadAndOpen(blob, uploadName, fmt, st, closeAll);
        } catch (err) {
          st.textContent = 'Error: ' + (err && err.message ? err.message : String(err));
          btn.disabled = false;
        }
      });
    }

    /* ---- TAB 2: COMBINE DOCUMENTS (All Formats + Arrange Order + Live Preview + Save) ---- */
    var lastMergedPdfBlob = null;
    var lastMergedPageCount = 0;
    var lastPreviewUrl = '';

    function revokePreviewUrl() {
      if (lastPreviewUrl) { try { URL.revokeObjectURL(lastPreviewUrl); } catch (e) {} lastPreviewUrl = ''; }
    }

    function getServerFileList() {
      var names = [];
      var rows = document.querySelectorAll('table#files tbody tr');
      for (var i = 0; i < rows.length; i++) {
        var link = rows[i].querySelector('a[href*="fileName="]');
        if (link) {
          try {
            var fn = new URL(link.href, window.location.origin).searchParams.get('fileName');
            if (fn && /\.(pdf|docx|doc|xlsx|xls|pptx|ppt|odt|ods|odp|rtf|csv|txt|md|jpg|jpeg|png|webp)$/i.test(fn)) names.push(fn);
          } catch (e) {}
        }
      }
      return names;
    }

    async function buildMergedPdf(stEl) {
      stEl.textContent = 'Loading PDF combiner engine…';
      var PDFLib = await loadPdfLib();
      var mergedPdf = await PDFLib.PDFDocument.create();

      for (var i = 0; i < combineItems.length; i++) {
        var it = combineItems[i];
        stEl.textContent = 'Processing (' + (i + 1) + '/' + combineItems.length + '): ' + it.name + '…';
        var bytes;
        if (it.serverName) {
          var r = await fetch('/download?fileName=' + encodeURIComponent(it.serverName), { credentials: 'same-origin' });
          if (!r.ok) throw new Error('Could not fetch ' + it.serverName);
          bytes = new Uint8Array(await r.arrayBuffer());
        } else {
          bytes = new Uint8Array(await it.file.arrayBuffer());
        }

        if (it.ext === 'pdf') {
          var srcPdf = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
          var copied = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
          copied.forEach(function (pg) { mergedPdf.addPage(pg); });
        } else if (/^(jpg|jpeg|png|webp)$/.test(it.ext)) {
          var jpgPage = await fileToJpegPage(it.file || new File([bytes], it.name));
          var imgObj = await mergedPdf.embedJpg(jpgPage.jpegBytes);
          var land = jpgPage.width > jpgPage.height;
          var pw = land ? 842 : 595, ph = land ? 595 : 842;
          var sc = Math.min((pw - 24) / jpgPage.width, (ph - 24) / jpgPage.height);
          var dw = jpgPage.width * sc, dh = jpgPage.height * sc;
          var page = mergedPdf.addPage([pw, ph]);
          page.drawImage(imgObj, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
        } else {
          // Word (.docx/.doc/.odt/.rtf), Excel (.xlsx/.xls/.ods/.csv), PowerPoint (.pptx/.ppt/.odp), TXT/MD -> native DocumentServer PDF conversion!
          stEl.textContent = 'Converting ' + it.name + ' to PDF (' + (i + 1) + '/' + combineItems.length + ')…';
          var convRes = await fetch('/api/auth/convert?from=' + encodeURIComponent(it.ext) + '&to=pdf&name=' + encodeURIComponent(it.name), {
            method: 'POST',
            body: bytes,
            credentials: 'same-origin'
          });
          if (!convRes.ok) {
            if (/^(txt|md)$/.test(it.ext)) {
              var txt = new TextDecoder().decode(bytes);
              var txtPage = textToJpegPage(txt, it.name);
              var tImg = await mergedPdf.embedJpg(txtPage.jpegBytes);
              var tp = mergedPdf.addPage([595, 842]);
              tp.drawImage(tImg, { x: 0, y: 0, width: 595, height: 842 });
              continue;
            }
            var errData = await convRes.json().catch(function () { return {}; });
            throw new Error('Could not convert ' + it.name + ': ' + (errData.error || ('HTTP ' + convRes.status)));
          }
          var pdfBytes = new Uint8Array(await convRes.arrayBuffer());
          var convPdf = await PDFLib.PDFDocument.load(pdfBytes, { ignoreEncryption: true });
          var convPages = await mergedPdf.copyPages(convPdf, convPdf.getPageIndices());
          convPages.forEach(function (pg) { mergedPdf.addPage(pg); });
        }
      }

      var pageCount = mergedPdf.getPageCount();
      if (pageCount < 1) throw new Error('No pages could be merged. Please check your selected files.');
      var outBytes = await mergedPdf.save();
      lastMergedPageCount = pageCount;
      lastMergedPdfBlob = new Blob([outBytes], { type: 'application/pdf' });
      return lastMergedPdfBlob;
    }

    function showCombinePreviewView(baseName, fmt) {
      revokePreviewUrl();
      lastPreviewUrl = URL.createObjectURL(lastMergedPdfBlob);
      var sizeKb = (lastMergedPdfBlob.size / 1024).toFixed(1);
      stageEl.innerHTML =
        '<div style="width:100%;max-width:860px;height:calc(100dvh - 110px);background:#fff;color:#0f172a;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.45);">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid #e2e8f0;background:#f8fafc;flex-wrap:wrap;">' +
            '<div><strong style="font-size:15px;">Merged Preview</strong> <span style="font-size:12.5px;color:#64748b;margin-left:8px;">' + lastMergedPageCount + ' ' + (lastMergedPageCount === 1 ? 'page' : 'pages') + ' · ' + sizeKb + ' KB</span></div>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<button type="button" class="ie-sc-btn" id="ie-cb-back-edit" style="color:#0f172a;border-color:#cbd5e1;background:#fff;">&larr; Edit Order</button>' +
              '<button type="button" class="ie-sc-btn primary" id="ie-cb-save-now">Save as .' + fmt.toUpperCase() + ' &amp; Open</button>' +
            '</div>' +
          '</div>' +
          '<div class="ie-sc-status" id="ie-cb-prev-st" style="padding:6px 16px 0;margin:0;"></div>' +
          '<iframe src="' + lastPreviewUrl + '" title="Merged document preview" style="flex:1;width:100%;border:none;background:#e2e8f0;"></iframe>' +
        '</div>';

      stageEl.querySelector('#ie-cb-back-edit').addEventListener('click', function () {
        revokePreviewUrl();
        showCombineView();
      });
      stageEl.querySelector('#ie-cb-save-now').addEventListener('click', async function () {
        var btn = stageEl.querySelector('#ie-cb-save-now');
        var st = stageEl.querySelector('#ie-cb-prev-st');
        btn.disabled = true;
        try {
          await uploadAndOpen(lastMergedPdfBlob, baseName + '.pdf', fmt, st, function () { revokePreviewUrl(); closeAll(); });
        } catch (err) {
          st.textContent = 'Save failed: ' + (err && err.message ? err.message : String(err));
          btn.disabled = false;
        }
      });
    }

    function showCombineView() {
      var stamp = new Date().toISOString().slice(0, 10);
      stageEl.innerHTML =
        '<div class="ie-sc-card">' +
          '<h3>Combine Documents</h3>' +
          '<p class="sub">Combine Word, Excel, PowerPoint, PDF, Images, or Text files in your exact order — then preview every page before saving.</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<button type="button" class="ie-sc-btn primary" id="ie-cb-add-dev">+ Add Files from Device</button>' +
            '<button type="button" class="ie-sc-btn" id="ie-cb-add-srv" style="color:#0f172a;border-color:#cbd5e1;background:#fff;">+ Add from My Files</button>' +
          '</div>' +
          '<div id="ie-cb-srv-picker" style="display:none;padding:10px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;margin-bottom:10px;"></div>' +
          '<div class="ie-cb-list" id="ie-cb-list"></div>' +
          '<label for="ie-cb-name">Combined File Name</label>' +
          '<input id="ie-cb-name" type="text" value="Combined_' + stamp + '" />' +
          '<label for="ie-cb-fmt">Output Format</label>' +
          '<select id="ie-cb-fmt">' +
            '<option value="pdf">PDF Document (.pdf)</option>' +
            '<option value="docx">Word Document (.docx)</option>' +
            '<option value="odt">OpenDocument Text (.odt)</option>' +
            '<option value="rtf">Rich Text (.rtf)</option>' +
          '</select>' +
          '<div class="ie-sc-status" id="ie-cb-status"></div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ie-sc-btn" id="ie-cb-preview" style="color:#0082c9;border-color:#0082c9;background:#f0f9ff;">&#128065; Preview Merged</button>' +
            '<button type="button" class="ie-sc-btn primary" id="ie-cb-go">Combine &amp; Open</button>' +
          '</div>' +
        '</div>';

      var listEl = stageEl.querySelector('#ie-cb-list');
      var srvPicker = stageEl.querySelector('#ie-cb-srv-picker');
      var stEl = stageEl.querySelector('#ie-cb-status');

      function renderCombineList() {
        lastMergedPdfBlob = null;
        if (!combineItems.length) {
          listEl.innerHTML = '<div style="padding:18px;text-align:center;color:#64748b;font-size:13px;border:1.5px dashed #cbd5e1;border-radius:10px;">No files added yet. Add 2 or more PDFs, Word, Excel, PowerPoint, or image files to combine.</div>';
          return;
        }
        listEl.innerHTML = '';
        combineItems.forEach(function (it, idx) {
          var row = document.createElement('div');
          row.className = 'ie-cb-item';
          row.innerHTML =
            '<span class="ie-cb-num">' + (idx + 1) + '</span>' +
            '<span class="ie-cb-name"></span>' +
            '<span class="ie-cb-tag">' + (it.ext || 'file') + '</span>' +
            '<button type="button" class="ie-cb-act" data-m="up" title="Move up">&#9650;</button>' +
            '<button type="button" class="ie-cb-act" data-m="dn" title="Move down">&#9660;</button>' +
            '<button type="button" class="ie-cb-act del" data-m="rm" title="Remove">&times;</button>';
          row.querySelector('.ie-cb-name').textContent = it.name;
          row.querySelector('[data-m="up"]').disabled = idx === 0;
          row.querySelector('[data-m="dn"]').disabled = idx === combineItems.length - 1;
          row.querySelector('[data-m="up"]').addEventListener('click', function () {
            if (idx > 0) { var t = combineItems[idx - 1]; combineItems[idx - 1] = combineItems[idx]; combineItems[idx] = t; renderCombineList(); }
          });
          row.querySelector('[data-m="dn"]').addEventListener('click', function () {
            if (idx < combineItems.length - 1) { var t = combineItems[idx + 1]; combineItems[idx + 1] = combineItems[idx]; combineItems[idx] = t; renderCombineList(); }
          });
          row.querySelector('[data-m="rm"]').addEventListener('click', function () {
            combineItems.splice(idx, 1);
            renderCombineList();
          });
          listEl.appendChild(row);
        });
      }

      stageEl.querySelector('#ie-cb-add-dev').addEventListener('click', function () { combineInput.click(); });
      combineInput.onchange = function () {
        var files = combineInput.files || [];
        for (var i = 0; i < files.length; i++) {
          var f = files[i];
          var ext = (f.name.split('.').pop() || '').toLowerCase();
          combineItems.push({ name: f.name, ext: ext, file: f });
        }
        combineInput.value = '';
        renderCombineList();
      };

      stageEl.querySelector('#ie-cb-add-srv').addEventListener('click', function () {
        if (srvPicker.style.display === 'block') { srvPicker.style.display = 'none'; return; }
        var srvFiles = getServerFileList();
        if (!srvFiles.length) {
          srvPicker.innerHTML = '<div style="font-size:12.5px;color:#64748b;">No documents found in My Files yet.</div>';
        } else {
          srvPicker.innerHTML = '<div style="font-size:12px;font-weight:700;margin-bottom:6px;color:#334155;">Click a file to add to combine order:</div><div style="display:flex;flex-wrap:wrap;gap:6px;" id="ie-cb-srv-chips"></div>';
          var box = srvPicker.querySelector('#ie-cb-srv-chips');
          srvFiles.forEach(function (fn) {
            var b = document.createElement('button');
            b.type = 'button';
            b.style.cssText = 'padding:5px 10px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;color:#0f172a;font-size:12px;cursor:pointer;';
            b.textContent = '+ ' + fn;
            b.addEventListener('click', function () {
              var ext = (fn.split('.').pop() || '').toLowerCase();
              combineItems.push({ name: fn, ext: ext, serverName: fn });
              renderCombineList();
            });
            box.appendChild(b);
          });
        }
        srvPicker.style.display = 'block';
      });

      stageEl.querySelector('#ie-cb-preview').addEventListener('click', async function () {
        if (combineItems.length < 1) { stEl.textContent = 'Please add at least one file to preview.'; return; }
        var pBtn = stageEl.querySelector('#ie-cb-preview');
        var gBtn = stageEl.querySelector('#ie-cb-go');
        var baseName = (stageEl.querySelector('#ie-cb-name').value || ('Combined_' + stamp)).trim().replace(/[\\/:*?"<>|]+/g, '_');
        var fmt = stageEl.querySelector('#ie-cb-fmt').value;
        pBtn.disabled = true; gBtn.disabled = true;
        try {
          await buildMergedPdf(stEl);
          showCombinePreviewView(baseName, fmt);
        } catch (err) {
          stEl.textContent = 'Preview failed: ' + (err && err.message ? err.message : String(err));
          pBtn.disabled = false; gBtn.disabled = false;
        }
      });

      stageEl.querySelector('#ie-cb-go').addEventListener('click', async function () {
        if (combineItems.length < 1) { stEl.textContent = 'Please add at least one file to combine.'; return; }
        var pBtn = stageEl.querySelector('#ie-cb-preview');
        var gBtn = stageEl.querySelector('#ie-cb-go');
        var baseName = (stageEl.querySelector('#ie-cb-name').value || ('Combined_' + stamp)).trim().replace(/[\\/:*?"<>|]+/g, '_');
        var fmt = stageEl.querySelector('#ie-cb-fmt').value;
        pBtn.disabled = true; gBtn.disabled = true;
        try {
          var blob = await buildMergedPdf(stEl);
          await uploadAndOpen(blob, baseName + '.pdf', fmt, stEl, closeAll);
        } catch (err) {
          stEl.textContent = 'Combine failed: ' + (err && err.message ? err.message : String(err));
          pBtn.disabled = false; gBtn.disabled = false;
        }
      });

      renderCombineList();
    }

    /* ---- TAB 3: OCR / MAKE EDITABLE (Scanned PDF or Image -> Editable Word / PDF / ODT / RTF) ---- */
    var ocrSource = null; // { name, ext, file?, serverName? }
    var ocrLastHtml = '';
    var ocrLastPageCount = 0;
    var ocrLastPages = [];
    var ocrPageHtmls = []; // 1 HTML string per page so user previews & edits ONE full page at a time
    var ocrPageCaps = [];  // 1 captured-chips HTML string per page
    var ocrCurrentIdx = 0;
    var ocrSplitView = true;

    function createPageCardEl(pg, totalPages, state, capHtml) {
      var card = document.createElement('div');
      card.className = 'ie-ocr-page-card' + (state ? (' ' + state) : '');
      card.setAttribute('data-page', String(pg.pageNum));
      card.innerHTML =
        '<img src="' + pg.dataUrl + '" alt="Original page ' + pg.pageNum + '" />' +
        '<div class="ie-ocr-scan-veil"></div>' +
        '<div class="ie-ocr-scan-cloud"></div>' +
        '<span class="ie-ocr-page-badge">' + (state === 'done' ? ('&#10003; Page ' + pg.pageNum + '/' + totalPages + ' Covered') : ('Page ' + pg.pageNum + '/' + totalPages)) + '</span>';
      if (capHtml) {
        var capBar = document.createElement('div');
        capBar.className = 'ie-ocr-page-cap';
        capBar.innerHTML = capHtml;
        card.appendChild(capBar);
      }
      return card;
    }

    function showOcrPreviewView(baseName, fmt, liveRunner) {
      var isLive = typeof liveRunner === 'function';
      if (isLive) ocrSplitView = true;
      stageEl.innerHTML =
        '<div style="width:100%;max-width:1260px;height:calc(100dvh - 104px);background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 16px 40px rgba(15,23,42,.12);">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid #e2e8f0;background:#f8fafc;flex-wrap:wrap;">' +
            '<div>' +
              '<strong style="font-size:15px;">Editable Design Replica Preview</strong>' +
              '<span id="ie-ocr-sub-info" style="font-size:12.5px;color:#64748b;margin-left:8px;">' +
                (isLive ? 'Starting live AI scan…' : (ocrLastPageCount + ' ' + (ocrLastPageCount === 1 ? 'page' : 'pages') + ' · Click any text on the right to edit')) +
              '</span>' +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="ie-sc-btn" id="ie-ocr-back">&larr; Back</button>' +
              '<div class="ie-ocr-pager" id="ie-ocr-pager" style="display:none;">' +
                '<button type="button" id="ie-ocr-prev-pg">&larr; Prev</button>' +
                '<span id="ie-ocr-pg-label">Page 1 of 1</span>' +
                '<button type="button" id="ie-ocr-next-pg">Next &rarr;</button>' +
              '</div>' +
              '<button type="button" class="ie-sc-btn" id="ie-ocr-stop" style="' + (isLive ? 'color:#b91c1c;border-color:#fecaca;background:#fff;' : 'display:none;') + '">Stop</button>' +
              '<button type="button" class="ie-sc-btn" id="ie-ocr-toggle-split">' + (ocrSplitView ? 'Hide Original' : 'Compare Original') + '</button>' +
              '<select id="ie-ocr-prev-fmt" style="height:36px;padding:0 10px;border:1px solid #cbd5e1;border-radius:8px;font:600 13px/1 system-ui,sans-serif;background:#fff;color:#0f172a;">' +
                '<option value="docx"' + (fmt === 'docx' ? ' selected' : '') + '>.DOCX (Word)</option>' +
                '<option value="pdf"' + (fmt === 'pdf' ? ' selected' : '') + '>.PDF (Editable)</option>' +
                '<option value="odt"' + (fmt === 'odt' ? ' selected' : '') + '>.ODT</option>' +
                '<option value="rtf"' + (fmt === 'rtf' ? ' selected' : '') + '>.RTF</option>' +
              '</select>' +
              '<button type="button" class="ie-sc-btn" id="ie-ocr-print" title="Print document"' + (isLive ? ' disabled' : '') + '>&#128424; Print</button>' +
              '<button type="button" class="ie-sc-btn primary" id="ie-ocr-save-now"' + (isLive ? ' disabled' : '') + '>Save &amp; Open Editable</button>' +
            '</div>' +
          '</div>' +
          '<div class="ie-ocr-prog-wrap" id="ie-ocr-live-prog" style="margin:0;border-radius:0;height:5px;display:' + (isLive ? 'block' : 'none') + ';"><div class="ie-ocr-prog-bar" id="ie-ocr-live-bar"></div></div>' +
          '<div class="ie-sc-status" id="ie-ocr-prev-st" style="padding:6px 16px 0;margin:0;"></div>' +
          '<div class="ie-ocr-split">' +
            '<div class="ie-ocr-orig-pane" id="ie-ocr-orig-pane" style="' + (ocrSplitView ? '' : 'display:none;') + '"></div>' +
            '<div class="ie-ocr-sheet" id="ie-ocr-sheet" contenteditable="true" spellcheck="true"></div>' +
          '</div>' +
        '</div>';

      var origPane = stageEl.querySelector('#ie-ocr-orig-pane');
      var sheetEl = stageEl.querySelector('#ie-ocr-sheet');
      var splitBtn = stageEl.querySelector('#ie-ocr-toggle-split');
      var stopBtn = stageEl.querySelector('#ie-ocr-stop');
      var printBtn = stageEl.querySelector('#ie-ocr-print');
      var saveBtn = stageEl.querySelector('#ie-ocr-save-now');
      var subInfo = stageEl.querySelector('#ie-ocr-sub-info');
      var prevSt = stageEl.querySelector('#ie-ocr-prev-st');
      var liveProgWrap = stageEl.querySelector('#ie-ocr-live-prog');
      var liveProgBar = stageEl.querySelector('#ie-ocr-live-bar');
      var pagerEl = stageEl.querySelector('#ie-ocr-pager');
      var prevPgBtn = stageEl.querySelector('#ie-ocr-prev-pg');
      var nextPgBtn = stageEl.querySelector('#ie-ocr-next-pg');
      var pgLabel = stageEl.querySelector('#ie-ocr-pg-label');
      var cancelled = false;
      var scanningActive = isLive;

      function saveCurrentPageEdits() {
        if (!scanningActive && ocrPageHtmls.length && ocrCurrentIdx >= 0 && ocrCurrentIdx < ocrPageHtmls.length) {
          ocrPageHtmls[ocrCurrentIdx] = sheetEl.innerHTML;
        }
      }

      function updatePager() {
        var total = ocrPageHtmls.length;
        if (total <= 1 || scanningActive) {
          pagerEl.style.display = 'none';
          return;
        }
        pagerEl.style.display = 'inline-flex';
        pgLabel.textContent = 'Page ' + (ocrCurrentIdx + 1) + ' of ' + total;
        prevPgBtn.disabled = ocrCurrentIdx <= 0;
        nextPgBtn.disabled = ocrCurrentIdx >= total - 1;
      }

      function showSinglePage(idx) {
        if (!ocrPageHtmls.length) return;
        ocrCurrentIdx = Math.max(0, Math.min(ocrPageHtmls.length - 1, idx));
        var total = ocrPageHtmls.length;
        origPane.innerHTML = '<div style="font-size:11.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.04em;align-self:flex-start;">Original — Full Page ' + (ocrCurrentIdx + 1) + ' of ' + total + '</div>';
        if (ocrLastPages[ocrCurrentIdx]) {
          origPane.appendChild(createPageCardEl(ocrLastPages[ocrCurrentIdx], total, 'done', ocrPageCaps[ocrCurrentIdx] || ''));
        }
        origPane.scrollTop = 0;
        sheetEl.innerHTML = ocrPageHtmls[ocrCurrentIdx] || '<div class="ie-ocr-page" style="padding:28px;"><p>No text was detected.</p></div>';
        sheetEl.scrollTop = 0;
        updatePager();
      }

      prevPgBtn.addEventListener('click', function () {
        saveCurrentPageEdits();
        showSinglePage(ocrCurrentIdx - 1);
      });
      nextPgBtn.addEventListener('click', function () {
        saveCurrentPageEdits();
        showSinglePage(ocrCurrentIdx + 1);
      });

      if (!isLive) {
        if (ocrPageHtmls.length) {
          showSinglePage(ocrCurrentIdx);
        } else {
          origPane.style.display = 'none';
          sheetEl.innerHTML = ocrLastHtml || '<div class="ie-ocr-page" style="padding:28px;"><p>No text was detected.</p></div>';
        }
      } else {
        origPane.innerHTML = '<div style="font-size:11.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.04em;align-self:flex-start;">Original Document (Full-Page Live AI Scan)</div>';
      }

      stopBtn.addEventListener('click', function () {
        cancelled = true;
        stopBtn.disabled = true;
        prevSt.textContent = 'Stopping after current page…';
      });

      splitBtn.addEventListener('click', function () {
        ocrSplitView = !ocrSplitView;
        origPane.style.display = ocrSplitView ? 'flex' : 'none';
        splitBtn.textContent = ocrSplitView ? 'Hide Original' : 'Compare Original';
      });

      stageEl.querySelector('#ie-ocr-back').addEventListener('click', function () {
        cancelled = true;
        saveCurrentPageEdits();
        showOcrView();
      });

      function getAllPagesCombinedHtml() {
        saveCurrentPageEdits();
        if (ocrPageHtmls.length) {
          return ocrPageHtmls.join('\n<hr class="ie-ocr-page-sep" />\n');
        }
        return sheetEl.innerHTML;
      }

      printBtn.addEventListener('click', function () {
        var printHtml = wrapEditableHtmlDoc(getAllPagesCombinedHtml(), baseName);
        var iframe = document.createElement('iframe');
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
        document.body.appendChild(iframe);
        var pDoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (!pDoc) { iframe.remove(); return; }
        pDoc.open();
        pDoc.write(printHtml);
        pDoc.close();
        setTimeout(function () {
          try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          } catch (e) {}
          setTimeout(function () { try { iframe.remove(); } catch (e) {} }, 1500);
        }, 350);
      });

      saveBtn.addEventListener('click', async function () {
        var chosenFmt = stageEl.querySelector('#ie-ocr-prev-fmt').value || 'docx';
        saveBtn.disabled = true;
        try {
          prevSt.textContent = 'Locking exact layout, colors, tables & logos across all ' + Math.max(1, ocrPageHtmls.length) + ' pages for .' + chosenFmt.toUpperCase() + '…';
          var combined = getAllPagesCombinedHtml();
          ocrLastHtml = combined;
          // Mount all pages into a temporary visible-width offscreen host so getComputedStyle measures every page accurately
          var exportHost = document.createElement('div');
          exportHost.className = 'ie-ocr-sheet';
          exportHost.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;visibility:hidden;pointer-events:none;';
          exportHost.innerHTML = combined;
          document.body.appendChild(exportHost);
          var officeHtml;
          try {
            officeHtml = await normalizeHtmlForOfficeExport(exportHost);
          } finally {
            exportHost.remove();
          }
          var fullHtml = wrapEditableHtmlDoc(officeHtml, baseName);
          var htmlBlob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
          await uploadAndOpen(htmlBlob, baseName + '.html', chosenFmt, prevSt, closeAll);
        } catch (err) {
          prevSt.textContent = 'Save failed: ' + (err && err.message ? err.message : String(err));
          saveBtn.disabled = false;
        }
      });

      if (isLive) {
        liveRunner({
          origPane: origPane,
          sheetEl: sheetEl,
          subInfo: subInfo,
          statusEl: prevSt,
          progWrap: liveProgWrap,
          progBar: liveProgBar,
          stopBtn: stopBtn,
          printBtn: printBtn,
          saveBtn: saveBtn,
          onLiveFinish: function (finalIdx) {
            scanningActive = false;
            if (ocrPageHtmls.length) showSinglePage(typeof finalIdx === 'number' ? finalIdx : 0);
          },
          isCancelled: function () { return cancelled || !document.body.contains(stageEl); }
        });
      }
    }

    function showOcrView() {
      var aiCfg = loadIeAiConfig();
      var stamp = new Date().toISOString().slice(0, 10);
      var defaultBase = ocrSource ? (ocrSource.name.replace(/\.[^.]+$/, '') + '_Editable') : ('Editable_' + stamp);
      stageEl.innerHTML =
        '<div class="ie-sc-card">' +
          '<h3>Make Scanned PDF / Image Editable (OCR)</h3>' +
          '<p class="sub">Turn any non-editable scanned PDF or document photo into a fully editable Word (.docx) or Editable PDF document — preserving headings, paragraphs, and tables.</p>' +
          '<div class="ie-ocr-drop" id="ie-ocr-drop">' +
            '<div style="font-size:28px;margin-bottom:6px;">&#128196;</div>' +
            '<div id="ie-ocr-chosen" style="font-weight:600;font-size:13.5px;color:#0f172a;">' +
              (ocrSource ? escapeHtmlText(ocrSource.name) : 'Click to choose a Scanned PDF or Image') +
            '</div>' +
            '<div style="font-size:12px;color:#64748b;margin-top:4px;">Supports .PDF, .JPG, .PNG, .WEBP</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
            '<button type="button" class="ie-sc-btn primary" id="ie-ocr-pick-dev">+ Choose from Device</button>' +
            '<button type="button" class="ie-sc-btn" id="ie-ocr-pick-srv">+ Pick from My Files</button>' +
          '</div>' +
          '<div id="ie-ocr-srv-picker" style="display:none;padding:10px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;margin-bottom:12px;"></div>' +
          '<label for="ie-ocr-engine">OCR Engine</label>' +
          '<select id="ie-ocr-engine">' +
            '<option value="ai"' + (aiCfg ? ' selected' : '') + '>AI Vision (Best Layout &amp; Tables' + (aiCfg ? ' · ' + escapeHtmlText(aiCfg.model) : ' · Configure in File → AI Settings') + ')</option>' +
            '<option value="tesseract"' + (!aiCfg ? ' selected' : '') + '>Built-in OCR (Free · No API Key Required)</option>' +
          '</select>' +
          '<label for="ie-ocr-name">Output File Name</label>' +
          '<input id="ie-ocr-name" type="text" value="' + escapeHtmlText(defaultBase) + '" />' +
          '<label for="ie-ocr-fmt">Output Format</label>' +
          '<select id="ie-ocr-fmt">' +
            '<option value="docx">Word Document (.docx) — Fully Editable</option>' +
            '<option value="pdf">Editable PDF (.pdf)</option>' +
            '<option value="odt">OpenDocument Text (.odt)</option>' +
            '<option value="rtf">Rich Text (.rtf)</option>' +
          '</select>' +
          '<div class="ie-ocr-prog-wrap" id="ie-ocr-prog-wrap"><div class="ie-ocr-prog-bar" id="ie-ocr-prog-bar"></div></div>' +
          '<div class="ie-sc-status" id="ie-ocr-status"></div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ie-sc-btn primary" id="ie-ocr-run">Convert to Editable</button>' +
          '</div>' +
        '</div>';

      var chosenEl = stageEl.querySelector('#ie-ocr-chosen');
      var nameInput = stageEl.querySelector('#ie-ocr-name');
      var srvPicker = stageEl.querySelector('#ie-ocr-srv-picker');
      var stEl = stageEl.querySelector('#ie-ocr-status');
      var progWrap = stageEl.querySelector('#ie-ocr-prog-wrap');
      var progBar = stageEl.querySelector('#ie-ocr-prog-bar');

      function setOcrSource(src) {
        ocrSource = src;
        chosenEl.textContent = src.name + ' (' + src.ext.toUpperCase() + ')';
        nameInput.value = src.name.replace(/\.[^.]+$/, '') + '_Editable';
        stEl.textContent = '';
      }

      stageEl.querySelector('#ie-ocr-drop').addEventListener('click', function () { ocrInput.click(); });
      stageEl.querySelector('#ie-ocr-pick-dev').addEventListener('click', function () { ocrInput.click(); });
      ocrInput.onchange = function () {
        var f = ocrInput.files && ocrInput.files[0];
        if (f) {
          var ext = (f.name.split('.').pop() || 'pdf').toLowerCase();
          setOcrSource({ name: f.name, ext: ext, file: f });
        }
        ocrInput.value = '';
      };

      stageEl.querySelector('#ie-ocr-pick-srv').addEventListener('click', function () {
        if (srvPicker.style.display === 'block') { srvPicker.style.display = 'none'; return; }
        var srvFiles = getServerFileList().filter(function (fn) { return /\.(pdf|jpg|jpeg|png|webp)$/i.test(fn); });
        if (!srvFiles.length) {
          srvPicker.innerHTML = '<div style="font-size:12.5px;color:#64748b;">No PDF or image files found in My Files yet.</div>';
        } else {
          srvPicker.innerHTML = '<div style="font-size:12px;font-weight:700;margin-bottom:6px;color:#334155;">Click a PDF or image to make editable:</div><div style="display:flex;flex-wrap:wrap;gap:6px;" id="ie-ocr-srv-chips"></div>';
          var box = srvPicker.querySelector('#ie-ocr-srv-chips');
          srvFiles.forEach(function (fn) {
            var b = document.createElement('button');
            b.type = 'button';
            b.style.cssText = 'padding:5px 10px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;color:#0f172a;font-size:12px;cursor:pointer;';
            b.textContent = fn;
            b.addEventListener('click', function () {
              var ext = (fn.split('.').pop() || 'pdf').toLowerCase();
              setOcrSource({ name: fn, ext: ext, serverName: fn });
              srvPicker.style.display = 'none';
            });
            box.appendChild(b);
          });
        }
        srvPicker.style.display = 'block';
      });

      stageEl.querySelector('#ie-ocr-run').addEventListener('click', async function () {
        if (!ocrSource) { stEl.textContent = 'Please choose a scanned PDF or image first.'; return; }
        var runBtn = stageEl.querySelector('#ie-ocr-run');
        var engine = stageEl.querySelector('#ie-ocr-engine').value;
        var fmt = stageEl.querySelector('#ie-ocr-fmt').value || 'docx';
        var baseName = (nameInput.value || ('Editable_' + stamp)).trim().replace(/[\\/:*?"<>|]+/g, '_');

        var curAiCfg = loadIeAiConfig();
        if (engine === 'ai' && !curAiCfg) {
          stEl.textContent = 'No AI API key configured yet — switching automatically to Built-in OCR (Free)…';
          engine = 'tesseract';
        }

        runBtn.disabled = true;
        progWrap.style.display = 'block';
        progBar.style.width = '5%';

        try {
          var bytes;
          if (ocrSource.file) {
            bytes = new Uint8Array(await ocrSource.file.arrayBuffer());
          } else {
            stEl.textContent = 'Fetching ' + ocrSource.name + '…';
            var resp = await fetch('/download?fileName=' + encodeURIComponent(ocrSource.serverName), { credentials: 'same-origin' });
            if (!resp.ok) throw new Error('Could not fetch ' + ocrSource.name);
            bytes = new Uint8Array(await resp.arrayBuffer());
          }

          // Open the live split-view immediately and stream page-by-page with glowing AI Highlight Cloud!
          var srcSnapshot = { name: ocrSource.name, ext: ocrSource.ext };
          showOcrPreviewView(baseName, fmt, async function (ui) {
            var renderedPages = [];
            var completedHtml = [];
            try {
              var pdfDoc = null;
              var totalPages = 1;
              if (srcSnapshot.ext === 'pdf') {
                ui.statusEl.textContent = 'Loading PDF renderer…';
                var pdfjs = await ensurePdfJs();
                ui.statusEl.textContent = 'Opening ' + srcSnapshot.name + '…';
                pdfDoc = await pdfjs.getDocument({ data: bytes }).promise;
                totalPages = pdfDoc.numPages;
              }
              if (totalPages < 1) throw new Error('No pages found in file.');
              ui.subInfo.textContent = 'Scanning 0 / ' + totalPages + ' ' + (totalPages === 1 ? 'page' : 'pages') + '…';

              for (var p = 1; p <= totalPages; p++) {
                if (ui.isCancelled()) break;

                // 1. Render Page p immediately so even a 100-page PDF starts scanning within 1 second!
                ui.statusEl.textContent = 'Rendering page ' + p + ' of ' + totalPages + '…';
                var pgObj;
                if (pdfDoc) {
                  var pdfPage = await pdfDoc.getPage(p);
                  var vp0 = pdfPage.getViewport({ scale: 1 });
                  var sc = Math.min(2.0, 1700 / Math.max(vp0.width, vp0.height));
                  if (sc < 1.2) sc = 1.2;
                  var vp = pdfPage.getViewport({ scale: sc });
                  var cv = document.createElement('canvas');
                  cv.width = Math.round(vp.width);
                  cv.height = Math.round(vp.height);
                  var cctx = cv.getContext('2d');
                  cctx.fillStyle = '#ffffff';
                  cctx.fillRect(0, 0, cv.width, cv.height);
                  await pdfPage.render({ canvasContext: cctx, viewport: vp }).promise;
                  pgObj = { pageNum: p, dataUrl: cv.toDataURL('image/jpeg', 0.90), width: cv.width, height: cv.height };
                } else {
                  var jpg = await fileToJpegPage(new File([new Blob([bytes])], srcSnapshot.name));
                  pgObj = { pageNum: 1, dataUrl: jpg.dataUrl, width: jpg.width, height: jpg.height };
                }
                renderedPages.push(pgObj);

                // 2. Show ONLY this FULL page (start to end!) on the Left Pane with glowing Highlight Cloud
                ui.origPane.innerHTML = '<div style="font-size:11.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.04em;align-self:flex-start;">Original — Full Page ' + p + ' of ' + totalPages + '</div>';
                var cardEl = createPageCardEl(pgObj, totalPages, 'scanning');
                var veilEl = cardEl.querySelector('.ie-ocr-scan-veil');
                var cloudEl = cardEl.querySelector('.ie-ocr-scan-cloud');
                var badgeEl = cardEl.querySelector('.ie-ocr-page-badge');
                ui.origPane.appendChild(cardEl);
                ui.origPane.scrollTop = 0;

                // Show ONLY this page's live reading progress + captured-items feed on Right Pane
                ui.sheetEl.innerHTML = '';
                var skelEl = document.createElement('div');
                skelEl.className = 'ie-ocr-skeleton';
                skelEl.innerHTML =
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
                    '<div style="display:flex;align-items:center;gap:8px;font-weight:700;color:#0369a1;"><span class="ie-ocr-dot"></span><span>Reading Full Page ' + p + ' of ' + totalPages + '</span></div>' +
                    '<span class="ie-ocr-skel-pct" style="font-weight:700;color:#0082c9;font-size:13px;">0%</span>' +
                  '</div>' +
                  '<div class="ie-ocr-skel-bar"><div class="ie-ocr-skel-fill"></div></div>' +
                  '<div class="ie-ocr-skel-feed">' +
                    '<div class="ie-ocr-skel-step active" data-st="0">&#9679; Scanning full page start-to-end layout, margins &amp; colors…</div>' +
                    '<div class="ie-ocr-skel-step" data-st="1">&#9679; Capturing headings, paragraphs &amp; handwritten text…</div>' +
                    '<div class="ie-ocr-skel-step" data-st="2">&#9679; Mapping tables, borders &amp; column widths…</div>' +
                    '<div class="ie-ocr-skel-step" data-st="3">&#9679; Extracting logos, stamps &amp; transparent signatures…</div>' +
                  '</div>';
                ui.sheetEl.appendChild(skelEl);
                ui.sheetEl.scrollTop = 0;

                var skelPctEl = skelEl.querySelector('.ie-ocr-skel-pct');
                var skelFillEl = skelEl.querySelector('.ie-ocr-skel-fill');
                var skelSteps = skelEl.querySelectorAll('.ie-ocr-skel-step');

                function updateReadingProgress(pct, cloudPos, dirLabel) {
                  var pClamped = Math.max(2, Math.min(100, pct));
                  var cPos = Math.max(0, Math.min(100, cloudPos));
                  veilEl.style.height = cPos + '%';
                  cloudEl.style.top = cPos + '%';
                  badgeEl.textContent = 'Page ' + p + '/' + totalPages + ' · ' + Math.round(pClamped) + '%' + (dirLabel ? (' ' + dirLabel) : '');
                  skelPctEl.textContent = Math.round(pClamped) + '%';
                  skelFillEl.style.width = pClamped + '%';
                  var overall = Math.round((((p - 1) + (pClamped / 100)) / totalPages) * 100);
                  ui.progBar.style.width = Math.min(99, Math.max(3, overall)) + '%';
                  var activeStep = pClamped < 28 ? 0 : (pClamped < 55 ? 1 : (pClamped < 80 ? 2 : 3));
                  for (var si = 0; si < skelSteps.length; si++) {
                    skelSteps[si].classList.toggle('done', si < activeStep || pClamped >= 100);
                    skelSteps[si].classList.toggle('active', si === activeStep && pClamped < 100);
                    if (si < activeStep || pClamped >= 100) {
                      skelSteps[si].innerHTML = '&#10003; ' + skelSteps[si].textContent.replace(/^[\u25CF\u2713]\s*/, '');
                    }
                  }
                }

                // 3. Unhurried continuous Down -> Up -> Down -> Up Highlight Cloud sweep across 0% <-> 100%
                var cloudPos = 0;
                var cloudDir = 1; // 1 = sweeping down, -1 = sweeping up
                var readPct = 4;
                var passesCompleted = 0;
                updateReadingProgress(readPct, cloudPos, '↓');

                var sweepTimer = setInterval(function () {
                  cloudPos += cloudDir * 2.4; // ~2.5s per full pass top-to-bottom, smooth & unhurried
                  if (cloudPos >= 100) {
                    cloudPos = 100;
                    cloudDir = -1;
                    passesCompleted++;
                  } else if (cloudPos <= 0) {
                    cloudPos = 0;
                    cloudDir = 1;
                    passesCompleted++;
                  }
                  if (engine === 'ai') {
                    var step = readPct < 45 ? 1.1 : (readPct < 75 ? 0.65 : 0.25);
                    readPct = Math.min(94, readPct + step);
                  }
                  updateReadingProgress(readPct, cloudPos, cloudDir > 0 ? '↓' : '↑');
                }, 60);

                var pageFrag;
                try {
                  if (engine === 'ai') {
                    ui.statusEl.textContent = 'AI Vision scanning Full Page ' + p + ' of ' + totalPages + ' (' + curAiCfg.model + ')…';
                    pageFrag = await ocrPageWithAiVision(pgObj, curAiCfg, totalPages);
                  } else {
                    ui.statusEl.textContent = 'Built-in OCR scanning Full Page ' + p + ' of ' + totalPages + '…';
                    pageFrag = await ocrPageWithTesseract(pgObj, function (prog) {
                      readPct = Math.max(readPct, Math.min(96, prog * 96));
                    });
                  }
                } finally {
                  clearInterval(sweepTimer);
                }

                // Ensure at least one clean finishing sweep down to 100% so the user sees the full page covered!
                while (cloudPos < 100) {
                  cloudPos = Math.min(100, cloudPos + 6);
                  readPct = Math.min(99, Math.max(readPct, cloudPos));
                  updateReadingProgress(readPct, cloudPos, '↓');
                  await new Promise(function (r) { setTimeout(r, 35); });
                }
                updateReadingProgress(100, 100, '');
                await new Promise(function (r) { setTimeout(r, 320); });
                cardEl.classList.remove('scanning');
                cardEl.classList.add('done');
                badgeEl.innerHTML = '&#10003; Page ' + p + '/' + totalPages + ' Covered';

                var wrappedFrag = /class=["'][^"']*ie-ocr-page/i.test(pageFrag)
                  ? pageFrag
                  : ('<div class="ie-ocr-page" style="background:#ffffff;padding:28px 34px;font-family:Carlito,Liberation Sans,sans-serif;color:#111827;">' + pageFrag + '</div>');
                completedHtml.push(wrappedFrag);

                var fragHolder = document.createElement('div');
                fragHolder.innerHTML = wrappedFrag;
                var insertedNode = fragHolder.firstElementChild || fragHolder;

                // Inspect real captured elements on this page & display a live Captured Summary strip on the left page card!
                var wordCount = (insertedNode.textContent || '').trim().split(/\s+/).filter(Boolean).length;
                var tableCount = insertedNode.querySelectorAll('table').length;
                var imgCount = insertedNode.querySelectorAll('img').length;
                var headingCount = insertedNode.querySelectorAll('h1,h2,h3,h4,strong,b').length;
                var chips = ['<span class="ie-ocr-cap-chip ok">&#10003; Captured</span>'];
                chips.push('<span class="ie-ocr-cap-chip">' + wordCount + ' words</span>');
                if (tableCount > 0) chips.push('<span class="ie-ocr-cap-chip">' + tableCount + (tableCount === 1 ? ' table' : ' tables') + '</span>');
                if (imgCount > 0) chips.push('<span class="ie-ocr-cap-chip">' + imgCount + (imgCount === 1 ? ' logo/signature' : ' logos/signatures') + '</span>');
                if (headingCount > 0) chips.push('<span class="ie-ocr-cap-chip">' + headingCount + ' styled blocks</span>');
                var capHtmlStr = chips.join('');
                ocrPageCaps[p - 1] = capHtmlStr;
                var capBar = document.createElement('div');
                capBar.className = 'ie-ocr-page-cap';
                capBar.innerHTML = capHtmlStr;
                cardEl.appendChild(capBar);

                ui.sheetEl.innerHTML = '';
                ui.sheetEl.appendChild(insertedNode);
                ui.sheetEl.scrollTop = 0;
                ui.subInfo.textContent = 'Covered Page ' + p + ' / ' + totalPages;
                // Brief pause on multi-page docs so the user sees the completed full page before advancing to the next full page
                if (p < totalPages && !ui.isCancelled()) {
                  await new Promise(function (r) { setTimeout(r, 700); });
                }
              }

              ocrLastPages = renderedPages;
              ocrPageHtmls = completedHtml.slice();
              ocrLastPageCount = completedHtml.length;
              ocrLastHtml = completedHtml.join('\n<hr class="ie-ocr-page-sep" />\n');
              ui.progBar.style.width = '100%';
              ui.stopBtn.style.display = 'none';
              if (completedHtml.length > 0) {
                ui.printBtn.disabled = false;
                ui.saveBtn.disabled = false;
                if (typeof ui.onLiveFinish === 'function') ui.onLiveFinish(0);
                ui.subInfo.textContent = '✓ All ' + completedHtml.length + (completedHtml.length === 1 ? ' page' : ' pages') + ' covered · Use Prev/Next to view each full page';
                ui.statusEl.textContent = ui.isCancelled()
                  ? ('Stopped early — ' + completedHtml.length + ' of ' + totalPages + ' full pages ready to edit & save.')
                  : ('Completed! Every full page (' + completedHtml.length + '/' + totalPages + ') has been read and rebuilt.');
              } else {
                ui.statusEl.textContent = 'Scan stopped before any page finished.';
              }
            } catch (err) {
              ui.stopBtn.style.display = 'none';
              if (completedHtml.length > 0) {
                ui.printBtn.disabled = false;
                ui.saveBtn.disabled = false;
              }
              ui.statusEl.textContent = 'OCR error: ' + (err && err.message ? err.message : String(err));
            }
          });
        } catch (err) {
          stEl.textContent = 'OCR failed: ' + (err && err.message ? err.message : String(err));
          runBtn.disabled = false;
        }
      });
    }

    doneBtn.addEventListener('click', showSaveScanView);
    setTab(activeTab);
  }

  /* ---- Mount "Scan" button in nav.rail right after PDF (icon on top, "Scan" directly underneath) ---- */
  function mountRailButton() {
    if (document.getElementById('ie-scan-rail-btn')) return;
    var rail = document.querySelector('nav.rail');
    if (!rail) return;
    injectScannerStyles();

    var btn = document.createElement('a');
    btn.href = '#scan';
    btn.id = 'ie-scan-rail-btn';
    btn.className = 'rail-item rail-app';
    btn.title = 'Scan & Combine Documents';
    btn.innerHTML =
      '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0082c9" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 7V5a2 2 0 0 1 2-2h2"/>' +
        '<path d="M16 3h2a2 2 0 0 1 2 2v2"/>' +
        '<path d="M20 17v2a2 2 0 0 1-2 2h-2"/>' +
        '<path d="M8 21H6a2 2 0 0 1-2-2v-2"/>' +
        '<line x1="5" y1="12" x2="19" y2="12"/>' +
      '</svg>' +
      '<span>Scan</span>';

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openScannerModal('scan');
    });

    var pdfItem = rail.querySelector('[data-type="pdf"], [data-view="pdf"]');
    var railActions = rail.querySelector('.rail-actions');
    if (pdfItem && pdfItem.parentNode === rail) {
      rail.insertBefore(btn, pdfItem.nextSibling);
    } else if (railActions && railActions.parentNode === rail) {
      rail.insertBefore(btn, railActions);
    } else {
      rail.appendChild(btn);
    }
  }

  function initRailMount() {
    mountRailButton();
    // On Desktop (#home re-renders dynamically when switching views/returning from editor), keep Scan mounted in nav.rail
    var homeRoot = document.getElementById('home');
    if (homeRoot && typeof MutationObserver === 'function') {
      new MutationObserver(function () { mountRailButton(); }).observe(homeRoot, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRailMount);
  } else {
    initRailMount();
  }
})();
