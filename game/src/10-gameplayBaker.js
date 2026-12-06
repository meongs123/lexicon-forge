/* LEXICON FORGE — 10-gameplayBaker.js (Tahap 3.3c, Main Gameplay)
 * Layar MAIN GAMEPLAY prosedural 1280x720, 100% kanvas (document canvas —
 * OffscreenCanvas tak punya toDataURL sinkron), tanpa gambar eksternal,
 * tanpa bentuk geometris polos. API: LF.createGameplayBaker(seed) ->
 * { bakeWorkshopTable(w,h), drawTopHUD(w,h), drawOpenGrimoire(w,h),
 *   drawTileRackAndControls(w,h) } — semua kembalikan data-URL PNG (cache
 * per kunci) atau null bila canvas tak tersedia. Deterministik: semua acak
 * dari LF.mulberry32(seed ^ FNV(kunci)). Dipakai 5-sceneRenderer.js untuk
 * latar meja (#screen-play), bilah HUD (#hud), buku terbuka (#word-book)
 * dan rak ubin (#rack); ubin + tombol tetap DOM (teks/angka dari state
 * nyata, perilaku tak berubah). BUKAN 4-assetBaker.js (349, beku). */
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
  function flame(ctx, x, y, s) { /* api 3 lapis, alas di (x,y) */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#ff6a00'; ctx.beginPath(); ctx.moveTo(0, -46);
    ctx.bezierCurveTo(14, -28, 16, -12, 10, 2); ctx.bezierCurveTo(6, 10, -6, 10, -10, 2);
    ctx.bezierCurveTo(-16, -12, -14, -28, 0, -46); ctx.fill();
    ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(0, -34);
    ctx.bezierCurveTo(9, -20, 10, -8, 6, 2); ctx.bezierCurveTo(3, 8, -3, 8, -6, 2);
    ctx.bezierCurveTo(-10, -8, -9, -20, 0, -34); ctx.fill();
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.moveTo(0, -20);
    ctx.bezierCurveTo(5, -12, 5, -4, 3, 2); ctx.bezierCurveTo(1, 6, -1, 6, -3, 2);
    ctx.bezierCurveTo(-5, -4, -5, -12, 0, -20); ctx.fill(); ctx.restore(); }
  function grainH(ctx, rng, x, y, w, h, n) { /* serat kayu horizontal bergelombang */
    for (var i = 0; i < n; i++) { var yy = y + rng() * h, amp = 1.5 + rng() * 4, ph = rng() * 6.28;
      ctx.beginPath(); ctx.moveTo(x, yy);
      for (var xx = x; xx <= x + w; xx += 16) ctx.lineTo(xx, yy + Math.sin(xx / 34 + ph) * amp);
      ctx.strokeStyle = rng() < 0.6 ? 'rgba(30,14,4,.55)' : 'rgba(255,210,150,.20)';
      ctx.globalAlpha = 0.12 + rng() * 0.25; ctx.lineWidth = 0.7 + rng() * 1.6; ctx.stroke(); } ctx.globalAlpha = 1; }
  function speckle(ctx, rng, w, h, n, colors, rMax) {
    for (var i = 0; i < n; i++) { ctx.fillStyle = colors[Math.floor(rng() * colors.length)]; ctx.globalAlpha = 0.06 + rng() * 0.18;
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 0.5 + rng() * rMax, 0.3 + rng() * rMax * 0.6, rng() * 3.14, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; }
  function vignette(ctx, w, h, st) { var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + st + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  function gem(ctx, x, y, r, color) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = i * 1.0472 - 1.5708; var px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; circ(ctx, -r * 0.3, -r * 0.3, r * 0.18); ctx.fill(); ctx.restore(); }
  function runeCircle(ctx, cx, cy, r, color) { /* diagram lingkaran alkimia */
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, 6.29); ctx.stroke();
    ctx.beginPath(); /* segitiga dalam */
    for (var i = 0; i < 3; i++) { var a = -1.5708 + i * 2.0944; var px = cx + Math.cos(a) * r * 0.78, py = cy + Math.sin(a) * r * 0.78;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); ctx.stroke();
    for (var j = 0; j < 12; j++) { var b = (j / 12) * 6.28; ctx.beginPath();
      ctx.moveTo(cx + Math.cos(b) * r * 0.78, cy + Math.sin(b) * r * 0.78); ctx.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); ctx.stroke(); }
    ctx.fillStyle = color; ctx.font = 'bold 9px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var gl = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ'];
    for (var k = 0; k < 6; k++) { var c = (k / 6) * 6.28 + 0.5; ctx.fillText(gl[k], cx + Math.cos(c) * r * 0.89, cy + Math.sin(c) * r * 0.89); }
    ctx.globalAlpha = 1; }
  function scriptLines(ctx, rng, x, y, w, rows, lh, color) { /* tulisan kuno tipis */
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    for (var i = 0; i < rows; i++) { var yy = y + i * lh, x0 = x + rng() * 14, x1 = x + w - rng() * 22; ctx.beginPath(); ctx.moveTo(x0, yy);
      ctx.bezierCurveTo(x0 + w * 0.3, yy + (rng() - 0.5) * 4, x0 + w * 0.7, yy + (rng() - 0.5) * 4, x1, yy); ctx.stroke(); } }

  /* ----- properti meja ----- */
  function candle(ctx, x, yBase, h, w) { /* lilin meleleh menyala; alas yBase */
    glow(ctx, x, yBase - h - 14, 64, 'rgba(255,180,80,.42)');
    var g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#8a7a5a'); g.addColorStop(0.45, '#f5e9c8'); g.addColorStop(1, '#cbb98a');
    ctx.fillStyle = g; rr(ctx, x - w / 2, yBase - h, w, h, 4); ctx.fill();
    ctx.fillStyle = '#f5e9c8'; /* lelehan + genangan lilin */
    circ(ctx, x - w / 2 + 3, yBase - h, 4); ctx.fill(); circ(ctx, x + w / 2 - 3, yBase - h + 4, 3); ctx.fill();
    ctx.fillRect(x - w / 2 + 2, yBase - h - 2, w - 4, 4);
    ctx.beginPath(); ctx.ellipse(x, yBase + 3, w * 0.9, 5, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, yBase - h - 2); ctx.lineTo(x, yBase - h - 9); ctx.stroke();
    flame(ctx, x, yBase - h - 9, 0.55); }
  function bottle(ctx, x, yBase, r, liquid, tall) { /* botol kaca ramuan + specular */
    glow(ctx, x, yBase - r, r + 30, liquid.replace(')', ',.30)').replace('rgb', 'rgba'));
    ctx.fillStyle = 'rgba(230,220,200,.9)'; /* leher + gabus */
    ctx.fillRect(x - 5, yBase - r * 2 - (tall ? 22 : 12), 10, tall ? 24 : 14);
    ctx.fillStyle = '#a8814f'; ctx.fillRect(x - 6, yBase - r * 2 - (tall ? 28 : 18), 12, 7);
    var g = ctx.createRadialGradient(x - r * 0.35, yBase - r * 1.25, 2, x, yBase - r, r + 4);
    g.addColorStop(0, '#fff8dc'); g.addColorStop(0.4, liquid); g.addColorStop(1, 'rgba(30,8,4,.92)');
    ctx.fillStyle = g; circ(ctx, x, yBase - r, r); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; /* kilau kaca */
    ctx.beginPath(); ctx.arc(x, yBase - r, r * 0.72, 3.6, 4.6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; circ(ctx, x - r * 0.38, yBase - r * 1.32, r * 0.2); ctx.fill();
    if (tall) { ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(ctx, x - r * 0.7, yBase - r * 1.7, r * 1.4, r * 0.9, 6); ctx.fill(); } }
  function pouch(ctx, x, y, s) { /* kantong kulit bertali */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(0, 26, 34, 7, 0, 0, 6.29); ctx.fill();
    var g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 34);
    g.addColorStop(0, '#8a5a30'); g.addColorStop(0.6, '#5e3a1c'); g.addColorStop(1, '#33200f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -22);
    ctx.bezierCurveTo(22, -18, 30, 2, 24, 18); ctx.bezierCurveTo(16, 28, -16, 28, -24, 18);
    ctx.bezierCurveTo(-30, 2, -22, -18, 0, -22); ctx.fill();
    ctx.strokeStyle = 'rgba(30,16,6,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; /* tali serut */
    ctx.beginPath(); ctx.moveTo(-16, -14); ctx.quadraticCurveTo(0, -6, 16, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(-10, 2, -4, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -10); ctx.quadraticCurveTo(12, 2, 4, 12); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,150,.25)'; ctx.beginPath(); ctx.ellipse(-10, -6, 8, 12, 0.5, 0, 6.29); ctx.fill(); ctx.restore(); }
  function scrollRoll(ctx, x, y, w, seal) { /* gulungan perkamen + segel lilin */
    ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(ctx, x + 3, y + 5, w, 22, 11); ctx.fill();
    var g = ctx.createLinearGradient(0, y, 0, y + 22);
    g.addColorStop(0, '#efe3c2'); g.addColorStop(1, '#c9ab6e');
    ctx.fillStyle = g; rr(ctx, x, y, w, 22, 11); ctx.fill();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#8a6d2f'; circ(ctx, x + 5, y + 11, 5); ctx.fill(); circ(ctx, x + w - 5, y + 11, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 8); ctx.lineTo(x + w - 16, y + 8); ctx.stroke();
    if (seal) { ctx.fillStyle = '#a11f16'; circ(ctx, x + w / 2, y + 11, 9); ctx.fill(); /* segel lilin merah */
      ctx.strokeStyle = '#5e0a04'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#f5c95e'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ᚠ', x + w / 2, y + 12); } }
  function cauldron(ctx, cx, yTop, rng) { /* kuali kristal faset + cairan emas */
    glow(ctx, cx, yTop + 78, 130, 'rgba(255,170,70,.34)'); glow(ctx, cx, yTop + 60, 90, 'rgba(150,190,255,.30)');
    ctx.save(); /* badan kristal: faset berlian */
    ctx.beginPath(); ctx.moveTo(cx - 78, yTop + 18); ctx.lineTo(cx + 78, yTop + 18);
    ctx.lineTo(cx + 62, yTop + 96); ctx.quadraticCurveTo(cx + 40, yTop + 138, cx, yTop + 142);
    ctx.quadraticCurveTo(cx - 40, yTop + 138, cx - 62, yTop + 96); ctx.closePath();
    var g = ctx.createLinearGradient(cx - 78, yTop, cx + 78, yTop + 142);
    g.addColorStop(0, 'rgba(215,235,255,.92)'); g.addColorStop(0.35, 'rgba(150,175,225,.78)');
    g.addColorStop(0.65, 'rgba(90,100,160,.85)'); g.addColorStop(1, 'rgba(40,44,90,.92)');
    ctx.fillStyle = g; ctx.fill(); ctx.clip(); /* garis faset */
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
    var fx = [[-78, 18, -12, 142], [78, 18, 12, 142], [-30, 18, 34, 142], [30, 18, -34, 142], [-78, 18, 78, 18], [-70, 66, 70, 66], [-62, 108, 62, 108]];
    for (var i = 0; i < fx.length; i++) { ctx.beginPath(); ctx.moveTo(cx + fx[i][0], yTop + fx[i][1]); ctx.lineTo(cx + fx[i][2], yTop + fx[i][3]); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.28)'; /* faset terang kiri-atas */
    ctx.beginPath(); ctx.moveTo(cx - 78, yTop + 18); ctx.lineTo(cx - 20, yTop + 18);
    ctx.lineTo(cx - 44, yTop + 96); ctx.lineTo(cx - 66, yTop + 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(cx - 44, yTop + 52, 14, 30, 0.5, 0, 6.29); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(232,200,130,.95)'; ctx.lineWidth = 3; /* bibir kuningan */
    ctx.beginPath(); ctx.ellipse(cx, yTop + 18, 80, 16, 0, 0, 6.29); ctx.stroke();
    var lg = ctx.createRadialGradient(cx, yTop + 18, 4, cx, yTop + 18, 78); /* cairan emas */
    lg.addColorStop(0, '#ffe9a8'); lg.addColorStop(0.55, '#ff9a3c'); lg.addColorStop(1, '#b34700');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(cx, yTop + 18, 70, 12, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,.9)'; /* gelembung cahaya */
    for (var b = 0; b < 9; b++) { var bx = cx - 52 + rng() * 104, by = yTop + 12 + rng() * 10, br = 2 + rng() * 4; circ(ctx, bx, by, br); ctx.fill(); }
    ctx.fillStyle = '#2e1c0d'; /* 3 kaki + pegangan */
    rr(ctx, cx - 58, yTop + 128, 12, 22, 4); ctx.fill(); rr(ctx, cx + 46, yTop + 128, 12, 22, 4); ctx.fill(); rr(ctx, cx - 6, yTop + 136, 12, 16, 4); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx - 80, yTop + 52, 14, 1.57, 4.71); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 80, yTop + 52, 14, -1.57, 1.57); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,220,200,.18)'; ctx.lineWidth = 4; /* uap halus */
    ctx.beginPath(); ctx.moveTo(cx - 20, yTop - 6); ctx.bezierCurveTo(cx - 34, yTop - 34, cx - 6, yTop - 52, cx - 18, yTop - 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 16, yTop - 6); ctx.bezierCurveTo(cx + 30, yTop - 30, cx + 4, yTop - 48, cx + 14, yTop - 70); ctx.stroke(); }
  function closedBook(ctx, x, y, w, h) { /* buku mantra tertutup bersampul kulit */
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, x + 6, y + 8, w, h, 8); ctx.fill();
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#8a4526'); g.addColorStop(0.55, '#5a2410'); g.addColorStop(1, '#38130a');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 3; rr(ctx, x + 8, y + 8, w - 16, h - 16, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,.7)'; ctx.lineWidth = 1.5; rr(ctx, x + 14, y + 14, w - 28, h - 28, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,.85)'; ctx.lineWidth = 2; /* rune ukir tengah */
    circ(ctx, x + w / 2, y + h * 0.42, 34); ctx.stroke();
    ctx.beginPath(); for (var i = 0; i < 3; i++) { var a = -1.5708 + i * 2.0944;
      var px = x + w / 2 + Math.cos(a) * 26, py = y + h * 0.42 + Math.sin(a) * 26;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#e8b64c'; ctx.font = 'bold 34px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ᚠ', x + w / 2, y + h * 0.42);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 12, y, 4, h); /* punggung */
    ctx.fillStyle = '#a11f16'; rr(ctx, x + w - 22, y + h - 8, 14, 34, 3); ctx.fill(); /* pita penanda */
    gem(ctx, x + 14, y + 14, 6, '#e33'); gem(ctx, x + w - 14, y + 14, 6, '#39c');
    gem(ctx, x + 14, y + h - 14, 6, '#3c6'); gem(ctx, x + w - 14, y + h - 14, 6, '#e8b64c'); }

  /* ----- 1. meja bengkel alkemis 1280x720 ----- */
  function drawTable(ctx, W, H, rng) {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#17100a'); bg.addColorStop(0.12, '#241608'); bg.addColorStop(1, '#120c06');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    glow(ctx, 150, 130, 300, 'rgba(255,180,80,.20)'); glow(ctx, 1120, 190, 300, 'rgba(255,170,70,.16)');
    glow(ctx, 640, 330, 420, 'rgba(255,190,100,.07)');
    var top = 66, tones = [['#5e3a1c', '#3e2410', '#2e1a0a'], ['#542f16', '#38200e', '#281608'], ['#6b4220', '#472a14', '#33200e']];
    for (var p = 0; p < 7; p++) { var y = top + p * 94, hh = 94, tn = tones[p % 3]; /* papan mahoni */
      var pg = ctx.createLinearGradient(0, y, 0, y + hh);
      pg.addColorStop(0, tn[0]); pg.addColorStop(0.5, tn[1]); pg.addColorStop(1, tn[2]);
      ctx.fillStyle = pg; ctx.fillRect(0, y, W, hh); grainH(ctx, rng, 0, y + 8, W, hh - 16, 14);
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, y + hh - 3, W, 3); /* celah sambungan */
      ctx.fillStyle = 'rgba(255,220,150,.13)'; ctx.fillRect(0, y, W, 2);
      if (p % 2 === 0) { ctx.fillStyle = 'rgba(20,10,4,.5)'; ctx.beginPath(); /* simpul kayu */
        ctx.ellipse(180 + rng() * 900, y + 30 + rng() * 34, 9, 5, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(255,210,150,.25)'; ctx.lineWidth = 1; ctx.stroke(); } }
    ctx.fillStyle = 'rgba(255,210,150,.10)'; /* kilau cahaya lilin di meja */
    ctx.beginPath(); ctx.ellipse(170, 300, 190, 60, -0.12, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1110, 330, 170, 55, 0.1, 0, 0, 6.29); ctx.fill();
    /* sisi kiri: 2 lilin + 3 botol + kantong + gulungan */
    candle(ctx, 108, 268, 118, 17); candle(ctx, 168, 268, 74, 15);
    bottle(ctx, 238, 268, 22, 'rgb(227,51,51)', false); bottle(ctx, 292, 268, 19, 'rgb(150,80,220)', true);
    bottle(ctx, 196, 268, 14, 'rgb(255,179,0)', false);
    pouch(ctx, 82, 400, 1); pouch(ctx, 252, 430, 0.8);
    scrollRoll(ctx, 36, 480, 190, true); scrollRoll(ctx, 52, 516, 168, false);
    ctx.fillStyle = '#c9a86a'; circ(ctx, 268, 492, 7); ctx.fill(); circ(ctx, 288, 506, 5); ctx.fill(); circ(ctx, 246, 522, 5); ctx.fill();
    ctx.save(); ctx.translate(1118, 150); ctx.scale(1.25, 1.25); ctx.translate(-1118, -150);
    cauldron(ctx, 1118, 150, rng); ctx.restore(); /* sisi kanan: kuali kristal besar */
    candle(ctx, 1246, 420, 64, 14); closedBook(ctx, 990, 335, 205, 168);
    speckle(ctx, rng, W, H, 60, ['#8a6d3b', '#f2e3b8', '#5e3a1c'], 5); vignette(ctx, W, H, 0.5); }

  /* ----- 2. HUD atas berbingkai emas 1140x56 ----- */
  function drawHUD(ctx, W, H, rng) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4a3a20'); g.addColorStop(0.5, '#2b2010'); g.addColorStop(1, '#17100a');
    ctx.fillStyle = g; rr(ctx, 1, 1, W - 2, H - 2, 10); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3; rr(ctx, 2, 2, W - 4, H - 4, 9); ctx.stroke();
    ctx.strokeStyle = 'rgba(107,83,34,.9)'; ctx.lineWidth = 1; rr(ctx, 8, 8, W - 16, H - 16, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,200,.10)'; ctx.fillRect(10, 4, W - 20, 3); /* kilau atas */
    gem(ctx, 22, H / 2, 6, '#e33'); gem(ctx, W - 22, H / 2, 6, '#39c');
    ctx.fillStyle = '#c9962e'; /* paku kuningan */
    for (var i = 0; i < 8; i++) { circ(ctx, 52 + i * (W - 104) / 7, 5, 2); ctx.fill(); circ(ctx, 52 + i * (W - 104) / 7, H - 5, 2); ctx.fill(); } }
    /* Logo "LEXICON FORGE" adalah teks DOM (#hud-logo, O berapi via CSS) —
       di-bake sebagai teks ia rawan tertutup pil HUD saat lebar pil berubah. */

  /* ----- 3. grimoire terbuka 580x330 ----- */
  function drawGrimoire(ctx, W, H, rng) {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, 6, 10, W - 8, H - 6, 10); ctx.fill(); /* bayang buku */
    var cg = ctx.createLinearGradient(0, 0, W, H); /* sampul kulit di tepi */
    cg.addColorStop(0, '#5e2a14'); cg.addColorStop(1, '#331505');
    ctx.fillStyle = cg; rr(ctx, 0, 2, W, H - 4, 10); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 2.5; rr(ctx, 4, 6, W - 8, H - 12, 8); ctx.stroke();
    var pg = ctx.createLinearGradient(0, 0, W, 0); /* dua halaman perkamen */
    pg.addColorStop(0, '#c9ab6e'); pg.addColorStop(0.18, '#efe3c2'); pg.addColorStop(0.46, '#e8d5a2');
    pg.addColorStop(0.5, '#b99a62'); pg.addColorStop(0.54, '#e8d5a2'); pg.addColorStop(0.82, '#efe3c2'); pg.addColorStop(1, '#c9ab6e');
    ctx.fillStyle = pg; rr(ctx, 12, 10, W - 24, H - 20, 6); ctx.fill();
    ctx.fillStyle = '#d9c48f'; /* tumpukan tepi halaman: 3 lapis tiap sisi */
    for (var e = 0; e < 3; e++) { ctx.fillRect(12 + e * 2, 14 + e * 2, 3, H - 28 - e * 4); ctx.fillRect(W - 15 - e * 2, 14 + e * 2, 3, H - 28 - e * 4); }
    ctx.strokeStyle = 'rgba(138,109,47,.9)'; ctx.lineWidth = 1.5; rr(ctx, 12, 10, W - 24, H - 20, 6); ctx.stroke();
    var sg = ctx.createLinearGradient(W * 0.46, 0, W * 0.54, 0); /* bayangan lipatan tengah */
    sg.addColorStop(0, 'rgba(60,35,10,0)'); sg.addColorStop(0.5, 'rgba(60,35,10,.5)'); sg.addColorStop(1, 'rgba(60,35,10,0)');
    ctx.fillStyle = sg; ctx.fillRect(W * 0.46, 10, W * 0.08, H - 20);
    ctx.strokeStyle = 'rgba(60,35,10,.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2, 12); ctx.lineTo(W / 2, H - 12); ctx.stroke();
    grainH(ctx, rng, 16, 14, W - 32, H - 28, 10); /* serat perkamen */
    runeCircle(ctx, W * 0.27, H * 0.34, 52, 'rgba(107,74,18,.8)'); /* diagram kiri */
    runeCircle(ctx, W * 0.73, H * 0.32, 40, 'rgba(107,74,18,.75)'); /* diagram kanan */
    ctx.strokeStyle = 'rgba(120,90,40,.55)'; ctx.lineWidth = 1; /* rasi bintang kanan */
    ctx.beginPath(); ctx.moveTo(W * 0.68, H * 0.52); ctx.lineTo(W * 0.74, H * 0.60);
    ctx.lineTo(W * 0.70, H * 0.68); ctx.lineTo(W * 0.78, H * 0.66); ctx.stroke();
    ctx.fillStyle = 'rgba(180,120,40,.8)';
    var stars = [[0.68, 0.52], [0.74, 0.60], [0.70, 0.68], [0.78, 0.66]];
    for (var s = 0; s < 4; s++) { circ(ctx, W * stars[s][0], H * stars[s][1], 2.5); ctx.fill(); }
    scriptLines(ctx, rng, 30, H * 0.56, W * 0.36, 5, 13, 'rgba(90,60,20,.55)'); /* tulisan kuno */
    scriptLines(ctx, rng, W * 0.56, H * 0.56, W * 0.36, 5, 13, 'rgba(90,60,20,.55)');
    scriptLines(ctx, rng, 34, H * 0.14, W * 0.14, 3, 11, 'rgba(90,60,20,.4)');
    scriptLines(ctx, rng, W * 0.82, H * 0.14, W * 0.12, 3, 11, 'rgba(90,60,20,.4)');
    ctx.fillStyle = 'rgba(107,74,18,.85)'; ctx.font = 'bold 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('ᚠ ᚢ ᚦ ᚨ', W * 0.27, H * 0.34); ctx.fillText('ᚱ ᚲ ᚷ ᚹ', W * 0.73, H * 0.32);
    glow(ctx, W / 2, 26, 120, 'rgba(255,150,50,.20)'); /* bara: kilau + percik di atas halaman */
    ctx.fillStyle = 'rgba(255,180,80,.9)';
    for (var k = 0; k < 10; k++) { var kx = W * 0.3 + rng() * W * 0.4, ky = 16 + rng() * 26; circ(ctx, kx, ky, 1 + rng() * 2.2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(230,220,200,.30)'; ctx.lineWidth = 5; /* kepul asap halus ke kuali */
    ctx.beginPath(); ctx.moveTo(W * 0.72, 18); ctx.bezierCurveTo(W * 0.76, -2, W * 0.84, 6, W * 0.86, -8); ctx.stroke();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 2; /* ornamen sudut emas */
    var cn = [[18, 16], [W - 18, 16], [18, H - 16], [W - 18, H - 16]];
    for (var c = 0; c < 4; c++) { var ox = cn[c][0], oy = cn[c][1], sx = ox < W / 2 ? 1 : -1, sy = oy < H / 2 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(ox + sx * 12, oy); ctx.lineTo(ox, oy); ctx.lineTo(ox, oy + sy * 12); ctx.stroke(); }
    vignette(ctx, W, H, 0.22); }

  /* ----- 4. rak 8 ubin + kontrol bawah 1140x96 ----- */
  function drawRack(ctx, W, H, rng) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4a2e16'); g.addColorStop(0.5, '#2e1c0d'); g.addColorStop(1, '#1c120a');
    ctx.fillStyle = g; rr(ctx, 0, 0, W, H, 10); ctx.fill(); grainH(ctx, rng, 0, 6, W, H - 12, 12);
    ctx.strokeStyle = '#6b5322'; ctx.lineWidth = 2; rr(ctx, 2, 2, W - 4, H - 4, 9); ctx.stroke();
    var bg = ctx.createLinearGradient(0, 0, W, 0); /* rel kuningan atas + bawah */
    bg.addColorStop(0, '#8a6d1f'); bg.addColorStop(0.5, '#ffe08a'); bg.addColorStop(1, '#8a6d1f');
    ctx.fillStyle = bg; ctx.fillRect(8, 5, W - 16, 5); ctx.fillRect(8, H - 10, W - 16, 5);
    ctx.fillStyle = '#c9962e';
    for (var i = 0; i < 10; i++) { circ(ctx, 24 + i * (W - 48) / 9, 7.5, 2.4); ctx.fill(); circ(ctx, 24 + i * (W - 48) / 9, H - 7.5, 2.4); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.4)'; /* 8 alur slot ubin (pitch 72, mulai 282) */
    for (var s = 0; s < 8; s++) { var sx = 282 + s * 72; rr(ctx, sx, 16, 64, 64, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(232,182,76,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
    glow(ctx, W / 2, H / 2, 320, 'rgba(255,180,90,.10)'); vignette(ctx, W, H, 0.3); }

  /* ----- API + cache ----- */
  LF.createGameplayBaker = function (seed) {
    var sd = (seed == null || isNaN(+seed)) ? 20261205 : (+seed >>> 0);
    var cache = {};
    function bake(key, w, h, draw) { if (cache[key]) return cache[key];
      var cv = mkCanvas(w, h); if (!cv) return null; var ctx = cv.getContext('2d'); if (!ctx) return null;
      var rng = (typeof LF.mulberry32 === 'function') ? LF.mulberry32(sd ^ fnv(key)) : function () { return 0.5; };
      draw(ctx, w, h, rng); cache[key] = toURL(cv); return cache[key]; }
    return {
      bakeWorkshopTable: function (w, h) { w = clamp(w || 1280, 64, 1280); h = clamp(h || 720, 64, 720);
        return bake('table:' + w + 'x' + h, w, h, drawTable); },
      drawTopHUD: function (w, h) { w = clamp(w || 1140, 64, 1280); h = clamp(h || 56, 32, 96);
        return bake('hud:' + w + 'x' + h, w, h, drawHUD); },
      drawOpenGrimoire: function (w, h) { w = clamp(w || 580, 64, 1024); h = clamp(h || 330, 64, 1024);
        return bake('grimoire:' + w + 'x' + h, w, h, drawGrimoire); },
      drawTileRackAndControls: function (w, h) { w = clamp(w || 1140, 64, 1280); h = clamp(h || 96, 32, 160);
        return bake('rack:' + w + 'x' + h, w, h, drawRack); }
    };
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
