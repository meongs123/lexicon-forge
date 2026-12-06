/* LEXICON FORGE — Tahap 1 logic probe (independent PROBE/QC).
 * Loads the REAL dictionary + engine via require() and checks the 9
 * categories from the Tahap 1 brief. Read-only wrt game code: it never
 * writes game/src, never fixes anything, only reports.
 * Run:  node tests/logic-probe.js        (from lexicon-forge/)
 * Exit: 0 = all categories PASS, 1 = any category FAIL.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'game', 'src');
const LF = require(path.join(SRC, '1-dictionary.js'));
require(path.join(SRC, '2-relicsAndBosses.js'));
require(path.join(SRC, '3-wordEngine.js'));

const results = []; // {cat, name, pass, detail}
function check(cat, name, pass, detail) {
  results.push({ cat, name, pass: !!pass, detail: detail || '' });
  console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
}
function catSummary(cat) {
  const rs = results.filter(r => r.cat === cat);
  const fails = rs.filter(r => !r.pass);
  console.log(`=> KATEGORI ${cat}: ${fails.length === 0 ? 'PASS' : 'FAIL'} (${rs.length - fails.length}/${rs.length} sub-check hijau)`);
  return fails.length === 0;
}

/* ---------- fast word helpers (precomputed letter counts) ---------- */
const WORD_ENTRIES = LF.WORDS.map(w => {
  const c = new Uint8Array(26);
  for (const ch of w) c[ch.charCodeAt(0) - 65]++;
  return { w, c, len: w.length };
});
function rackCounts(rack) {
  const c = new Uint8Array(26);
  for (const t of rack) {
    if (t.status === 'LOCKED') continue;
    c[t.letter.charCodeAt(0) - 65]++;
  }
  return c;
}
function canFormEntry(e, counts) {
  for (let i = 0; i < 26; i++) if (e.c[i] > counts[i]) return false;
  return true;
}
/* # playable words, capped at 3 (spec needs >=3). */
function countPlayable(rack) {
  const counts = rackCounts(rack);
  let found = 0;
  for (const e of WORD_ENTRIES) {
    if (e.len < 3) continue;
    if (canFormEntry(e, counts)) { found++; if (found >= 3) return found; }
  }
  return found;
}
function findWord(rack, pred) {
  const counts = rackCounts(rack);
  for (const e of WORD_ENTRIES) {
    if (e.len < 3) continue;
    if (pred && !pred(e)) continue;
    if (canFormEntry(e, counts)) return e.w;
  }
  return null;
}
function selectWord(engine, word, forcedUid) {
  const rack = engine.state.rack;
  const used = new Set();
  const forced = forcedUid ? rack.find(t => t.uid === forcedUid) : null;
  let forcedUsed = false;
  for (const ch of word) {
    let tile = null;
    if (forced && !forcedUsed && forced.letter === ch && forced.status !== 'LOCKED') {
      tile = forced; forcedUsed = true;
    } else {
      tile = rack.find(t => t.letter === ch && t.status !== 'LOCKED' && !used.has(t.uid) && t.uid !== (forced && forcedUsed ? forced.uid : null) && !(forced && !forcedUsed && t.uid === forced.uid && forced.letter === ch));
      // simpler fallback: any unused usable tile with this letter
      if (!tile) tile = rack.find(t => t.letter === ch && t.status !== 'LOCKED' && !used.has(t.uid));
    }
    if (!tile) return { ok: false, reason: 'no-tile-for-' + ch };
    used.add(tile.uid);
    const r = engine.selectTile(tile.uid);
    if (!r.ok) return { ok: false, reason: 'select-failed-' + tile.uid + ':' + r.reason };
  }
  return { ok: true };
}
function setRack(engine, letters, materials, statuses) {
  engine.state.rack = letters.map((L, i) => ({
    uid: 'probe-' + i, letter: L,
    material: (materials && materials[i]) || 'WOOD',
    status: (statuses && statuses[i]) || 'NORMAL',
    burnTurnsLeft: (statuses && statuses[i] === 'BURNING') ? 2 : 0
  }));
  engine.state.selectedUids = [];
  return engine.state.rack;
}
/* Submit the selected word, computing the expected score independently
 * from the brief's formula (unlockedCount=0 unless caller says otherwise). */
function submitAndCheckScore(engine, opts) {
  opts = opts || {};
  const tiles = engine.state.selectedUids.map(uid => {
    const t = engine.state.rack.find(x => x.uid === uid);
    return { letter: t.letter, material: t.material, status: t.status };
  });
  const word = tiles.map(t => t.letter).join('');
  const comboBefore = engine.state.combo;
  const scoreBefore = engine.state.score;
  const theme = LF.themeOf(word);
  let base = 0, burningUsed = 0;
  for (const t of tiles) {
    base += LF.letterValue(t.letter) * LF.MATERIALS[t.material].mult;
    if (t.status === 'BURNING') burningUsed++;
  }
  const ctx = { word, tiles, baseScore: base, theme, combo: comboBefore,
    chapter: engine.state.chapterIndex + 1,
    wordsThisChapter: engine.state.wordsThisChapter, unlockedCount: opts.unlockedCount || 0 };
  let flat = 25 * burningUsed, relicMult = 1;
  for (const r of engine.state.ownedRelics) {
    const res = r.applyScore(ctx) || {};
    flat += res.flatBonus || 0; relicMult *= (res.mult || 1);
  }
  const themeMult = theme ? LF.THEME_BONUS : 1;
  const expected = Math.round((base + flat) * themeMult * comboBefore * relicMult);
  const res = engine.submitWord();
  return { res, word, tiles, base, flat, theme, themeMult, comboBefore, relicMult, expected,
    actual: res.score, delta: engine.state.score - scoreBefore, ok: res.ok && res.score === expected };
}

