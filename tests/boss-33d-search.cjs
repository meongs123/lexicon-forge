/* Cari momen boss v6 (background): seed 1..15000, driver late-shuffle k=1/k=2
 * (masuk ch5 combo 2/3), cek S0 + S1. Terima kata bersih len 6 (utama) atau
 * len 5 (fallback). Stop setelah 3 hit L6. */
'use strict';
const { createRequire } = require('module');
const req = createRequire('/home/hatch/workspace/makefun/build-a-word-game-people-want-to-1f4a2f01/lexicon-forge/game/src/1-dictionary.js');
const LF = req('/home/hatch/workspace/makefun/build-a-word-game-people-want-to-1f4a2f01/lexicon-forge/game/src/1-dictionary.js');
req('/home/hatch/workspace/makefun/build-a-word-game-people-want-to-1f4a2f01/lexicon-forge/game/src/2-relicsAndBosses.js');
req('/home/hatch/workspace/makefun/build-a-word-game-people-want-to-1f4a2f01/lexicon-forge/game/src/3-wordEngine.js');
req('/home/hatch/workspace/makefun/build-a-word-game-people-want-to-1f4a2f01/lexicon-forge/game/src/main.js');
const game = globalThis.__LEXICON_GAME__;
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
function scanMoment(st, minLen) {
  const counts = rackCounts(st.rack);
  let best = null;
  for (const e of ENTRIES) {
    if (e.len < minLen || !canForm(e, counts)) continue;
    const t2 = mapTiles(e.w, st.rack); if (!t2) continue;
    const d = expectedScore(e.w, t2, st);
    if (d.score < 300 || d.score >= st.bossHp || d.unlocked !== 0 || d.burning !== 0) continue;
    const cand = { word: e.w, dmg: d.score, tiles: t2.map((t) => t.letter + '/' + t.material) };
    if (!best || e.w === 'ALCHEMY' || (best.word !== 'ALCHEMY' && (e.len > best.word.length || (e.len === best.word.length && d.score > best.dmg)))) best = cand;
  }
  return best;
}
function snap(st, extra) {
  return { ...extra, score: st.score, combo: st.combo, bossHp: st.bossHp,
    owned: st.ownedRelics.map((r) => r.id),
    rack: st.rack.map((t) => t.letter + '/' + t.material + '/' + t.status) };
}
function drive(seed) {
  game.actions.startStandard(seed);
  let n = 0, sl = 0;
  while (n < 600) {
    const st = game.engine.state;
    if (st.chapterIndex === 4) return { ok: true, sl };
    if (st.phase === 'victory') return { ok: false };
    if (st.phase === 'relic-choice') { game.actions.chooseRelic(pickRelic(st).id); n++; continue; }
    const bw = bestWord(st);
    if (!bw) { game.actions.shuffle(); n++; continue; }
    if (st.chapterIndex === 3 && sl === 0) {
      const s1 = expectedScore(bw.word, bw.tiles, { ...st, combo: 1 }).score;
      const s2 = expectedScore(bw.word, bw.tiles, { ...st, combo: 2 }).score;
      if (st.chapterScore + s1 >= LF.CHAPTERS[3].targetScore || st.chapterScore + s1 + s2 >= LF.CHAPTERS[3].targetScore) {
        game.actions.shuffle(); sl = 1;
        const st2 = game.engine.state, bw2 = bestWord(st2);
        if (!bw2) { n++; continue; }
        for (const t of bw2.tiles) game.actions.selectTile(t.uid);
        game.actions.forgeWord(); n++; continue;
      }
    }
    for (const t of bw.tiles) game.actions.selectTile(t.uid);
    const r = game.actions.forgeWord(); n++;
    if (!r.ok) return { ok: false };
  }
  return { ok: false };
}
const from = Number(process.argv[2] || 1), to = Number(process.argv[3] || 15000);
let found6 = 0, found5 = 0;
for (let s = from; s <= to; s++) {
  const d = drive(s);
  if (!d.ok) continue;
  let st = game.engine.state;
  for (const br of ['S0', 'S1']) {
    if (br === 'S1') { game.actions.shuffle(); st = game.engine.state; }
    let m = scanMoment(st, 6);
    if (m) {
      found6++;
      console.log('FOUND-L6', JSON.stringify(snap(st, { seed: s, branch: br + (d.sl ? '-late' : ''), ...m })));
      if (found6 >= 3) { console.log('done found6=' + found6 + ' found5=' + found5); process.exit(0); }
      break;
    }
    m = scanMoment(st, 5);
    if (m && m.word.length === 5) {
      found5++;
      console.log('FOUND-L5', JSON.stringify(snap(st, { seed: s, branch: br + (d.sl ? '-late' : ''), ...m })));
      if (found5 >= 5) { /* terus cari L6, tapi catat */ }
    }
  }
  if (s % 2000 === 0) console.log('... seed ' + s + ' found6=' + found6 + ' found5=' + found5);
}
console.log('done found6=' + found6 + ' found5=' + found5);
