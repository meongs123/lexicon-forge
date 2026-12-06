/* LEXICON FORGE — 6-audioAndInput.js (Tahap 2, Builder A: Audio & Input).
 * Agent-authored, 100% offline, tanpa network, tanpa file eksternal.
 * DETERMINISME: tanpa Math.random / Date.now untuk logika game.
 * (Noise buffer audio dibuat dari LF.mulberry32(seed tetap) — itu sintesis
 * suara, bukan RNG game. AudioContext.currentTime hanya untuk penjadwalan.)
 *
 * CARA PAKAI (main.js, Builder B):
 *   game.audio = LF.createAudio();   // atau LF.createAudio({ onMuteChange })
 *   LF.createInput(game);            // pasang keyboard + klik, return { destroy }
 *
 * KONTRAK FACADE (game) — jangan diubah sepihak: game.engine, game.screen
 * ('title'|'play'|'relic'|'victory'|'gameover'), game.grimoireOpen,
 * game.muted, game.actions { selectTile, deselectTile, forgeWord, shuffle,
 * toggleGrimoire, chooseRelic, playAgain, startStandard, startDaily,
 * toggleMute }, game.audio (modul ini), game.relicOffer (opsional, dari
 * main.js: tawaran relic aktif urutan tampil di #relic-cards — bila tidak
 * ada, fallback engine.getRelicOffer() yang me-roll ULANG tawaran (rng
 * maju), jadi main.js SEBAIKNYA menyimpan tawaran di game.relicOffer),
 * game.onMuteChange(m) (opsional).
 *
 * KEYBOARD (window keydown, capture; Space/Enter/Tab selalu preventDefault;
 * tidak ada text input di game): A–Z pilih ubin huruf itu (CRYSTAL > GOLD
 * > EMBER > WOOD bila kembar; lewati LOCKED + yang sudah dipilih).
 * Backspace: batalkan pilihan terakhir. Enter: forgeWord (di title:
 * startStandard). Space: shuffle (di title: tanpa aksi — DAILY SEED diklik
 * mouse). G / Tab: toggle grimoire. 1/2/3 di screen 'relic': sorot kartu
 * relic ke-1/2/3 (highlight + aura); Enter: konfirmasi kartu yang disorot
 * (tanpa sorotan: kartu pertama). R di 'victory'/'gameover': playAgain. Tombol lain
 * diabaikan. Di title hanya Enter yang aktif.
 *
 * ATURAN FOKUS (anti-fokus-mencuri): setiap klik tombol langsung di-blur
 * (document.activeElement.blur()) supaya Space/Enter sesudahnya tidak
 * memicu klik ganda pada tombol yang masih fokus.
 *
 * MOUSE / POINTER (delegasi klik di document): [data-uid] di #rack ->
 * selectTile; di #word-book -> deselectTile. [data-action] -> forge |
 * shuffle | grimoire | grimoire-close | standard | daily | mute |
 * play-again | relic (data-relic-id). Id tombol #btn-forge dst. juga
 * dikenali sebagai fallback.
 *
 * SUARA (LF.createAudio() -> game.audio { play(name), setMuted(m), muted }):
 * click, tileWood, tileGold, invalid, forge, bossHit, chapterClear,
 * victory, shuffle, relic — semua sintesis Web Audio (oscillator + noise
 * buffer + gain envelope), tanpa file eksternal. AudioContext lazy:
 * dibuat/di-resume pada interaksi pertama (pointerdown/keydown sekali).
 * play() no-op bila muted atau context belum aktif — tidak pernah throw.
 * setMuted(m) memanggil onMuteChange(m) bila ada (via opts createAudio
 * atau game.onMuteChange yang disambung createInput — salah satu saja).
 *
 * PEMBAGIAN SUARA (supaya tidak dobel dengan main.js): modul ini memainkan
 * tileWood/tileGold (pilih ubin), invalid (huruf tak tersedia), click
 * (tombol UI), shuffle, relic. Main.js memainkan forge, bossHit,
 * chapterClear, victory.
 */