/* ================= KATEGORI 1 — VALIDASI KAMUS ================= */
console.log('\n== 1. VALIDASI KAMUS ==');
{
  const total = LF.WORDS.length;
  const uniq = new Set(LF.WORDS).size;
  check(1, 'jumlah kata unik 4000-5000', uniq >= 4000 && uniq <= 5000, `total=${total} unik=${uniq}`);
  check(1, '0 duplikat', total === uniq, `duplikat=${total - uniq}`);
  const badFmt = LF.WORDS.filter(w => !/^[A-Z]{3,8}$/.test(w));
  check(1, 'semua kata 3-8 huruf kapital', badFmt.length === 0, `pelanggar=${badFmt.length} contoh=${badFmt.slice(0, 5).join(',')}`);
  check(1, "isValidWord kata ada -> true", LF.isValidWord('FIRE') && LF.isValidWord('MAGIC') && LF.isValidWord('CAT'), `FIRE=${LF.isValidWord('FIRE')} MAGIC=${LF.isValidWord('MAGIC')}`);
  check(1, "isValidWord 'ZZZ'/'AB'/lowercase -> false",
    !LF.isValidWord('ZZZ') && !LF.isValidWord('AB') && !LF.isValidWord('cat') && !LF.isValidWord('') && !LF.isValidWord('ABCDEFGHI'),
    `ZZZ=${LF.isValidWord('ZZZ')} AB=${LF.isValidWord('AB')} cat=${LF.isValidWord('cat')}`);
  let themeMissing = [], themeTotal = 0;
  for (const [name, list] of Object.entries(LF.THEMES)) {
    themeTotal += list.length;
    for (const w of list) if (!LF.DICTIONARY.has(w)) themeMissing.push(name + ':' + w);
  }
  const themeSets = Object.values(LF.THEMES).map(l => new Set(l));
  const allTheme = new Set([].concat(...Object.values(LF.THEMES)));
  let inTwo = [];
  for (const w of allTheme) {
    let n = 0; for (const s of themeSets) if (s.has(w)) n++;
    if (n >= 2) inTwo.push(w);
  }
  check(1, 'tiap kata tema ada di DICTIONARY', themeMissing.length === 0, `tema total=${themeTotal} unik=${allTheme.size} hilang=${themeMissing.length} ${themeMissing.slice(0, 5).join(',')}`);
  check(1, '0 kata di 2 tema', inTwo.length === 0, `overlap=${inTwo.length} ${inTwo.slice(0, 5).join(',')}`);
  check(1, 'THEME_BONUS=1.5', LF.THEME_BONUS === 1.5, `THEME_BONUS=${LF.THEME_BONUS}`);
  check(1, 'themeOf contoh tiap tema + null non-tema',
    LF.themeOf('FLAME') === 'FIRE' && LF.themeOf('FOREST') === 'NATURE' &&
    LF.themeOf('MAGIC') === 'ARCANE' && LF.themeOf('IRON') === 'METAL' &&
    LF.themeOf('CAT') === null && LF.themeOf('COMPUTER') === null,
    `FLAME=${LF.themeOf('FLAME')} FOREST=${LF.themeOf('FOREST')} MAGIC=${LF.themeOf('MAGIC')} IRON=${LF.themeOf('IRON')} CAT=${LF.themeOf('CAT')} COMPUTER=${LF.themeOf('COMPUTER')}`);
  console.log(`  (info) kata per tema: ${Object.entries(LF.THEMES).map(([k, v]) => k + '=' + v.length).join(' ')}`);
}
const c1 = catSummary(1);

/* ================= KATEGORI 2 — HURUF KEMBAR (uid) ================= */
console.log('\n== 2. HURUF KEMBAR (uid) ==');
{
  const e = LF.createEngine(1);
  setRack(e, ['A', 'A', 'B', 'C', 'D', 'E', 'F', 'G']);
  const r1 = e.selectTile('probe-0');
  const r2 = e.selectTile('probe-1');
  check(2, '2 ubin huruf sama (uid beda) bisa dipilih berurutan', r1.ok && r2.ok && e.currentWord() === 'AA',
    `select1=${JSON.stringify(r1)} select2=${JSON.stringify(r2)} currentWord=${e.currentWord()}`);
  const r3 = e.selectTile('probe-0');
  check(2, 'select uid yang sama 2x ditolak', !r3.ok && r3.reason === 'already-selected', `select-ulang=${JSON.stringify(r3)} currentWord=${e.currentWord()}`);
  check(2, 'select via uid, bukan huruf (uid tak dikenal ditolak)',
    !e.selectTile('probe-99').ok && e.selectTile('probe-99').reason === 'not-found',
    `select probe-99=${JSON.stringify(e.selectTile('probe-99'))}`);
}
const c2 = catSummary(2);

