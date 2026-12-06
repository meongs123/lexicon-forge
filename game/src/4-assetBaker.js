/* LEXICON FORGE — 4-assetBaker.js (Tahap 3, Builder A; polish Tahap 3.1)
 * OffscreenCanvas Texture & Sprite Baker. Agent-authored, 100% offline,
 * deterministik, tanpa fetch. API: LF.createAssetBaker(seed) -> baker.
 * Semua fungsi kembalikan STRING data-URL PNG (JANGAN canvas hidup), atau
 * null bila canvas tak tersedia (Node). Determinisme: SEMUA acak visual dari
 * LF.mulberry32(seed ^ FNV(kunci bake)); tanpa Math.random, tanpa Date.now.
 * Seed sama + kunci sama -> data-URL byte-identik. Cache per (jenis, ukuran,
 * seed): bake sekali, pakai ulang. Batas ukuran: tile <=160px, golem <=1280px. */
(function () {
  'use strict';
  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};
  var DEFAULT_SEED = 20261205, TILE_MAX = 160, GOLEM_MAX = 1280, BACKDROP_MAX = 1280;
  var MATERIALS = ['WOOD', 'GOLD', 'EMBER', 'CRYSTAL'];
  var RELIC_NAMES = { 'ember-ink': 'Ember Ink', 'vowel-crown': 'Vowel Crown', 'phoenix-quill': 'Phoenix Quill', 'theme-tome': 'Theme Tome', 'rare-lens': 'Rare Lens', 'golden-anvil': 'Golden Anvil', 'crystal-focus': 'Crystal Focus', 'first-word-seal': 'First Word Seal', 'burning-brand': 'Burning Brand', 'lockbreaker': 'Lockbreaker', 'steady-hand': 'Steady Hand', 'twin-echo': 'Twin Echo' };
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function hasCanvas() { return ((typeof document !== 'undefined') && !!document.createElement) || (typeof OffscreenCanvas !== 'undefined'); }
  /* Utamakan canvas dokumen: toDataURL() sinkron. OffscreenCanvas di
   * Chromium lama tidak punya convertToDataURL sinkron (hanya convertToBlob
   * async), jadi dipakai hanya bila document tak ada (mis. worker). */
  function mkCanvas(w, h) { if ((typeof document !== 'undefined') && document.createElement) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; } return new OffscreenCanvas(w, h); }
  function toURL(cv) { if (cv.toDataURL) return cv.toDataURL('image/png'); if (cv.convertToDataURL) return cv.convertToDataURL('image/png'); return null; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function grad(ctx, x0, y0, x1, y1, stops) { var g = ctx.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]); return g; }
  /* Serat kayu bergelombang vertikal. */
  function grain(ctx, rng, w, h, n, dark, light) {
    for (var i = 0; i < n; i++) { var x = rng() * w, amp = 2 + rng() * 7, ph = rng() * 6.28;
      ctx.beginPath(); ctx.moveTo(x, -4);
      for (var y = 0; y <= h + 4; y += 12) ctx.lineTo(x + Math.sin(y / 26 + ph) * amp, y); ctx.strokeStyle = rng() < 0.6 ? dark : light; ctx.globalAlpha = 0.10 + rng() * 0.22; ctx.lineWidth = 0.6 + rng() * 1.8; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  /* Noda / bintik elips acak. */
  function speckle(ctx, rng, w, h, n, colors, rMax) {
    for (var i = 0; i < n; i++) { ctx.fillStyle = colors[Math.floor(rng() * colors.length)]; ctx.globalAlpha = 0.06 + rng() * 0.20;
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 0.5 + rng() * rMax, 0.3 + rng() * rMax * 0.6, rng() * 3.14, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1;
  }
  function vignette(ctx, w, h, st) { var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + st + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  /* Bevel 3D: terang kiri-atas, gelap kanan-bawah. */
  function bevel(ctx, w, h, r) { rr(ctx, 2, 2, w - 4, h - 4, r); ctx.strokeStyle = 'rgba(255,235,200,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); rr(ctx, 2, 2, w - 4, h - 4, r); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.stroke(); ctx.restore(); }
  /* Retakan jagged bercahaya (magma). */
  function cracks(ctx, rng, w, h, n, color, glow) {
    for (var i = 0; i < n; i++) { var x = rng() * w, y = rng() * h * 0.6, a = rng() * 6.28, len = 8 + rng() * w * 0.35;
      ctx.beginPath(); ctx.moveTo(x, y); var steps = 3 + Math.floor(rng() * 4);
      for (var s = 0; s < steps; s++) { a += (rng() - 0.5) * 1.6; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; ctx.lineTo(x, y); } ctx.strokeStyle = color; ctx.globalAlpha = 0.75 + rng() * 0.25; ctx.lineWidth = 1 + rng() * 2; ctx.shadowColor = glow; ctx.shadowBlur = 6 + rng() * 8; ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  /* Lingkaran rune alkimia tipis + tick + glyph. */
  function runeCircle(ctx, cx, cy, r, rng, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, 6.29); ctx.stroke();
    for (var i = 0; i < 12; i++) { var a = (i / 12) * 6.28 + rng() * 0.2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      ctx.save(); ctx.translate(cx + Math.cos(a + 0.26) * r * 0.91, cy + Math.sin(a + 0.26) * r * 0.91); ctx.rotate(a + 1.57);
      ctx.fillStyle = color; ctx.font = 'bold 7px serif'; ctx.fillText(['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ'][i % 6], -3, 3); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  /* Lidah api berlapis (bezier, bukan bentuk polos). */
  function flame(ctx, x, y, s, rng, alpha) {
    var layers = [['#ff6a00', 1], ['#ffb300', 0.8], ['#ffe082', 0.55]];
    for (var i = 0; i < 3; i++) { var k = layers[i][1] * s, wob = (rng() - 0.5) * s * 0.3;
      ctx.fillStyle = layers[i][0]; ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(x - k * 0.55, y);
      ctx.bezierCurveTo(x - k * 0.7, y - k * 0.5, x - k * 0.15 + wob, y - k * 0.9, x + wob, y - k * 1.25);
      ctx.bezierCurveTo(x + k * 0.25 + wob, y - k * 0.85, x + k * 0.7, y - k * 0.5, x + k * 0.55, y);
      ctx.bezierCurveTo(x + k * 0.3, y + k * 0.12, x - k * 0.3, y + k * 0.12, x - k * 0.55, y); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  /* Bongkah batu VOLUMETRIK: poligon 9-sisi + shading radial (cahaya kiri-atas),
   * highlight atas, bayang bawah, rim-light magma di tepi kanan-bawah. */
  function rock(ctx, rng, cx, cy, rw, rh, c1, c2, rim) {
    var pts = [], i;
    for (i = 0; i < 9; i++) { var a = (i / 9) * 6.28; pts.push([cx + Math.cos(a) * rw * (0.8 + rng() * 0.35), cy + Math.sin(a) * rh * (0.8 + rng() * 0.35)]); }
    var g = ctx.createRadialGradient(cx - rw * 0.35, cy - rh * 0.4, Math.min(rw, rh) * 0.15, cx, cy, Math.max(rw, rh) * 1.15);
    g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, '#0d0a0c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,200,0.13)'; ctx.beginPath(); ctx.ellipse(cx - rw * 0.25, cy - rh * 0.45, rw * 0.5, rh * 0.28, -0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx + rw * 0.2, cy + rh * 0.5, rw * 0.55, rh * 0.3, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
    if (rim) { ctx.save(); ctx.strokeStyle = 'rgba(255,110,30,0.85)'; ctx.shadowColor = '#ff4400'; ctx.shadowBlur = 10; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(rw, rh) * 0.92, 0.15, 1.35); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(rw, rh) * 0.92, 1.85, 2.6); ctx.stroke(); ctx.restore(); }
  }
  /* Ikon per relic, digambar di (0,0) skala s. */
  function drawRelicIcon(ctx, rng, id, s) {
    ctx.lineWidth = Math.max(2, s * 0.06); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (id === 'ember-ink') { flame(ctx, 0, s * 0.25, s * 0.45, rng, 1); }
    else if (id === 'vowel-crown') {
      ctx.fillStyle = '#d4af37'; ctx.strokeStyle = '#7a5c10'; ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.3); ctx.lineTo(-s * 0.5, -s * 0.2); ctx.lineTo(-s * 0.25, s * 0.05); ctx.lineTo(0, -s * 0.45);
      ctx.lineTo(s * 0.25, s * 0.05); ctx.lineTo(s * 0.5, -s * 0.2); ctx.lineTo(s * 0.5, s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63946'; [[-0.25, -0.12], [0, -0.32], [0.25, -0.12]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * s, p[1] * s, s * 0.07, 0, 6.29); ctx.fill(); });
    } else if (id === 'phoenix-quill') {
      ctx.strokeStyle = '#ff8c1a'; ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(0, s * 0.5);
      ctx.bezierCurveTo(-s * 0.5, s * 0.1, -s * 0.35, -s * 0.55, s * 0.1, -s * 0.55);
      ctx.bezierCurveTo(s * 0.45, -s * 0.5, s * 0.4, s * 0.05, 0, s * 0.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#7a3f00'; ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(s * 0.1, -s * 0.55); ctx.stroke();
    } else if (id === 'theme-tome') {
      ctx.fillStyle = '#7b2d26'; ctx.strokeStyle = '#4a1a15';
      [[-1, 0], [1, 0]].forEach(function (side) { var d = side[0]; ctx.beginPath(); ctx.moveTo(0, -s * 0.3);
        ctx.quadraticCurveTo(d * s * 0.5, -s * 0.45, d * s * 0.55, -s * 0.1); ctx.lineTo(d * s * 0.55, s * 0.3);
        ctx.quadraticCurveTo(d * s * 0.25, s * 0.15, 0, s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      ctx.strokeStyle = '#f5e6c8'; ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, s * 0.28); ctx.stroke();
    } else if (id === 'rare-lens') {
      ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.15, s * 0.34, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.16, s * 0.1); ctx.lineTo(s * 0.5, s * 0.45); ctx.stroke();
      ctx.fillStyle = 'rgba(147,197,253,0.45)'; ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.15, s * 0.30, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#1e3a5f'; ctx.font = 'bold ' + Math.floor(s * 0.5) + 'px Georgia, serif'; ctx.fillText('Q', -s * 0.1, -s * 0.13);
    } else if (id === 'golden-anvil') {
      ctx.fillStyle = '#5b5346'; ctx.strokeStyle = '#2e2a24'; ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.3); ctx.lineTo(s * 0.55, -s * 0.3); ctx.lineTo(s * 0.3, -s * 0.05); ctx.lineTo(s * 0.18, s * 0.05);
      ctx.lineTo(s * 0.18, s * 0.35); ctx.lineTo(-s * 0.18, s * 0.35); ctx.lineTo(-s * 0.18, s * 0.05); ctx.lineTo(-s * 0.3, -s * 0.05);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d4af37'; ctx.fillRect(-s * 0.35, s * 0.35, s * 0.7, s * 0.1);
    } else if (id === 'crystal-focus') {
      ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#3730a3'; ctx.beginPath();
      ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.4, -s * 0.1); ctx.lineTo(s * 0.25, s * 0.5); ctx.lineTo(-s * 0.25, s * 0.5);
      ctx.lineTo(-s * 0.4, -s * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath();
      ctx.moveTo(0, -s * 0.55); ctx.lineTo(0, s * 0.5); ctx.moveTo(-s * 0.4, -s * 0.1); ctx.lineTo(s * 0.4, -s * 0.1); ctx.stroke();
    } else if (id === 'first-word-seal') {
      ctx.fillStyle = '#8b1e2d'; ctx.strokeStyle = '#5c1220'; ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5e6c8'; ctx.font = 'bold ' + Math.floor(s * 0.55) + 'px Georgia, serif'; ctx.fillText('1', 0, s * 0.02);
    } else if (id === 'burning-brand') {
      ctx.save(); ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = s * 0.25;
      ctx.strokeStyle = '#3a0d05'; ctx.lineWidth = s * 0.17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.12); ctx.lineTo(0, s * 0.55); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = '#ff8c42'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.moveTo(0, s * 0.12); ctx.lineTo(0, s * 0.55); ctx.stroke();
      flame(ctx, 0, -s * 0.02, s * 0.55, rng, 1);
      ctx.fillStyle = '#ffb300'; [[-0.3, 0.1], [0.32, -0.05], [0.1, 0.2]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * s, p[1] * s, s * 0.05, 0, 6.29); ctx.fill(); });
    } else if (id === 'lockbreaker') {
      ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = s * 0.07;
      ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.2, s * 0.16, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.arc(-s * 0.05, 0, s * 0.16, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.2, s * 0.2); ctx.lineTo(s * 0.5, s * 0.45); ctx.stroke();
      ctx.strokeStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.35); ctx.lineTo(s * 0.35, -s * 0.1); ctx.stroke();
    } else if (id === 'steady-hand') {
      ctx.strokeStyle = '#d9a066'; ctx.fillStyle = '#e8b07e'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.3, s * 0.32, 0, 0, 6.29); ctx.fill(); ctx.stroke();
      for (var f = -1; f <= 2; f++) { ctx.beginPath(); ctx.ellipse(f * s * 0.14, -s * 0.32, s * 0.07, s * 0.16, f * 0.12, 0, 6.29); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(212,175,55,0.9)'; ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.09, 0, 6.29); ctx.fill();
    } else { /* twin-echo: dua busur gema bertumpuk */
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(-s * 0.14, 0, s * 0.3, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = '#c084fc'; ctx.beginPath(); ctx.arc(s * 0.14, 0, s * 0.3, 1.94, 4.34); ctx.stroke();
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(-s * 0.14, 0, s * 0.08, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#f3e8ff'; ctx.beginPath(); ctx.arc(s * 0.14, 0, s * 0.08, 0, 6.29); ctx.fill();
    }
  }

  LF.createAssetBaker = function (seed) {
    seed = (seed === undefined || seed === null) ? DEFAULT_SEED : (seed >>> 0);
    var cache = {}, ok = hasCanvas(), mulberry = LF.mulberry32 || null;
    function bake(key, w, h, draw) {
      if (!ok || !mulberry) return null;
      if (cache[key]) return cache[key];
      var cv = mkCanvas(w, h), ctx = cv.getContext('2d');
      if (!ctx) return null;
      draw(ctx, mulberry(seed ^ fnv(key)), w, h);
      var url = toURL(cv);
      if (!url) return null;
      cache[key] = url; return url;
    }
    return {
      supported: ok, seed: seed,
      clearCache: function () { cache = {}; },
      wood: function (size) { size = clamp(size || 256, 16, 512);
        return bake('wood:' + size, size, size, function (ctx, rng, w, h) {
          ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#3d1c0d'], [0.5, '#5a2d18'], [1, '#2e150a']]); ctx.fillRect(0, 0, w, h);
          grain(ctx, rng, w, h, Math.floor(w / 4), 'rgba(20,8,2,0.9)', 'rgba(214,138,74,0.9)');
          speckle(ctx, rng, w, h, 26, ['#1c0d04', '#7a3f1e', '#8f5a2a'], 9); vignette(ctx, w, h, 0.35);
        }); },
      parchment: function (w, h) { w = clamp(w || 512, 32, 1024); h = clamp(h || 640, 32, 1024);
        return bake('parchment:' + w + 'x' + h, w, h, function (ctx, rng) {
          ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#e8d5a4'], [0.5, '#d9c08a'], [1, '#b89a62']]); ctx.fillRect(0, 0, w, h);
          grain(ctx, rng, w, h, Math.floor(w / 10), 'rgba(120,90,40,0.8)', 'rgba(245,230,190,0.8)');
          speckle(ctx, rng, w, h, 60, ['#8a6d3b', '#6b4e22', '#f2e3b8', '#a08050'], 14);
          for (var i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(90,60,20,0.18)'; ctx.beginPath();
            ctx.ellipse(rng() * w, rng() * h, 8 + rng() * 30, 5 + rng() * 18, rng() * 3.14, 0, 6.29); ctx.fill(); }
          vignette(ctx, w, h, 0.30);
        }); },
      grimoireOpen: function (w, h) { w = clamp(w || 720, 64, 1024); h = clamp(h || 170, 64, 1024);
        return bake('grimoireOpen:' + w + 'x' + h, w, h, function (ctx, rng) {
          ctx.fillStyle = grad(ctx, 0, 0, w, 0, [[0, '#d9c08a'], [0.46, '#f2e6c0'], [0.5, '#c9ab6e'], [0.54, '#f2e6c0'], [1, '#d9c08a']]); ctx.fillRect(0, 0, w, h);
          grain(ctx, rng, w, h, 16, 'rgba(120,90,40,0.7)', 'rgba(245,230,190,0.7)');
          speckle(ctx, rng, w, h, 40, ['#8a6d3b', '#f2e3b8', '#a08050'], 10);
          ctx.fillStyle = 'rgba(60,35,10,0.20)'; /* garis tulisan samar tiap halaman */
          for (var i = 0; i < 7; i++) { var y = 14 + i * (h - 28) / 6, x0 = 14 + rng() * 20;
            ctx.fillRect(x0, y, w * 0.42 - x0 - rng() * 30, 2); ctx.fillRect(w * 0.55 + rng() * 10, y, w * 0.42 - rng() * 30, 2); }
          ctx.fillStyle = 'rgba(90,60,20,0.55)'; ctx.font = 'bold ' + Math.floor(h * 0.14) + 'px serif'; ctx.textAlign = 'center';
          ctx.fillText('ᚠ ᚢ ᚦ ᚨ', w * 0.25, h * 0.30); ctx.fillText('ᚱ ᚲ ᚷ ᚹ', w * 0.75, h * 0.30);
          var sg = ctx.createLinearGradient(w * 0.46, 0, w * 0.54, 0); /* lipatan tengah */
          sg.addColorStop(0, 'rgba(60,35,10,0)'); sg.addColorStop(0.5, 'rgba(60,35,10,0.5)'); sg.addColorStop(1, 'rgba(60,35,10,0)');
          ctx.fillStyle = sg; ctx.fillRect(w * 0.46, 0, w * 0.08, h);
          ctx.strokeStyle = 'rgba(138,109,47,0.9)'; ctx.lineWidth = 3; rr(ctx, 5, 5, w - 10, h - 10, 8); ctx.stroke();
          vignette(ctx, w, h, 0.28);
        }); },
      grimoire: function (w, h) { w = clamp(w || 480, 64, 1024); h = clamp(h || 640, 64, 1024);
        return bake('grimoire:' + w + 'x' + h, w, h, function (ctx, rng) {
          ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#1d1226'], [0.5, '#2c1a33'], [1, '#120a18']]); ctx.fillRect(0, 0, w, h);
          speckle(ctx, rng, w, h, 90, ['#0d0612', '#4a2f5e', '#241426'], 7);
          grain(ctx, rng, w, h, 14, 'rgba(0,0,0,0.9)', 'rgba(120,80,140,0.7)');
          runeCircle(ctx, w / 2, h / 2, Math.min(w, h) * 0.30, rng, 'rgba(212,175,55,0.9)');
          ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 5; rr(ctx, 10, 10, w - 20, h - 20, 14); ctx.stroke();
          ctx.strokeStyle = 'rgba(212,175,55,0.5)'; ctx.lineWidth = 1.5; rr(ctx, 18, 18, w - 36, h - 36, 10); ctx.stroke();
          for (var i = 0; i < 8; i++) { var px = (i % 2 === 0) ? 10 : w - 10, py = 10 + Math.floor(i / 2) * (h - 20) / 3;
            ctx.fillStyle = '#e8c85a'; ctx.beginPath(); ctx.arc(px, py, 4, 0, 6.29); ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(px + 1, py + 1, 1.6, 0, 6.29); ctx.fill(); }
          vignette(ctx, w, h, 0.45);
        }); },
      backdrop: function (w, h) { w = clamp(w || 1280, 64, BACKDROP_MAX); h = clamp(h || 720, 64, BACKDROP_MAX);
        return bake('backdrop:' + w + 'x' + h, w, h, function (ctx, rng) {
          ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#171019'], [0.55, '#241428'], [1, '#120a10']]); ctx.fillRect(0, 0, w, h);
          speckle(ctx, rng, w, h, 120, ['#3a2340', '#120a18', '#4a2a1a'], 6);
          runeCircle(ctx, w * 0.82, h * 0.24, Math.min(w, h) * 0.16, rng, 'rgba(212,175,55,0.35)');
          runeCircle(ctx, w * 0.12, h * 0.78, Math.min(w, h) * 0.12, rng, 'rgba(120,180,255,0.28)');
          ctx.fillStyle = grad(ctx, 0, h * 0.78, 0, h, [[0, '#3d1c0d'], [1, '#241108']]); ctx.fillRect(0, h * 0.78, w, h * 0.22);
          grain(ctx, rng, w, Math.floor(h * 0.22), 26, 'rgba(20,8,2,0.9)', 'rgba(214,138,74,0.8)');
          vignette(ctx, w, h, 0.5);
        }); },
      tileFace: function (letter, material, status, points, size) {
        letter = String(letter || '?').toUpperCase().slice(0, 1);
        material = MATERIALS.indexOf(material) >= 0 ? material : 'WOOD';
        status = (status === 'LOCKED' || status === 'BURNING') ? status : 'NORMAL';
        points = points || 0; size = clamp(size || 96, 24, TILE_MAX);
        return bake('tile:' + letter + ':' + material + ':' + status + ':' + points + ':' + size, size, size, function (ctx, rng, w, h) {
          var cx = w / 2, cy = h / 2, s = w, i;
          ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = s * 0.10; ctx.shadowOffsetY = s * 0.04;
          rr(ctx, s * 0.03, s * 0.03, s * 0.94, s * 0.94, s * 0.12);
          if (material === 'WOOD') { ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#6b3a1e'], [0.5, '#4a2412'], [1, '#2e150a']]); ctx.fill(); grain(ctx, rng, w, h, 10, 'rgba(20,8,2,0.9)', 'rgba(214,138,74,0.9)'); }
          else if (material === 'GOLD') { ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#f7dd7a'], [0.45, '#c9a227'], [1, '#7a5c10']]); ctx.fill();
            for (i = 0; i < 14; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.globalAlpha = 0.15 + rng() * 0.2; ctx.lineWidth = 0.7;
              ctx.beginPath(); var yy = rng() * h; ctx.moveTo(0, yy); ctx.lineTo(w, yy + (rng() - 0.5) * 6); ctx.stroke(); }
            ctx.globalAlpha = 1; speckle(ctx, rng, w, h, 8, ['#fff3b0', '#8a6d1f'], 2);
          } else if (material === 'EMBER') { ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#3a1f1a'], [0.5, '#241312'], [1, '#120a08']]); ctx.fill();
            speckle(ctx, rng, w, h, 22, ['#1a0c08', '#57231a'], 5); cracks(ctx, rng, w, h, 4, '#ff7a1a', '#ff4400');
          } else { ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#7dd3fc'], [0.5, '#4f46e5'], [1, '#2e1065']]); ctx.fill();
            for (i = 0; i < 7; i++) { ctx.fillStyle = ['rgba(255,255,255,0.28)', 'rgba(147,197,253,0.35)', 'rgba(76,29,149,0.4)', 'rgba(216,180,254,0.3)'][i % 4];
              ctx.beginPath(); ctx.moveTo(rng() * w, rng() * h); ctx.lineTo(rng() * w, rng() * h); ctx.lineTo(rng() * w, rng() * h); ctx.closePath(); ctx.fill(); }
            ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(w * 0.3, h * 0.22, w * 0.16, h * 0.07, -0.6, 0, 6.29); ctx.fill(); }
          ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; bevel(ctx, w, h, s * 0.12);
          if (status === 'BURNING') { ctx.save(); ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = s * 0.18;
            flame(ctx, cx - s * 0.22, h * 0.97, s * 0.20, rng, 0.95); flame(ctx, cx + s * 0.2, h * 0.97, s * 0.26, rng, 0.95);
            flame(ctx, cx, h * 0.99, s * 0.16, rng, 0.9); ctx.restore(); speckle(ctx, rng, w, h, 6, ['#ffb300', '#ff6a00'], 2.5); }
          var ink = material === 'GOLD' ? '#3a2a05' : (material === 'CRYSTAL' ? '#f8fafc' : '#f5e6c8');
          ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
          ctx.font = 'bold ' + Math.floor(s * 0.52) + 'px Georgia, serif'; ctx.fillText(letter, cx, cy + s * 0.02);
          ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          if (points) { ctx.font = 'bold ' + Math.floor(s * 0.17) + 'px Georgia, serif'; ctx.fillStyle = material === 'GOLD' ? '#3a2a05' : '#ffe9a8';
            ctx.textAlign = 'right'; ctx.fillText(String(points), w * 0.9, h * 0.88); }
          if (status === 'LOCKED') { ctx.save(); ctx.globalAlpha = 0.92; ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = s * 0.05;
            for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(s * (0.14 + i * 0.24), s * (0.86 - i * 0.24), s * 0.09, s * 0.055, -0.78, 0, 6.29); ctx.stroke(); }
            ctx.fillStyle = '#4b5563'; rr(ctx, cx - s * 0.20, cy - s * 0.02, s * 0.40, s * 0.32, s * 0.05); ctx.fill();
            ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(cx, cy - s * 0.02, s * 0.11, 3.14, 0); ctx.stroke();
            ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(cx, cy + s * 0.13, s * 0.035, 0, 6.29); ctx.fill(); ctx.restore();
            ctx.fillStyle = 'rgba(10,10,16,0.28)'; ctx.fillRect(0, 0, w, h); }
          vignette(ctx, w, h, 0.22);
        }); },
      relicArt: function (relicId, w, h) { w = clamp(w || 200, 48, 512); h = clamp(h || 280, 48, 512);
        var id = String(relicId || 'ember-ink');
        return bake('relic:' + id + ':' + w + 'x' + h, w, h, function (ctx, rng) {
          ctx.fillStyle = grad(ctx, 0, 0, w, h, [[0, '#efe0b4'], [0.5, '#d9c08a'], [1, '#a8874f']]); ctx.fillRect(0, 0, w, h);
          speckle(ctx, rng, w, h, 40, ['#8a6d3b', '#f2e3b8'], 8);
          ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 6; rr(ctx, 5, 5, w - 10, h - 10, 10); ctx.stroke();
          ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2; rr(ctx, 12, 12, w - 24, h - 24, 8); ctx.stroke();
          ctx.fillStyle = '#8a6d1f';
          [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, 6.29); ctx.fill(); });
          ctx.save(); /* medali lingkaran emas di belakang ikon */
          var mg = ctx.createRadialGradient(w / 2, h * 0.42, 4, w / 2, h * 0.42, Math.min(w, h) * 0.34);
          mg.addColorStop(0, 'rgba(255,220,140,0.55)'); mg.addColorStop(0.7, 'rgba(180,140,50,0.25)'); mg.addColorStop(1, 'rgba(120,90,40,0)');
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, Math.min(w, h) * 0.34, 0, 6.29); ctx.fill();
          ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, Math.min(w, h) * 0.30, 0, 6.29); ctx.stroke();
          ctx.strokeStyle = 'rgba(212,175,55,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w / 2, h * 0.42, Math.min(w, h) * 0.26, 0, 6.29); ctx.stroke(); ctx.restore();
          ctx.save(); ctx.translate(w / 2, h * 0.42); drawRelicIcon(ctx, rng, id, Math.min(w, h) * 0.50); ctx.restore();
          ctx.fillStyle = 'rgba(60,40,10,0.85)'; ctx.textAlign = 'center'; ctx.font = 'bold ' + Math.floor(w * 0.075) + 'px Georgia, serif';
          ctx.fillText(RELIC_NAMES[id] || 'Relic', w / 2, h * 0.82); vignette(ctx, w, h, 0.25);
        }); },
      golem: function (w, h) { w = clamp(w || 1120, 64, GOLEM_MAX); h = clamp(h || 220, 64, GOLEM_MAX);
        return bake('golem:' + w + 'x' + h, w, h, function (ctx, rng) {
          var cx = w / 2, i, P;
          /* Gua vulkanik + lantai lava. Referensi konstruksi: Mint Stone Golem
           * (CC0) — bahu raksasa, dada dua bongkah, lengan bawah besar, kepala
           * kecil terbenam di antara bahu; di sini obsidian + urat magma. */
          ctx.fillStyle = grad(ctx, 0, 0, 0, h, [[0, '#2a0e0e'], [0.6, '#1c0a0c'], [1, '#120608']]); ctx.fillRect(0, 0, w, h);
          var bg = ctx.createRadialGradient(cx, h * 0.45, 10, cx, h * 0.45, w * 0.3);
          bg.addColorStop(0, 'rgba(255,90,20,0.34)'); bg.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = grad(ctx, 0, h * 0.88, 0, h, [[0, '#ff7a1a'], [0.4, '#c22e08'], [1, '#4a0e02']]); ctx.fillRect(0, h * 0.88, w, h * 0.12);
          ctx.save(); ctx.translate(0, h * 0.88); speckle(ctx, rng, w, Math.floor(h * 0.12), 16, ['#ffb300', '#ff5a00', '#ffe9a8'], 3); ctx.restore();
          /* Pilar batu + alembik kuningan di tepi (mengisi strip lebar). */
          rock(ctx, rng, w * 0.04, h * 0.55, w * 0.022, h * 0.42, '#241a1e', '#0e0a0c', 0);
          rock(ctx, rng, w * 0.96, h * 0.55, w * 0.022, h * 0.42, '#241a1e', '#0e0a0c', 0);
          var flask = function (fx, fy, s) { ctx.fillStyle = grad(ctx, fx, fy, fx + s, fy, [[0, '#8a6d2f'], [0.5, '#e8c85a'], [1, '#6b5322']]);
            rr(ctx, fx - s * 0.32, fy, s * 0.64, s * 1.15, s * 0.2); ctx.fill();
            ctx.fillStyle = '#ff6a00'; ctx.beginPath(); ctx.ellipse(fx, fy + s * 0.85, s * 0.24, s * 0.18, 0, 0, 6.29); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(fx - s * 0.1, fy + s * 0.1, s * 0.08, s * 0.7); };
          flask(w * 0.15, h * 0.38, h * 0.42); flask(w * 0.85, h * 0.38, h * 0.42);
          /* Tubuh: [x, y, rx, ry, rim] fraksi w/h, belakang -> depan. */
          P = [[0.455, 0.74, 0.038, 0.32, 1], [0.545, 0.74, 0.038, 0.32, 1],
            [0.445, 0.88, 0.040, 0.22, 1], [0.555, 0.88, 0.040, 0.22, 1],
            [0.435, 0.96, 0.044, 0.11, 0], [0.565, 0.96, 0.044, 0.11, 0],
            [0.355, 0.48, 0.036, 0.28, 1], [0.645, 0.48, 0.036, 0.28, 1],
            [0.335, 0.68, 0.042, 0.26, 1], [0.665, 0.68, 0.042, 0.26, 1],
            [0.325, 0.85, 0.038, 0.18, 1], [0.675, 0.85, 0.038, 0.18, 1],
            [0.5, 0.66, 0.068, 0.28, 1], [0.45, 0.46, 0.060, 0.26, 1], [0.55, 0.46, 0.060, 0.26, 1],
            [0.5, 0.78, 0.032, 0.13, 0],
            [0.375, 0.28, 0.078, 0.32, 1], [0.625, 0.28, 0.078, 0.32, 1],
            [0.5, 0.13, 0.052, 0.22, 1], [0.5, 0.24, 0.038, 0.11, 0]];
          for (i = 0; i < P.length; i++) rock(ctx, rng, P[i][0] * w, P[i][1] * h, P[i][2] * w, P[i][3] * h, '#4a4248', '#1a151a', P[i][4]);
          /* Mata menyala + inti magma dada + urat magma di torso. */
          ctx.fillStyle = '#ff5a00'; ctx.shadowColor = '#ff4400'; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.ellipse(cx - w * 0.018, h * 0.12, w * 0.010, h * 0.025, -0.25, 0, 6.29); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + w * 0.018, h * 0.12, w * 0.010, h * 0.025, 0.25, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
          ctx.save(); ctx.translate(cx, h * 0.52); ctx.fillStyle = '#ffd76e'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(3, -3); ctx.lineTo(10, 0); ctx.lineTo(3, 3); ctx.lineTo(0, 10); ctx.lineTo(-3, 3); ctx.lineTo(-10, 0); ctx.lineTo(-3, -3); ctx.closePath(); ctx.fill(); ctx.restore();
          ctx.save(); ctx.translate(cx - w * 0.15, h * 0.18); cracks(ctx, rng, w * 0.30, h * 0.65, 7, '#ff8c1a', '#ff3300'); ctx.restore();
          for (i = 0; i < 4; i++) flame(ctx, cx + (rng() - 0.5) * w * 0.30, h * 0.98, h * 0.09, rng, 0.85);
          speckle(ctx, rng, w, h, 12, ['#ff6a00', '#ffb300'], 2.5);
          vignette(ctx, w, h, 0.4);
        }); },
      sprite: function (kind) { var k = ['ember', 'smoke', 'spark', 'rune'].indexOf(kind) >= 0 ? kind : 'spark';
        return bake('sprite:' + k, 64, 64, function (ctx, rng) { var cx = 32, cy = 32;
          if (k === 'ember') { var g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
            g.addColorStop(0, 'rgba(255,220,120,1)'); g.addColorStop(0.35, 'rgba(255,120,20,0.9)'); g.addColorStop(1, 'rgba(255,60,0,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 6.29); ctx.fill(); speckle(ctx, rng, 64, 64, 8, ['#ffd76e', '#ff8c1a'], 2);
          } else if (k === 'smoke') { for (var i = 0; i < 7; i++) { var sg = ctx.createRadialGradient(cx + (rng() - 0.5) * 26, cy + (rng() - 0.5) * 26, 1, cx, cy, 20);
              sg.addColorStop(0, 'rgba(200,200,210,0.35)'); sg.addColorStop(1, 'rgba(200,200,210,0)');
              ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, 22, 0, 6.29); ctx.fill(); }
          } else if (k === 'spark') { ctx.fillStyle = '#fff7cc'; ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 10; ctx.beginPath();
            ctx.moveTo(cx, 4); ctx.quadraticCurveTo(cx + 5, cy - 5, 60, cy); ctx.quadraticCurveTo(cx + 5, cy + 5, cx, 60);
            ctx.quadraticCurveTo(cx - 5, cy + 5, 4, cy); ctx.quadraticCurveTo(cx - 5, cy - 5, cx, 4); ctx.fill(); ctx.shadowBlur = 0;
          } else { runeCircle(ctx, cx, cy, 26, rng, 'rgba(212,175,55,0.95)');
            ctx.strokeStyle = 'rgba(212,175,55,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath();
            ctx.moveTo(cx, cy - 18); ctx.lineTo(cx + 16, cy + 12); ctx.lineTo(cx - 16, cy + 12); ctx.closePath(); ctx.stroke(); }
        }); }
    };
  };
  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
