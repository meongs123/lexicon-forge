/* LEXICON FORGE — 2-relicsAndBosses.js
 * Tahap 1: chapters, boss, dan 12 Relic/Tome.
 * Agent-authored, 100% statis, tanpa network, tanpa Math.random, tanpa Date.
 * Bergantung pada global LF dari 1-dictionary.js (load berurutan di browser).
 *
 * Kontrak relic:
 *   { id, name, desc, applyScore(ctx) }
 *   ctx = { word, tiles, baseScore, theme, combo, chapter,
 *           wordsThisChapter, unlockedCount }
 *   applyScore PURE + deterministik, return { flatBonus, mult }.
 *   desc satu kalimat menjelaskan efek persis seperti yang dihitung.
 */
(function () {
  'use strict';

  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* belum ada: lanjut, LF dibuat di bawah */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};

  /* ---------- helpers (pure) ---------- */

  function countVowels(word) {
    var n = 0;
    for (var i = 0; i < word.length; i++) {
      var c = word[i];
      if (c === 'A' || c === 'E' || c === 'I' || c === 'O' || c === 'U') n++;
    }
    return n;
  }

  function countTiles(tiles, pred) {
    var n = 0;
    for (var i = 0; i < tiles.length; i++) if (pred(tiles[i])) n++;
    return n;
  }

  function hasRepeatedLetter(word) {
    var seen = {};
    for (var i = 0; i < word.length; i++) {
      if (seen[word[i]]) return true;
      seen[word[i]] = true;
    }
    return false;
  }

  function noBonus() { return { flatBonus: 0, mult: 1 }; }

  /* ---------- chapters ---------- */
  /* Target disetel supaya tiap chapter selesai dalam ~7-12 kata valid:
   * kata rata-rata base ~40-75, combo naik 1..6 lalu mentok 6,
   * jadi ~270 poin/kata di combo penuh; relic/tema mempercepat. */
  LF.CHAPTERS = [
    { id: 1, name: 'Ember Hollow',  targetScore: 1000, flavor: 'The forge wakes. Prove your ink burns true.' },
    { id: 2, name: 'Verdant Deep',  targetScore: 1800, flavor: 'Roots remember every word ever spoken.' },
    { id: 3, name: 'Arcane Spire',  targetScore: 2800, flavor: 'The runes rearrange themselves as you climb.' },
    { id: 4, name: 'Iron Maw',      targetScore: 4000, flavor: 'Steel teeth. The gate does not open for the meek.' },
    { id: 5, name: 'The Obsidian Gate', boss: { name: 'Obsidian Golem', hp: 450 } }
  ];

  LF.BOSS = { name: 'Obsidian Golem', hp: 450 };

  /* ---------- relics: tepat 12, efek berbeda ---------- */
  LF.RELICS = [
    {
      id: 'ember-ink', name: 'Ember Ink',
      desc: '+25 points for each EMBER tile used in the word.',
      applyScore: function (ctx) {
        return { flatBonus: 25 * countTiles(ctx.tiles, function (t) { return t.material === 'EMBER'; }), mult: 1 };
      }
    },
    {
      id: 'vowel-crown', name: 'Vowel Crown',
      desc: 'Words with 3 or more vowels score x1.5.',
      applyScore: function (ctx) {
        return countVowels(ctx.word) >= 3 ? { flatBonus: 0, mult: 1.5 } : noBonus();
      }
    },
    {
      id: 'phoenix-quill', name: 'Phoenix Quill',
      desc: '+60 points for words of 6 or more letters.',
      applyScore: function (ctx) {
        return ctx.word.length >= 6 ? { flatBonus: 60, mult: 1 } : noBonus();
      }
    },
    {
      id: 'theme-tome', name: 'Theme Tome',
      desc: '+40 points when the word belongs to a theme.',
      applyScore: function (ctx) {
        return ctx.theme ? { flatBonus: 40, mult: 1 } : noBonus();
      }
    },
    {
      id: 'rare-lens', name: 'Rare Letter Lens',
      desc: '+30 points for each J, Q, X or Z in the word.',
      applyScore: function (ctx) {
        var n = 0;
        for (var i = 0; i < ctx.word.length; i++) {
          var c = ctx.word[i];
          if (c === 'J' || c === 'Q' || c === 'X' || c === 'Z') n++;
        }
        return { flatBonus: 30 * n, mult: 1 };
      }
    },
    {
      id: 'golden-anvil', name: 'Golden Anvil',
      desc: 'Words using at least one GOLD tile score x1.25.',
      applyScore: function (ctx) {
        return countTiles(ctx.tiles, function (t) { return t.material === 'GOLD'; }) >= 1
          ? { flatBonus: 0, mult: 1.25 } : noBonus();
      }
    },
    {
      id: 'crystal-focus', name: 'Crystal Focus',
      desc: '+20 points for each CRYSTAL tile used in the word.',
      applyScore: function (ctx) {
        return { flatBonus: 20 * countTiles(ctx.tiles, function (t) { return t.material === 'CRYSTAL'; }), mult: 1 };
      }
    },
    {
      id: 'first-word-seal', name: 'First Word Seal',
      desc: '+50 points on the first valid word of each chapter.',
      applyScore: function (ctx) {
        return ctx.wordsThisChapter === 0 ? { flatBonus: 50, mult: 1 } : noBonus();
      }
    },
    {
      id: 'burning-brand', name: 'Burning Brand',
      desc: '+50 points for each BURNING tile used in the word.',
      applyScore: function (ctx) {
        return { flatBonus: 50 * countTiles(ctx.tiles, function (t) { return t.status === 'BURNING'; }), mult: 1 };
      }
    },
    {
      id: 'lockbreaker', name: 'Lockbreaker',
      desc: '+15 points for each LOCKED tile opened by this word.',
      applyScore: function (ctx) {
        return { flatBonus: 15 * (ctx.unlockedCount || 0), mult: 1 };
      }
    },
    {
      id: 'steady-hand', name: 'Steady Hand',
      desc: 'Shuffling the rack no longer resets your combo.',
      applyScore: function (/* ctx */) { return noBonus(); } /* efek ditegakkan engine di shuffleRack() */
    },
    {
      id: 'twin-echo', name: 'Twin Echo',
      desc: '+35 points when the word contains a repeated letter.',
      applyScore: function (ctx) {
        return hasRepeatedLetter(ctx.word) ? { flatBonus: 35, mult: 1 } : noBonus();
      }
    }
  ];

  /* ---------- export ---------- */
  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