/* ================= KATEGORI 3 — ANTI-SOFT-LOCK ================= */
console.log('\n== 3. ANTI-SOFT-LOCK ==');
{
  let minPlay = 99, fails = [];
  for (let seed = 1; seed <= 200; seed++) {
    const e = LF.createEngine(seed);
    const n = countPlayable(e.state.rack);
    if (n < minPlay) minPlay = n;
    if (n < 3) fails.push(seed);
  }
  check(3, 'dealRack >=3 kata valid untuk 200 seed', fails.length === 0, `seed gagal=${fails.length} [${fails.slice(0, 10)}] minPlayable(capped 3)=${minPlay}`);
  let shFails = 0, shMin = 99;
  const es = LF.createEngine(42);
  for (let i = 0; i < 50; i++) {
    es.shuffleRack();
    const n = countPlayable(es.state.rack);
    if (n < shMin) shMin = n;
    if (n < 3) shFails++;
    if (es.state.rack.length !== 8) shFails++;
  }
  check(3, 'shuffleRack menjaga >=3 kata valid (50 shuffle)', shFails === 0, `shuffle gagal=${shFails} minPlayable=${shMin} rackLen=8`);
  const eb = LF.createEngine(7);
  const bad = setRack(eb, ['Q', 'Z', 'X', 'J', 'K', 'W', 'V', 'Z']);
  const beforeBad = countPlayable(bad);
  eb.ensurePlayableRack(eb.state.rack);
  const afterBad = countPlayable(eb.state.rack);
  check(3, 'ensurePlayableRack memperbaiki rak jelek QZXJKWVZ', beforeBad < 3 && afterBad >= 3,
    `playable sebelum=${beforeBad} sesudah=${afterBad} rak=${eb.state.rack.map(t => t.letter).join('')}`);
}
const c3 = catSummary(3);

/* ================= KATEGORI 4 — SKOR + RELIC + COMBO ================= */
console.log('\n== 4. SKOR MATERIAL + RELIC + COMBO ==');
{
  check(4, 'letterValue J/Q/X/Z=20, vokal=5, default=10',
    LF.letterValue('J') === 20 && LF.letterValue('Q') === 20 && LF.letterValue('X') === 20 && LF.letterValue('Z') === 20 &&
    LF.letterValue('A') === 5 && LF.letterValue('E') === 5 && LF.letterValue('U') === 5 &&
    LF.letterValue('B') === 10 && LF.letterValue('T') === 10,
    `J=${LF.letterValue('J')} A=${LF.letterValue('A')} B=${LF.letterValue('B')}`);
  check(4, 'material WOODx1 GOLDx2 EMBERx1 CRYSTALx3',
    LF.MATERIALS.WOOD.mult === 1 && LF.MATERIALS.GOLD.mult === 2 && LF.MATERIALS.EMBER.mult === 1 && LF.MATERIALS.CRYSTAL.mult === 3,
    JSON.stringify(LF.MATERIALS));
  const relic = id => LF.RELICS.find(r => r.id === id);
  check(4, 'Ember Ink +25 per EMBER',
    relic('ember-ink').applyScore({ word: 'EMBER', tiles: [{ material: 'EMBER' }, { material: 'WOOD' }, { material: 'EMBER' }] }).flatBonus === 50,
    `2 EMBER -> flat=${relic('ember-ink').applyScore({ word: 'EMBER', tiles: [{ material: 'EMBER' }, { material: 'WOOD' }, { material: 'EMBER' }] }).flatBonus}`);
  check(4, 'Vowel Crown x1.5 bila >=3 vokal, x1 bila <3',
    relic('vowel-crown').applyScore({ word: 'AUDIO' }).mult === 1.5 && relic('vowel-crown').applyScore({ word: 'CAT' }).mult === 1,
    `AUDIO(4 vokal) mult=${relic('vowel-crown').applyScore({ word: 'AUDIO' }).mult} CAT mult=${relic('vowel-crown').applyScore({ word: 'CAT' }).mult}`);
  check(4, 'Phoenix Quill +60 kata >=6 huruf, 0 bila <6',
    relic('phoenix-quill').applyScore({ word: 'FOREST' }).flatBonus === 60 && relic('phoenix-quill').applyScore({ word: 'CAT' }).flatBonus === 0,
    `FOREST(6) flat=${relic('phoenix-quill').applyScore({ word: 'FOREST' }).flatBonus} CAT flat=${relic('phoenix-quill').applyScore({ word: 'CAT' }).flatBonus}`);
  check(4, 'tepat 12 relic', LF.RELICS.length === 12, `RELICS=${LF.RELICS.length}`);
  // Kasus manual 0: CAT semua WOOD, combo 1, tanpa relic/tema -> base 10+5+10=25
  let e0 = LF.createEngine(11);
  setRack(e0, ['C', 'A', 'T', 'E', 'S', 'R', 'N', 'I']);
  selectWord(e0, 'CAT');
  const s0 = submitAndCheckScore(e0);
  check(4, 'kasus manual CAT WOOD: base 25 -> skor 25', s0.ok && s0.actual === 25 && s0.base === 25,
    `base=${s0.base} flat=${s0.flat} theme=${s0.theme} combo=${s0.comboBefore} expected=${s0.expected} actual=${s0.actual}`);
  // Kasus A: FLAME (tema FIRE) + M GOLD -> base 50, theme x1.5 -> 75
  let eA = LF.createEngine(12);
  setRack(eA, ['F', 'L', 'A', 'M', 'E', 'T', 'S', 'R'], ['WOOD', 'WOOD', 'WOOD', 'GOLD', 'WOOD', 'WOOD', 'WOOD', 'WOOD']);
  selectWord(eA, 'FLAME');
  const sA = submitAndCheckScore(eA);
  check(4, 'kasus A FLAME tema+GOLD: round((50+0)x1.5x1)=75', sA.ok && sA.actual === 75,
    `base=${sA.base} theme=${sA.theme} expected=${sA.expected} actual=${sA.actual}`);
  // Kasus B: EMBER + Ember Ink (2 EMBER) -> base 40, flat 50, tema x1.5 -> 135
  let eB = LF.createEngine(13);
  eB.state.ownedRelics.push(relic('ember-ink'));
  setRack(eB, ['E', 'M', 'B', 'E', 'R', 'T', 'S', 'N'], ['EMBER', 'WOOD', 'WOOD', 'EMBER', 'WOOD', 'WOOD', 'WOOD', 'WOOD']);
  selectWord(eB, 'EMBER');
  const sB = submitAndCheckScore(eB);
  check(4, 'kasus B EMBER + Ember Ink: round((40+50)x1.5x1)=135', sB.ok && sB.actual === 135,
    `base=${sB.base} flat=${sB.flat} theme=${sB.theme} expected=${sB.expected} actual=${sB.actual}`);
  // Kasus C: OCEANS (6 huruf, 3 vokal) + Vowel Crown + Phoenix Quill -> base 45, flat 60, mult 1.5 -> 158
  let eC = LF.createEngine(14);
  eC.state.ownedRelics.push(relic('vowel-crown'), relic('phoenix-quill'));
  setRack(eC, ['O', 'C', 'E', 'A', 'N', 'S', 'T', 'R']);
  selectWord(eC, 'OCEANS');
  const sC = submitAndCheckScore(eC);
  check(4, 'kasus C OCEANS + Crown+Quill: round((45+60)x1x1x1.5)=158', sC.ok && sC.actual === 158,
    `base=${sC.base} flat=${sC.flat} theme=${sC.theme} relicMult=${sC.relicMult} expected=${sC.expected} actual=${sC.actual}`);
  // Combo: naik 1->6 lalu mentok 6, tiap submit cocok rumus
  let eD = LF.createEngine(15);
  const comboUsedSeq = []; let comboOk = true; const comboDetails = [];
  for (let turn = 0; turn < 7; turn++) {
    const w = findWord(eD.state.rack);
    if (!w) { comboOk = false; comboDetails.push('turn' + turn + ':no-word'); break; }
    const sel = selectWord(eD, w);
    if (!sel.ok) { comboOk = false; comboDetails.push('turn' + turn + ':select-fail'); break; }
    const before = eD.state.combo;
    const sc = submitAndCheckScore(eD);
    comboUsedSeq.push(before);
    if (!sc.ok) { comboOk = false; comboDetails.push(`turn${turn} ${w}: expected=${sc.expected} actual=${sc.actual}`); }
    comboDetails.push(`${w}@x${before}=${sc.actual}`);
    if (sc.res.phase === 'relic-choice') { const o = eD.getRelicOffer(); eD.chooseRelic(o[0].id); comboDetails.push('(chapter-clear, relic ' + o[0].id + ')'); }
  }
  check(4, 'combo x1->x6 naik per kata valid dan mentok di 6',
    comboOk && JSON.stringify(comboUsedSeq) === JSON.stringify([1, 2, 3, 4, 5, 6, 6]),
    `comboUsed=${JSON.stringify(comboUsedSeq)} akhir combo=${eD.state.combo} | ${comboDetails.join(' ')}`);
}
const c4 = catSummary(4);

