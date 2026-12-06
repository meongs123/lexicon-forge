/* LEXICON FORGE — 8-sanctuaryArt.js (Tahap 3.3b, Sanctuary prosedural)
 * Ilustrasi relic prosedural untuk medali bundar kartu sanctuary.
 * API: LF.drawRelicArt(ctx, id, cx, cy, r) — interior medali gelap +
 * ilustrasi khusus tiap relic + cincin emas dalam. 100% OffscreenCanvas,
 * tanpa gambar eksternal, tanpa network, deterministik. Dipakai oleh
 * 9-sanctuaryBaker.js (kartu) — bukan oleh 4-assetBaker.js (349, beku). */
(function () {
  'use strict';
  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};

  /* ----- helper gambar ----- */
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function flame(ctx, x, y, s) { /* api 3 lapis, alas di (x,y), tinggi ~46*s */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#ff6a00';
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(14, -28, 16, -12, 10, 2);
    ctx.bezierCurveTo(6, 10, -6, 10, -10, 2); ctx.bezierCurveTo(-16, -12, -14, -28, 0, -46); ctx.fill();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.bezierCurveTo(9, -20, 10, -8, 6, 2);
    ctx.bezierCurveTo(3, 8, -3, 8, -6, 2); ctx.bezierCurveTo(-10, -8, -9, -20, 0, -34); ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(5, -12, 5, -4, 3, 2);
    ctx.bezierCurveTo(1, 6, -1, 6, -3, 2); ctx.bezierCurveTo(-5, -4, -5, -12, 0, -20); ctx.fill();
    ctx.restore(); }
  function gem(ctx, x, y, r, color) { /* permata segi-6 + facet + kilau */
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = i * 1.0472 - 1.5708;
      var px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; circ(ctx, -r * 0.3, -r * 0.3, r * 0.18); ctx.fill();
    ctx.restore(); }
  function feather(ctx, x, y, len, ang, c1, c2) { /* bulu: poros + sayap 2 sisi */
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(0, -len, 0, 0);
    g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(16, -len * 0.55, 7, -len * 0.12);
    ctx.quadraticCurveTo(4, -len * 0.05, 0, 0);
    ctx.quadraticCurveTo(-4, -len * 0.05, -7, -len * 0.12);
    ctx.quadraticCurveTo(-16, -len * 0.55, 0, -len); ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,0,.55)'; ctx.lineWidth = 1;
    for (var i = 1; i <= 4; i++) { var yy = -len * i / 5;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(9, yy - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(-9, yy - 7); ctx.stroke(); }
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -len + 4); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore(); }
  function star4(ctx, x, y, r, color) { /* kilau bintang 4 ujung */
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); }
  function bottle(ctx, x, y, s, liquid) { /* labu tinta bundar + leher + gabus */
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#2a1a0c'; rr(ctx, -7, -34, 14, 12, 3); ctx.fill();
    ctx.fillStyle = '#a8814f'; rr(ctx, -8, -40, 16, 8, 3); ctx.fill();
    var g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 30);
    g.addColorStop(0, '#fff2b0'); g.addColorStop(0.35, liquid); g.addColorStop(1, '#5e1f08');
    ctx.fillStyle = g; circ(ctx, 0, 0, 28); ctx.fill();
    ctx.strokeStyle = 'rgba(232,182,76,.9)'; ctx.lineWidth = 2; circ(ctx, 0, 0, 28); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; circ(ctx, -10, -11, 6); ctx.fill();
    ctx.restore(); }
  function glow(ctx, x, y, r, color) { /* cahaya radial lembut di sekitar titik */
    var g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

  /* ----- ilustrasi per relic (u = r/80, pusat medali cx,cy) ----- */
  function artEmberInk(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx - 16 * u, cy + 8 * u, 62 * u, 'rgba(255,150,50,.5)');
    bottle(ctx, cx - 16 * u, cy + 12 * u, 0.95 * u, '#ff8c42');
    flame(ctx, cx - 16 * u, cy - 24 * u, 0.5 * u);
    feather(ctx, cx + 28 * u, cy + 28 * u, 66 * u, 0.7, '#ffb37a', '#c96a1e');
    star4(ctx, cx + 46 * u, cy - 34 * u, 5 * u, '#ffe9a8');
    star4(ctx, cx - 50 * u, cy - 6 * u, 4 * u, '#ffd27a'); }
  function artVowelCrown(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 66 * u, 'rgba(245,201,94,.45)');
    ctx.save(); ctx.translate(cx, cy + 4 * u);
    var g = ctx.createLinearGradient(0, -40 * u, 0, 26 * u);
    g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#e8b64c'); g.addColorStop(1, '#8a6d1f');
    ctx.fillStyle = g; ctx.strokeStyle = '#6b5322'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); /* siluet mahkota: 5 puncak + band bawah melengkung */
    ctx.moveTo(-44 * u, 22 * u); ctx.lineTo(-44 * u, -6 * u); ctx.lineTo(-32 * u, 6 * u);
    ctx.lineTo(-22 * u, -30 * u); ctx.lineTo(-11 * u, 4 * u); ctx.lineTo(0, -38 * u);
    ctx.lineTo(11 * u, 4 * u); ctx.lineTo(22 * u, -30 * u); ctx.lineTo(32 * u, 6 * u);
    ctx.lineTo(44 * u, -6 * u); ctx.lineTo(44 * u, 22 * u);
    ctx.quadraticCurveTo(0, 30 * u, -44 * u, 22 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2a0e'; rr(ctx, -44 * u, 8 * u, 88 * u, 14 * u, 4 * u); ctx.fill();
    ctx.fillStyle = '#f5c95e'; ctx.font = 'bold ' + Math.round(11 * u) + 'px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var vs = ['A', 'E', 'I', 'O', 'U'];
    for (var i = 0; i < 5; i++) ctx.fillText(vs[i], (-34 + i * 17) * u, 15 * u);
    ctx.restore();
    gem(ctx, cx, cy - 30 * u, 6 * u, '#e33');
    gem(ctx, cx - 26 * u, cy + 2 * u, 5 * u, '#39c');
    gem(ctx, cx + 26 * u, cy + 2 * u, 5 * u, '#3c6');
    star4(ctx, cx + 50 * u, cy - 32 * u, 5 * u, '#fff6c9'); }
  function artPhoenixQuill(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 66 * u, 'rgba(255,110,40,.5)');
    feather(ctx, cx - 6 * u, cy + 30 * u, 96 * u, 0.55, '#ffd27a', '#ff5a1e');
    flame(ctx, cx + 44 * u, cy - 52 * u, 0.7 * u);
    flame(ctx, cx + 30 * u, cy - 40 * u, 0.4 * u);
    ctx.fillStyle = '#ffb37a';
    circ(ctx, cx - 52 * u, cy + 18 * u, 3 * u); ctx.fill();
    circ(ctx, cx + 52 * u, cy + 26 * u, 2.5 * u); ctx.fill();
    circ(ctx, cx + 8 * u, cy - 56 * u, 2.5 * u); ctx.fill();
    star4(ctx, cx - 46 * u, cy - 36 * u, 5 * u, '#ffe9a8'); }
  function artThemeTome(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 60 * u, 'rgba(190,160,255,.35)');
    ctx.fillStyle = '#efe3c2'; ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); /* halaman kiri */
    ctx.moveTo(cx, cy - 8 * u);
    ctx.quadraticCurveTo(cx - 28 * u, cy - 24 * u, cx - 54 * u, cy - 10 * u);
    ctx.lineTo(cx - 54 * u, cy + 28 * u);
    ctx.quadraticCurveTo(cx - 28 * u, cy + 14 * u, cx, cy + 30 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); /* halaman kanan */
    ctx.moveTo(cx, cy - 8 * u);
    ctx.quadraticCurveTo(cx + 28 * u, cy - 24 * u, cx + 54 * u, cy - 10 * u);
    ctx.lineTo(cx + 54 * u, cy + 28 * u);
    ctx.quadraticCurveTo(cx + 28 * u, cy + 14 * u, cx, cy + 30 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(107,74,18,.7)'; ctx.lineWidth = 1.5 * u; /* garis teks */
    for (var i = 0; i < 3; i++) { var ly = (-2 + i * 9) * u;
      ctx.beginPath(); ctx.moveTo(cx - 46 * u, cy + ly); ctx.lineTo(cx - 10 * u, cy + ly); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 10 * u, cy + ly); ctx.lineTo(cx + 46 * u, cy + ly); ctx.stroke(); }
    circ(ctx, cx, cy + 8 * u, 12 * u); ctx.fillStyle = '#3a2a0e'; ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.fillStyle = '#f5c95e'; ctx.font = 'bold ' + Math.round(13 * u) + 'px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M', cx, cy + 9 * u);
    var dots = ['#ff5a3c', '#7ddc6a', '#b07de8', '#e8b64c'];
    for (var j = 0; j < 4; j++) { ctx.fillStyle = dots[j];
      circ(ctx, cx + (-42 + j * 28) * u, cy + 24 * u, 3 * u); ctx.fill(); } }
  function artRareLens(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 58 * u, 'rgba(125,211,232,.4)');
    ctx.save(); ctx.translate(cx + 16 * u, cy + 22 * u); ctx.rotate(0.7);
    ctx.fillStyle = '#6b4a26'; rr(ctx, -4 * u, 0, 8 * u, 40 * u, 4 * u); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 2 * u; ctx.stroke(); ctx.restore();
    circ(ctx, cx - 4 * u, cy - 8 * u, 30 * u);
    ctx.fillStyle = 'rgba(125,211,232,.32)'; ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 5 * u; ctx.stroke();
    ctx.fillStyle = '#1d3248'; ctx.font = 'bold ' + Math.round(14 * u) + 'px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('J', cx - 16 * u, cy - 18 * u); ctx.fillText('Q', cx + 8 * u, cy - 18 * u);
    ctx.fillText('X', cx - 16 * u, cy + 4 * u); ctx.fillText('Z', cx + 8 * u, cy + 4 * u);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.arc(cx - 4 * u, cy - 8 * u, 22 * u, 3.6, 5.2); ctx.stroke();
    star4(ctx, cx + 40 * u, cy - 38 * u, 5 * u, '#fff6c9'); }
  function artGoldenAnvil(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy + 6 * u, 60 * u, 'rgba(245,201,94,.4)');
    var g = ctx.createLinearGradient(0, cy - 20 * u, 0, cy + 32 * u);
    g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#e8b64c'); g.addColorStop(1, '#7a5c14');
    ctx.fillStyle = g; ctx.strokeStyle = '#4a3408'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); /* landasan: pelat atas + tanduk + pinggang + alas */
    ctx.moveTo(cx - 40 * u, cy - 18 * u); ctx.lineTo(cx + 22 * u, cy - 18 * u);
    ctx.lineTo(cx + 50 * u, cy - 9 * u); ctx.lineTo(cx + 22 * u, cy - 3 * u);
    ctx.lineTo(cx + 8 * u, cy - 3 * u); ctx.lineTo(cx + 6 * u, cy + 14 * u);
    ctx.lineTo(cx + 26 * u, cy + 14 * u); ctx.lineTo(cx + 30 * u, cy + 30 * u);
    ctx.lineTo(cx - 30 * u, cy + 30 * u); ctx.lineTo(cx - 26 * u, cy + 14 * u);
    ctx.lineTo(cx - 8 * u, cy + 14 * u); ctx.lineTo(cx - 10 * u, cy - 3 * u);
    ctx.lineTo(cx - 40 * u, cy - 3 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(cx - 38 * u, cy - 15 * u); ctx.lineTo(cx + 20 * u, cy - 15 * u); ctx.stroke();
    star4(ctx, cx - 46 * u, cy - 34 * u, 5 * u, '#ffe9a8');
    star4(ctx, cx + 48 * u, cy - 30 * u, 4 * u, '#fff6c9');
    star4(ctx, cx + 30 * u, cy + 38 * u, 4 * u, '#ffd27a'); }
  function artCrystalFocus(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 62 * u, 'rgba(125,211,232,.45)');
    function shard(x, base, h, w, c1, c2) {
      var g = ctx.createLinearGradient(x, base - h, x, base);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5 * u;
      ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.lineTo(x, base - h);
      ctx.lineTo(x + w / 2, base); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, base - h); ctx.lineTo(x, base); ctx.stroke(); }
    shard(cx - 28 * u, cy + 32 * u, 46 * u, 22 * u, '#aee9f7', '#2a7a94');
    shard(cx + 28 * u, cy + 32 * u, 38 * u, 20 * u, '#7dd3e8', '#1b4a5e');
    shard(cx, cy + 32 * u, 64 * u, 26 * u, '#d8f4ff', '#2a7a94');
    star4(ctx, cx - 48 * u, cy - 30 * u, 4 * u, '#d8f4ff');
    star4(ctx, cx + 50 * u, cy - 20 * u, 5 * u, '#aee9f7'); }
  function artFirstWordSeal(ctx, cx, cy, r) { var u = r / 80;
    ctx.fillStyle = '#a11f16'; /* pita segel di bawah */
    ctx.beginPath(); ctx.moveTo(cx - 14 * u, cy + 14 * u); ctx.lineTo(cx - 20 * u, cy + 52 * u);
    ctx.lineTo(cx - 6 * u, cy + 44 * u); ctx.lineTo(cx, cy + 52 * u); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 14 * u, cy + 14 * u); ctx.lineTo(cx + 20 * u, cy + 52 * u);
    ctx.lineTo(cx + 6 * u, cy + 44 * u); ctx.lineTo(cx, cy + 52 * u); ctx.closePath(); ctx.fill();
    var g = ctx.createRadialGradient(cx - 8 * u, cy - 16 * u, 4, cx, cy - 8 * u, 32 * u);
    g.addColorStop(0, '#ff7a6a'); g.addColorStop(0.6, '#c22a1e'); g.addColorStop(1, '#7a0f08');
    ctx.fillStyle = g; circ(ctx, cx, cy - 8 * u, 30 * u); ctx.fill();
    ctx.strokeStyle = '#5e0a04'; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    circ(ctx, cx - 10 * u, cy - 18 * u, 5 * u); ctx.fill();
    ctx.fillStyle = '#f5c95e'; ctx.font = 'bold ' + Math.round(26 * u) + 'px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', cx, cy - 7 * u);
    star4(ctx, cx + 44 * u, cy - 40 * u, 5 * u, '#ffe9a8'); }
  function artBurningBrand(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy - 22 * u, 62 * u, 'rgba(255,140,60,.55)');
    ctx.save(); ctx.translate(cx, cy + 8 * u); ctx.rotate(-0.12);
    ctx.fillStyle = '#6b4a26'; rr(ctx, -5 * u, -14 * u, 10 * u, 56 * u, 4 * u); ctx.fill();
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1.5 * u; ctx.stroke();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2.5 * u;
    ctx.beginPath(); ctx.moveTo(-5 * u, 2 * u); ctx.lineTo(5 * u, 2 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5 * u, 12 * u); ctx.lineTo(5 * u, 12 * u); ctx.stroke();
    ctx.restore();
    flame(ctx, cx - 2 * u, cy - 8 * u, 1.05 * u);
    ctx.fillStyle = '#ffb37a';
    circ(ctx, cx - 44 * u, cy + 30 * u, 3 * u); ctx.fill();
    circ(ctx, cx + 46 * u, cy + 18 * u, 2.5 * u); ctx.fill();
    star4(ctx, cx + 48 * u, cy - 40 * u, 5 * u, '#ffe9a8'); }
  function artLockbreaker(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 56 * u, 'rgba(245,201,94,.35)');
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 6 * u; /* belenggu patah */
    ctx.beginPath(); ctx.arc(cx, cy - 12 * u, 18 * u, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 18 * u, cy - 12 * u); ctx.lineTo(cx + 26 * u, cy - 24 * u); ctx.stroke();
    ctx.save(); ctx.translate(cx + 30 * u, cy - 30 * u); ctx.rotate(0.6);
    ctx.beginPath(); ctx.arc(0, 0, 7 * u, 0, 6.2832); ctx.stroke(); ctx.restore();
    var g = ctx.createLinearGradient(0, cy - 8 * u, 0, cy + 36 * u);
    g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#a8811f');
    ctx.fillStyle = g; ctx.strokeStyle = '#4a3408'; ctx.lineWidth = 2 * u;
    rr(ctx, cx - 28 * u, cy - 8 * u, 56 * u, 44 * u, 8 * u); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,10,.8)'; ctx.lineWidth = 2 * u; /* retak */
    ctx.beginPath(); ctx.moveTo(cx - 20 * u, cy - 8 * u); ctx.lineTo(cx - 10 * u, cy + 8 * u);
    ctx.lineTo(cx - 18 * u, cy + 20 * u); ctx.lineTo(cx - 6 * u, cy + 36 * u); ctx.stroke();
    ctx.fillStyle = '#241a06'; circ(ctx, cx + 10 * u, cy + 8 * u, 6 * u); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 10 * u, cy + 8 * u); ctx.lineTo(cx + 4 * u, cy + 22 * u);
    ctx.lineTo(cx + 16 * u, cy + 22 * u); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3 * u; /* kunci kecil */
    circ(ctx, cx + 40 * u, cy + 34 * u, 6 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 40 * u, cy + 40 * u); ctx.lineTo(cx + 40 * u, cy + 52 * u);
    ctx.moveTo(cx + 40 * u, cy + 46 * u); ctx.lineTo(cx + 46 * u, cy + 46 * u); ctx.stroke(); }
  function artSteadyHand(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 58 * u, 'rgba(255,200,140,.35)');
    ctx.fillStyle = '#0f5e54'; rr(ctx, cx - 24 * u, cy + 24 * u, 48 * u, 26 * u, 6 * u); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2 * u; ctx.stroke();
    var g = ctx.createLinearGradient(cx, cy - 40 * u, cx, cy + 30 * u);
    g.addColorStop(0, '#f0c08a'); g.addColorStop(1, '#c98a56');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(90,50,20,.7)'; ctx.lineWidth = 1.5 * u;
    var fw = [26, 32, 30, 22]; /* 4 jari, tinggi bervariasi */
    for (var i = 0; i < 4; i++) {
      rr(ctx, cx + (-19 + i * 10) * u, cy - 44 * u + (i === 0 || i === 3 ? 6 * u : 0),
        8 * u, fw[i] * u, 4 * u); ctx.fill(); ctx.stroke(); }
    rr(ctx, cx - 22 * u, cy - 16 * u, 44 * u, 44 * u, 12 * u); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(cx - 24 * u, cy + 2 * u); ctx.rotate(0.7);
    rr(ctx, -6 * u, -20 * u, 11 * u, 26 * u, 5 * u); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5 * u;
    ctx.beginPath(); ctx.moveTo(cx - 14 * u, cy + 12 * u);
    ctx.quadraticCurveTo(cx, cy + 20 * u, cx + 14 * u, cy + 12 * u); ctx.stroke(); }
  function artTwinEcho(ctx, cx, cy, r) { var u = r / 80;
    glow(ctx, cx, cy, 60 * u, 'rgba(190,200,255,.4)');
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 4 * u;
    circ(ctx, cx - 20 * u, cy - 6 * u, 28 * u);
    ctx.fillStyle = 'rgba(200,220,255,.16)'; ctx.fill(); ctx.stroke();
    circ(ctx, cx + 20 * u, cy - 6 * u, 28 * u);
    ctx.fillStyle = 'rgba(200,220,255,.16)'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    circ(ctx, cx - 28 * u, cy - 16 * u, 5 * u); ctx.fill();
    circ(ctx, cx + 12 * u, cy - 16 * u, 5 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(245,201,94,.65)'; ctx.lineWidth = 2 * u; /* riak gema */
    for (var i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(cx, cy + 34 * u, (16 + i * 11) * u, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    star4(ctx, cx, cy - 44 * u, 5 * u, '#fff6c9'); }

  /* ----- dispatch ----- */
  var ART = { 'ember-ink': artEmberInk, 'vowel-crown': artVowelCrown,
    'phoenix-quill': artPhoenixQuill, 'theme-tome': artThemeTome,
    'rare-lens': artRareLens, 'golden-anvil': artGoldenAnvil,
    'crystal-focus': artCrystalFocus, 'first-word-seal': artFirstWordSeal,
    'burning-brand': artBurningBrand, 'lockbreaker': artLockbreaker,
    'steady-hand': artSteadyHand, 'twin-echo': artTwinEcho };
  /* ----- warna glow per relic (Tahap 3.4, bahasa file user; trio = warna asli file) ----- */
  LF.RELIC_GLOW = { 'ember-ink': '#ff7a1a', 'vowel-crown': '#ffd24a', 'phoenix-quill': '#ff9a2e',
    'theme-tome': '#b07de8', 'rare-lens': '#7dd3e8', 'golden-anvil': '#f5c95e', 'crystal-focus': '#aee9f7',
    'first-word-seal': '#ff4d5e', 'burning-brand': '#ff8c42', 'lockbreaker': '#c9d1d9',
    'steady-hand': '#ffb37a', 'twin-echo': '#aab8ff' };
  LF.drawRelicArt = function (ctx, id, cx, cy, r) {
    if (!ctx) return;
    ctx.save();
    circ(ctx, cx, cy, r); ctx.clip();
    var g = ctx.createRadialGradient(cx, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#4a2f16'); g.addColorStop(0.6, '#241608'); g.addColorStop(1, '#120a04');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    var top = ctx.createRadialGradient(cx, cy - r * 0.7, 2, cx, cy - r * 0.7, r);
    top.addColorStop(0, 'rgba(255,200,110,.28)'); top.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = top; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    var fn = ART[id] || ART['ember-ink'];
    fn(ctx, cx, cy, r * 1.15); /* ilustrasi mengisi medali (clip tetap r) */
    ctx.restore();
    ctx.strokeStyle = 'rgba(232,182,76,.95)'; ctx.lineWidth = 3;
    circ(ctx, cx, cy, r - 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(107,83,34,.9)'; ctx.lineWidth = 1;
    circ(ctx, cx, cy, r - 7); ctx.stroke();
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
