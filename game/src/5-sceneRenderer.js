/* LEXICON FORGE - 5-sceneRenderer.js (Tahap 3, Builder B). DOM murni dari
 * state + partikel visual murni + tekstur baker bila tersedia. 100%
 * statis, tanpa network/font. API: LF.createRenderer(game) -> { render(),
 * showScreen(name), setToast(msg), setShake(on) }. render() murni dari
 * state; partikel & floater hanya baca state/log — tak sentuh engine/skor. */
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
  var SCREENS = { title: 'screen-title', play: 'screen-play', relic: 'screen-relic',
    victory: 'screen-victory', gameover: 'screen-gameover' };
  var BOSS_MAX_HP = (LF.BOSS && LF.BOSS.hp) || 450;

  /* ----- asset baker (Builder A): tekstur nyata, fallback CSS bila null ----- */
  var bakerInst = null, bakerTried = false, spriteCache = {};
  function baker() { if (bakerTried) return bakerInst; bakerTried = true;
    try { if (typeof LF.createAssetBaker === 'function') { bakerInst = LF.createAssetBaker(20261205); if (bakerInst && bakerInst.supported === false) bakerInst = null; } } catch (e) { bakerInst = null; } return bakerInst; }
  function tex(name) { /* data-URL PNG baker untuk kunci [data-tex], atau null */
    var b = baker(); if (!b) return null;
    try {
      if (name === 'bg-workshop') return b.backdrop(1180, 720);
      if (name === 'bg-grimoire') return b.grimoire(300, 300);
      if (name === 'bg-parchment') return b.parchment(1100, 170);
      if (name === 'bg-grimoire-open') return b.grimoireOpen(720, 170);
      if (name === 'bg-parchment-tall') return b.parchment(660, 430);
      if (name === 'boss-golem') return b.golem(1120, 210);
      if (name === 'wood') return b.wood(256);
      if (name.indexOf('relic-') === 0) return b.relicArt(name.slice(6), 340, 180);
    } catch (e) { return null; }
    return null;
  }
  function sprite(kind) { if (spriteCache[kind]) return spriteCache[kind]; var b = baker(), v = null;
    try { if (b && typeof b.sprite === 'function') v = b.sprite(kind); } catch (e) { v = null; }
    spriteCache[kind] = v; return v; }
  /* ----- boss baker prosedural (11-bossBaker.js); golem 100% prosedural ----- */
  var bsInst = null, bsTried = false;
  function bossBaker() { if (bsTried) return bsInst; bsTried = true;
    try { if (typeof LF.createBossBaker === 'function') bsInst = LF.createBossBaker(20261205); } catch (e) { bsInst = null; } return bsInst; }
  /* ----- sanctuary baker prosedural (9-sanctuaryBaker.js); fallback null ----- */
  var sancInst = null, sancTried = false, lastOkey = '';
  function sanctuary() { if (sancTried) return sancInst; sancTried = true;
    try { if (typeof LF.createSanctuaryBaker === 'function') sancInst = LF.createSanctuaryBaker(20261205); } catch (e) { sancInst = null; } return sancInst; }
  /* ----- gameplay baker prosedural (10-gameplayBaker.js); fallback null ----- */
  var gpInst = null, gpTried = false;
  function gameplay() { if (gpTried) return gpInst; gpTried = true;
    try { if (typeof LF.createGameplayBaker === 'function') gpInst = LF.createGameplayBaker(20261205); } catch (e) { gpInst = null; } return gpInst; }
  /* ----- victory baker prosedural (8-victoryBaker.js); fallback null ----- */
  var vcInst = null, vcTried = false;
  function victory() { if (vcTried) return vcInst; vcTried = true;
    try { if (typeof LF.createVictoryBaker === 'function') vcInst = LF.createVictoryBaker(20261205); } catch (e) { vcInst = null; } return vcInst; }
  function applyBaker() {
    if (typeof document === 'undefined' || !baker()) return;
    var els = document.querySelectorAll('[data-tex]');
    for (var i = 0; i < els.length; i++) {
      if (els[i].dataset.spriteApplied) continue;
      var key = els[i].getAttribute('data-tex');
      if (key === 'boss-golem') { var bb = bossBaker(), g = bb ? bb.drawObsidianGolem(1120, 210) : null;
        if (g) { els[i].style.backgroundImage = 'url("' + g + '")'; els[i].style.backgroundSize = 'cover'; els[i].dataset.texApplied = key; continue; } }
      if (els[i].dataset.texApplied === key) continue;
      var t = tex(key);
      if (t) { els[i].style.backgroundImage = 'url("' + t + '")'; els[i].dataset.texApplied = key; }
    }
  }

  /* ----- partikel visual murni (RNG sendiri, seed tetap) ----- */
  var rngState = 20261205;
  function rnd() { /* mulberry32 deterministik, tidak sentuh engine */
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  var fxStarted = false, fxTick = 0;
  function spawnFx(cls, xPct, yPx, dx, dy) {
    var layer = document.getElementById('fx-layer');
    if (!layer) return;
    if (layer.childNodes.length > 60) layer.removeChild(layer.firstChild);
    var s = document.createElement('span');
    s.className = cls;
    s.style.left = xPct + '%';
    if (yPx != null) s.style.top = yPx + 'px'; else s.style.bottom = '0px';
    if (dx != null) { s.style.setProperty('--dx', dx + 'px'); s.style.setProperty('--dy', dy + 'px'); }
    var sp = cls === 'fx-smoke' ? sprite('smoke') : (cls === 'fx-spark' ? sprite('spark') : (cls === 'fx-fw' ? null : sprite('ember')));
    if (sp) { s.style.backgroundImage = 'url("' + sp + '")'; s.style.backgroundSize = 'cover'; }
    s.addEventListener('animationend', function () { if (s.parentNode) s.parentNode.removeChild(s); });
    layer.appendChild(s);
  }
  function startFx(game) {
    if (fxStarted || typeof document === 'undefined') return;
    fxStarted = true;
    setInterval(function () {
      var scr = game.screen || 'title';
      if (scr === 'play') {
        fxTick++;
        if (fxTick % 4 === 0) spawnFx('fx-smoke', 30 + rnd() * 40, null);
        else { spawnFx(rnd() < 0.75 ? 'fx-ember' : 'fx-spark', 8 + rnd() * 84, null);
          spawnFx('fx-ember', 8 + rnd() * 84, null); }
      } else if (scr === 'victory') {
        for (var b = 0; b < 2; b++) { var bx = 15 + rnd() * 70, by = 60 + rnd() * 220, n = b ? 8 : 12;
          for (var i = 0; i < n; i++) { var a = rnd() * Math.PI * 2, r = (b ? 30 : 40) + rnd() * (b ? 70 : 90);
            spawnFx('fx-fw', bx, by, Math.cos(a) * r, Math.sin(a) * r); } }
      } else if (scr === 'relic') { /* debu/ember + lilin di sanctuary (Tahap 3.4) */
        fxTick++;
        if (fxTick % 3 === 0) spawnFx('fx-smoke', 30 + rnd() * 40, null);
        else { spawnFx(rnd() < 0.7 ? 'fx-ember' : 'fx-spark', 10 + rnd() * 80, null);
          spawnFx('fx-ember', 10 + rnd() * 80, null); }
      }
    }, 420);
  }

  function relicById(id) {
    var all = LF.RELICS || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function asRelic(r) { if (!r) return null; return (typeof r === 'string') ? relicById(r) : r; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  LF.createRenderer = function (game) {
    game = game || {};
    var lastDmgKey = '', beamTimer = null;
    startFx(game);
    function $(id) { if (typeof document === 'undefined') return null; return document.getElementById(id); }
    function setText(id, text) { var el = $(id); if (el) el.textContent = text; }
    function tileByUid(st, uid) {
      for (var i = 0; i < st.rack.length; i++) if (st.rack[i].uid === uid) return st.rack[i];
      return null;
    }
    function currentWord(st) {
      var w = '';
      for (var i = 0; i < st.selectedUids.length; i++) { var t = tileByUid(st, st.selectedUids[i]); if (t) w += t.letter; }
      return w;
    }
    function syncScreens() {
      var name = game.screen || 'title';
      for (var key in SCREENS) { var el = $(SCREENS[key]); if (el) el.hidden = (key !== name); }
      var end = $('end-panel'); /* ledger + play-again: dipakai victory & gameover */
      if (end) end.hidden = !(name === 'victory' || name === 'gameover');
    }
    function showScreen(name) { if (!SCREENS[name]) return; game.screen = name; syncScreens(); }
    function setToast(msg) { var el = $('toast'); if (!el) return; el.textContent = msg || ''; el.hidden = !msg; }
    function setShake(on) { var el = $('word-book'); if (el) el.classList.toggle('shake', !!on); }

    function renderHud(st) {
      var ch = (LF.CHAPTERS && LF.CHAPTERS[st.chapterIndex]) || null;
      var chName = ch ? ch.name : ('Chapter ' + (st.chapterIndex + 1));
      setText('hud-chapter', 'CHAPTER ' + (st.chapterIndex + 1) + '/5'); setText('hud-score', 'SCORE: ' + st.score.toLocaleString('en-US'));
      setText('hud-combo', (st.chapterIndex === 4 ? 'OVERDRIVE x' : 'COMBO: x') + st.combo); setText('hud-seed', 'Seed #' + st.seed);
      if (st.chapterIndex < 4 && ch && ch.targetScore) setText('hud-target', 'Target: ' + st.chapterScore + ' / ' + ch.targetScore);
      else setText('hud-target', 'Boss: ' + st.bossHp + ' / ' + BOSS_MAX_HP + ' HP');
      setText('relic-chapter', 'Chapter ' + (st.chapterIndex + 1) + '/5 CLEARED'); setText('relic-score', 'Score ' + st.score);
      var word = currentWord(st);
      var theme = (word.length >= 3 && LF.themeOf) ? LF.themeOf(word) : null;
      setText('hud-theme', theme ? 'THEME: ' + theme + ' +50%' : 'THEME: -');
    }
    function renderBoss(st) {
      var wrap = $('boss-hp-wrap');
      if (!wrap) return;
      wrap.hidden = st.chapterIndex !== 4; /* boss bar hanya Chapter 5 */
      var sp = $('screen-play'); /* mode boss: padatkan meja supaya muat 720px */
      if (sp) sp.classList.toggle('boss-fight', st.chapterIndex === 4);
      var fill = $('boss-hp-fill');
      var pct = Math.max(0, Math.min(100, Math.round(st.bossHp / BOSS_MAX_HP * 100)));
      if (fill) fill.style.width = pct + '%';
      setText('boss-hp-text', st.bossHp + ' / ' + BOSS_MAX_HP + ' HP');
      var br = $('boss-relics'); if (br) { var rn = []; for (var ri = 0; ri < st.ownedRelics.length; ri++) { var rr2 = asRelic(st.ownedRelics[ri]); if (rr2) rn.push(rr2.name); } br.textContent = rn.length ? 'RELICS: ' + rn.join('  •  ') : 'RELICS: —'; }
      /* Damage floater + sinar sihir dari entri log kata TERAKHIR chapter 5
       * (skor kata = damage boss). Baca-saja, tanpa mutasi engine. */
      var last = null;
      if (st.log) for (var i = st.log.length - 1; i >= 0; i--) {
        if (st.log[i].type === 'word' && st.log[i].chapter === 5) { last = st.log[i]; break; }
      }
      if (last) {
        var key = last.word + ':' + last.score;
        if (key !== lastDmgKey) {
          lastDmgKey = key;
          var dmg = $('dmg-float');
          if (dmg) {
            dmg.textContent = (last.score >= 300 ? 'CRITICAL SPELL! -' : 'SPELL HIT! -') + last.score;
            dmg.classList.remove('show'); void dmg.offsetWidth; dmg.classList.add('show');
          }
          var beam = $('spell-beam');
          if (beam) {
            beam.classList.remove('beam-on'); void beam.offsetWidth; beam.classList.add('beam-on');
            var bb2 = bossBaker(); if (bb2) beam.style.backgroundImage = 'url("' + bb2.drawBossBeam(360, 300) + '")';
            if (beamTimer) clearTimeout(beamTimer);
            beamTimer = setTimeout(function () { beam.classList.remove('beam-on'); }, 950);
          }
        }
      }
    }
    function tileButton(t, inBook) {
      var cls = 'tile mat-' + t.material.toLowerCase();
      if (t.status === 'LOCKED') cls += ' is-locked';
      if (t.status === 'BURNING') cls += ' is-burning';
      var pts = (LF.letterValue ? LF.letterValue(t.letter) : 0) * ((LF.MATERIALS && LF.MATERIALS[t.material]) ? LF.MATERIALS[t.material].mult : 1);
      var sub = String(pts); /* angka poin ubin (letterValue x mult material) */
      if (t.status === 'LOCKED') sub = 'LOCKED'; if (t.status === 'BURNING') sub = pts + ' BURN ' + t.burnTurnsLeft;
      var dis = (t.status === 'LOCKED' && !inBook) ? ' disabled' : '';
      return '<button type="button" class="' + cls + '"' +
        ' data-uid="' + esc(t.uid) + '" data-letter="' + esc(t.letter) + '"' +
        ' data-material="' + esc(t.material) + '" data-status="' + esc(t.status) + '"' + dis + '>' +
        '<span class="tile-letter">' + esc(t.letter) + '</span>' +
        '<span class="tile-sub">' + esc(sub) + '</span></button>';
    }
    function renderBookAndRack(st) {
      var book = $('word-book'), rack = $('rack'), selected = {}, html = '';
      for (var i = 0; i < st.selectedUids.length; i++) selected[st.selectedUids[i]] = true;
      for (var j = 0; j < st.selectedUids.length; j++) {
        var t = tileByUid(st, st.selectedUids[j]); if (t) html += tileButton(t, true);
      }
      if (book) book.innerHTML = html || '<span class="book-empty">Tap rack tiles to forge a word.</span>';
      var rackHtml = '';
      for (var k = 0; k < st.rack.length; k++) {
        if (selected[st.rack[k].uid]) continue;
        rackHtml += tileButton(st.rack[k], false);
      }
      if (rack) rack.innerHTML = rackHtml;
    }
    function renderRelics() {
      var box = $('relic-cards');
      if (!box) return;
      var offer = game.relicOffer || [];
      if (!offer.length) { box.innerHTML = '<p class="muted">No relic offer yet.</p>'; game.relicHighlight = null; return; }
      var okey = offer.map(function (r) { return (typeof r === 'string') ? r : ((r && r.id) || ''); }).join(',');
      if (okey !== lastOkey) { lastOkey = okey; game.relicHighlight = null; } /* tawaran baru -> sorotan lama hangus */
      var html = '';
      for (var i = 0; i < offer.length; i++) {
        var r = asRelic(offer[i]);
        if (!r) continue;
        html += '<button type="button" class="relic-card sanctuary-card' + (game.relicHighlight === i ? ' is-highlighted' : '') + '" data-action="relic" data-relic-id="' + esc(r.id) + '">' +
          '<span class="relic-name"><strong>' + esc(r.name) + '</strong></span>' +
          '<span class="relic-desc">' + esc(r.desc) + '</span>' +
          '<i class="relic-spark a"></i><i class="relic-spark b"></i></button>';
      }
      box.innerHTML = html;
      var sb = sanctuary(), sr = $('screen-relic'); /* kartu + backdrop prosedural sanctuary */
      if (sr && !sr.dataset.sanctuaryBg && sb) { var bg = sb.backdrop(1280, 720); if (bg) { sr.style.backgroundImage = 'url("' + bg + '")'; sr.dataset.sanctuaryBg = '1'; } }
      var cards = box.querySelectorAll('.relic-card');
      for (var k = 0; k < cards.length; k++) {
        var cid = cards[k].getAttribute('data-relic-id') || '', curl = sb ? sb.card(cid) : null;
        cards[k].style.setProperty('--glow', (LF.RELIC_GLOW || {})[cid] || '#ff9a2e'); /* aura selected warna relic */
        if (curl && cards[k].dataset.sanctuaryApplied !== cid) { cards[k].style.backgroundImage = 'url("' + curl + '")'; cards[k].dataset.sanctuaryApplied = cid; }
      }
    }
    function fallbackRank(score) {
      if (score >= 10000) return 'Forge Master';
      if (score >= 5000) return 'Master Smith';
      if (score >= 2000) return 'Journeyman';
      if (score >= 500) return 'Apprentice';
      return 'Novice';
    }
    function renderLedger(st) {
      var stats = game.stats || {}, longest = stats.longestWord || '';
      if (!longest && st.log) {
        for (var i = 0; i < st.log.length; i++) {
          if (st.log[i].word && st.log[i].word.length > longest.length) longest = st.log[i].word;
        }
      }
      var chapters = (stats.chaptersCleared != null) ? stats.chaptersCleared
        : (st.phase === 'victory' ? 5 : st.chapterIndex);
      setText('ledger-score', (stats.score != null ? stats.score : st.score).toLocaleString('en-US'));
      setText('ledger-longest', longest ? longest.toUpperCase() + ' (' + longest.length + ')' : '-');
      setText('ledger-combo', 'x' + (stats.bestCombo != null ? stats.bestCombo : st.combo) + ' 🔥 OVERDRIVE');
      setText('ledger-chapters', String(chapters) + ' / 5 ⚑');
      var rank = stats.rank || fallbackRank(st.score);
      setText('ledger-rank', rank);
      setText('ledger-motto', rank === 'S' ? 'FORGE MASTERED!' : String(fallbackRank(st.score)).toUpperCase() + '!');
    }
    function renderGrimoire(st) {
      var modal = $('grimoire-modal');
      if (modal) modal.hidden = !game.grimoireOpen;
      var themes = $('grimoire-themes');
      if (themes) {
        var names = ['FIRE', 'NATURE', 'ARCANE', 'METAL'], html = '';
        for (var i = 0; i < names.length; i++) html += '<li>' + names[i] + ' - themed words score +50%</li>';
        themes.innerHTML = html;
      }
      var mats = $('grimoire-materials');
      if (mats) mats.innerHTML = '<li>WOOD - x1 points</li><li>GOLD - x2 points</li>' +
        '<li>EMBER - +FIRE, feeds the forge</li><li>CRYSTAL - x3 points</li>';
      var relics = $('grimoire-relics');
      if (relics) {
        if (!st.ownedRelics.length) relics.innerHTML = '<li>No relics yet - clear a chapter to choose one.</li>';
        else {
          var rh = '';
          for (var j = 0; j < st.ownedRelics.length; j++) {
            var r = asRelic(st.ownedRelics[j]);
            if (r) rh += '<li><strong>' + esc(r.name) + '</strong> - ' + esc(r.desc) + '</li>';
          }
          relics.innerHTML = rh;
        }
      }
    }
    function renderLabels(st) {
      setText('seed-label', 'Seed: ' + st.seed);
      setText('daily-seed-label', game.dailySeed != null ? 'Daily seed: ' + game.dailySeed : 'Daily seed: -');
      var mute = $('btn-mute');
      if (mute) mute.textContent = game.muted ? 'UNMUTE' : 'MUTE';
    }
    /* ----- boss chamber (11-bossBaker.js): latar vulkanik + rak transparan ----- */
    function applyBoss(st) { var sp = $('screen-play'); if (!sp) return; var bb = bossBaker();
      if (st.chapterIndex !== 4) { if (sp.dataset.bossBg) { delete sp.dataset.bossBg; delete sp.dataset.gpBg; var rk0 = $('rack'); if (rk0) delete rk0.dataset.gpRack; } return; }
      if (!bb) return; if (!sp.dataset.bossBg) { var c = bb.bakeBossChamber(1280, 720); if (c) { sp.style.backgroundImage = 'url("' + c + '")'; sp.style.backgroundSize = '100% 100%'; sp.dataset.bossBg = '1'; } }
      var rk = $('rack'); if (rk) rk.style.backgroundImage = 'none'; }
    /* ----- gameplay baker (10-gameplayBaker.js): meja + HUD + buku + rak ----- */
    function applyGameplay() { var g = gameplay(); if (!g || typeof document === 'undefined') return;
      var sp = $('screen-play'); if (sp && !sp.dataset.gpBg) { var t = g.bakeWorkshopTable(1280, 720); if (t) { sp.style.backgroundImage = 'url("' + t + '")'; sp.style.backgroundSize = '100% 100%'; sp.dataset.gpBg = '1'; } }
      var hd = $('hud'); if (hd && !hd.dataset.gpHud) { var h = g.drawTopHUD(1140, 56); if (h) { hd.style.backgroundImage = 'url("' + h + '")'; hd.style.backgroundSize = '100% 100%'; hd.dataset.gpHud = '1'; } }
      var bk = $('word-book'); if (bk && !bk.dataset.gpBook) { var b = g.drawOpenGrimoire(580, 330); if (b) { bk.style.backgroundImage = 'url("' + b + '")'; bk.dataset.gpBook = '1'; } }
      var rk = $('rack'); if (rk && !rk.dataset.gpRack) { var r = g.drawTileRackAndControls(1140, 96); if (r) { rk.style.backgroundImage = 'url("' + r + '")'; rk.style.backgroundSize = '100% 100%'; rk.dataset.gpRack = '1'; } } }
    /* ----- victory baker (8-victoryBaker.js): bengkel + rune + frame + laurel ----- */
    function applyVictory(st) { var v = victory(); if (!v || typeof document === 'undefined') return;
      var app = $('app'), ep = $('end-panel'), rk = $('ledger-rank');
      if (st.phase === 'victory') {
        if (app && !app.dataset.victoryBg) { var bg = v.bakeWorkshopBackdrop(1280, 720), fx = v.drawArcaneBackdropFX(1280, 720); if (bg && fx) { app.style.backgroundImage = 'url("' + fx + '"), url("' + bg + '")'; app.style.backgroundSize = '100% 100%, 100% 100%'; app.dataset.victoryBg = '1'; } }
        if (ep && !ep.dataset.frameApplied) { var fr = v.bakeLedgerFrame(620, 560);
          if (fr) { ep.style.backgroundImage = 'url("' + fr + '")'; ep.dataset.frameApplied = '1'; } } }
      else { if (app && app.dataset.victoryBg) { app.style.backgroundImage = ''; app.style.backgroundSize = ''; delete app.dataset.victoryBg; delete app.dataset.texApplied; }
        if (ep && ep.dataset.frameApplied) { ep.style.backgroundImage = ''; delete ep.dataset.frameApplied; } }
      if (rk && !rk.dataset.laurel) { var lb = v.drawLaurelBadge(220, 220); if (lb) { rk.style.backgroundImage = 'url("' + lb + '")'; rk.dataset.laurel = '1'; } } }
    /* ----- render utama: fungsi murni dari state ----- */
    function render() {
      var st = null;
      if (game.engine && game.engine.getState) {
        try { st = game.engine.getState(); } catch (e) { st = null; }
      }
      if (!st) st = { seed: (game.seed != null ? game.seed : 0), chapterIndex: 0, score: 0,
        chapterScore: 0, bossHp: BOSS_MAX_HP, combo: 1, rack: [], selectedUids: [],
        ownedRelics: [], phase: 'play', wordsThisChapter: 0, log: [] };
      syncScreens();
      renderHud(st); renderBoss(st); renderBookAndRack(st); renderRelics();
      renderLedger(st); renderGrimoire(st); renderLabels(st); applyBaker(); applyBoss(st); applyGameplay(); applyVictory(st);
    }
    return { render: render, showScreen: showScreen, setToast: setToast, setShake: setShake };
  };
  if (typeof globalThis !== 'undefined') globalThis.LF = LF;
  if (typeof module !== 'undefined' && module.exports) module.exports = LF;
})();
