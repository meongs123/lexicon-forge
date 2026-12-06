# LEXICON FORGE

> **Every letter you forge burns — the rack never forgives a wasted word.**

A word game for the make.fun bounty
`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
("Build a Word Game People Want to Play").
Forge words from a letter rack across 5 chapters, pick a relic after each
chapter clear, and defeat the Obsidian Golem in Chapter 5.

![Cover — PROPANE in the book](screenshots/01-cover-lexicon-forge.png)

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/meongs123/lexicon-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/meongs123/lexicon-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## Play

Open `game/index.html` in a browser (or serve `game/` — `node serve.ts`
serves it on http://localhost:8080). 100% offline: no network, no external
fonts, no build step. Sound is synthesized Web Audio, no audio files.

## How to play

1. Tap rack tiles (or type A–Z) to build a word of **3–8 letters**, then
   **FORGE** it (Enter / FORGE WORD button).
2. Valid words score; **themed words score +50%** (FIRE / NATURE / ARCANE /
   METAL — see the Grimoire with G). Invalid words cost nothing — no points,
   no streak penalty, just a shake and a toast.
3. Clear each chapter target to **choose 1 of 3 relics**. Chapter 5: defeat
   the **Obsidian Golem (450 HP)** — word damage hits the boss.
4. **Burning tiles fade in 2 turns** — use them or lose them (+25 each when
   used). **Locked tiles** open when a neighbouring tile is used.
5. Combo climbs x1 → x6 with consecutive valid words; SHUFFLE (Space) resets
   the combo unless you hold Steady Hand.

## Controls

| Input | Action |
|---|---|
| A–Z | Pick the matching rack tile (CRYSTAL > GOLD > EMBER > WOOD on ties) |
| Backspace | Return the last picked tile to the rack |
| Enter | Forge the word in the book |
| Space | Shuffle the rack |
| G / Tab | Open / close the Grimoire |
| 1 / 2 / 3 | Pick a relic on the relic screen (or click the card) |
| R | Play again on the victory screen |
| Mouse | Click rack tiles, book tiles, and all buttons |

Modes: **Standard Game** (random seed, or `?seed=N`) and **Daily Seed**
(today's UTC date as seed, `?mode=daily`). Replay a run exactly with its
seed — the game is fully deterministic per seed.

## The twist, in one sentence

Every letter you forge burns: burning tiles fade in two turns, themed words
pay +50%, and the combo you carry into Chapter 5 decides whether the Golem
falls in one word or five.

## Verified numbers (QC FINAL keseluruhan round Tahap 3.3, 6 Des 2026 ~03:20–03:45 WIB)

Independent QC/E2E in headless Chromium (CDP, `node serve.ts` port 8080).
Harness E2E direkonstruksi (`/tmp/lfqc/qc-t31.mjs` — file lama hilang saat
`/tmp` dibersihkan VM restart; checks mengikuti `qc-report-tahap3.md` §2
+ adaptasi input relic baru 1/2/3+Enter):

- Logic probe `tests/logic-probe.js`: **9/9 categories, 44/44 sub-checks,
  exit 0**.
- E2E (harness rekonstruksi, 34 checks): **33/34 PASS**; satu-satunya
  gagal B4b = artefak run stepwise yang diketahui (11,783 Rank A by
  design), dibuktikan ulang oleh retest bot murni (12,741 Rank S).
  Checks baru: klik kartu relic (mouse) PASS + input relic keyboard
  (2 sorot + Enter konfirmasi) PASS.
- Autoplay (`__LEXICON_BOT__`) to Victory, 3 seeds: **20261205 → 11,983
  (Rank A, longest ZINNIA, 25 words)**, **7 → 10,833 (Rank A, longest
  UNFAIR, 25 words)**, **123456 → 11,851 (Rank A, longest STUDENT,
  26 words)**. Best combo x6 in all three; ledger matches engine stats
  exactly in all three.
- Determinism, seed 20261205, two fresh browser sessions: `serialize()`
  **byte-identical**, sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 bytes) — **unchanged since Tahap 2**.
- Best run (bot): **seed 999 → 12,741, Rank S, longest PROPANE, best
  combo x6, 5/5 chapters**.
- Sprite cleanup (lihat Tahap 3.3 lanjutan): `7-spriteLoader.js` dan
  `game/assets/` **sudah dihapus** — 0 referensi sprite/PNG di
  `game/src`, `index.html`, dan CSS (hanya `sprite()` partikel prosedural
  baker: ember/smoke/spark/rune). Golem + 12 relic kini 100% prosedural
  (baker 8/9/10/11). Semua layar `scrollHeight` **720** di 1280×720
  (play, relic, boss, victory — **scrollbar victory 23px SUDAH HILANG**).
- Console errors / page errors / failed requests: **0 / 0 / 0** in every
  session (favicon now inline, no 404).
- Vendor `vendor/makefun-game.ts` byte-identical to the kit starter
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).

Known balance note (measured, not changed): the boss (450 HP) falls to the
first Chapter 5 word in 6 of 8 seeds, because the x6 combo carries over
from Chapter 4 — average first-word damage 665.6 (148% of boss HP).
QC recommends resetting the combo on entering Chapter 5; that is a balance
decision for the user, not a QC fix.

## Tahap 3.1 visual polish (5 Des 2026, user order ~23:19 WIB)

Step-by-step polish against the four concept images (01 cover, 02 relic,
03 boss, 04 victory), procedural canvas/CSS only, no logic change:

- **01 Cover:** alchemist table props (flickering candles, potion
  bottles, scroll, crystal cauldron, closed grimoire), open-grimoire
  book texture, gold-pill HUD, ornate buttons; V1 scrollbar fixed.
- **02 Relic Sanctuary:** library backdrop, plaque + "Choose a Relic"
  bar, side candles/bottles, Burning Brand glyph thickened (V4),
  gold-ring relic medallions; V3 dark band filled.
- **03 Boss Obsidian Golem:** rebuilt from scratch as volumetric
  magma-veined stone (reference study only: Mint Stone Golem, CC0,
  https://mint.gg/free-3d-models/stone-golem — no model file embedded);
  spell beam 26→84px, paints above the HP bar (V5).
- **04 Victory Ledger:** laurel-wreath Rank S badge (procedural SVG),
  dark-wood recap bars, "FORGE MASTERED!" motto, "Victory Ledger"
  plaque, library backdrop on victory/gameover, bigger gold fireworks.
- **File contract:** `game/index.html` 405→146 lines (CSS split into
  `game/style.css` 278 + `game/style-polish.css` 192); every file <350.
- **Latent bug found, NOT fixed (out of scope, needs a decision):**
  `6-audioAndInput.js` binds keyboard `G` to toggle Grimoire *before*
  letter selection, so the letter G can never be typed on the keyboard
  (mouse/bot unaffected). Fixing it touches a logic file.

## Tahap 3.2 sprite pre-render + integrasi (6 Des 2026)

12 model relic CC0 di-render offline (headless Chrome + three.js 0.160.0,
swiftshader) menjadi sprite kartu PNG transparan, lalu diintegrasikan ke
game — tanpa perubahan logika:

- **Render:** `concept/models/RELIC-RENDER.md` — 12/12 sprite, total
  ~158 KiB (terbesar vowel-crown 33,5 KiB, semua <150 KiB, max-dim
  ≤512 px). Anvil abu-abu di-tint emas saat render; torch Burning Brand
  diberi api prosedural (model asli tanpa api). Quill/tome/cermin
  dirotasi supaya menghadap kamera (dipilih dari varian).
- **Integrasi:** modul baru `game/src/7-spriteLoader.js` (75 baris) —
  load PNG → data-URL + cache, fallback art prosedural baker bila sprite
  gagal load (layar tidak pernah kosong). Didaftarkan di `index.html`
  setelah `4-assetBaker.js`, sebelum `5-sceneRenderer.js`. Layar Boss
  memakai `golem-hero.png` (full-body, di atas lantai lava baker);
  kartu relic di sanctuary memakai sprite (nama + deskripsi efek DOM
  tetap tampil, frame kuningan dipertahankan). HP bar, beam, damage
  melayang, partikel — tidak berubah.
- **QC ulang:** probe 9/9 (44/44), E2E 31/32 (B4b sama seperti 3.1),
  determinisme sha tetap `7cfc67268ef413d1…` (2,875 B), loader 13/13 OK,
  0 console/page error. File tetap <350 baris semua (baker 349 tidak
  disentuh; renderer 327→341; `style-polish.css` 192→201).
- **Gap jujur:** magma golem tetap rune re-tint (bukan urat lava);
  quill kecil di kartu, cermin twin-echo polos, huruf "M" emas tome
  tidak terlihat, tangan steady-hand bernuansa anatomis. Detail:
  `concept/models/RELIC-RENDER.md` §5. Scrollbar victory 23px
  (pre-existing sejak 3.1, bukan dari ronde ini) masih ada di shot 04.

## Tahap 3.3 render ulang golem + 12 relic (6 Des 2026, user order ~00:35 WIB)

User: "golem lebih 3d ... render shader dll" + "itu relic belom di jadiin
model 3d juga ... render shader dll." Same CC0 models, re-rendered —
no new models, no logic/JS change (only `game/style-polish.css` +12
lines, 201→213):

- **Golem:** volumetric lighting rig (key + castShadow self-shadowing,
  red/orange rim, lava uplight, hemisphere, lava-cave PMREM env) +
  procedural magma in one 1024² emissiveMap (40 lava-crack random walks,
  rune/eye tint, ember specks, dark fissures in the diffuse); obsidian
  0.32, emissiveIntensity 2.6, ACES 1.1. Landscape bust framing (FOV 40°,
  yaw −8°, low angle) — `golem-hero.png` 1280×420 shown **cover + top**
  in the 210 px boss strip, so the head is never cropped.
- **Relic:** studio PMREM env + behind-camera softboxes, key 3.0 from
  above + castShadow, VSM contact shadows, roughness clamp for metals,
  ACES 1.45, rendered 768² → 512. Per-relic fixes: quill diagonal,
  twin-echo face-on (was edge-on), theme-tome gold "M" now visible,
  steady-hand palm side, anvil reads as an anvil.
- **Files:** 15 PNGs `concept/models/render-3.3/` → `game/assets/`
  (sha256 15/15 identical), total 333,225 B; golem-hero 41,732 B,
  golem-strip 17,985 B (unused fallback), golem-icon 15,088 B,
  12 relics 258,420 B (largest vowel-crown 54.1 KiB). All <150 KiB.
- **QC ulang:** probe 9/9 (44/44), E2E 31/32 (B4b same as 3.1/3.2),
  determinism sha unchanged `7cfc67268ef413d1…` (2,875 B), loader 13/13
  OK, boss scrollHeight 720, 0 console/page errors. Detail + honest
  gaps: `concept/models/RENDER-PIPELINE-3.3.md`.
- **Visual QC (judged from the shots, not the render log):** relic
  cards now read as real 3D objects (torch, glossy ink bottle, palm)
  — **partial pass** vs concept 02 (cards still plain parchment,
  backdrop still abstract spine stripes); boss golem now dominant
  (467 px in-strip, magma veins, glowing eyes) — **partial pass** vs
  concept 03 (body still mostly dark obsidian, thin veins, no bloom
  or lava floor in frame; beam briefly covers the book text).
- **Still open:** top-500 flag, Boss Ch5 falls in 1 word, keyboard-G
  hotkey bug, victory scrollbar 23px (pre-existing 3.1). **UPDATE QC
  FINAL 6 Des ~03:32 WIB: scrollbar victory SUDAH 720 (FIXED di ronde
  pembersihan sprite); sprite loader + `game/assets/` SUDAH DIHAPUS
  (lihat Tahap 3.3 lanjutan di bawah).**

## Tahap 3.3 (lanjutan) — pembersihan sprite + input relic keyboard + QC FINAL keseluruhan round (6 Des ~01:11–03:45 WIB)

Ronde lanjutan setelah render 3.3 (file `game/src` mtime 18:11–20:19 UTC):
sprite PNG pre-render **dihapus total** dari game, diganti baker prosedural
per layar — tanpa perubahan file logika 1/2/3 + `main.js`:

- **Sprite cleanup:** `game/src/7-spriteLoader.js` DIHAPUS,
  `game/assets/` (15 PNG render 3.3) DIHAPUS dari game. Golem + 12 relic
  kini digambar prosedural oleh baker baru: `8-sanctuaryArt.js` (304),
  `9-sanctuaryBaker.js` (252), `10-gameplayBaker.js` (309),
  `11-bossBaker.js` (257), `8-victoryBaker.js` (276). `5-sceneRenderer.js`
  341→349, `index.html` 147→153, `style-polish.css` 213→344. Render
  3.3 tetap tersimpan di `concept/models/render-3.3/` sebagai referensi
  (bukan bagian game). Baker `4-assetBaker.js` tetap 349 (beku).
- **Input relic baru (perintah user):** di layar relic, `1/2/3` menyorot
  kartu ke-1/2/3 (`.is-highlighted` + render ulang), `Enter` konfirmasi
  kartu yang disorot (`6-audioAndInput.js:267-271`, 348→349 baris).
  Klik kartu mouse tetap jalan (`data-relic-id`). Hotkey G TIDAK berubah
  (`6-audioAndInput.js:274`, masih toggle Grimoire sebelum seleksi huruf).
- **Scrollbar victory 23px FIXED:** semua layar `scrollHeight` 720 di
  1280×720 (play / relic / boss / victory), terukur independen QC FINAL.
- **QC FINAL keseluruhan round (6 Des ~03:20–03:45 WIB):** probe 9/9
  (44/44, exit 0); E2E harness rekonstruksi 33/34 (hanya B4b by design);
  determinisme sha `7cfc67268ef413d1…` (2,875 B, 2× identik) tidak berubah;
  autoplay 20261205 → 11,983 A (ZINNIA), 7 → 10,833 A (UNFAIR),
  123456 → 11,851 A (STUDENT); pure-bot 999 → 12,741 S (PROPANE, x6);
  0 console/page error / 0 failed request semua sesi; 0 referensi sprite.
  Relic trio seed 777 terverifikasi: 5 step → offer
  [ember-ink, vowel-crown, phoenix-quill], skor masuk relic 1,150, top bar
  tanpa GOLD. Momen boss seed 14815 terverifikasi: driver 33 langkah,
  TARGET → CRITICAL SPELL! -413, HP 37/450. Detail: `PROGRESS.md`.
- **Penilaian visual QC FINAL (dilihat sendiri vs 4 konsep):** 01 cover
  LOLOS SEBAGIAN, 02 relic LOLOS SEBAGIAN (terdekat ke konsep), 03 boss
  LOLOS SEBAGIAN, 04 victory LOLOS SEBAGIAN — gap: logo O masih lencana
  terpisah di HUD, halaman buku kosong, golem ~15% lava vs ~50% konsep,
  floater menutup sebagian wajah golem + beam menutup teks buku,
  laurel Rank S kecil. Cabang gameover BELUM diuji (engine tidak punya
  jalur kalah — lihat Status).

## Tahap 3.4 — revisi R3 layar relic vs file user "Relic & Tome Sanctuary" (6 Des ~07:37–08:00 WIB)

Keputusan analis (final): jalur (b) PORT KE CANVAS — bahasa visual file
user diterjemahkan ke renderer canvas + baker, DOM tipis dipertahankan.
DOM literal tidak muat (cap 350 baris; renderer/baker sudah 349,
style-polish sisa 6 baris); model interaksi file user (klik=pilih, klik
lagi=ambil, Reroll/Skip/gold) bertabrakan dengan kontrak game (klik=
langsung ambil, 1/2/3 + Enter); Math.random file user merusak determinisme;
layout file user meluber di 720.

- **`9-sanctuaryBaker.js` 252→270:** arch hangat tengah (jendela gelap
  + rim emas ganda, puncak y=110) + cahaya radial emas kuat di balik kartu
  (520px α.22 + inti 230px α.22); frame kartu dipertebal (halo luar warna
  relic 14px + garis tepi warna relic + gradien kuningan 9px); cahaya warna
  relic di balik medali + cincin warna relic r=93; helper `hexA()`.
- **`8-sanctuaryArt.js` 304→309:** tabel `LF.RELIC_GLOW` 12 relic —
  trio warna asli file user (ember-ink #ff7a1a, vowel-crown #ffd24a,
  phoenix-quill #ff9a2e) + 9 warna baru senada (theme-tome #b07de8,
  rare-lens #7dd3e8, golden-anvil #f5c95e, crystal-focus #aee9f7,
  first-word-seal #ff4d5e, burning-brand #ff8c42, lockbreaker #c9d1d9,
  steady-hand #ffb37a, twin-echo #aab8ff). Medali prosedural
  DIPERTAHANKAN (bukan emoji) — art khusus 12 relic + konsisten.
- **`5-sceneRenderer.js` 349→348 (netral-baris):** `startFx` juga untuk
  screen 'relic' (debu/ember + lilin; 2 burst victory digabung jadi 1 loop
  — urutan rnd() identik, perilaku sama); `renderRelics` set CSS var
  `--glow` per kartu dari `LF.RELIC_GLOW`.
- **`game/style-sanctuary.css` BARU (18 baris) + 1 `<link>` di
  `index.html` (153→154):** hover 1.04, selected 1.08 + aura emas +
  pulse `sancPulse` 1.6s, kartu lain dim (`.relic-card:not(.is-highlighted)`
  via `:has()`), sparkle ✦ (`.relic-spark::before`), tint glow medali
  (`::before` radial `var(--glow)`, screen blend).
- **Font (offline, tanpa Google Fonts):** judul
  `'Noto Serif Display','Noto Serif',Georgia,serif` (900); tubuh
  `'Noto Serif',Georgia,serif`; canvas `fillText` pakai
  `'Noto Serif', Georgia, serif` bold (8-sanctuaryArt 4 tempat +
  9-sanctuaryBaker badge).
- **TIDAK diadopsi dari file user:** pool 9 relic, ekonomi gold
  (Reroll 30 / Lewati +40), bonus skor/gold acak, Math.random, overlay
  menu/end, keyboard Esc/R. Pool tetap 12 relic; FIRST_OFFER tetap trio
  konsep; HUD chapter + skor asli; segmen GOLD tetap TIDAK tampil.
  Pemilihan kartu tetap klik mouse DAN 1/2/3 + Enter. Hotkey G TIDAK
  diperbaiki di round ini. TIDAK ada perubahan logika/skor/determinisme/
  balance.
- **Verifikasi Tahap 3.4 (harness rekonstruksi `/tmp/lfqc/qc-t34.mjs`,
  6 Des ~07:53 WIB):** probe 9/9 (44/44, exit 0); E2E **33/34** (hanya
  B4b artefak stepwise, sama seperti 3.1/3.2/3.3); determinisme sha
  `7cfc67268ef413d1…` (2,875 B, 2× identik) tidak berubah; autoplay
  20261205 → 11,983 A (ZINNIA), 7 → 10,833 A (UNFAIR),
  123456 → 11,851 A (STUDENT); pure-bot 999 → 12,741 S (PROPANE, x6);
  0 console/page error / 0 failed request semua sesi; semua layar
  scrollHeight 720 (play/relic/boss/victory); `--glow` terverifikasi
  per kartu + judul Noto Serif + selected scale 1.08 + dim + ✦
  (A13/A14b); partikel relic `fx-layer` 14 anak setelah 1,8 dtk (A13).
  Stepwise 999 selesai 11,873 Rank A (B4b: bukan 12,741 S by design);
  momen boss MET −240, HP 210/450 (bukan −150/300 seperti Tahap 3 —
  material/kombo rak berbeda).
- **Penilaian visual (dilihat sendiri, shot 02 vs file user):** LOLOS
  SEBAGIAN (terdekat ke konsep). Tercapai: trio persis, frame emas tebal +
  halo warna relic, medali + nama + deskripsi terbaca penuh, backdrop rak
  buku + lilin + botol padat, cahaya emas kuat di tengah, top bar tanpa
  GOLD, highlight 1.08 + aura + pulse + dim + ✦ (bukti `02b-highlight.png`).
  Masih kurang: arch tengah samar (rim emas + interior gelap terlihat di
  balik subtitle/kartu, tapi tertutup kartu + plaque judul — tidak dominan
  seperti jendela arch file user); medali prosedural sederhana vs ikon
  emoji besar file user (keputusan sadar); tanpa badge sudut/gear putar
  DOM (gear + badge huruf sudah di-bake statis di sudut kartu); tanpa
  lore/rarity (data game tidak punya lore). Layar 01/03/04 TIDAK disentuh
  kecuali re-capture; cacat lama D-LOGO/D-FLOATER/D-BEAM/D-LAUREL/D-BOOK,
  hotkey G, flag top-500, Boss 1-kata masih terbuka.

## Screenshots (1280×720, real gameplay — Tahap 3.4, 6 Des ~07:53 WIB)

| Shot | What it shows |
|---|---|
| `screenshots/01-cover-lexicon-forge.png` (203,312 B) | PROPANE (7 letters) in the book, Chapter 1, Score 83, Combo x2, THEME FIRE +50% (seed 999 stepwise; rack tersisa 1 ubin + 7 slot kosong — kata di buku memindahkan ubin dari rak, by design) |
| `screenshots/02-relic-sanctuary.png` (158,571 B) | Relic trio seed 777 (5 step): Ember Ink / Vowel Crown / Phoenix Quill, score 1,150 entering relic, top bar tanpa GOLD; frame emas tebal + glow per relic (Tahap 3.4) |
| `screenshots/02b-highlight.png` (165,214 B) | Bukti highlight Tahap 3.4 (bukan 1 dari 4 final): kartu tengah (Vowel Crown) di-highlight via keyboard '2' — scale 1.08 + aura emas, 2 kartu lain dim |
| `screenshots/03-boss-obsidian-golem.png` (162,914 B) | Boss moment seed 999 stepwise: SPELL HIT! MET −240, Golem 210 / 450 HP, beam + floater aktif |
| `screenshots/04-victory-ledger.png` (240,975 B) | Victory ledger run MURNI bot seed 999: **12,741, PROPANE, x6, 5/5, Rank S** (bukan run stepwise) |
| `screenshots/contact-sheet-768x480.png` (109,814 B) | Contact sheet 768×480 (cover 512×288 + 3 thumb 248×140 + caption); keterbacaan skala juri dicek — semua kuadran terbaca |

Shot provenance (honest): 01 dari run stepwise seed 999 (run yang sama
dengan B1–B3 harness; run itu selesai 11,873 Rank A (Tahap 3.4) karena
relic dipilih klik kartu pertama + Ch5 dibuka kata kecil MET −240).
02 dari run seed 777 (5 step bot ke relic-choice). 03 dari run stepwise
seed 999 yang sama dengan 01 (Ch5 dibuka MET). 04 dari run KEDUA seed 999
yang murni bot (`runAll()`, tanpa intervensi): **12,741 Rank S**. Setiap
aksi di setiap shot adalah aksi game nyata pada state nyata — tanpa
mock/staging. Full detail: `PROGRESS.md` (Tahap 3.4).

## Files

| Path | Lines | What |
|---|---|---|
| `game/index.html` | 154 | Screens, HUD, boss, book, rack, relic cards, ledger (loads style.css + style-polish.css + style-sanctuary.css) |
| `game/style.css` | 278 | Base styles (split out of index.html in Tahap 3.1) |
| `game/style-polish.css` | 344 | Polish 3.1 + sprite 3.2/3.3 + baker prosedural (props, backdrop, beam, laurel, ledger) |
| `game/style-sanctuary.css` | 18 | Tahap 3.4: selected 1.08 + aura + pulse, dim, sparkle ✦, font Noto Serif (layar relic) |
| `game/src/1-dictionary.js` | 315 | 4,278-word dictionary + 4 themes (FIRE/NATURE/ARCANE/METAL) |
| `game/src/2-relicsAndBosses.js` | 161 | 12 relics + boss definitions |
| `game/src/3-wordEngine.js` | 322 | Engine: rack, scoring, combo, locked/burning, chapters, boss |
| `game/src/4-assetBaker.js` | 349 | OffscreenCanvas texture baker (wood, parchment, golem, relics) — beku |
| `game/src/8-sanctuaryArt.js` | 309 | Art prosedural sanctuary (kartu relic + medali) + tabel glow per relic |
| `game/src/9-sanctuaryBaker.js` | 270 | Backdrop perpustakaan sanctuary (rak buku, lilin, botol, arch + cahaya emas) |
| `game/src/10-gameplayBaker.js` | 309 | Meja alkemis + buku grimoire layar play |
| `game/src/11-bossBaker.js` | 257 | Ruang tempa vulkanik + Obsidian Golem + beam (prosedural) |
| `game/src/8-victoryBaker.js` | 276 | Bengkel alkemis + laurel + fireworks layar victory |
| `game/src/5-sceneRenderer.js` | 348 | Renderer: screens, HUD, ledger, toast, shake, particles (startFx relic + --glow) |
| `game/src/6-audioAndInput.js` | 349 | Synthesized audio + keyboard/mouse input (relic 1/2/3+Enter, hotkey G) |
| `game/src/main.js` | 347 | Facade `game`, state machine, deterministic auto-player, bot API |
| `main.ts` | 54 | make.fun entrypoint (copies files into place) |
| `serve.ts` | 68 | Tiny local static server for `game/` (dev convenience) |
| `tests/logic-probe.js` | 606 | Logic probe: 9 categories, 44 sub-checks |
| `vendor/makefun-game.ts` | 1,203 | Vendored make.fun kit starter file, unchanged |

Bot / debug API (for testing, in the page): `window.__LEXICON_BOT__`
(`start(seed)`, `step()`, `runAll()`, `stop()`, `status()`) and the
read-only snapshot `window.__LEXICON_STATE__`.

## Attribution

- Word list: 4,278 common English words (3–8 letters) bundled in
  `1-dictionary.js`; themes are subsets of the same list. No external word
  list is fetched at runtime.
- Textures, golem art, relic art, and tiles are generated at runtime by
  the baker modules (`4-assetBaker.js` + `8/9/10/11-*Baker.js`,
  canvas prosedural) — no stock images, no PNG sprite shipped in the
  game. The CC0 3D renders from Tahap 3.2/3.3 remain in
  `concept/models/render-3.3/` as reference only (golem-hero + 12 relic,
  Mint mint.gg + Poly Pizza poly.pizza; no Quaternius model used) — see
  `concept/models/MODELS.md`, `concept/models/RELIC-RENDER.md`, and
  `concept/models/RENDER-PIPELINE-3.3.md`. No attribution required;
  commercial use allowed.
- Audio is synthesized Web Audio (oscillator + filtered noise) — no audio
  files.
- `vendor/makefun-game.ts` is the make.fun kit starter file, shipped
  unchanged.
- License: MIT (`LICENSE`).

## Status

QC FINAL keseluruhan round Tahap 3.3 (6 Des ~03:45 WIB): **PASS
(conditional)** — sprite cleanup terverifikasi (0 referensi sprite,
semua art prosedural), probe 9/9 (44/44), E2E 33/34 (hanya B4b by
design), determinisme sha tidak berubah `7cfc67268ef413d1…` (2,875 B),
autoplay 11,983 / 10,833 / 11,851 (Rank A), pure-bot 999 → 12,741 Rank S,
semua layar scrollHeight 720 (scrollbar victory FIXED), 0 console/page
errors, 4 screenshot final + contact sheet baru terverifikasi. Visual vs
konsep: keempat layar **lolos sebagian** (02 relic terdekat ke konsep;
gap: logo O lencana terpisah, halaman buku kosong, golem ~15% lava vs
~50% konsep, floater menutup sebagian wajah golem + beam menutup teks
buku, laurel Rank S kecil). Still open (tidak berubah di round ini):
top-500 flag, Boss Ch5 falls in 1 word (combo-carryover decision),
keyboard-G hotkey latent bug, cabang gameover BELUM diuji (engine tidak
punya jalur kalah — tidak ada timer/lives; `main.js`: gameover
unreachable lewat gameplay normal). See `PROGRESS.md`.
No repository / submission yet — that step needs the user's fresh ACC.
