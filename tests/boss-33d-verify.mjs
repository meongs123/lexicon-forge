/* Verifikasi visual layar BOSS 3.3d (scratch): jalankan driver yang sama
 * seperti search6 di DALAM browser (aksi nyata via game.actions), sampai
 * Chapter 5, cocokkan state dengan rekaman Node, lalu tempa kata momen
 * dan screenshot saat beam + floater aktif. */
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/home/hatch/workspace/node_modules/playwright-core/package.json');
const { chromium } = require('playwright-core');

const SEED = Number(process.argv[2] || 7629);
const WORD = process.argv[3] || 'BISON';
const OUT = process.argv[4] || '/tmp/lf-boss';

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('requestfailed', (r) => errors.push('reqfail: ' + r.url()));
await page.goto('http://localhost:8080/?seed=' + SEED, { waitUntil: 'load' });
await page.waitForTimeout(800);

/* --- driver (salinan logika search6.cjs, berjalan di page) --- */
const driveRes = await page.evaluate((seed) => {
  const LF = window.LF, game = window.__LEXICON_GAME__;
  const MAT_PRI = { CRYSTAL: 3, GOLD: 2, EMBER: 1, WOOD: 0 };
  const ENTRIES = LF.WORDS.map((w) => {
    const c = new Uint8Array(26);
    for (const ch of w) c[ch.charCodeAt(0) - 65]++;
    return { w, c, len: w.length };
  });
  function rackCounts(rack) { const c = new Uint8Array(26); for (const t of rack) { if (t.status !== 'LOCKED') c[t.letter.charCodeAt(0) - 65]++; } return c; }
  function canForm(e, counts) { for (let i = 0; i < 26; i++) if (e.c[i] > counts[i]) return false; return true; }
  function mapTiles(word, rack) {
    const used = {}, tiles = [];
    for (const ch of word) {
      let best = null, bp = -1;
      for (const t of rack) { if (t.letter !== ch || t.status === 'LOCKED' || used[t.uid]) continue; const p = MAT_PRI[t.material] || 0; if (p > bp) { bp = p; best = t; } }
      if (!best) return null; used[best.uid] = true; tiles.push(best);
    }
    return tiles;
  }
  function expectedScore(word, tiles, st, extra) {
    let base = 0, burning = 0;
    for (const t of tiles) { base += LF.letterValue(t.letter) * LF.MATERIALS[t.material].mult; if (t.status === 'BURNING') burning++; }
    const usedIdx = {};
    st.rack.forEach((t, j) => { if (tiles.find((x) => x.uid === t.uid)) usedIdx[j] = true; });
    let unlocked = 0;
    st.rack.forEach((t, m) => { if (t.status === 'LOCKED' && (usedIdx[m - 1] || usedIdx[m + 1])) unlocked++; });
    const theme = LF.themeOf ? LF.themeOf(word) : null;
    const ctx = { word, tiles, baseScore: base, theme, combo: st.combo, chapter: st.chapterIndex + 1, wordsThisChapter: st.wordsThisChapter, unlockedCount: unlocked };
    let flat = 25 * burning, mult = 1;
    const relics = st.ownedRelics.concat(extra || []);
    for (const r of relics) { const res = r.applyScore(ctx) || {}; flat += res.flatBonus || 0; mult *= (res.mult || 1); }
    return { score: Math.round((base + flat) * (theme ? 1.5 : 1) * st.combo * mult), unlocked, burning };
  }
  function bestWord(st) {
    const counts = rackCounts(st.rack);
    let best = null;
    for (const e of ENTRIES) {
      if (e.len < 3 || e.len > 8 || !canForm(e, counts)) continue;
      const tiles = mapTiles(e.w, st.rack); if (!tiles) continue;
      const { score } = expectedScore(e.w, tiles, st);
      if (!best || score > best.score) best = { word: e.w, score, tiles };
    }
    return best;
  }
  function pickRelic(st) {
    const offer = game.relicOffer;
    let pick = null, ps = -Infinity;
    const bw = bestWord(st);
    for (const rel of offer) {
      if (rel.id === 'steady-hand') continue;
      const sc = bw ? expectedScore(bw.word, bw.tiles, st, [rel]).score : 0;
      if (sc > ps) { ps = sc; pick = rel; }
    }
    return pick || offer[0];
  }
  game.actions.startStandard(seed);
  let n = 0, sl = 0, log = [];
  while (n < 600) {
    const st = game.engine.state;
    if (st.chapterIndex === 4) break;
    if (st.phase === 'victory') return { ok: false, reason: 'victory-early' };
    if (st.phase === 'relic-choice') { const p = pickRelic(st); game.actions.chooseRelic(p.id); log.push('relic:' + p.id); n++; continue; }
    const bw = bestWord(st);
    if (!bw) { game.actions.shuffle(); log.push('shuffle'); n++; continue; }
    if (st.chapterIndex === 3 && sl === 0) {
      const s1 = expectedScore(bw.word, bw.tiles, { ...st, combo: 1 }).score;
      const s2 = expectedScore(bw.word, bw.tiles, { ...st, combo: 2 }).score;
      if (st.chapterScore + s1 >= LF.CHAPTERS[3].targetScore || st.chapterScore + s1 + s2 >= LF.CHAPTERS[3].targetScore) {
        game.actions.shuffle(); sl = 1; log.push('shuffle-late');
        const st2 = game.engine.state, bw2 = bestWord(st2);
        if (!bw2) { n++; continue; }
        for (const t of bw2.tiles) game.actions.selectTile(t.uid);
        game.actions.forgeWord(); log.push('word:' + bw2.word); n++; continue;
      }
    }
    for (const t of bw.tiles) game.actions.selectTile(t.uid);
    const r = game.actions.forgeWord(); log.push('word:' + bw.word + '/' + (r.score || 0)); n++;
    if (!r.ok) return { ok: false, reason: 'forge-fail' };
  }
  const st = game.engine.state;
  return { ok: true, steps: n, lateShuffle: sl, log,
    state: { score: st.score, combo: st.combo, bossHp: st.bossHp, chapter: st.chapterIndex,
      owned: st.ownedRelics.map((r) => r.id),
      rack: st.rack.map((t) => t.letter + '/' + t.material + '/' + t.status) } };
}, SEED);
console.log('DRIVE:', JSON.stringify(driveRes, null, 1));
if (!driveRes.ok) { console.log('ERRORS:', JSON.stringify(errors)); await browser.close(); process.exit(1); }

