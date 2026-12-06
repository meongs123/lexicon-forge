/* LEXICON FORGE - 3-wordEngine.js
 * Mesin kata: rack, scoring, combo, burning/locked, progresi chapter.
 * Agent-authored, 100% statis, tanpa network.
 * DETERMINISME: tanpa Date.now() / Math.random(); semua acak lewat
 * LF.mulberry32(seed) dari 1-dictionary.js.
 * Perbaikan cacat R2: kata invalid / valid non-target TIDAK PERNAH dihukum
 * (skor tetap, combo tidak reset, giliran tidak hangus). Satu-satunya cara
 * combo reset: shuffleRack() (kecuali relic Steady Hand).
 * Browser: load 1-dictionary.js, 2-relicsAndBosses.js, lalu file ini.
 * Node: require file 1 & 2 dulu bila LF belum ada (guard di bawah). */
(function () {
  'use strict';

  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    try { require('./2-relicsAndBosses.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};

  /* ----- materials & nilai huruf ----- */
  LF.MATERIALS = { WOOD: { mult: 1 }, GOLD: { mult: 2 }, EMBER: { mult: 1 }, CRYSTAL: { mult: 3 } };

  var VOWELS = { A: 1, E: 1, I: 1, O: 1, U: 1 };
  var RARE = { J: 1, Q: 1, X: 1, Z: 1 };
  /* Vokal murah (5) supaya Vowel Crown seimbang; J/Q/X/Z mahal (20). */
  LF.letterValue = function (ch) {
    ch = String(ch).toUpperCase();
    if (RARE[ch]) return 20;
    if (VOWELS[ch]) return 5;
    return 10;
  };

  /* ----- distribusi huruf (frekuensi Inggris), total 98 ----- */
  var LETTER_BAG = [
    ['E', 12], ['A', 9], ['I', 9], ['O', 8], ['N', 6], ['R', 6], ['T', 6],
    ['L', 4], ['S', 4], ['U', 4], ['D', 4], ['G', 3],
    ['B', 2], ['C', 2], ['M', 2], ['P', 2], ['F', 2], ['H', 2], ['V', 2], ['W', 2], ['Y', 2],
    ['K', 1], ['J', 1], ['X', 1], ['Q', 1], ['Z', 1]
  ];
  function pickLetter(rng) {
    var r = rng() * 98, acc = 0;
    for (var i = 0; i < LETTER_BAG.length; i++) { acc += LETTER_BAG[i][1]; if (r < acc) return LETTER_BAG[i][0]; }
    return 'E';
  }
  /* WOOD 55%, GOLD 20%, EMBER 15%, CRYSTAL 10%. */
  function pickMaterial(rng) {
    var r = rng();
    if (r < 0.55) return 'WOOD';
    if (r < 0.75) return 'GOLD';
    if (r < 0.90) return 'EMBER';
    return 'CRYSTAL';
  }

  /* ----- playability ----- */
  function usableCounts(rack) { /* LOCKED tidak bisa dipilih -> tidak dihitung */
    var c = {};
    for (var i = 0; i < rack.length; i++) {
      var t = rack[i];
      if (t.status === 'LOCKED') continue;
      c[t.letter] = (c[t.letter] || 0) + 1;
    }
    return c;
  }
  function canForm(word, counts) {
    var need = {};
    for (var i = 0; i < word.length; i++) {
      var ch = word[i];
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) return false;
    }
    return true;
  }
  /* Kata valid (panjang >= 3) yang bisa disusun dari rak; berhenti di 3. */
  function countPlayable(rack) {
    var words = LF.WORDS || [];
    if (!words.length) return 99; /* kamus belum dimuat: jangan blokir deal */
    var counts = usableCounts(rack), found = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.length < 3) continue;
      if (canForm(w, counts)) { found++; if (found >= 3) return found; }
    }
    return found;
  }
  /* Fallback huruf vokal-berat, terbukti memberi banyak kata umum
   * (TEA, EAT, TAR, RAT, SET, SIT, NET, TEN, SEA, SAT, ART, ANT, ...).
   * Dipakai hanya bila 50 percobaan acak gagal. */
  var FALLBACK_LETTERS = ['A', 'E', 'T', 'S', 'R', 'N', 'I', 'O'];

  /* ----- engine ----- */
  LF.createEngine = function (seed, opts) {
    opts = opts || {};
    var rng = LF.mulberry32(seed);
    var uidCounter = 0;
    var state = {
      seed: seed, chapterIndex: 0, score: 0, chapterScore: 0,
      bossHp: (LF.BOSS && LF.BOSS.hp) || 450, combo: 1, rack: [],
      selectedUids: [], ownedRelics: [], phase: 'play', /* play | relic-choice | victory */
      wordsThisChapter: 0, log: []
    };

    function nextUid() { uidCounter++; return 't' + uidCounter; }
    function makeTile(letter, material, status) {
      return { uid: nextUid(), letter: letter, material: material,
        status: status || 'NORMAL', burnTurnsLeft: status === 'BURNING' ? 2 : 0 };
    }
    function findTile(uid) {
      for (var i = 0; i < state.rack.length; i++) if (state.rack[i].uid === uid) return state.rack[i];
      return null;
    }
    function hasRelic(id) {
      for (var i = 0; i < state.ownedRelics.length; i++) if (state.ownedRelics[i].id === id) return true;
      return false;
    }

    /* Tukar ubin deterministik (via rng) sampai >= 3 kata valid, maks 50x;
     * bila masih gagal, pakai FALLBACK_LETTERS. Tidak pernah return rak unplayable. */
    function ensurePlayableRack(rack) {
      var tries = 0;
      while (countPlayable(rack) < 3 && tries < 50) {
        tries++;
        var idx = Math.floor(rng() * rack.length);
        rack[idx].letter = pickLetter(rng);
        rack[idx].material = pickMaterial(rng);
      }
      if (countPlayable(rack) < 3) {
        for (var i = 0; i < rack.length; i++) rack[i].letter = FALLBACK_LETTERS[i % FALLBACK_LETTERS.length];
      }
      return rack;
    }

    function dealRack() {
      var rack = [];
      for (var i = 0; i < 8; i++) rack.push(makeTile(pickLetter(rng), pickMaterial(rng), 'NORMAL'));
      if (state.chapterIndex === 4) { /* Chapter 5: 1 LOCKED + 1 BURNING */
        var a = Math.floor(rng() * 8), b = Math.floor(rng() * 8);
        while (b === a) b = Math.floor(rng() * 8);
        rack[a].status = 'LOCKED';
        rack[b].status = 'BURNING'; rack[b].burnTurnsLeft = 2;
      }
      state.rack = ensurePlayableRack(rack);
      state.selectedUids = [];
      return state.rack;
    }

    function selectTile(uid) {
      if (state.phase !== 'play') return { ok: false, reason: 'phase' };
      var t = findTile(uid);
      if (!t) return { ok: false, reason: 'not-found' };
      if (t.status === 'LOCKED') return { ok: false, reason: 'locked' };
      if (state.selectedUids.indexOf(uid) >= 0) return { ok: false, reason: 'already-selected' };
      state.selectedUids.push(uid);
      return { ok: true };
    }
    function deselectTile(uid) {
      var i = state.selectedUids.indexOf(uid);
      if (i < 0) return { ok: false, reason: 'not-selected' };
      state.selectedUids.splice(i, 1);
      return { ok: true };
    }
    function clearSelection() { state.selectedUids = []; return { ok: true }; }
    function currentWord() {
      var s = '';
      for (var i = 0; i < state.selectedUids.length; i++) {
        var t = findTile(state.selectedUids[i]);
        if (t) s += t.letter;
      }
      return s;
    }

    function submitWord() {
      var word = currentWord();
      /* TANPA penalti: invalid / terlalu pendek = no-op total. */
      if (word.length < 3) return { ok: false, reason: 'too-short', score: 0 };
      if (!LF.isValidWord || !LF.isValidWord(word)) return { ok: false, reason: 'invalid', score: 0 };

      var tiles = [];
      for (var i = 0; i < state.selectedUids.length; i++) {
        var t = findTile(state.selectedUids[i]);
        if (t) tiles.push(t);
      }
      /* Locked: ubin LOCKED terbuka bila ubin kiri/kanannya dipakai. */
      var usedIdx = {};
      for (var j = 0; j < state.rack.length; j++) {
        if (state.selectedUids.indexOf(state.rack[j].uid) >= 0) usedIdx[j] = true;
      }
      var unlockedCount = 0;
      for (var k = 0; k < state.rack.length; k++) {
        if (state.rack[k].status === 'LOCKED' && (usedIdx[k - 1] || usedIdx[k + 1])) {
          state.rack[k].status = 'NORMAL'; unlockedCount++;
        }
      }
      var base = 0, burningUsed = 0;
      for (var m = 0; m < tiles.length; m++) {
        base += LF.letterValue(tiles[m].letter) * LF.MATERIALS[tiles[m].material].mult;
        if (tiles[m].status === 'BURNING') burningUsed++;
      }
      var theme = LF.themeOf ? LF.themeOf(word) : null;
      var ctx = { word: word, tiles: tiles, baseScore: base, theme: theme,
        combo: state.combo, chapter: state.chapterIndex + 1,
        wordsThisChapter: state.wordsThisChapter, unlockedCount: unlockedCount };
      var flatBonus = 25 * burningUsed; /* +25 per BURNING tile yang dipakai */
      var relicMult = 1;
      for (var r = 0; r < state.ownedRelics.length; r++) {
        var res = state.ownedRelics[r].applyScore(ctx) || {};
        flatBonus += res.flatBonus || 0;
        relicMult *= (res.mult || 1);
      }
      var themeMult = theme ? (LF.THEME_BONUS || 1.5) : 1;
      var comboUsed = state.combo;
      var wordScore = Math.round((base + flatBonus) * themeMult * comboUsed * relicMult);

      state.score += wordScore;
      if (state.chapterIndex < 4) state.chapterScore += wordScore;
      else state.bossHp = Math.max(0, state.bossHp - wordScore);
      state.wordsThisChapter++;
      state.combo = Math.min(6, state.combo + 1);
      state.log.push({ type: 'word', word: word, score: wordScore, combo: comboUsed, chapter: state.chapterIndex + 1 });

      /* Konsumsi ubin terpakai, isi ulang, jaga playable. */
      var usedUids = {};
      for (var n = 0; n < tiles.length; n++) usedUids[tiles[n].uid] = true;
      var remaining = [];
      for (var p = 0; p < state.rack.length; p++) {
        if (!usedUids[state.rack[p].uid]) remaining.push(state.rack[p]);
      }
      /* Burning: ubin BURNING yang TIDAK dipakai berkurang tiap giliran;
       * saat 0 -> huruf baru (via rng) + status NORMAL. Tidak pernah kunci slot. */
      for (var q = 0; q < remaining.length; q++) {
        var bt = remaining[q];
        if (bt.status === 'BURNING') {
          bt.burnTurnsLeft--;
          if (bt.burnTurnsLeft <= 0) {
            bt.letter = pickLetter(rng); bt.material = pickMaterial(rng);
            bt.status = 'NORMAL'; bt.burnTurnsLeft = 0;
          }
        }
      }
      while (remaining.length < 8) remaining.push(makeTile(pickLetter(rng), pickMaterial(rng), 'NORMAL'));
      state.rack = ensurePlayableRack(remaining);
      state.selectedUids = [];

      /* Progresi. */
      if (state.chapterIndex < 4) {
        if (state.chapterScore >= LF.CHAPTERS[state.chapterIndex].targetScore) {
          state.phase = 'relic-choice';
          state.log.push({ type: 'chapter-clear', chapter: state.chapterIndex + 1 });
        }
      } else if (state.bossHp <= 0) {
        state.phase = 'victory';
        state.log.push({ type: 'victory' });
      }
      return { ok: true, word: word, score: wordScore, combo: state.combo, phase: state.phase };
    }

    /* Acak ulang urutan rak + jaga playable. SATU-SATUNYA cara combo reset
     * (kecuali relic Steady Hand): shuffle transparan pilihan pemain. */
    function shuffleRack() {
      for (var i = state.rack.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = state.rack[i]; state.rack[i] = state.rack[j]; state.rack[j] = tmp;
      }
      ensurePlayableRack(state.rack);
      if (!hasRelic('steady-hand')) state.combo = 1;
      state.selectedUids = [];
      return { ok: true, combo: state.combo };
    }

    /* 3 relic acak (via rng) dari yang belum dimiliki — tawaran relic-choice. */
    function getRelicOffer() {
      var pool = [], all = LF.RELICS || [];
      for (var i = 0; i < all.length; i++) if (!hasRelic(all[i].id)) pool.push(all[i]);
      for (var k = pool.length - 1; k > 0; k--) {
        var j = Math.floor(rng() * (k + 1));
        var tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp;
      }
      return pool.slice(0, 3);
    }

    function chooseRelic(relicId) {
      if (state.phase !== 'relic-choice') return { ok: false, reason: 'not-relic-choice' };
      var relic = null, all = LF.RELICS || [];
      for (var i = 0; i < all.length; i++) if (all[i].id === relicId) relic = all[i];
      if (!relic) return { ok: false, reason: 'not-found' };
      if (hasRelic(relicId)) return { ok: false, reason: 'already-owned' };
      state.ownedRelics.push(relic);
      state.chapterScore = 0; state.wordsThisChapter = 0;
      state.chapterIndex++; state.phase = 'play';
      dealRack();
      state.log.push({ type: 'relic', relic: relicId, chapter: state.chapterIndex + 1 });
      return { ok: true, relic: relicId, chapter: state.chapterIndex + 1 };
    }

    function getState() {
      return JSON.parse(JSON.stringify({
        seed: state.seed, chapterIndex: state.chapterIndex, score: state.score,
        chapterScore: state.chapterScore, bossHp: state.bossHp, combo: state.combo,
        rack: state.rack, selectedUids: state.selectedUids,
        ownedRelics: state.ownedRelics.map(function (r) { return r.id; }),
        phase: state.phase, wordsThisChapter: state.wordsThisChapter, log: state.log
      }));
    }
    function serialize() { return JSON.stringify(getState()); }

    dealRack();

    return {
      state: state, dealRack: dealRack, ensurePlayableRack: ensurePlayableRack,
      selectTile: selectTile, deselectTile: deselectTile, clearSelection: clearSelection,
      currentWord: currentWord, submitWord: submitWord, shuffleRack: shuffleRack,
      getRelicOffer: getRelicOffer, chooseRelic: chooseRelic,
      getState: getState, serialize: serialize
    };
  };

  /* ----- export ----- */
  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