/* ================= KATEGORI 5 — LOCKED / BURNING ================= */
console.log('\n== 5. LOCKED / BURNING (Chapter 5) ==');
{
  // 5a: deal Ch5 -> 1 LOCKED + 1 BURNING
  let lockedOk = false, burnOk = false, ch5seed = null, e5 = null;
  for (let seed = 1; seed <= 20; seed++) {
    const e = LF.createEngine(seed);
    e.state.chapterIndex = 4; e.dealRack();
    const L = e.state.rack.filter(t => t.status === 'LOCKED').length;
    const B = e.state.rack.filter(t => t.status === 'BURNING').length;
    if (L === 1 && B === 1 && e.state.rack.length === 8) { lockedOk = true; burnOk = true; ch5seed = seed; e5 = e; break; }
  }
  check(5, 'Ch5 dealRack: 1 LOCKED + 1 BURNING, 8 slot', lockedOk && burnOk, `seed=${ch5seed} LOCKED=${e5 ? e5.state.rack.filter(t => t.status === 'LOCKED').length : '?'} BURNING=${e5 ? e5.state.rack.filter(t => t.status === 'BURNING').length : '?'} rack=${e5 ? e5.state.rack.map(t => t.letter + ':' + t.status).join(' ') : '-'}`);
  // 5b: select LOCKED ditolak
  const lockedTile = e5.state.rack.find(t => t.status === 'LOCKED');
  const rL = e5.selectTile(lockedTile.uid);
  check(5, 'select LOCKED ditolak', !rL.ok && rL.reason === 'locked', `select ${lockedTile.uid}(${lockedTile.letter})=${JSON.stringify(rL)}`);
  // 5c: LOCKED terbuka bila ubin kiri/kanan dipakai
  let unlockOk = false, unlockDetail = '';
  for (let seed = 100; seed <= 160 && !unlockOk; seed++) {
    const e = LF.createEngine(seed);
    e.state.chapterIndex = 4; e.dealRack();
    const li = e.state.rack.findIndex(t => t.status === 'LOCKED');
    if (li < 0) continue;
    const lockedUid = e.state.rack[li].uid;
    const neighIdx = [li - 1, li + 1].filter(i => i >= 0 && i < 8);
    for (const ni of neighIdx) {
      const nt = e.state.rack[ni];
      const w = findWord(e.state.rack, en => {
        // kata harus memakai huruf ubin tetangga (count huruf itu >=1) — canForm menjamin dari usable; pastikan huruf tetangga termasuk
        return en.c[nt.letter.charCodeAt(0) - 65] >= 1;
      });
      if (!w) continue;
      // pastikan kata benar-benar bisa dipilih dengan ubin tetangga sebagai salah satu hurufnya
      const sel = selectWord(e, w, nt.uid);
      if (!sel.ok) { e.clearSelection(); continue; }
      // verifikasi ubin tetangga memang terpilih
      if (!e.state.selectedUids.includes(nt.uid)) { e.clearSelection(); continue; }
      const res = e.submitWord();
      if (!res.ok) { e.clearSelection(); continue; }
      const after = e.state.rack.find(t => t.uid === lockedUid);
      if (after && after.status === 'NORMAL') {
        unlockOk = true; unlockDetail = `seed=${seed} kata=${w} lockedIdx=${li} tetangga=${nt.letter}@${ni} status sesudah=${after.status}`;
      } else {
        unlockDetail = `seed=${seed} kata=${w} locked sesudah=${after ? after.status : 'HILANG dari rak'}`;
      }
      break;
    }
  }
  check(5, 'LOCKED terbuka otomatis bila ubin kiri/kanan dipakai', unlockOk, unlockDetail);
  // 5d: BURNING dipakai -> +25
  let burnUseOk = false, burnUseDetail = '';
  for (let seed = 300; seed <= 360 && !burnUseOk; seed++) {
    const e = LF.createEngine(seed);
    e.state.chapterIndex = 4; e.dealRack();
    const bt = e.state.rack.find(t => t.status === 'BURNING');
    if (!bt) continue;
    const w = findWord(e.state.rack, en => en.c[bt.letter.charCodeAt(0) - 65] >= 1);
    if (!w) continue;
    const sel = selectWord(e, w, bt.uid);
    if (!sel.ok) { e.clearSelection(); continue; }
    if (!e.state.selectedUids.includes(bt.uid)) { e.clearSelection(); continue; }
    const sc = submitAndCheckScore(e);
    burnUseOk = sc.ok && sc.flat >= 25;
    burnUseDetail = `seed=${seed} kata=${sc.word} burning=${bt.letter} base=${sc.base} flat=${sc.flat}(incl +25 BURNING) theme=${sc.theme} combo=${sc.comboBefore} expected=${sc.expected} actual=${sc.actual}`;
    if (!sc.ok) burnUseOk = false;
  }
  check(5, 'BURNING yang dipakai memberi +25', burnUseOk, burnUseDetail);
  // 5e: BURNING tak dipakai -> setelah 2 giliran jadi huruf+material baru, status NORMAL, slot tetap 8 & playable
  let burnExpOk = false, burnExpDetail = '';
  for (let seed = 400; seed <= 470 && !burnExpOk; seed++) {
    const e = LF.createEngine(seed);
    e.state.chapterIndex = 4; e.dealRack();
    const bt0 = e.state.rack.find(t => t.status === 'BURNING');
    if (!bt0) continue;
    const buid = bt0.uid;
    let good = true, log = [`seed=${seed} burning=${bt0.letter} burnTurnsLeft=${bt0.burnTurnsLeft}`];
    for (let turn = 1; turn <= 2; turn++) {
      const bt = e.state.rack.find(t => t.uid === buid);
      if (!bt) { good = false; log.push(`turn${turn}: burning tile HILANG`); break; }
      const avoidLetter = bt.letter;
      const w = findWord(e.state.rack, en => en.c[avoidLetter.charCodeAt(0) - 65] === 0);
      if (!w) { good = false; log.push(`turn${turn}: tidak ada kata tanpa huruf ${avoidLetter}`); break; }
      const sel = selectWord(e, w);
      if (!sel.ok) { good = false; log.push(`turn${turn}: select gagal ${w}`); break; }
      const res = e.submitWord();
      if (!res.ok || e.state.phase !== 'play') { good = false; log.push(`turn${turn}: submit gagal/phase=${e.state.phase}`); break; }
      const btAfter = e.state.rack.find(t => t.uid === buid);
      if (!btAfter) { good = false; log.push(`turn${turn}: burning tile HILANG sesudah submit`); break; }
      log.push(`turn${turn}: kata=${w} burning status=${btAfter.status} turnsLeft=${btAfter.burnTurnsLeft} huruf=${btAfter.letter}`);
    }
    if (!good) continue;
    const fin = e.state.rack.find(t => t.uid === buid);
    const playable = countPlayable(e.state.rack);
    if (fin && fin.status === 'NORMAL' && e.state.rack.length === 8 && playable >= 3) {
      burnExpOk = true; burnExpDetail = log.join(' | ') + ` | akhir status=${fin.status} huruf=${fin.letter} slot=${e.state.rack.length} playable=${playable}`;
    } else {
      burnExpDetail = log.join(' | ') + ` | akhir status=${fin ? fin.status : '?'} slot=${e.state.rack.length} playable=${playable}`;
    }
  }
  check(5, 'BURNING tak dipakai 2 giliran -> NORMAL + huruf baru, slot tetap 8 & playable', burnExpOk, burnExpDetail);
}
const c5 = catSummary(5);

