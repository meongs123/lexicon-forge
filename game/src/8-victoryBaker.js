/* LEXICON FORGE — 8-victoryBaker.js (Tahap 3.3, Layar VICTORY prosedural)
 * Bengkel alkemis + rune ring + kembang api + bingkai ledger + laurel,
 * 100% kanvas prosedural (document canvas — OffscreenCanvas tak punya
 * toDataURL sinkron), tanpa gambar eksternal, tanpa bentuk geometris
 * polos, tanpa bingkai address-bar browser palsu. API:
 * LF.createVictoryBaker(seed) -> { bakeWorkshopBackdrop(w,h),
 *   drawArcaneBackdropFX(w,h), bakeLedgerFrame(w,h), drawLaurelBadge(w,h) }
 * Semua kembalikan data-URL PNG (cache per kunci) atau null bila kanvas
 * tak tersedia. Deterministik: semua acak dari LF.mulberry32(seed ^
 * FNV(kunci)). Dipakai 5-sceneRenderer.js: backdrop + arcane jadi latar
 * #screen-victory, frame jadi isi #end-panel, laurel jadi latar
 * #ledger-rank (huruf rank tetap teks DOM). BUKAN 4-assetBaker.js
 * (349 baris, beku) — modul baru, load sebelum 5-sceneRenderer.js. */
