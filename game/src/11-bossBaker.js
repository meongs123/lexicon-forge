/* LEXICON FORGE — 11-bossBaker.js (Tahap 3.3, Layar BOSS prosedural)
 * Ruang tempa vulkanik + Obsidian Golem + sinar mantra, 100% kanvas
 * prosedural (document canvas — OffscreenCanvas tak punya toDataURL
 * sinkron), tanpa gambar eksternal, tanpa bentuk geometris polos.
 * Sprite golem pre-render (Tahap 3.2/3.3) TIDAK lagi dipakai di layar
 * boss — golem di sini digambar dari poligon batu bertekstur + retakan
 * magma menyala. API: LF.createBossBaker(seed) ->
 * { bakeBossChamber(w,h), drawObsidianGolem(w,h), drawBossBeam(w,h) }
 * Semua kembalikan data-URL PNG (cache per kunci) atau null bila kanvas
 * tak tersedia. Deterministik: semua acak dari LF.mulberry32(seed ^
 * FNV(kunci)). Dipakai 5-sceneRenderer.js: chamber jadi latar
 * #screen-play mode boss, golem jadi isi #boss-art, beam jadi isi
 * #spell-beam saat kata panjang ditempa. BUKAN 4-assetBaker.js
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

  /* ----- lempeng batu vulkanik + retakan magma ----- */
  function rockPlate(ctx, pts, tone) { /* poligon batu: gradien cahaya
    * atas-kiri, faset dalam, tepi rim hangat — bukan bidang polos. */
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, tone[0]); g.addColorStop(0.55, tone[1]); g.addColorStop(1, tone[2]);
    poly(ctx, pts); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip(); /* faset: garis patahan + bintik dalam lempeng */
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5;
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (var i = 0; i < pts.length; i++) { ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo((pts[i][0] + pts[(i + 1) % pts.length][0]) / 2, (pts[i][1] + pts[(i + 1) % pts.length][1]) / 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,220,180,.16)'; /* kilau atas-kiri */
    poly(ctx, [pts[0], pts[1], [cx, cy]]); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,140,60,.55)'; ctx.lineWidth = 1.6; /* rim magma di tepi atas */
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 2; poly(ctx, pts); ctx.stroke(); }
  function crack(ctx, x0, y0, x1, y1, segs, rng) { /* retakan magma
    * bergerigi: garis bara tebal + inti kuning terang + bara. */
    var pts = [[x0, y0]];
    for (var i = 1; i < segs; i++) { var t = i / segs;
      pts.push([x0 + (x1 - x0) * t + (rng() - 0.5) * 14, y0 + (y1 - y0) * t + (rng() - 0.5) * 14]); }
    pts.push([x1, y1]);
    glow(ctx, (x0 + x1) / 2, (y0 + y1) / 2, 26, 'rgba(255,110,30,.5)');
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,80,10,.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); pts.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff2b0';
    for (var k = 0; k < pts.length; k += 2) { circ(ctx, pts[k][0], pts[k][1], 1.6); ctx.fill(); } }

  /* ----- tabung distilasi tembaga ----- */
  function copperTube(ctx, x, yTop, yBot) { /* pipa vertikal + sambungan
    * cincin + labu kaca berisi cairan bara + api kecil di bawahnya. */
    glow(ctx, x, (yTop + yBot) / 2, 90, 'rgba(255,150,60,.20)');
    var g = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    g.addColorStop(0, '#5e3a1c'); g.addColorStop(0.35, '#e8b64c'); g.addColorStop(0.6, '#8a5a24'); g.addColorStop(1, '#3a2410');
    ctx.fillStyle = g; ctx.fillRect(x - 9, yTop, 18, yBot - yTop);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 6, yTop, 3, yBot - yTop);
    for (var j = 0; j < 3; j++) { var jy = yTop + 40 + j * ((yBot - yTop - 80) / 2); /* cincin sambungan */
      ctx.fillStyle = '#c9962e'; rr(ctx, x - 13, jy, 26, 12, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke(); }
    var by = yTop + (yBot - yTop) * 0.52; /* labu bundar */
    var lg = ctx.createRadialGradient(x - 12, by - 14, 4, x, by, 34);
    lg.addColorStop(0, '#fff2b0'); lg.addColorStop(0.45, '#ff9a3c'); lg.addColorStop(1, '#7a1f08');
    ctx.fillStyle = lg; circ(ctx, x, by, 30); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; /* kilau kaca */
    ctx.beginPath(); ctx.arc(x, by, 22, 3.6, 4.6); ctx.stroke();
    flame(ctx, x, by + 52, 0.5); }

  /* ----- saluran lava di lantai ----- */
  function lavaChannel(ctx, x, y, w, h, rng) { /* parit batu + aliran lava
    * terang + lempeng kerak gelap mengapung + gelembung bara. */
    ctx.fillStyle = '#17100a'; rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 3; ctx.stroke();
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#ff6a00'); g.addColorStop(0.5, '#ffb300'); g.addColorStop(1, '#c22e00');
    ctx.fillStyle = g; rr(ctx, x + 8, y + 10, w - 16, h - 20, 8); ctx.fill();
    ctx.fillStyle = '#ffedb0'; /* urat pijar bergerigi, bukan bilah polos */
    poly(ctx, [[x + w * 0.2, y + h * 0.42], [x + w * 0.38, y + h * 0.3], [x + w * 0.62, y + h * 0.38], [x + w * 0.82, y + h * 0.3], [x + w * 0.78, y + h * 0.52], [x + w * 0.55, y + h * 0.44], [x + w * 0.34, y + h * 0.56]]); ctx.fill();
    ctx.fillStyle = 'rgba(194,46,0,.45)'; /* bercak lava lebih gelap */
    for (var m2 = 0; m2 < 6; m2++) { circ(ctx, x + 20 + rng() * (w - 40), y + 20 + rng() * (h - 40), 6 + rng() * 12); ctx.fill(); }
    ctx.fillStyle = 'rgba(20,8,4,.85)'; /* kerak gelap mengapung */
    for (var i = 0; i < 7; i++) { var kx = x + 12 + rng() * (w - 40), ky = y + 14 + rng() * (h - 40), kw = 14 + rng() * 26;
      poly(ctx, [[kx, ky], [kx + kw, ky + 4], [kx + kw - 6, ky + 12], [kx - 4, ky + 10]]); ctx.fill();
      ctx.strokeStyle = 'rgba(255,140,60,.7)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = '#fff6c9';
    for (var b = 0; b < 8; b++) { circ(ctx, x + 14 + rng() * (w - 28), y + 14 + rng() * (h - 28), 1.5 + rng() * 2.5); ctx.fill(); }
    glow(ctx, x + w / 2, y, w * 0.7, 'rgba(255,120,40,.35)'); }

  /* ----- 1. ruang tempa vulkanik 1280x720 ----- */
  function drawChamber(ctx, W, H, rng) {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#200806'); bg.addColorStop(0.45, '#160604'); bg.addColorStop(1, '#0c0302');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    glow(ctx, 640, 190, 480, 'rgba(255,90,30,.20)'); /* bara di belakang golem */
    glow(ctx, 140, 620, 300, 'rgba(255,110,30,.22)'); glow(ctx, 1140, 620, 300, 'rgba(255,110,30,.22)');
    var tones = ['#2a140c', '#221009', '#1c0d08']; /* dinding batu: 4 lapis */
    for (var p = 0; p < 4; p++) { var y = 8 + p * 112, hh = 112;
      ctx.fillStyle = tones[p % 3]; ctx.fillRect(0, y, W, hh);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, y + hh - 3, W, 3);
      ctx.fillStyle = 'rgba(255,180,120,.08)'; ctx.fillRect(0, y, W, 2);
      for (var s = 0; s < 5; s++) { var sx = 60 + rng() * (W - 120); /* sambungan vertikal */
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(sx, y + 6, 3, hh - 12); } }
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; /* retak dinding */
    for (var c = 0; c < 4; c++) { var cx0 = 200 + rng() * 880; ctx.beginPath(); ctx.moveTo(cx0, 10);
      ctx.lineTo(cx0 + (rng() - 0.5) * 40, 150); ctx.lineTo(cx0 + (rng() - 0.5) * 60, 300); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 46, H); ctx.fillRect(W - 46, 0, 46, H); /* pilar tepi */
    ctx.fillStyle = 'rgba(255,150,60,.10)'; ctx.fillRect(46, 0, 4, H); ctx.fillRect(W - 50, 0, 4, H);
    ctx.strokeStyle = 'rgba(120,90,60,.8)'; ctx.lineWidth = 3; /* rantai gantung */
    for (var ch = 0; ch < 2; ch++) { var chx = ch ? 980 : 300;
      for (var l = 0; l < 6; l++) { ctx.beginPath(); ctx.ellipse(chx, 26 + l * 16, 5, 8, 0, 0, 6.29); ctx.stroke(); } }
    copperTube(ctx, 62, 120, 560); copperTube(ctx, 1218, 120, 560); /* tabung kiri-kanan */
    ctx.fillStyle = '#140b06'; ctx.fillRect(0, 470, W, H - 470); /* lantai batu */
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
    for (var f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(0, 520 + f * 58); ctx.lineTo(W, 512 + f * 60); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,150,60,.07)';
    ctx.beginPath(); ctx.ellipse(640, 590, 420, 60, 0, 0, 6.29); ctx.fill();
    lavaChannel(ctx, 14, 486, 236, 210, rng); lavaChannel(ctx, 1030, 486, 236, 210, rng);
    speckle(ctx, rng, 0, 0, W, H, 90, ['#ff9a3c', '#ffb300', '#8a6d3b', '#5e3a1c'], 4);
    ctx.fillStyle = 'rgba(255,190,90,.95)'; /* bara beterbangan */
    for (var e = 0; e < 14; e++) { var ex = rng() * W, ey = 60 + rng() * 420; circ(ctx, ex, ey, 1 + rng() * 2.2); ctx.fill(); }
    vignette(ctx, W, H, 0.55); }

  /* ----- 2. Obsidian Golem 1120x210 (bust: kepala + bahu + dada) ----- */
  function drawGolem(ctx, W, H, rng) {
    var cx = W / 2, dark = ['#453a33', '#26201c', '#0f0c0a'], mid = ['#55463c', '#322820', '#171210'];
    glow(ctx, cx, 150, 430, 'rgba(255,110,30,.55)'); /* halo lava belakang */
    glow(ctx, cx, 205, 520, 'rgba(255,80,20,.30)'); /* lantai lava */
    ctx.fillStyle = '#1c0f08'; ctx.fillRect(0, 186, W, H - 186); /* dasar lava */
    var lg = ctx.createLinearGradient(0, 186, 0, H);
    lg.addColorStop(0, '#ff8c2e'); lg.addColorStop(1, '#8a1f08');
    ctx.fillStyle = lg; ctx.fillRect(0, 196, W, H - 196);
    ctx.fillStyle = 'rgba(20,8,4,.9)';
    for (var k = 0; k < 9; k++) { var kx = 20 + rng() * (W - 60); /* kerak di lava bawah */
      poly(ctx, [[kx, 200], [kx + 34 + rng() * 30, 202], [kx + 26, 209], [kx - 6, 208]]); ctx.fill(); }
    rockPlate(ctx, [[58, 132], [168, 108], [212, 196], [96, 206]], dark); /* lengan kiri */
    rockPlate(ctx, [[W - 58, 132], [W - 168, 108], [W - 212, 196], [W - 96, 206]], dark); /* lengan kanan */
    rockPlate(ctx, [[168, 118], [298, 62], [428, 74], [452, 148], [398, 198], [238, 198]], mid); /* bahu kiri */
    rockPlate(ctx, [[W - 168, 118], [W - 298, 62], [W - 428, 74], [W - 452, 148], [W - 398, 198], [W - 238, 198]], mid); /* bahu kanan */
    rockPlate(ctx, [[428, 84], [cx - 88, 66], [cx + 88, 66], [W - 428, 84], [W - 400, 198], [400, 198]], dark); /* dada */
    rockPlate(ctx, [[cx - 92, 70], [cx - 8, 58], [cx - 30, 148], [cx - 96, 150]], mid); /* pec kiri */
    rockPlate(ctx, [[cx + 92, 70], [cx + 8, 58], [cx + 30, 148], [cx + 96, 150]], mid); /* pec kanan */
    glow(ctx, cx, 138, 90, 'rgba(255,140,40,.75)'); /* inti magma dada */
    var cg = ctx.createRadialGradient(cx, 138, 2, cx, 138, 52);
    cg.addColorStop(0, '#fff6c9'); cg.addColorStop(0.45, '#ffb300'); cg.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = cg; poly(ctx, [[cx, 96], [cx + 26, 128], [cx + 12, 168], [cx - 12, 168], [cx - 26, 128]]); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; poly(ctx, [[cx, 112], [cx + 12, 132], [cx, 156], [cx - 12, 132]]); ctx.fill();
    crack(ctx, cx - 90, 92, cx - 30, 150, 5, rng); crack(ctx, cx + 92, 92, cx + 30, 150, 5, rng);
    crack(ctx, cx - 150, 130, cx - 60, 168, 5, rng); crack(ctx, cx + 150, 130, cx + 60, 168, 5, rng);
    crack(ctx, 250, 84, 330, 120, 4, rng); crack(ctx, W - 250, 84, W - 330, 120, 4, rng); /* retak bahu */
    crack(ctx, 120, 140, 170, 180, 4, rng); crack(ctx, W - 120, 140, W - 170, 180, 4, rng); /* retak lengan */
    rockPlate(ctx, [[cx - 58, 52], [cx, 8], [cx + 58, 52], [cx + 48, 92], [cx, 104], [cx - 48, 92]], mid); /* kepala */
    rockPlate(ctx, [[cx - 40, 74], [cx + 40, 74], [cx + 30, 100], [cx, 112], [cx - 30, 100]], dark); /* rahang */
    crack(ctx, cx - 18, 78, cx + 6, 106, 4, rng); /* retak rahang menyala */
    glow(ctx, cx - 28, 60, 26, 'rgba(255,120,30,.9)'); glow(ctx, cx + 28, 60, 26, 'rgba(255,120,30,.9)');
    ctx.fillStyle = '#ffe9a8'; /* mata bara menyala */
    poly(ctx, [[cx - 48, 52], [cx - 12, 48], [cx - 14, 66], [cx - 46, 68]]); ctx.fill();
    poly(ctx, [[cx + 48, 52], [cx + 12, 48], [cx + 14, 66], [cx + 46, 68]]); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 2; /* alis batu */
    ctx.beginPath(); ctx.moveTo(cx - 48, 46); ctx.lineTo(cx - 12, 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 48, 46); ctx.lineTo(cx + 12, 44); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,120,.35)'; ctx.lineWidth = 1.5; /* urat halus obsidian */
    for (var v = 0; v < 10; v++) { var vx = 180 + rng() * (W - 360), vy = 80 + rng() * 110;
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + (rng() - 0.5) * 36, vy + 8 + rng() * 14); ctx.stroke(); }
    speckle(ctx, rng, 0, 0, W, H, 120, ['#8a7a68', '#5e5248', '#ffb300'], 3);
    ctx.fillStyle = 'rgba(255,150,60,.8)'; /* bara menempel di lempeng */
    for (var em = 0; em < 12; em++) { circ(ctx, 200 + rng() * (W - 400), 80 + rng() * 110, 1 + rng() * 1.8); ctx.fill(); }
    vignette(ctx, W, H, 0.3); }

  /* ----- 3. Sinar mantra + hujan meteor 360x300 (transparan) ----- */
  function drawBeam(ctx, W, H, rng) { /* berkas diagonal dari buku
    * (kiri-bawah) ke dada golem (kanan-atas) + meteor api. */
    var x0 = 26, y0 = H - 14, x1 = W - 62, y1 = 86;
    ctx.lineCap = 'round';
    var bg = ctx.createLinearGradient(x0, y0, x1, y1);
    bg.addColorStop(0, 'rgba(245,201,94,.95)'); bg.addColorStop(0.55, 'rgba(255,255,255,.95)'); bg.addColorStop(1, 'rgba(125,211,232,.95)');
    ctx.strokeStyle = 'rgba(255,180,80,.30)'; ctx.lineWidth = 52; /* halo luar */
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,211,232,.55)'; ctx.lineWidth = 30; /* lapis cyan */
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = bg; ctx.lineWidth = 14; /* inti emas-putih */
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    glow(ctx, x1, y1, 70, 'rgba(255,200,90,.8)'); /* ledakan di dada */
    glow(ctx, x1, y1, 34, 'rgba(255,255,255,.9)');
    for (var m = 0; m < 5; m++) { /* meteor api di sepanjang berkas */
      var t = 0.15 + m * 0.17, mx = x0 + (x1 - x0) * t + (rng() - 0.5) * 44, my = y0 + (y1 - y0) * t + (rng() - 0.5) * 36;
      var mg = ctx.createLinearGradient(mx + 26, my + 30, mx - 10, my - 12);
      mg.addColorStop(0, 'rgba(255,110,30,0)'); mg.addColorStop(1, 'rgba(255,190,80,.9)');
      ctx.strokeStyle = mg; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(mx + 26, my + 30); ctx.lineTo(mx - 8, my - 10); ctx.stroke();
      glow(ctx, mx, my, 26, 'rgba(255,140,40,.85)');
      ctx.fillStyle = '#fff2b0'; circ(ctx, mx, my, 6 + rng() * 3); ctx.fill();
      ctx.fillStyle = '#ff6a00'; circ(ctx, mx, my, 3); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,240,190,.95)'; /* percik di ujung buku */
    for (var s = 0; s < 12; s++) { circ(ctx, x0 + (rng() - 0.5) * 60, y0 + (rng() - 0.5) * 26, 1 + rng() * 2.4); ctx.fill(); } }

  /* ----- API + cache ----- */
  LF.createBossBaker = function (seed) {
    var sd = (seed == null || isNaN(+seed)) ? 20261205 : (+seed >>> 0);
    var cache = {};
    function bake(key, w, h, draw) { if (cache[key]) return cache[key];
      var cv = mkCanvas(w, h); if (!cv) return null; var ctx = cv.getContext('2d'); if (!ctx) return null;
      var rng = (typeof LF.mulberry32 === 'function') ? LF.mulberry32(sd ^ fnv(key)) : function () { return 0.5; };
      draw(ctx, w, h, rng); cache[key] = toURL(cv); return cache[key]; }
    return {
      bakeBossChamber: function (w, h) { w = clamp(w || 1280, 64, 1280); h = clamp(h || 720, 64, 720);
        return bake('chamber:' + w + 'x' + h, w, h, drawChamber); },
      drawObsidianGolem: function (w, h) { w = clamp(w || 1120, 64, 1280); h = clamp(h || 210, 64, 420);
        return bake('golem:' + w + 'x' + h, w, h, drawGolem); },
      drawBossBeam: function (w, h) { w = clamp(w || 360, 64, 640); h = clamp(h || 300, 64, 640);
        return bake('beam:' + w + 'x' + h, w, h, drawBeam); }
    };
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
