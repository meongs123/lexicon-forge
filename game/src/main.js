/* LEXICON FORGE — main.js (Tahap 2, Builder B: State Machine & Auto-Player)
 * Facade `game` + state machine + auto-player deterministik. 100% offline.
 * Bergantung pada LF dari 1-dictionary.js, 2-relicsAndBosses.js,
 * 3-wordEngine.js (load berurutan). Renderer (Builder C, LF.createRenderer)
 * dan input/audio (Builder A, LF.createInput) dipakai bila tersedia.
 *
 * KONTRAK BERSAMA (jangan diubah sepihak): game.engine, game.screen
 * ('title'|'play'|'relic'|'victory'|'gameover'), game.grimoireOpen,
 * game.muted, game.audio, game.renderer, game.seed, game.mode
 * ('standard'|'daily'), game.stats, game.relicOffer, game.actions =
 * { selectTile, deselectTile, forgeWord, shuffle, toggleGrimoire,
 *   chooseRelic, playAgain, startStandard, startDaily, toggleMute }.
 * ALUR: title -> play (ch 1-5) -> relic (antar babak, phase
 * 'relic-choice') -> victory (phase 'victory'). screen disinkronkan
 * dari engine.phase di setiap aksi.
 * GAME OVER: engine Tahap 1 TIDAK PUNYA fail state (tanpa timer/lives),
 * jadi 'gameover' UNREACHABLE lewat gameplay normal — ada sebagai varian
 * ledger yang sama, tak pernah di-set di sini; kondisi kalah hanya bila
 * user memerintahkan di tahap lanjut.
 * SEED: daily = tanggal UTC YYYYMMDD (mis. 20261205); standard = ?seed=
 * bila ada else Date.now() — SATU-SATUNYA pemakaian Date di file ini
 * adalah memilih seed awal; autoplay selalu pakai seed eksplisit.
 * playAgain(): daily -> seed sama (replay deterministik); standard ->
 * seed baru. STATISTIK: 100% dari engine log + state, nol hardcode.
 * RANK: S bila final score >= 12000, A bila >= 9000, B bila di bawahnya
 * (total target chapter 9600 + damage boss 450).
 * AUTO-PLAYER: ?autoplay=1 (opsional &seed=N) atau window.__LEXICON_BOT__
 * = { start(seed), step(), runAll(), stop(), status() }. Cari kata valid
 * terbaik dari LF.WORDS dengan mereplika rumus skor engine (tanpa
 * memutasi engine), lalu bermain lewat game.actions — TIDAK PERNAH
 * memutasi engine.state langsung.
 * SUARA: modul input (Builder A) memainkan tileWood/tileGold/click/
 * shuffle/relic/invalid-huruf; main.js HANYA memainkan forge/bossHit/
 * chapterClear/victory + invalid saat forgeWord gagal (supaya tidak
 * dobel). Boot menyambung game.audio = LF.createAudio() bila ada,
 * SEBELUM LF.createInput(game) (input membaca game.audio saat dipasang).
 * Snapshot baca-saja: window.__LEXICON_STATE__ (getter, deep-copy). */