/* ================= KATEGORI 6 — PROGRESI Ch1 -> VICTORY Ch5 ================= */
console.log('\n== 6. PROGRESI Ch1 -> VICTORY Ch5 ==');
{
  check(6, 'target chapter Ch1=1000 Ch2=1800 Ch3=2800 Ch4=4000, boss HP 450',
    LF.CHAPTERS[0].targetScore === 1000 && LF.CHAPTERS[1].targetScore === 1800 &&
    LF.CHAPTERS[2].targetScore === 2800 && LF.CHAPTERS[3].targetScore === 4000 &&
    LF.BOSS.hp === 450 && LF.CHAPTERS[4].boss.hp === 450,
    `targets=${LF.CHAPTERS.slice(0, 4).map(c => c.targetScore).join('/')} boss=${LF.BOSS.hp}`);
  const fresh = LF.createEngine(777);
  const rej = fresh.chooseRelic('ember-ink');
  check(6, 'chooseRelic di luar relic-choice ditolak', !rej.ok && rej.reason === 'not-relic-choice', `phase=play chooseRelic=${JSON.stringify(rej)}`);
  const e = LF.createEngine(12345);
  const wordsPerChapter = [0, 0, 0, 0, 0];
  let totalWords = 0, okPlay = true, playDetail = '', guard = 0;
  while (e.state.phase !== 'victory' && guard < 300) {
    guard++;
    if (e.state.phase === 'relic-choice') {
      const chCleared = e.state.chapterIndex; // 0-based chapter yang baru selesai
      const offer = e.getRelicOffer();
      if (!offer.length) { okPlay = false; playDetail = 'relic-choice tanpa tawaran'; break; }
      const beforeOwned = e.state.ownedRelics.length;
      const cr = e.chooseRelic(offer[0].id);
      if (!cr.ok) { okPlay = false; playDetail = `chooseRelic gagal ${JSON.stringify(cr)}`; break; }
      if (e.state.ownedRelics.length !== beforeOwned + 1 || !e.state.ownedRelics.some(r => r.id === offer[0].id)) {
        okPlay = false; playDetail = 'relic tidak masuk ownedRelics'; break;
      }
      if (e.state.phase !== 'play') { okPlay = false; playDetail = 'phase bukan play sesudah chooseRelic'; break; }
      playDetail += ` Ch${chCleared + 1} selesai ${wordsPerChapter[chCleared]} kata -> relic ${offer[0].id};`;
      continue;
    }
    if (e.state.phase !== 'play') { okPlay = false; playDetail = `phase tak terduga ${e.state.phase}`; break; }
    const w = findWord(e.state.rack);
    if (!w) { okPlay = false; playDetail = 'tidak ada kata valid di rak saat main'; break; }
    const sel = selectWord(e, w);
    if (!sel.ok) { okPlay = false; playDetail = `select gagal ${w}`; break; }
    const chBefore = e.state.chapterIndex;
    const res = e.submitWord();
    if (!res.ok) { okPlay = false; playDetail = `submit gagal ${w}`; break; }
    wordsPerChapter[chBefore]++; totalWords++;
  }
  const balanceFlag = wordsPerChapter.slice(0, 4).some(n => n > 25);
  check(6, 'main seed tetap Ch1->Ch5 sampai phase=victory', okPlay && e.state.phase === 'victory',
    `phase=${e.state.phase} bossHp=${e.state.bossHp} totalKata=${totalWords} kata/chapter=${JSON.stringify(wordsPerChapter)} skor=${e.state.score} guard=${guard}${playDetail}`);
  // KESEIMBANGAN (bukan fail logika — hanya FLAG + angka, sesuai brief):
  console.log(`  [INFO] keseimbangan: kata/chapter=${JSON.stringify(wordsPerChapter)}${balanceFlag ? ' — FLAG KESEIMBANGAN: ada chapter >25 kata' : ' — realistis (<=25 kata/chapter)'}`);
}
const c6 = catSummary(6);