/* --- ukur layout boss sebelum forge --- */
const pre = await page.evaluate(() => {
  const q = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { y: Math.round(r.top), h: Math.round(r.height), bottom: Math.round(r.bottom) }; };
  return { scrollH: document.documentElement.scrollHeight,
    hudCombo: document.getElementById('hud-combo')?.textContent,
    hudChapter: document.getElementById('hud-chapter')?.textContent,
    hudScore: document.getElementById('hud-score')?.textContent,
    bossTitle: document.querySelector('.boss-title')?.textContent,
    bossHpText: document.getElementById('boss-hp-text')?.textContent,
    bossFill: document.getElementById('boss-hp-fill')?.style.width,
    bossRelics: document.getElementById('boss-relics')?.textContent,
    bossArtBg: (document.getElementById('boss-art')?.style.backgroundImage || '').slice(0, 30),
    playBg: (document.getElementById('screen-play')?.style.backgroundImage || '').slice(0, 30),
    rackBg: (document.getElementById('rack')?.style.backgroundImage || ''),
    tiles: [...document.querySelectorAll('#rack .tile')].map((t) => t.dataset.letter + '/' + t.dataset.material + '/' + t.dataset.status),
    hud: q('#hud'), wrap: q('#boss-hp-wrap'), art: q('#boss-art'), book: q('.book-stage'),
    rackBox: q('#rack'), actions: q('.actions') };
});
console.log('PRE:', JSON.stringify(pre, null, 1));
await page.screenshot({ path: OUT + '/boss-33d-work-before.png' });

/* --- tempa kata momen, screenshot SEGERA (beam 0.9s, floater 1.3s) --- */
const forgeRes = await page.evaluate((word) => {
  const LF = window.LF, game = window.__LEXICON_GAME__;
  const MAT_PRI = { CRYSTAL: 3, GOLD: 2, EMBER: 1, WOOD: 0 };
  const st = game.engine.state;
  const used = {}, tiles = [];
  for (const ch of word) {
    let best = null, bp = -1;
    for (const t of st.rack) {
      if (t.letter !== ch || t.status === 'LOCKED' || used[t.uid]) continue;
      const p = MAT_PRI[t.material] || 0;
      if (p > bp) { bp = p; best = t; }
    }
    if (!best) return { ok: false, reason: 'tile-missing:' + ch };
    used[best.uid] = true; tiles.push(best);
  }
  for (const t of tiles) game.actions.selectTile(t.uid);
  const r = game.actions.forgeWord();
  return { ok: r.ok, score: r.score, word, tiles: tiles.map((t) => t.letter + '/' + t.material),
    beamBg: (document.getElementById('spell-beam')?.style.backgroundImage || '').slice(0, 30),
    dmgText: document.getElementById('dmg-float')?.textContent,
    beamOn: document.getElementById('spell-beam')?.classList.contains('beam-on'),
    dmgShow: document.getElementById('dmg-float')?.classList.contains('show') };
}, WORD);
console.log('FORGE:', JSON.stringify(forgeRes));
await page.waitForTimeout(120); /* tangkap saat beam ~puncak (0.9s) + floater penuh */
await page.screenshot({ path: OUT + '/boss-33d-work-moment.jpg', type: 'jpeg', quality: 88 });
await page.screenshot({ path: OUT + '/boss-33d-work-moment.png' });

const post = await page.evaluate(() => {
  const st = window.__LEXICON_STATE__;
  return { scrollH: document.documentElement.scrollHeight, score: st.engine.score,
    combo: st.engine.combo, bossHp: st.engine.bossHp, phase: st.engine.phase,
    lastLog: st.engine.log.slice(-3),
    rack: st.engine.rack.map((t) => t.letter + '/' + t.material + '/' + t.status),
    bossHpText: document.getElementById('boss-hp-text')?.textContent,
    bossFill: document.getElementById('boss-hp-fill')?.style.width,
    hudCombo: document.getElementById('hud-combo')?.textContent };
});
console.log('POST:', JSON.stringify(post, null, 1));
console.log('ERRORS:', JSON.stringify(errors));
await browser.close();