(function () {
  'use strict';

  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    try { require('./2-relicsAndBosses.js'); } catch (e) { /* lanjut */ }
    try { require('./3-wordEngine.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};

  var RANK_S = 12000, RANK_A = 9000;
  var MAX_BOT_STEPS = 500;
  var MAT_PRIORITY = { CRYSTAL: 3, GOLD: 2, EMBER: 1, WOOD: 0 };

  var game = { engine: null, screen: 'title', grimoireOpen: false, muted: false,
    audio: null, renderer: null, seed: 0, mode: 'standard', stats: null, relicOffer: [] };

  function queryParams() {
    var q = {};
    if (typeof location !== 'undefined' && location.search) {
      var parts = location.search.slice(1).split('&');
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split('=');
        if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
      }
    }
    return q;
  }
  function dailySeed() {
    var d = new Date();
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  }
  function sfx(name) { if (!game.muted && game.audio && typeof game.audio.play === 'function') game.audio.play(name); }
  function toast(m) { if (game.renderer && typeof game.renderer.setToast === 'function') game.renderer.setToast(m); }
  function render() { if (game.renderer && typeof game.renderer.render === 'function') game.renderer.render(); }

  /* Statistik akhir: 100% dari log + state, nol hardcode. */
  function computeStats() {
    var st = game.engine.getState();
    var longest = '', bestCombo = 0, clears = 0, victory = false;
    for (var i = 0; i < st.log.length; i++) {
      var e = st.log[i];
      if (e.type === 'word') {
        if (e.word.length > longest.length) longest = e.word;
        if (e.combo > bestCombo) bestCombo = e.combo;
      } else if (e.type === 'chapter-clear') clears++;
      else if (e.type === 'victory') victory = true;
    }
    var chaptersCleared = clears + (victory ? 1 : 0);
    var rank = st.score >= RANK_S ? 'S' : (st.score >= RANK_A ? 'A' : 'B');
    return { finalScore: st.score, longestWord: longest, bestCombo: bestCombo, chaptersCleared: chaptersCleared, victory: victory, rank: rank };
  }

  /* Sinkronisasi layar dari engine.phase. getRelicOffer() mengonsumsi rng
   * engine, jadi hanya dipanggil SEKALI saat transisi masuk 'relic-choice'. */
  function syncScreen() {
    var phase = game.engine.state.phase;
    if (phase === 'relic-choice') {
      if (game.screen !== 'relic') game.relicOffer = game.engine.getRelicOffer();
      game.screen = 'relic';
    } else if (phase === 'victory') {
      game.screen = 'victory'; game.relicOffer = [];
    } else {
      game.screen = 'play'; game.relicOffer = [];
    }
    game.stats = computeStats();
  }

  function newRun(seed, mode) {
    game.seed = seed >>> 0; game.mode = mode;
    game.engine = LF.createEngine(game.seed);
    game.grimoireOpen = false; game.relicOffer = [];
    game.screen = 'play'; game.stats = computeStats();
    render();
  }

  /* Actions: satu-satunya jalur mutasi. */
  game.actions = {
    selectTile: function (uid) { var r = game.engine.selectTile(uid); render(); return r; },
    deselectTile: function (uid) { var r = game.engine.deselectTile(uid); render(); return r; },
    forgeWord: function () {
      var r = game.engine.submitWord();
      if (r.ok) { sfx(r.phase === 'victory' ? 'victory' : (r.phase === 'relic-choice' ? 'chapterClear' : (game.engine.state.chapterIndex === 4 ? 'bossHit' : 'forge'))); toast(''); }
      else {
        sfx('invalid'); /* engine sudah no-op: skor/combo/rak tak berubah */
        toast(r.reason === 'too-short' ? 'Kata terlalu pendek — minimal 3 huruf.' : 'Kata tidak ada di kamus.');
        if (game.renderer && typeof game.renderer.setShake === 'function') {
          game.renderer.setShake(true);
          setTimeout(function () { if (game.renderer) game.renderer.setShake(false); }, 300);
        }
      }
      syncScreen(); render(); return r;
    },
    shuffle: function () {
      var r = game.engine.shuffleRack();
      syncScreen(); render(); return r;
    },
    toggleGrimoire: function () {
      game.grimoireOpen = !game.grimoireOpen;
      sfx('click'); render(); return game.grimoireOpen;
    },
    chooseRelic: function (id) {
      var r = game.engine.chooseRelic(id);
      syncScreen(); render(); return r;
    },
    playAgain: function () {
      var seed = game.mode === 'daily' ? game.seed : (Date.now() >>> 0);
      newRun(seed, game.mode);
      return { ok: true, seed: game.seed, mode: game.mode };
    },
    startStandard: function (seed) {
      var s = (seed == null || isNaN(+seed)) ? (Date.now() >>> 0) : ((+seed) >>> 0);
      newRun(s, 'standard');
      return { ok: true, seed: game.seed };
    },
    startDaily: function () {
      newRun(dailySeed(), 'daily');
      return { ok: true, seed: game.seed };
    },
    toggleMute: function () {
      game.muted = !game.muted;
      if (game.audio && typeof game.audio.setMuted === 'function') game.audio.setMuted(game.muted);
      render(); return game.muted;
    }
  };

  /* Auto-player: replika rumus skor engine. */
  var WORD_ENTRIES = null;
  function wordEntries() {
    if (WORD_ENTRIES) return WORD_ENTRIES;
    WORD_ENTRIES = (LF.WORDS || []).map(function (w) {
      var c = new Uint8Array(26);
      for (var i = 0; i < w.length; i++) c[w.charCodeAt(i) - 65]++;
      return { w: w, c: c, len: w.length };
    });
    return WORD_ENTRIES;
  }
  function rackCounts(rack) {
    var c = new Uint8Array(26);
    for (var i = 0; i < rack.length; i++) {
      var t = rack[i];
      if (t.status === 'LOCKED') continue;
      c[t.letter.charCodeAt(0) - 65]++;
    }
    return c;
  }
  function canFormEntry(e, counts) {
    for (var i = 0; i < 26; i++) if (e.c[i] > counts[i]) return false;
    return true;
  }
  /* Petakan huruf ke uid; bila kembar, prioritas CRYSTAL > GOLD > EMBER > WOOD. */
  function mapTiles(word, rack) {
    var used = {}, tiles = [];
    for (var i = 0; i < word.length; i++) {
      var best = null, bestPri = -1;
      for (var j = 0; j < rack.length; j++) {
        var t = rack[j];
        if (t.letter !== word[i] || t.status === 'LOCKED' || used[t.uid]) continue;
        var pri = MAT_PRIORITY[t.material] || 0;
        if (pri > bestPri) { bestPri = pri; best = t; }
      }
      if (!best) return null;
      used[best.uid] = true; tiles.push(best);
    }
    return tiles;
  }
  /* Replika persis submitWord(): base + flat (BURNING + relic) x theme x combo x relicMult. */
  function expectedScore(word, tiles, st, extraRelics) {
    var base = 0, burning = 0;
    for (var i = 0; i < tiles.length; i++) {
      base += LF.letterValue(tiles[i].letter) * LF.MATERIALS[tiles[i].material].mult;
      if (tiles[i].status === 'BURNING') burning++;
    }
    var usedIdx = {};
    for (var j = 0; j < st.rack.length; j++)
      for (var k = 0; k < tiles.length; k++)
        if (st.rack[j].uid === tiles[k].uid) usedIdx[j] = true;
    var unlocked = 0;
    for (var m = 0; m < st.rack.length; m++)
      if (st.rack[m].status === 'LOCKED' && (usedIdx[m - 1] || usedIdx[m + 1])) unlocked++;
    var theme = LF.themeOf ? LF.themeOf(word) : null;
    var ctx = { word: word, tiles: tiles, baseScore: base, theme: theme, combo: st.combo,
      chapter: st.chapterIndex + 1, wordsThisChapter: st.wordsThisChapter, unlockedCount: unlocked };
    var flat = 25 * burning, mult = 1;
    var relics = st.ownedRelics.concat(extraRelics || []);
    for (var r = 0; r < relics.length; r++) {
      var res = relics[r].applyScore(ctx) || {};
      flat += res.flatBonus || 0; mult *= (res.mult || 1);
    }
    return Math.round((base + flat) * (theme ? (LF.THEME_BONUS || 1.5) : 1) * st.combo * mult);
  }
  function findBestWord(st) {
    var counts = rackCounts(st.rack), best = null;
    var entries = wordEntries();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.len < 3 || e.len > 8) continue;
      if (!canFormEntry(e, counts)) continue;
      var tiles = mapTiles(e.w, st.rack);
      if (!tiles) continue;
      var score = expectedScore(e.w, tiles, st, null);
      if (!best || score > best.score || (score === best.score && (e.len > best.word.length || (e.len === best.word.length && e.w < best.word)))) {
        best = { word: e.w, score: score, tiles: tiles };
      }
    }
    return best;
  }

  var bot = { running: false, steps: 0, wordsPlayed: 0 };
  function botStep() {
    if (game.grimoireOpen) game.actions.toggleGrimoire();
    var st = game.engine.state;
    if (st.phase === 'victory') return { done: true, reason: 'victory' };
    if (st.phase === 'relic-choice') {
      var best = findBestWord(st); /* heuristik: relic yang memaksimalkan kata terbaik rak ini */
      var pick = null, pickScore = -Infinity;
      for (var i = 0; i < game.relicOffer.length; i++) {
        var rel = game.relicOffer[i];
        var sc = best ? expectedScore(best.word, best.tiles, st, [rel]) : 0;
        if (sc > pickScore) { pickScore = sc; pick = rel; }
      }
      if (!pick) pick = game.relicOffer[0];
      bot.steps++;
      var r = game.actions.chooseRelic(pick.id);
      return { done: false, action: 'relic', relic: pick.id, ok: r.ok };
    }
    var bw = findBestWord(st);
    if (!bw) { /* rak dijamin playable oleh engine; shuffle sebagai pengaman */
      game.actions.shuffle(); bot.steps++;
      bw = findBestWord(game.engine.state);
      if (!bw) return { done: false, action: 'stuck', ok: false };
    }
    for (var j = 0; j < bw.tiles.length; j++) game.actions.selectTile(bw.tiles[j].uid);
    var res = game.actions.forgeWord();
    bot.steps++; if (res.ok) bot.wordsPlayed++;
    return { done: res.phase === 'victory', action: 'word', word: bw.word,
      score: res.score || 0, ok: res.ok };
  }
  function ensureStarted() {
    if (game.screen !== 'title') return;
    if (game.mode === 'daily') game.actions.startDaily(); else game.actions.startStandard(game.seed);
  }
  var botApi = {
    start: function (seed) {
      var s = (seed == null || isNaN(+seed)) ? game.seed : ((+seed) >>> 0);
      game.actions.startStandard(s);
      bot.running = true; bot.steps = 0; bot.wordsPlayed = 0;
      return botApi.status();
    },
    step: function () {
      ensureStarted();
      bot.running = true;
      var r = botStep();
      if (r.done || r.action === 'stuck') bot.running = false;
      return r;
    },
    runAll: function () {
      ensureStarted();
      bot.running = true; bot.steps = 0; bot.wordsPlayed = 0;
      var last = null;
      while (bot.running && bot.steps < MAX_BOT_STEPS) {
        last = botStep();
        if (last.done || last.action === 'stuck') { bot.running = false; break; }
      }
      return { done: game.engine.state.phase === 'victory', steps: bot.steps,
        wordsPlayed: bot.wordsPlayed, score: game.engine.state.score,
        stats: game.stats, last: last };
    },
    stop: function () { bot.running = false; return botApi.status(); },
    status: function () {
      return { running: bot.running, steps: bot.steps, wordsPlayed: bot.wordsPlayed,
        screen: game.screen, phase: game.engine.state.phase, score: game.engine.state.score,
        seed: game.seed, mode: game.mode };
    }
  };

  /* Snapshot baca-saja + ekspos. */
  Object.defineProperty(globalThis, '__LEXICON_STATE__', {
    configurable: true,
    get: function () {
      return JSON.parse(JSON.stringify({
        screen: game.screen, seed: game.seed, mode: game.mode,
        engine: game.engine.getState(), stats: game.stats,
        relicOffer: game.relicOffer.map(function (r) { return r.id; })
      }));
    }
  });
  globalThis.__LEXICON_BOT__ = botApi;
  globalThis.__LEXICON_GAME__ = game;

  /* Boot. */
  function boot() {
    var q = queryParams();
    game.mode = q.mode === 'daily' ? 'daily' : 'standard';
    if (q.seed != null && q.seed !== '' && !isNaN(+q.seed)) game.seed = (+q.seed) >>> 0;
    else if (game.mode === 'daily') game.seed = dailySeed();
    else game.seed = Date.now() >>> 0; /* satu-satunya Date selain dailySeed */
    game.engine = LF.createEngine(game.seed);
    game.stats = computeStats();
    if (LF.createRenderer) { try { game.renderer = LF.createRenderer(game); } catch (e) { /* renderer opsional */ } }
    if (LF.createAudio && !game.audio) { try { game.audio = LF.createAudio(); } catch (e) { /* audio opsional */ } }
    if (LF.createInput) { try { LF.createInput(game); } catch (e) { /* input opsional */ } }
    render();
    if (q.autoplay === '1') botApi.runAll();
  }
  boot();
})();