/* ================= KATEGORI 7 — DETERMINISME 2x IDENTIK ================= */
console.log('\n== 7. DETERMINISME 2x IDENTIK ==');
{
  function scripted(seed) {
    const e = LF.createEngine(seed);
    for (let round = 0; round < 2; round++) {
      const w = findWord(e.state.rack);
      if (!w) return null;
      const sel = selectWord(e, w);
      if (!sel.ok) return null;
      const res = e.submitWord();
      if (!res.ok) return null;
      if (e.state.phase === 'relic-choice') { const o = e.getRelicOffer(); e.chooseRelic(o[0].id); }
      e.shuffleRack();
    }
    return e.serialize();
  }
  let detOk = true, detDetail = [];
  for (const seed of [1, 2, 3, 42, 12345]) {
    const a = scripted(seed), b = scripted(seed);
    const c = scripted(seed + 1000);
    const same = a !== null && a === b;
    const diff = a !== null && c !== null && a !== c;
    if (!same || !diff) detOk = false;
    detDetail.push(`seed=${seed} identik=${same} beda-dari-seed-${seed + 1000}=${diff} len=${a ? a.length : 0}`);
  }
  check(7, 'seed sama + aksi sama -> serialize IDENTIK byte-per-byte (5 seed)', detOk, detDetail.join(' | '));
  const sA = scripted(7), sB = scripted(8);
  check(7, 'seed berbeda -> serialize BERBEDA', sA !== null && sB !== null && sA !== sB, `len seed7=${sA ? sA.length : 0} seed8=${sB ? sB.length : 0} sama=${sA === sB}`);
}
const c7 = catSummary(7);

