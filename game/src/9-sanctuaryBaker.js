/* LEXICON FORGE — 9-sanctuaryBaker.js (Tahap 3.3b, Sanctuary prosedural)
 * Latar perpustakaan alkemis + kartu relic kuningan-perkamen, 100%
 * kanvas prosedural (document canvas — OffscreenCanvas tak punya
 * toDataURL sinkron), tanpa gambar eksternal. API:
 * LF.createSanctuaryBaker(seed) -> { backdrop(w,h), card(relicId) }
 * backdrop: 1280x720 ruangan (rak buku kiri-kanan, lilin, labu ramuan,
 * gulungan, tumpukan buku depan kiri, cahaya hangat + vignette).
 * card: 520x760 (tampil 260x380) — bingkai kuningan roda gigi, lencana
 * sudut, medali bundar (ilustrasi dari 8-sanctuaryArt.js), pita nama
 * gelap + kotak perkamen terang (teks NAMA/DESK tetap DOM di renderer,
 * supaya tajam + persis data relic). Hasil di-cache per kunci.
 * BUKAN 4-assetBaker.js (349 baris, beku) — modul baru, load sebelum
 * 5-sceneRenderer.js. */
(function () {
  'use strict';
  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};

  /* ----- util kanvas ----- */
  function makeCanvas(w, h) { /* kanvas dokumen dulu (toDataURL sinkron);
    * OffscreenCanvas TIDAK punya toDataURL (hanya convertToBlob async). */
    var cv = null;
    if (typeof document !== 'undefined') { cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
    try { if (typeof OffscreenCanvas !== 'undefined') cv = new OffscreenCanvas(w, h); } catch (e) { cv = null; }
    return cv; }
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function hexA(hex, a) { /* '#rrggbb' -> 'rgba(r,g,b,a)' untuk glow warna relic */
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  function flame(ctx, x, y, s) { /* api kecil untuk lilin backdrop */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(7, -12, 8, -4, 4, 2);
    ctx.bezierCurveTo(2, 5, -2, 5, -4, 2); ctx.bezierCurveTo(-8, -4, -7, -12, 0, -20); ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.bezierCurveTo(4, -6, 4, -1, 2, 2);
    ctx.bezierCurveTo(0, 4, -2, 3, -2, 1); ctx.bezierCurveTo(-4, -2, -3, -7, 0, -11); ctx.fill();
    ctx.restore(); }

  /* ----- perabot perpustakaan ----- */
  var BOOK_COLORS = ['#5f2312', '#233d26', '#1d3248', '#54400f', '#33233d', '#4a2412', '#6b2d1a', '#1e3527'];
  function bookRow(ctx, x, yBase, w, rng) { /* punggung buku warna-warni, tinggi bervariasi */
    var cx = x, end = x + w;
    while (cx < end - 8) {
      var bw = 13 + rng() * 13, bh = 62 + rng() * 32;
      if (cx + bw > end) bw = end - cx;
      var c = BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)];
      ctx.fillStyle = c; ctx.fillRect(cx, yBase - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(cx, yBase - bh, bw, 3);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(cx + bw - 2, yBase - bh, 2, bh);
      ctx.strokeStyle = 'rgba(232,182,76,.75)'; ctx.lineWidth = 1.5;
      var by = yBase - bh + 10 + rng() * 14;
      ctx.beginPath(); ctx.moveTo(cx + 2, by); ctx.lineTo(cx + bw - 2, by); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 2, by + 7); ctx.lineTo(cx + bw - 2, by + 7); ctx.stroke();
      if (rng() < 0.14) { /* satu buku miring bersandar */
        ctx.save(); ctx.translate(cx + bw / 2, yBase); ctx.rotate(0.1);
        ctx.fillStyle = c; ctx.fillRect(-bw / 2, -bh, bw, bh); ctx.restore(); cx += bw * 0.6; }
      cx += bw + 1; } }
  function shelfBoard(ctx, x, y, w) {
    var g = ctx.createLinearGradient(0, y, 0, y + 14);
    g.addColorStop(0, '#6b4a26'); g.addColorStop(1, '#3a2412');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = 'rgba(255,220,150,.25)'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x, y + 14, w, 4); }
  function candle(ctx, x, yBase, h) { /* lilin meleleh + api */
    glow(ctx, x + 7, yBase - h - 12, 46, 'rgba(255,180,80,.4)');
    var g = ctx.createLinearGradient(x, 0, x + 14, 0);
    g.addColorStop(0, '#8a7a5a'); g.addColorStop(0.45, '#f5e9c8'); g.addColorStop(1, '#cbb98a');
    ctx.fillStyle = g; rr(ctx, x, yBase - h, 14, h, 4); ctx.fill();
    ctx.fillStyle = '#f5e9c8'; /* lelehan lilin */
    circ(ctx, x + 3, yBase - h, 4); ctx.fill();
    circ(ctx, x + 11, yBase - h + 2, 3); ctx.fill();
    ctx.fillRect(x + 2, yBase - h - 2, 10, 4);
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 7, yBase - h - 2); ctx.lineTo(x + 7, yBase - h - 8); ctx.stroke();
    flame(ctx, x + 7, yBase - h - 8, 0.9); }
  function flask(ctx, x, yBase, r, liquid) { /* labu kaca ramuan bercahaya */
    glow(ctx, x, yBase - r, r + 26, liquid.replace(')', ',.35)').replace('rgb', 'rgba'));
    ctx.fillStyle = 'rgba(230,220,200,.85)'; /* leher + gabus */
    ctx.fillRect(x - 5, yBase - r * 2 - 12, 10, 14);
    ctx.fillStyle = '#a8814f'; ctx.fillRect(x - 6, yBase - r * 2 - 18, 12, 7);
    var g = ctx.createRadialGradient(x - r * 0.3, yBase - r * 1.2, 2, x, yBase - r, r + 4);
    g.addColorStop(0, '#fff8dc'); g.addColorStop(0.4, liquid); g.addColorStop(1, 'rgba(40,10,5,.9)');
    ctx.fillStyle = g; circ(ctx, x, yBase - r, r); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; circ(ctx, x - r * 0.35, yBase - r * 1.35, r * 0.22); ctx.fill(); }
  function scroll(ctx, x, y, w) { /* gulungan perkamen horizontal */
    ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(ctx, x + 2, y + 4, w, 20, 10); ctx.fill();
    var g = ctx.createLinearGradient(0, y, 0, y + 20);
    g.addColorStop(0, '#efe3c2'); g.addColorStop(1, '#c9ab6e');
    ctx.fillStyle = g; rr(ctx, x, y, w, 20, 10); ctx.fill();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#8a6d2f'; circ(ctx, x + 4, y + 10, 5); ctx.fill();
    circ(ctx, x + w - 4, y + 10, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 7); ctx.lineTo(x + w - 14, y + 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 14, y + 13); ctx.lineTo(x + w - 14, y + 13); ctx.stroke(); }

  /* ----- backdrop 1280x720 ----- */
  function drawBackdrop(ctx, W, H, seed) {
    var rng = (typeof LF.mulberry32 === 'function') ? LF.mulberry32(seed) : function () { return 0.5; };
    var base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#2b1a0e'); base.addColorStop(0.55, '#1c120a'); base.addColorStop(1, '#120c06');
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    /* lengkung arch hangat tengah (bahasa file user): jendela gelap + rim emas */
    var arch = ctx.createLinearGradient(0, 110, 0, 660);
    arch.addColorStop(0, 'rgba(26,35,53,.8)'); arch.addColorStop(1, 'rgba(13,18,32,.9)');
    ctx.fillStyle = arch;
    ctx.beginPath(); ctx.moveTo(330, 660); ctx.lineTo(330, 420);
    ctx.arc(640, 420, 310, Math.PI, 0); ctx.lineTo(950, 660); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,.35)'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,150,.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(344, 660); ctx.lineTo(344, 420);
    ctx.arc(640, 420, 296, Math.PI, 0); ctx.lineTo(936, 660); ctx.stroke();
    /* cahaya radial emas kuat di balik kartu */
    glow(ctx, 640, 360, 520, 'rgba(255,190,100,.22)');
    glow(ctx, 640, 300, 230, 'rgba(255,210,130,.22)');
    glow(ctx, 640, 330, 430, 'rgba(64,52,96,.5)');
    glow(ctx, 640, 360, 320, 'rgba(255,180,90,.12)');
    glow(ctx, 640, 320, 380, 'rgba(255,190,100,.14)'); /* cahaya hangat balik kartu */
    glow(ctx, 130, 90, 260, 'rgba(255,180,80,.16)');
    glow(ctx, 1150, 100, 260, 'rgba(255,140,60,.14)');
    /* lantai kayu bawah */
    var fl = ctx.createLinearGradient(0, 636, 0, H);
    fl.addColorStop(0, '#3a2412'); fl.addColorStop(1, '#1c120a');
    ctx.fillStyle = fl; ctx.fillRect(0, 636, W, H - 636);
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 690); ctx.lineTo(W, 690); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,150,.08)'; ctx.lineWidth = 1;
    for (var i = 0; i < 14; i++) { var gx = rng() * W;
      ctx.beginPath(); ctx.moveTo(gx, 640 + rng() * 8); ctx.lineTo(gx + 60 + rng() * 80, 640 + rng() * 8); ctx.stroke(); }
    /* rak kiri (x 0-200) + kanan (x 1080-1280), 3 tingkat */
    var levels = [118, 306, 494];
    for (var s = 0; s < 2; s++) {
      var sx = s === 0 ? 0 : 1080, sw = 200;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(sx, 0, sw, H);
      for (var li = 0; li < 3; li++) {
        var y = levels[li];
        shelfBoard(ctx, sx, y, sw);
        if (s === 0 && li === 0) { bookRow(ctx, sx + 6, y, 104, rng);
          candle(ctx, sx + 122, y, 52); candle(ctx, sx + 144, y, 68); candle(ctx, sx + 166, y, 46); }
        else if (s === 1 && li === 0) { flask(ctx, sx + 42, y, 26, 'rgb(255,179,0)');
          flask(ctx, sx + 104, y, 24, 'rgb(227,51,51)'); bookRow(ctx, sx + 138, y, 56, rng); }
        else if (s === 0 && li === 1) { bookRow(ctx, sx + 6, y, 128, rng);
          flask(ctx, sx + 168, y, 20, 'rgb(255,120,80)'); }
        else if (s === 1 && li === 1) { scroll(ctx, sx + 12, y - 52, 96);
          scroll(ctx, sx + 18, y - 28, 84); bookRow(ctx, sx + 122, y, 72, rng); }
        else if (s === 0 && li === 2) { bookRow(ctx, sx + 6, y, 188, rng); }
        else { flask(ctx, sx + 34, y, 22, 'rgb(57,213,232)'); bookRow(ctx, sx + 66, y, 128, rng); } } }
    /* tumpukan buku tebal di meja depan kiri (alas di y 620 = bibir meja) */
    var stack = [ [36, 592, 208, 28, '#6b2d1a'], [48, 566, 184, 26, '#233d26'], [60, 542, 160, 24, '#4a2412'] ];
    for (var b = 0; b < 3; b++) { var bk = stack[b];
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(bk[0] + 4, bk[1] + bk[3] - 4, bk[2], 8);
      ctx.fillStyle = bk[4]; rr(ctx, bk[0], bk[1], bk[2], bk[3], 3); ctx.fill();
      ctx.fillStyle = '#efe3c2'; ctx.fillRect(bk[0] + 8, bk[1] + 6, bk[2] - 16, bk[3] - 12);
      ctx.strokeStyle = 'rgba(120,90,40,.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bk[0] + 10, bk[1] + bk[3] / 2);
      ctx.lineTo(bk[0] + bk[2] - 10, bk[1] + bk[3] / 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,182,76,.8)';
      ctx.beginPath(); ctx.moveTo(bk[0] + 14, bk[1] + 3); ctx.lineTo(bk[0] + 14, bk[1] + bk[3] - 3); ctx.stroke(); }
    /* debu emas melayang */
    ctx.fillStyle = 'rgba(245,201,94,.7)';
    for (var d = 0; d < 36; d++) { circ(ctx, 60 + rng() * (W - 120), 40 + rng() * 560, 0.8 + rng() * 1.6); ctx.fill(); }
    /* vignette tepi */
    var vg = ctx.createRadialGradient(640, 360, 240, 640, 360, 720);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }

  /* ----- kartu 260x380 (digambar 2x = 520x760) ----- */
  function gear(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#c9962e';
    for (var i = 0; i < 8; i++) { ctx.rotate(0.7854); ctx.fillRect(-1.5, -13, 3, 5); }
    circ(ctx, 0, 0, 8); ctx.fill();
    ctx.fillStyle = '#4a3408'; circ(ctx, 0, 0, 3); ctx.fill();
    ctx.restore(); }
  function drawCard(ctx, id) {
    ctx.save(); ctx.scale(2, 2);
    var pg = ctx.createLinearGradient(0, 0, 0, 380);
    pg.addColorStop(0, '#e9d5a2'); pg.addColorStop(0.55, '#d9bd85'); pg.addColorStop(1, '#bd955c');
    rr(ctx, 0, 0, 260, 380, 10); ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,.10)'; ctx.lineWidth = 1; /* serat perkamen */
    for (var i = 0; i < 7; i++) { var fy = 24 + i * 52;
      ctx.beginPath(); ctx.moveTo(14, fy); ctx.lineTo(246, fy + 4); ctx.stroke(); }
    var glowColor = (LF.RELIC_GLOW && LF.RELIC_GLOW[id]) || '#ff9a2e'; /* warna glow per relic */
    var gg = ctx.createLinearGradient(0, 0, 260, 380); /* bingkai kuningan */
    gg.addColorStop(0, '#ffe08a'); gg.addColorStop(0.5, '#c9962e'); gg.addColorStop(1, '#8a6d1f');
    ctx.strokeStyle = hexA(glowColor, .45); ctx.lineWidth = 14; rr(ctx, 5, 5, 250, 370, 9); ctx.stroke(); /* halo luar warna relic */
    ctx.strokeStyle = gg; ctx.lineWidth = 9; rr(ctx, 6, 6, 248, 368, 8); ctx.stroke();
    ctx.strokeStyle = hexA(glowColor, .85); ctx.lineWidth = 2; rr(ctx, 1, 1, 258, 378, 10); ctx.stroke(); /* garis tepi warna relic */
    ctx.strokeStyle = 'rgba(60,40,10,.85)'; ctx.lineWidth = 2; rr(ctx, 13, 13, 234, 354, 6); ctx.stroke();
    gear(ctx, 20, 20); gear(ctx, 240, 20); gear(ctx, 20, 360); gear(ctx, 240, 360);
    ctx.fillStyle = '#c9962e'; /* filigree: titik + lengkung tepi */
    for (var f = 0; f < 5; f++) { circ(ctx, 92 + f * 21, 8, 2); ctx.fill(); circ(ctx, 92 + f * 21, 372, 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(138,109,31,.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(130, 8, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(130, 372, 10, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    /* medali bundar + ilustrasi relic (cahaya warna relic di balik medali) */
    glow(ctx, 130, 118, 128, hexA(glowColor, .4));
    circ(ctx, 130, 118, 88); ctx.fillStyle = '#1c120a'; ctx.fill();
    ctx.strokeStyle = gg; ctx.lineWidth = 5; ctx.stroke();
    if (typeof LF.drawRelicArt === 'function') LF.drawRelicArt(ctx, id, 130, 118, 78);
    ctx.strokeStyle = hexA(glowColor, .9); ctx.lineWidth = 2; circ(ctx, 130, 118, 93); ctx.stroke(); /* cincin warna relic */
    /* lencana ikon kecil sudut kiri atas (huruf awal nama relic) */
    var initial = '?', all = LF.RELICS || [];
    for (var k = 0; k < all.length; k++) if (all[k].id === id) initial = all[k].name.charAt(0);
    circ(ctx, 32, 32, 14); ctx.fillStyle = '#241a0e'; ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#f5c95e'; ctx.font = 'bold 15px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(initial, 32, 33);
    /* pita nama gelap (teks dari DOM renderer) */
    var rb = ctx.createLinearGradient(0, 202, 0, 238);
    rb.addColorStop(0, '#3a2c14'); rb.addColorStop(1, '#241a0e');
    rr(ctx, 16, 202, 228, 36, 8); ctx.fillStyle = rb; ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.moveTo(16, 220); ctx.lineTo(8, 220); ctx.lineTo(16, 212);
    ctx.lineTo(16, 228); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(244, 220); ctx.lineTo(252, 220); ctx.lineTo(244, 212);
    ctx.lineTo(244, 228); ctx.closePath(); ctx.fill();
    /* kotak perkamen terang (deskripsi dari DOM renderer) */
    var pb = ctx.createLinearGradient(0, 248, 0, 366);
    pb.addColorStop(0, '#f5ead0'); pb.addColorStop(1, '#e0cda0');
    rr(ctx, 16, 248, 228, 118, 6); ctx.fillStyle = pb; ctx.fill();
    ctx.strokeStyle = 'rgba(138,109,47,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(138,109,47,.7)';
    var corners = [[22, 254], [238, 254], [22, 360], [238, 360]];
    for (var c = 0; c < 4; c++) { var cxp = corners[c][0], cyp = corners[c][1];
      ctx.beginPath(); ctx.moveTo(cxp + (cxp < 130 ? -6 : 6), cyp);
      ctx.lineTo(cxp, cyp); ctx.lineTo(cxp, cyp + (cyp < 300 ? -6 : 6)); ctx.stroke(); }
    /* cahaya atas + vignette kartu */
    var tl = ctx.createRadialGradient(130, 0, 4, 130, 0, 260);
    tl.addColorStop(0, 'rgba(255,240,200,.14)'); tl.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = tl; ctx.fillRect(0, 0, 260, 380);
    ctx.restore(); }

  /* ----- API + cache ----- */
  LF.createSanctuaryBaker = function (seed) {
    var sd = (seed == null || isNaN(+seed)) ? 20261205 : (+seed >>> 0);
    var cache = {};
    function bake(w, h, draw) { var cv = makeCanvas(w, h);
      if (!cv) return null; var ctx = cv.getContext('2d');
      if (!ctx || typeof cv.toDataURL !== 'function') return null; draw(ctx, w, h);
      try { return cv.toDataURL('image/png'); } catch (e) { return null; } }
    return {
      backdrop: function (w, h) { if (cache.bg) return cache.bg;
        cache.bg = bake(w || 1280, h || 720, function (ctx, W, H) { drawBackdrop(ctx, W, H, sd); });
        return cache.bg; },
      card: function (id) { var k = 'card:' + id; if (cache[k]) return cache[k];
        cache[k] = bake(520, 760, function (ctx) { drawCard(ctx, id); });
        return cache[k]; }
    };
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