(function () {
  'use strict';
  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function mkCanvas(w, h) { var cv = null;
    if (typeof document !== 'undefined') { cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
    try { if (typeof OffscreenCanvas !== 'undefined') cv = new OffscreenCanvas(w, h); } catch (e) { cv = null; } return cv; }
  function toURL(cv) { if (!cv) return null; if (cv.toDataURL) return cv.toDataURL('image/png'); return null; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }
  function glow(ctx, x, y, r, color) { var g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
  function speckle(ctx, rng, x, y, w, h, n, colors, rMax) {
    for (var i = 0; i < n; i++) { ctx.fillStyle = colors[Math.floor(rng() * colors.length)]; ctx.globalAlpha = 0.06 + rng() * 0.2;
      ctx.beginPath(); ctx.ellipse(x + rng() * w, y + rng() * h, 0.5 + rng() * rMax, 0.3 + rng() * rMax * 0.6, rng() * 3.14, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; }
  function vignette(ctx, w, h, st) { var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + st + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function leaf(ctx, x, y, ang, len, wid, fill) { /* daun lancip: dua kurva
    * bezier + tulang tengah — bukan elips polos. */
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(0, -wid, 0, wid);
    g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, fill); g.addColorStop(1, '#8a6d1f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.4, -wid, len * 0.8, -wid * 0.5, len, 0);
    ctx.bezierCurveTo(len * 0.8, wid * 0.5, len * 0.4, wid, 0, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(107,83,34,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len - 2, 0); ctx.stroke(); ctx.restore(); }
  function woodFill(ctx, x, y, w, h, rng, base, dark, lite) { /* papan kayu:
    * gradien + serat bergelombang + garis sambungan + simpul. */
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, lite); g.addColorStop(0.5, base); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
    for (var i = 0; i < Math.floor(h / 7); i++) { var gy = y + 4 + i * 7 + rng() * 3;
      ctx.beginPath(); ctx.moveTo(x, gy);
      ctx.bezierCurveTo(x + w * 0.3, gy + (rng() - 0.5) * 5, x + w * 0.7, gy + (rng() - 0.5) * 5, x + w, gy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,220,160,.10)'; ctx.lineWidth = 1;
    for (var j = 0; j < Math.floor(h / 11); j++) { var hy = y + 7 + j * 11;
      ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x + w, hy + (rng() - 0.5) * 4); ctx.stroke(); }
    for (var k = 0; k < Math.max(1, Math.floor(w / 130)); k++) { var kx = x + 20 + rng() * (w - 40), ky = y + 14 + rng() * (h - 28);
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(kx, ky, 5 + rng() * 4, 3 + rng() * 2, 0, 0, 6.29); ctx.stroke(); }
    ctx.restore(); }
  function bottle(ctx, x, y, s, liquid, glowColor) { /* botol labu kaca:
    * leher + badan + cairan bercahaya + kilau kaca + pendaran. */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 6, 34, glowColor);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#6b4a26'; rr(ctx, -5, -34, 10, 12, 2); ctx.fill(); /* gabus */
    ctx.strokeStyle = '#a8814f'; ctx.lineWidth = 1; ctx.stroke();
    var lg = ctx.createRadialGradient(-8, -2, 2, 0, 8, 26);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.35, liquid[0]); lg.addColorStop(1, liquid[1]);
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-4, -22);
    ctx.bezierCurveTo(-20, -8, -22, 6, -14, 20); ctx.bezierCurveTo(-8, 30, 8, 30, 14, 20);
    ctx.bezierCurveTo(22, 6, 20, -8, 4, -22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(232,220,190,.85)'; ctx.lineWidth = 1.6; ctx.stroke(); /* dinding kaca */
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; /* kilau kaca */
    ctx.beginPath(); ctx.arc(0, 8, 15, 3.5, 4.4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(-9, -2, 3, 7, -0.4, 0, 6.29); ctx.fill();
    ctx.restore(); }
  function shelfUnit(ctx, x, y, w, rng) { /* rak kayu 3 tingkat: buku tua
    * bersampul kulit + botol labu + papan berserat. */
    var books = ['#5f2312', '#233d26', '#1d3248', '#54400f', '#33233d', '#4a2412', '#6b2d1a'];
    for (var s = 0; s < 3; s++) { var sy = y + s * 108;
      woodFill(ctx, x, sy, w, 10, rng, '#4a2e16', '#241608', '#6b4a26');
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x, sy + 10, w, 3);
      var bx = x + 8 + rng() * 10;
      while (bx < x + w - 26) { var bw = 12 + rng() * 14, bh = 52 + rng() * 34;
        if (rng() < 0.22) { bottle(ctx, bx + 16, sy - 6, 0.55 + rng() * 0.3,
          [['#c98aff', '#5b1a8a'], ['#7ddc6a', '#14532a'], ['#ffd76a', '#8a5a10'], ['#ff8a7a', '#7a0f08']][Math.floor(rng() * 4)],
          'rgba(255,200,90,.28)'); bx += 36; continue; }
        var bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        bg.addColorStop(0, books[Math.floor(rng() * books.length)]); bg.addColorStop(1, 'rgba(0,0,0,.45)');
        ctx.fillStyle = bg; ctx.fillRect(bx, sy - bh, bw, bh);
        ctx.fillStyle = 'rgba(232,182,76,.85)'; ctx.fillRect(bx + 2, sy - bh + 8, bw - 4, 2);
        ctx.fillRect(bx + 2, sy - 14, bw - 4, 2);
        if (rng() < 0.3) { ctx.save(); ctx.translate(bx + bw / 2, sy - bh / 2); ctx.rotate(0.12);
          ctx.fillStyle = books[Math.floor(rng() * books.length)]; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore(); }
        bx += bw + 2 + rng() * 4; } } }
  function barrel(ctx, x, y, s, rng) { /* tong kayu berikat besi. */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    woodFill(ctx, -34, -58, 68, 116, rng, '#5e3f1f', '#2a1a0c', '#8a6a38');
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2;
    for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 22, -58); ctx.lineTo(i * 22, 58); ctx.stroke(); }
    ctx.fillStyle = '#3a3a3e'; ctx.fillRect(-36, -44, 72, 8); ctx.fillRect(-36, 36, 72, 8);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-36, -44, 72, 2); ctx.fillRect(-36, 36, 72, 2);
    ctx.restore(); }
  function firework(ctx, cx, cy, rng, n, rMax) { /* ledakan emas: ratusan
    * garis percikan tipis bergradasi putih-emas-oranye, additive. */
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, cx, cy, rMax * 0.55, 'rgba(255,190,90,.55)');
    for (var i = 0; i < n; i++) { var a = rng() * 6.2832, r = rMax * (0.35 + rng() * 0.65);
      var x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r;
      var g = ctx.createLinearGradient(cx, cy, x1, y1);
      g.addColorStop(0, 'rgba(255,255,240,.95)'); g.addColorStop(0.45, 'rgba(245,201,94,.9)');
      g.addColorStop(1, 'rgba(255,110,30,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1 + rng() * 1.4;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); ctx.lineTo(x1, y1); ctx.stroke();
      if (rng() < 0.4) { ctx.fillStyle = '#fff6c9'; circ(ctx, x1, y1, 1 + rng() * 1.6); ctx.fill(); } }
    ctx.restore(); }
  function filigree(ctx, x, y, sx, sy) { /* sulur ukiran sudut: spiral +
    * daun kecil emas di atas kayu mahoni. */
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(245,201,94,.8)'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(4, 34); ctx.quadraticCurveTo(4, 8, 26, 6);
    ctx.quadraticCurveTo(40, 5, 38, 16); ctx.quadraticCurveTo(36, 24, 28, 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 4); ctx.quadraticCurveTo(8, 4, 6, 26);
    ctx.quadraticCurveTo(5, 40, 16, 38); ctx.quadraticCurveTo(24, 36, 20, 28); ctx.stroke();
    ctx.shadowBlur = 0;
    leaf(ctx, 14, 12, 0.6, 16, 5, '#d49b35'); leaf(ctx, 12, 14, 2.2, 16, 5, '#d49b35');
    ctx.fillStyle = '#ffe08a'; circ(ctx, 30, 30, 3.5); ctx.fill(); ctx.restore(); }

  /* ----- 1. Latar bengkel alkemis 1280x720 ----- */
  function drawWorkshop(ctx, W, H, rng) {
    var bg = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.5, 760);
    bg.addColorStop(0, '#3d2415'); bg.addColorStop(0.55, '#241609'); bg.addColorStop(1, '#120a06');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); /* dinding bata lengkung */
    var rowH = 44;
    for (var r = 0; r < H / rowH + 1; r++) { var off = (r % 2) * 40;
      for (var cx0 = -80 + off; cx0 < W + 80; cx0 += 80) {
        ctx.fillStyle = ['#2a1a0e', '#241609', '#2e1d10'][Math.floor(rng() * 3)];
        ctx.globalAlpha = 0.85; ctx.fillRect(cx0 + 2, r * rowH + 2, 76, rowH - 4); ctx.globalAlpha = 1; } }
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; /* lengkung kubah */
    ctx.beginPath(); ctx.arc(W / 2, 430, 560, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, 430, 500, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.restore();
    glow(ctx, 640, 330, 420, 'rgba(255,180,80,.20)'); /* cahaya hangat pusat */
    glow(ctx, 150, 120, 200, 'rgba(255,170,70,.14)'); glow(ctx, 1130, 120, 200, 'rgba(255,170,70,.14)');
    shelfUnit(ctx, 6, 58, 296, rng); shelfUnit(ctx, 978, 58, 296, rng); /* rak kiri-kanan */
    woodFill(ctx, 14, 480, 288, 150, rng, '#4a2e16', '#241608', '#6b4a26'); /* meja kabinet */
    woodFill(ctx, 978, 480, 288, 150, rng, '#4a2e16', '#241608', '#6b4a26');
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(14, 548, 288, 4); ctx.fillRect(978, 548, 288, 4);
    ctx.fillStyle = '#c9962e'; circ(ctx, 150, 596, 5); ctx.fill(); circ(ctx, 1124, 596, 5); ctx.fill();
    bottle(ctx, 60, 468, 1.05, ['#ffd76a', '#8a5a10'], 'rgba(255,200,90,.4)');
    bottle(ctx, 250, 470, 0.9, ['#c98aff', '#5b1a8a'], 'rgba(200,140,255,.3)');
    bottle(ctx, 1030, 470, 0.9, ['#7ddc6a', '#14532a'], 'rgba(140,255,160,.3)');
    bottle(ctx, 1216, 468, 1.05, ['#ff8a7a', '#7a0f08'], 'rgba(255,120,90,.35)');
    barrel(ctx, 52, 660, 0.9, rng); barrel(ctx, 1228, 660, 0.9, rng); /* tong sudut bawah */
    ctx.fillStyle = '#3a1410'; /* karpet pola bawah tengah */
    ctx.beginPath(); ctx.ellipse(640, 706, 430, 44, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(640, 706, 400, 34, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(640, 706, 340, 24, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#8a6d2f';
    for (var d = 0; d < 9; d++) { var dx = 330 + d * 78; poly(ctx, [[dx, 700], [dx + 7, 706], [dx, 712], [dx - 7, 706]]); ctx.fill(); }
    speckle(ctx, rng, 0, 0, W, H, 110, ['#ff9a3c', '#ffb300', '#8a6d3b', '#5e3a1c'], 4);
    ctx.fillStyle = 'rgba(255,210,130,.9)'; /* debu cahaya melayang */
    for (var e = 0; e < 26; e++) { var ex = rng() * W, ey = 40 + rng() * 560;
      ctx.globalAlpha = 0.25 + rng() * 0.55; circ(ctx, ex, ey, 0.8 + rng() * 2); ctx.fill(); }
    ctx.globalAlpha = 1; vignette(ctx, W, H, 0.5); }

  /* ----- 2. Cincin rune + kembang api emas (transparan 1280x720) ----- */
  function drawArcane(ctx, W, H, rng) {
    var cx = W / 2, cy = 352, R = 330;
    ctx.save(); ctx.shadowColor = 'rgba(245,201,94,.9)'; ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(245,201,94,.85)'; ctx.lineWidth = 3;
    circ(ctx, cx, cy, R); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,201,94,.4)'; ctx.lineWidth = 1.5;
    circ(ctx, cx, cy, R - 14); ctx.stroke(); circ(ctx, cx, cy, R + 12); ctx.stroke();
    ctx.restore();
    glow(ctx, cx, cy, R + 40, 'rgba(255,190,90,.10)');
    var runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ'];
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 34px Georgia, serif'; ctx.shadowColor = '#f5c95e'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffe9a8';
    for (var i = 0; i < 16; i++) { var a = (i / 16) * 6.2832 - 1.5708;
      ctx.fillText(runes[i], cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
    ctx.restore();
    firework(ctx, 208, 128, rng, 130, 130); /* kiri atas */
    firework(ctx, 1072, 128, rng, 130, 130); /* kanan atas */
    firework(ctx, 1096, 402, rng, 110, 105); /* kanan tengah */ }

  /* ----- 3. Bingkai Victory Ledger 620x560 ----- */
  function drawLedgerFrame(ctx, W, H, rng) {
    woodFill(ctx, 0, 0, W, H, rng, '#4a2412', '#1c0e06', '#6b3a1c'); /* mahoni gelap */
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3; /* tepi emas luar */
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.strokeStyle = 'rgba(232,182,76,.55)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    filigree(ctx, 10, 10, 1, 1); filigree(ctx, W - 10, 10, -1, 1);
    filigree(ctx, 10, H - 10, 1, -1); filigree(ctx, W - 10, H - 10, -1, -1);
    var pg = ctx.createLinearGradient(0, 26, 0, H - 26); /* perkamen tua */
    pg.addColorStop(0, '#efe0c4'); pg.addColorStop(0.55, '#e6d3a8'); pg.addColorStop(1, '#d8be94');
    ctx.fillStyle = pg; rr(ctx, 26, 26, W - 52, H - 52, 6); ctx.fill();
    ctx.save(); rr(ctx, 26, 26, W - 52, H - 52, 6); ctx.clip();
    speckle(ctx, rng, 26, 26, W - 52, H - 52, 260, ['#8a6d2f', '#6b5322', '#c9ab6e', '#fff2d0'], 2.5);
    ctx.strokeStyle = 'rgba(120,90,40,.16)'; ctx.lineWidth = 1; /* serat kertas */
    for (var f = 0; f < 26; f++) { var fy = 40 + rng() * (H - 80);
      ctx.beginPath(); ctx.moveTo(34, fy);
      ctx.bezierCurveTo(W * 0.3, fy + (rng() - 0.5) * 6, W * 0.7, fy + (rng() - 0.5) * 6, W - 34, fy); ctx.stroke(); }
    var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(120,80,30,0)'); vg.addColorStop(1, 'rgba(120,80,30,.34)');
    ctx.fillStyle = vg; ctx.fillRect(26, 26, W - 52, H - 52);
    ctx.restore();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2; /* bingkai dalam tipis */
    rr(ctx, 34, 34, W - 68, H - 68, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(138,109,47,.5)'; ctx.lineWidth = 1;
    rr(ctx, 40, 40, W - 80, H - 80, 3); ctx.stroke();
    ctx.fillStyle = '#8a6d2f'; /* motif sudut klasik di bingkai dalam */
    [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]].forEach(function (p) {
      poly(ctx, [[p[0], p[1] - 7], [p[0] + 7, p[1]], [p[0], p[1] + 7], [p[0] - 7, p[1]]]); ctx.fill(); });
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; /* bayangan dalam frame */
    rr(ctx, 26, 26, W - 52, H - 52, 6); ctx.stroke(); }

  /* ----- 4. Lencana daun salam (transparan 220x220, tengah kosong) ----- */
  function drawLaurel(ctx, W, H, rng) {
    var cx = W / 2, cy = H / 2, R = 84;
    glow(ctx, cx, cy, 104, 'rgba(255,200,90,.5)');
    ctx.save(); ctx.shadowColor = 'rgba(245,201,94,.9)'; ctx.shadowBlur = 8;
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R, 1.9, 4.4); ctx.stroke(); /* batang kiri */
    ctx.beginPath(); ctx.arc(cx, cy, R, -1.25, 1.25); ctx.stroke(); /* batang kanan */
    ctx.restore();
    for (var i = 0; i < 9; i++) { var aL = 1.95 + i * 0.3; /* kiri: 112..256 derajat */
      leaf(ctx, cx + Math.cos(aL) * R, cy + Math.sin(aL) * R, aL + 1.57 + (i % 2 ? 0.2 : -0.2), 34, 10, '#d49b35'); }
    for (var j = 0; j < 9; j++) { var aR = -1.2 + j * 0.3; /* kanan: -69..69 derajat */
      leaf(ctx, cx + Math.cos(aR) * R, cy + Math.sin(aR) * R, aR - 1.57 + (j % 2 ? 0.2 : -0.2), 34, 10, '#d49b35'); }
    ctx.fillStyle = '#c9962e'; /* berry emas di bawah */
    circ(ctx, cx - 12, cy + R + 2, 4); ctx.fill();
    circ(ctx, cx, cy + R + 6, 4); ctx.fill();
    circ(ctx, cx + 12, cy + R + 2, 4); ctx.fill();
    ctx.fillStyle = '#ffe08a'; /* berlian kecil di puncak */
    poly(ctx, [[cx, cy - R - 12], [cx + 6, cy - R - 5], [cx, cy - R + 2], [cx - 6, cy - R - 5]]); ctx.fill(); }

  /* ----- API + cache ----- */
  LF.createVictoryBaker = function (seed) {
    var sd = (seed == null || isNaN(+seed)) ? 20261205 : (+seed >>> 0);
    var cache = {};
    function bake(key, w, h, draw) { if (cache[key]) return cache[key];
      var cv = mkCanvas(w, h); if (!cv) return null; var ctx = cv.getContext('2d'); if (!ctx) return null;
      var rng = (typeof LF.mulberry32 === 'function') ? LF.mulberry32(sd ^ fnv(key)) : function () { return 0.5; };
      draw(ctx, w, h, rng); cache[key] = toURL(cv); return cache[key]; }
    return {
      bakeWorkshopBackdrop: function (w, h) { w = clamp(w || 1280, 64, 1280); h = clamp(h || 720, 64, 720);
        return bake('workshop:' + w + 'x' + h, w, h, drawWorkshop); },
      drawArcaneBackdropFX: function (w, h) { w = clamp(w || 1280, 64, 1280); h = clamp(h || 720, 64, 720);
        return bake('arcane:' + w + 'x' + h, w, h, drawArcane); },
      bakeLedgerFrame: function (w, h) { w = clamp(w || 620, 64, 1280); h = clamp(h || 560, 64, 1280);
        return bake('frame:' + w + 'x' + h, w, h, drawLedgerFrame); },
      drawLaurelBadge: function (w, h) { w = clamp(w || 220, 64, 512); h = clamp(h || 220, 64, 512);
        return bake('laurel:' + w + 'x' + h, w, h, drawLaurel); }
    };
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