/* ================= KATEGORI 8 — ANTI-REGRESI CACAT R2 ================= */
console.log('\n== 8. ANTI-REGRESI CACAT R2 ==');
{
  function snap(e) {
    return { score: e.state.score, chapterScore: e.state.chapterScore, combo: e.state.combo,
      rack: JSON.stringify(e.state.rack), phase: e.state.phase, words: e.state.wordsThisChapter };
  }
  // 8a: kata INVALID = no-op total
  const eI = LF.createEngine(5);
  setRack(eI, ['Z', 'Z', 'Z', 'A', 'E', 'T', 'S', 'R']);
  eI.selectTile('probe-0'); eI.selectTile('probe-1'); eI.selectTile('probe-2');
  const beforeI = snap(eI);
  const resI = eI.submitWord();
  const afterI = snap(eI);
  check(8, 'submit kata INVALID (ZZZ) = no-op total', !resI.ok && resI.reason === 'invalid' &&
    afterI.score === beforeI.score && afterI.combo === beforeI.combo && afterI.rack === beforeI.rack &&
    afterI.chapterScore === beforeI.chapterScore && afterI.phase === beforeI.phase,
    `submit=${JSON.stringify(resI)} skor ${beforeI.score}->${afterI.score} combo ${beforeI.combo}->${afterI.combo} rak sama=${afterI.rack === beforeI.rack}`);
  eI.clearSelection();
  // 8b: kata TERLALU PENDEK = no-op total
  eI.selectTile('probe-3'); eI.selectTile('probe-5'); // A + T = 'AT'
  const beforeS = snap(eI);
  const resS = eI.submitWord();
  const afterS = snap(eI);
  check(8, 'submit kata TERLALU PENDEK (AT, 2 huruf) = no-op total', !resS.ok && resS.reason === 'too-short' &&
    afterS.score === beforeS.score && afterS.combo === beforeS.combo && afterS.rack === beforeS.rack,
    `submit=${JSON.stringify(resS)} kata=${eI.currentWord()} skor ${beforeS.score}->${afterS.score} combo ${beforeS.combo}->${afterS.combo}`);
  eI.clearSelection();
  // 8b2: invalid kedua (QXZ) pada rak lain — pastikan bukan kebetulan ZZZ
  const eI2 = LF.createEngine(6);
  setRack(eI2, ['Q', 'X', 'Z', 'A', 'E', 'T', 'S', 'R']);
  eI2.selectTile('probe-0'); eI2.selectTile('probe-1'); eI2.selectTile('probe-2');
  const b2 = snap(eI2); const r2 = eI2.submitWord(); const a2 = snap(eI2);
  check(8, 'submit kata INVALID kedua (QXZ) = no-op total', !r2.ok && a2.score === b2.score && a2.combo === b2.combo && a2.rack === b2.rack,
    `submit=${JSON.stringify(r2)} skor ${b2.score}->${a2.score} combo ${b2.combo}->${a2.combo}`);
  // 8c: 5 kata valid acak non-tema selalu skor penuh (tanpa penalti non-target)
  const rng = LF.mulberry32(99);
  const picked = [];
  while (picked.length < 5) {
    const w = LF.WORDS[Math.floor(rng() * LF.WORDS.length)];
    if (LF.themeOf(w) === null && !picked.includes(w)) picked.push(w);
  }
  let nonTargetOk = true; const ntDetail = [];
  for (const w of picked) {
    const e = LF.createEngine(500 + picked.indexOf(w));
    const fillers = ['B', 'C', 'D', 'F', 'G', 'H', 'K', 'L'].filter(L => !w.includes(L));
    const letters = w.split('').concat(fillers.slice(0, 8 - w.length));
    setRack(e, letters);
    const sel = selectWord(e, w);
    if (!sel.ok) { nonTargetOk = false; ntDetail.push(`${w}: select gagal`); continue; }
    const sc = submitAndCheckScore(e);
    const baseManual = w.split('').reduce((s, ch) => s + LF.letterValue(ch) * 1, 0);
    const full = sc.ok && sc.actual === baseManual && sc.actual === sc.expected;
    if (!full) nonTargetOk = false;
    ntDetail.push(`${w}(non-tema, base=${baseManual}) skor=${sc.actual} expected=${sc.expected} ${full ? 'PENUH' : 'DIPOTONG?'}`);
  }
  check(8, '5 kata valid acak non-tema selalu skor penuh (tanpa penalti non-target)', nonTargetOk, ntDetail.join(' | '));
}
const c8 = catSummary(8);