(function () {
  'use strict';

  var LF = null;
  if (typeof globalThis !== 'undefined' && globalThis.LF) LF = globalThis.LF;
  if (!LF && typeof require === 'function') {
    try { LF = require('./1-dictionary.js'); } catch (e) { /* lanjut */ }
    if (!LF && typeof globalThis !== 'undefined') LF = globalThis.LF;
  }
  if (!LF) LF = {};
  var HAS_DOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  /* ================= AUDIO ================= */
  /* Daftar suara yang dikenali play(name). */
  LF.SOUND_NAMES = ['click', 'tileWood', 'tileGold', 'invalid', 'forge',
    'bossHit', 'chapterClear', 'victory', 'shuffle', 'relic'];
  LF.createAudio = function (opts) {
    opts = opts || {};
    var muted = !!opts.muted;
    var onMuteChange = (typeof opts.onMuteChange === 'function') ? opts.onMuteChange : null;
    var ctx = null;       /* AudioContext, lazy */
    var noiseBuf = null;  /* buffer noise deterministik, dibuat sekali */
    function ensureCtx() {
      if (ctx) return ctx;
      var AC = (typeof window !== 'undefined' &&
        (window.AudioContext || window.webkitAudioContext)) || null;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { ctx = null; }
      return ctx;
    }
    function resume() {
      var c = ensureCtx();
      if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { /* abaikan */ } }
      return c;
    }    /* Noise putih deterministik (mulberry32 seed tetap): bukan RNG game. */
    function getNoise() {
      if (noiseBuf) return noiseBuf;
      var c = ensureCtx();
      if (!c) return null;
      var rng = LF.mulberry32 ? LF.mulberry32(0xC0FFEE) : null;
      var len = Math.floor(c.sampleRate * 0.5);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = rng ? rng() * 2 - 1 : 0;
      return noiseBuf;
    }
    /* o: { type, freq, freqEnd, dur, vol, when, attack } */
    function tone(o) {
      var c = ctx;
      if (!c) return;
      var t0 = c.currentTime + (o.when || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), t0 + o.dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t0 + (o.attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t0); osc.stop(t0 + o.dur + 0.05);
    }
    /* o: { dur, vol, when, freq, q, type } — noise lewat filter. */
    function noise(o) {
      var c = ctx, buf = getNoise();
      if (!c || !buf) return;
      var t0 = c.currentTime + (o.when || 0);
      var src = c.createBufferSource();
      src.buffer = buf; src.loop = true;
      var f = c.createBiquadFilter();
      f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1200; f.Q.value = o.q || 1;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.vol || 0.15, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(t0); src.stop(t0 + o.dur + 0.05);
    }
    function arp(notes, step, dur, vol, type) {
      for (var i = 0; i < notes.length; i++) {
        tone({ type: type || 'triangle', freq: notes[i], dur: dur, vol: vol, when: i * step });
      }
    }
    var SYNTH = {
      click: function () { tone({ type: 'square', freq: 800, freqEnd: 600, dur: 0.05, vol: 0.08 }); },
      tileWood: function () {
        tone({ type: 'triangle', freq: 190, freqEnd: 90, dur: 0.09, vol: 0.22 });
        noise({ dur: 0.05, vol: 0.12, freq: 700, type: 'lowpass' });
      },
      tileGold: function () {
        tone({ type: 'sine', freq: 1320, dur: 0.22, vol: 0.14 });
        tone({ type: 'sine', freq: 1980, dur: 0.3, vol: 0.08, when: 0.02 });
      },
      invalid: function () { tone({ type: 'sawtooth', freq: 140, freqEnd: 110, dur: 0.18, vol: 0.07 }); },
      forge: function () {
        arp([523, 659, 784], 0.09, 0.12, 0.16, 'sine');
        tone({ type: 'sine', freq: 784, dur: 0.2, vol: 0.18, when: 0.18 });
        noise({ dur: 0.35, vol: 0.1, freq: 2500, when: 0.05 });
      },
      bossHit: function () {
        tone({ type: 'square', freq: 95, freqEnd: 55, dur: 0.22, vol: 0.25 });
        noise({ dur: 0.15, vol: 0.18, freq: 400, type: 'lowpass' });
      },
      chapterClear: function () { arp([523, 659, 784, 1047], 0.11, 0.18, 0.16); },
      victory: function () {
        arp([523, 659, 784, 1047, 784, 1047, 1319], 0.13, 0.22, 0.16);
        tone({ type: 'sine', freq: 2637, dur: 0.5, vol: 0.05, when: 0.8 });
      },
      shuffle: function () {
        noise({ dur: 0.06, vol: 0.14, freq: 1800 });
        noise({ dur: 0.06, vol: 0.12, freq: 1400, when: 0.07 });
        noise({ dur: 0.08, vol: 0.14, freq: 2200, when: 0.14 });
      },
      relic: function () {
        tone({ type: 'sine', freq: 880, dur: 0.6, vol: 0.14 });
        tone({ type: 'sine', freq: 1318, dur: 0.6, vol: 0.08, when: 0.03 });
        tone({ type: 'sine', freq: 1760, dur: 0.4, vol: 0.05, when: 0.06 });
      }
    };
    var audio = {
      muted: muted,
      play: function (name) {
        if (muted || !SYNTH[name]) return;
        if (!ctx || ctx.state !== 'running') return; /* belum aktif: no-op */
        try { SYNTH[name](); } catch (e) { /* suara gagal: game tetap jalan */ }
      },
      setMuted: function (m) {
        muted = !!m;
        audio.muted = muted;
        if (onMuteChange) { try { onMuteChange(muted); } catch (e) { /* abaikan */ } }
        return muted;
      },
      /* Dipanggil input pada interaksi pertama (pointerdown/keydown). */
      unlock: function () { resume(); return !!ctx; }
    };
    return audio;
  };
  /* ================= INPUT ================= */
  /* Prioritas material bila huruf kembar di rak. */
  var MATERIAL_RANK = { CRYSTAL: 3, GOLD: 2, EMBER: 1, WOOD: 0 };
  LF.createInput = function (game) {
    var noop = { destroy: function () {} };
    if (!game || !game.actions) return noop;
    var audio = game.audio || null;
    /* Sambung callback mute main.js (satu kali): main.js boleh memberi
     * onMuteChange lewat createAudio({onMuteChange}) ATAU game.onMuteChange
     * — jangan keduanya, supaya label tak update dobel. */
    if (audio && audio.setMuted && typeof game.onMuteChange === 'function' && !audio._muteWired) {
      var origSetMuted = audio.setMuted;
      audio.setMuted = function (m) {
        var r = origSetMuted(m);
        try { game.onMuteChange(r); } catch (e) { /* abaikan */ }
        return r;
      };
      audio._muteWired = true;
    }
    if (!HAS_DOM) return noop;
    function play(name) { if (audio && audio.play) audio.play(name); }
    /* Cari ubin terbaik untuk huruf: belum dipilih, bukan LOCKED,
     * material tertinggi; seri -> urutan rak paling awal. */
    function pickTileUid(letter) {
      var eng = game.engine;
      if (!eng || !eng.state || !eng.state.rack) return null;
      var rack = eng.state.rack, sel = eng.state.selectedUids || [];
      var best = null, bestRank = -1;
      for (var i = 0; i < rack.length; i++) {
        var t = rack[i];
        if (t.letter !== letter || t.status === 'LOCKED') continue;
        if (sel.indexOf(t.uid) >= 0) continue;
        var r = MATERIAL_RANK[t.material] || 0;
        if (r > bestRank) { bestRank = r; best = t; }
      }
      return best ? best.uid : null;
    }
    function tileMaterial(uid) {
      var rack = (game.engine && game.engine.state && game.engine.state.rack) || [];
      for (var i = 0; i < rack.length; i++) if (rack[i].uid === uid) return rack[i].material;
      return 'WOOD';
    }
    function tileSound(mat) { play(mat === 'GOLD' || mat === 'CRYSTAL' ? 'tileGold' : 'tileWood'); }
    function selectLetter(letter) {
      var uid = pickTileUid(letter);
      if (!uid) { play('invalid'); return; }
      var mat = tileMaterial(uid);
      game.actions.selectTile(uid);
      tileSound(mat);
    }
    function deselectLast() {
      var sel = (game.engine && game.engine.state && game.engine.state.selectedUids) || [];
      if (!sel.length) return;
      game.actions.deselectTile(sel[sel.length - 1]);
      play('click');
    }
    function relicOffer() {
      if (game.relicOffer && game.relicOffer.length) return game.relicOffer;
      if (game.engine && game.engine.getRelicOffer) return game.engine.getRelicOffer();
      return [];
    }
    function onKeyDown(e) {
      if (audio && audio.unlock) audio.unlock();
      var k = e.key || '', upper = k.toUpperCase();
      /* Space / Enter / Tab: selalu preventDefault (anti klik-ganda tombol fokus). */
      if (k === ' ' || k === 'Enter' || k === 'Tab') e.preventDefault();
      if (k === 'Tab') { game.actions.toggleGrimoire(); return; }
      var screen = game.screen || 'play';
      if (screen === 'title') {
        if (k === 'Enter') game.actions.startStandard();
        return; /* di title hanya Enter aktif; DAILY SEED via klik mouse */
      }
      if (screen === 'victory' || screen === 'gameover') {
        if (upper === 'R') { play('click'); game.actions.playAgain(); }
        return;
      }
      if (screen === 'relic') {
        if (k === '1' || k === '2' || k === '3') { var idx = Number(k) - 1;
          if (relicOffer()[idx]) { game.relicHighlight = idx; play('click'); if (game.renderer) game.renderer.render(); } }
        else if (k === 'Enter') { var pick = relicOffer()[game.relicHighlight || 0];
          if (pick) { play('relic'); game.actions.chooseRelic(pick.id); } }
        return;
      }
      /* screen 'play' (dan fallback): */
      if (upper === 'G') { game.actions.toggleGrimoire(); return; }
      if (k === 'Backspace') { e.preventDefault(); deselectLast(); return; }
      if (k === 'Enter') { game.actions.forgeWord(); return; }
      if (k === ' ') { play('shuffle'); game.actions.shuffle(); return; }
      if (/^[A-Z]$/.test(upper) && k.length === 1) selectLetter(upper);
      /* tombol lain diabaikan */
    }
    /* Fallback id tombol -> data-action (bila renderer hanya pakai id). */
    var ID_ACTIONS = {
      'btn-forge': 'forge', 'btn-shuffle': 'shuffle',
      'btn-grimoire': 'grimoire', 'btn-mute': 'mute',
      'btn-standard': 'standard', 'btn-daily': 'daily',
      'btn-play-again': 'play-again', 'grimoire-close': 'grimoire-close'
    };
    function runAction(action, el) {
      switch (action) {
        case 'forge': game.actions.forgeWord(); break;
        case 'shuffle': play('shuffle'); game.actions.shuffle(); break;
        case 'grimoire': case 'grimoire-close': game.actions.toggleGrimoire(); break;
        case 'standard': play('click'); game.actions.startStandard(); break;
        case 'daily': play('click'); game.actions.startDaily(); break;
        case 'mute': game.actions.toggleMute(); break;
        case 'play-again': play('click'); game.actions.playAgain(); break;
        case 'relic': {
          var id = el.getAttribute('data-relic-id');
          if (id) { play('relic'); game.actions.chooseRelic(id); }
          break;
        }
        default: return false;
      }
      return true;
    }
    function blurActive() {
      if (document.activeElement && document.activeElement.blur) {
        try { document.activeElement.blur(); } catch (e) { /* abaikan */ }
      }
    }
    function onClick(e) {
      if (audio && audio.unlock) audio.unlock();
      var t = e.target;
      if (!t || !t.closest) return;
      var actEl = t.closest('[data-action]');
      if (actEl) { runAction(actEl.getAttribute('data-action'), actEl); blurActive(); return; }
      var idEl = t.closest('button, [id]');
      if (idEl && idEl.id && ID_ACTIONS[idEl.id]) {
        runAction(ID_ACTIONS[idEl.id], idEl); blurActive(); return;
      }
      var uidEl = t.closest('[data-uid]');
      if (uidEl) {
        var uid = uidEl.getAttribute('data-uid');
        if (uidEl.closest('#word-book')) { game.actions.deselectTile(uid); play('click'); }
        else if (uidEl.closest('#rack')) { game.actions.selectTile(uid); tileSound(tileMaterial(uid)); }
        blurActive();
        return;
      }
      if (t.closest('button')) blurActive(); /* klik tombol lain: tetap blur */
    }
    function onPointerDown() { if (audio && audio.unlock) audio.unlock(); }

    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('click', onClick, false);
    document.addEventListener('pointerdown', onPointerDown, false);

    return {
      destroy: function () {
        window.removeEventListener('keydown', onKeyDown, true);
        document.removeEventListener('click', onClick, false);
        document.removeEventListener('pointerdown', onPointerDown, false);
      }
    };
  };

  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