/* ================= KATEGORI 9 — KONTRAK FILE ================= */
console.log('\n== 9. KONTRAK FILE ==');
{
  const files = ['1-dictionary.js', '2-relicsAndBosses.js', '3-wordEngine.js'];
  let linesOk = true; const lineDetail = [];
  for (const f of files) {
    const n = fs.readFileSync(path.join(SRC, f), 'utf8').split('\n').length - 1;
    // wc -l menghitung newline; samakan: hitung '\n'
    const wc = (fs.readFileSync(path.join(SRC, f), 'utf8').match(/\n/g) || []).length;
    lineDetail.push(`${f}=${wc}`);
    if (wc >= 350) linesOk = false;
  }
  check(9, 'wc -l tiap file src <350 baris', linesOk, lineDetail.join(' '));
  function stripComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => {
      const i = l.indexOf('//'); return i >= 0 ? l.slice(0, i) : l;
    }).join('\n');
  }
  let randOk = true, fetchOk = true; const grepDetail = [];
  for (const f of files) {
    const raw = fs.readFileSync(path.join(SRC, f), 'utf8');
    const active = stripComments(raw);
    const randRaw = (raw.match(/Math\.random|Date\.now/g) || []).length;
    const randActive = (active.match(/Math\.random|Date\.now/g) || []).length;
    const fetchRaw = (raw.match(/fetch|XMLHttpRequest/g) || []).length;
    const fetchActive = (active.match(/fetch|XMLHttpRequest/g) || []).length;
    grepDetail.push(`${f}: Math.random/Date.now total=${randRaw} aktif=${randActive}; fetch/XHR total=${fetchRaw} aktif=${fetchActive}`);
    if (randActive > 0) randOk = false;
    if (fetchActive > 0) fetchOk = false;
  }
  check(9, 'grep Math.random & Date.now di game/src/ = 0 di kode aktif (komentar dilaporkan)', randOk, grepDetail.join(' | '));
  check(9, 'tidak ada fetch/XMLHttpRequest di game/src/ (kode aktif)', fetchOk, grepDetail.join(' | '));
  let checkOk = true; const checkDetail = [];
  for (const f of files) {
    try { execSync(`node --check ${path.join(SRC, f)}`, { stdio: 'pipe' }); checkDetail.push(`${f}=OK`); }
    catch (e) { checkOk = false; checkDetail.push(`${f}=FAIL`); }
  }
  check(9, 'node --check lolos untuk ketiga file src', checkOk, checkDetail.join(' '));
}
const c9 = catSummary(9);

/* ================= INFO (bukan kategori fail) — vendor shim vs kit ================= */
console.log('\n== INFO — vendor/makefun-game.ts vs kit (temuan, BUKAN penentu hijau/merah) ==');
{
  const shimPath = path.join(ROOT, 'vendor', 'makefun-game.ts');
  const kitPath = path.join(ROOT, '..', 'kit', 'starter', 'vendor', 'makefun-game.ts');
  const shimExists = fs.existsSync(shimPath), kitExists = fs.existsSync(kitPath);
  const shimLines = shimExists ? (fs.readFileSync(shimPath, 'utf8').match(/\n/g) || []).length : -1;
  const kitLines = kitExists ? (fs.readFileSync(kitPath, 'utf8').match(/\n/g) || []).length : -1;
  const shimSha = shimExists ? crypto.createHash('sha256').update(fs.readFileSync(shimPath)).digest('hex').slice(0, 12) : '-';
  const kitSha = kitExists ? crypto.createHash('sha256').update(fs.readFileSync(kitPath)).digest('hex').slice(0, 12) : '-';
  const shimExports = shimExists ? (fs.readFileSync(shimPath, 'utf8').match(/^export (function|const|class|interface|type)/gm) || []).length : 0;
  const kitExports = kitExists ? (fs.readFileSync(kitPath, 'utf8').match(/^export (function|const|class|interface|type)/gm) || []).length : 0;
  console.log(`  kit ada: ${kitExists} (${kitPath}) — ${kitLines} baris, sha ${kitSha}`);
  console.log(`  shim ada: ${shimExists} — ${shimLines} baris, sha ${shimSha}`);
  console.log(`  IDENTIK byte-per-byte: ${shimExists && kitExists && fs.readFileSync(shimPath).equals(fs.readFileSync(kitPath))}`);
  console.log(`  export top-level: shim=${shimExports} kit=${kitExports} (kit punya htmlFacts/importMapOf/isRelativeRef/resolveGamePath/sourceImports/importOrder/isSourcePath; shim TIDAK punya)`);
  console.log(`  RULES.txt:12 mewajibkan vendor/makefun-game.ts = copy kit starter, unchanged; gate membandingkan dossier byte-per-byte.`);
}

/* ================= RINGKASAN ================= */
const cats = [c1, c2, c3, c4, c5, c6, c7, c8, c9];
const totalPass = results.filter(r => r.pass).length;
const totalFail = results.filter(r => !r.pass).length;
console.log('\n================ RINGKASAN ================');
cats.forEach((c, i) => console.log(`Kategori ${i + 1}: ${c ? 'PASS' : 'FAIL'}`));
console.log(`Sub-check: ${totalPass} PASS / ${totalFail} FAIL (total ${results.length})`);
if (totalFail) {
  console.log('KEGAGALAN PERSIS:');
  for (const r of results.filter(r => !r.pass)) console.log(` - [Kat ${r.cat}] ${r.name} — ${r.detail}`);
}
console.log(cats.every(Boolean) ? 'PROBE HIJAU SEMUA' : `PROBE MERAH: kategori ${cats.map((c, i) => c ? null : i + 1).filter(Boolean).join(', ')}`);
process.exitCode = cats.every(Boolean) ? 0 : 1;
