# PROGRESS — LEXICON FORGE

Bounty: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
("Build a Word Game People Want to Play").
Workdir: `lexicon-forge/`. Deadline final R3: **7 Des 2026 03:00 WIB**
(hard stop kerja 7 Des 02:00 WIB). Kuota: R3 adalah **slot submit terakhir**
(2 entries dibuat, cap efektif 3, Force_Last).

## Tahap 1 — Logika (selesai)

- Kamus 4,278 kata + 4 tema, 12 relic, engine kata (skor material, combo
  x1–x6, locked/burning, 5 chapter, boss HP 450), probe 9/9 kategori,
  44/44 sub-check.
- File: `1-dictionary.js` (315), `2-relicsAndBosses.js` (161),
  `3-wordEngine.js` (322).

## Tahap 2 — State machine, input, auto-player (selesai, QC 5 Des ~22:05–22:20 WIB)

- `main.js` (347): facade `game`, state machine title → play → relic →
  victory, auto-player deterministik (`__LEXICON_BOT__`,
  `__LEXICON_STATE__`).
- `6-audioAndInput.js` (348): audio sintetis + keyboard/mouse.
- QC Tahap 2: **CONDITIONAL PASS** — autoplay 3 seed → Victory,
  determinisme seed 20261205 byte-identik (sha `7cfc67268ef413d1…`),
  0 console/page error. Cacat: **D1** toast invalid tidak tampil (MEDIUM),
  **D2** ledger BEST COMBO baca field salah (MEDIUM-LOW), **D3** favicon
  404 (LOW). Balance: boss Ch5 mati 1 kata di 6/8 seed (rekomendasi: reset
  combo saat masuk Ch5 — butuh keputusan user).
- Detail: `qc-report-tahap2.md`.

## Tahap 3 — Visual overhaul + QC final (selesai, QC 5 Des ~23:01–23:20 WIB)

### Build

- **Builder A — `4-assetBaker.js` (312 baris)**: OffscreenCanvas texture
  baker — kayu, perkamen, grimoire, backdrop, tile per material/status,
  relic art (12 relic), Obsidian Golem, sprite ember/smoke/spark/rune.
  Semua dikembalikan sebagai data-URL PNG.
- **Builder B — `5-sceneRenderer.js` (316 baris) + `game/index.html`
  (405 baris)**: visual upgrade — permukaan bertekstur di semua layar,
  HUD berbingkai emas, boss art + HP bar + damage floater (`#dmg-float`) +
  spell beam (`#spell-beam`), rune ring, kartu relic
  (`data-action="relic"` — baru bisa diklik mouse), ledger akhir, tombol
  **DAILY SEED** baru di victory (`#btn-daily-again`, `data-action="daily"`).
  14/14 checks builder. D1 + D2 diperbaiki di tahap ini (toast dipanggil
  dari `main.js` saat forge gagal; ledger pakai `stats.bestCombo`).

### QC Tahap 3 — hasil (terverifikasi independen, headless Chromium CDP)

- Logic probe: **9/9 kategori, 44/44, exit 0** (file logika Tahap 1/2
  tidak berubah: mtime 1/2/3-dictionary dkk. 14:xx, `main.js` 15:21,
  `6-audioAndInput.js` 15:03 — semua sebelum Tahap 3; probe + E2E hijau
  membuktikan logika utuh).
- E2E regresi: **32/32 checks hijau** (smoke + autoplay + screenshot run;
  2 temuan awal terbukti bug harness QC, bukan game — lihat laporan).
- Autoplay → Victory: seed 20261205 **11,983 Rank A** (ZINNIA, 25 kata),
  seed 7 **10,833 Rank A** (UNFAIR, 25 kata), seed 123456 **11,851 Rank A**
  (STUDENT, 26 kata); ledger = stats di ketiganya.
- Determinisme seed 20261205: `serialize()` byte-identik, sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte) — **sama seperti Tahap 2**.
- Run bot murni seed 999: **12,741 Rank S** (PROPANE, x6, 5/5).
- Toast invalid (D1) terverifikasi tampil: kata "WTA" → toast
  "Kata tidak ada di kamus.", skor tetap 0. Too-short → toast
  "Kata terlalu pendek — minimal 3 huruf."
- Ledger BEST COMBO (D2) terverifikasi: autoplay ledger = stats; demo
  laten — setelah victory, `engine.state.combo = 1` + `render()` →
  ledger tetap **x6**.
- Klik kartu relic (mouse) terverifikasi 2×; klik DAILY SEED di victory →
  run daily baru (mode daily, seed 20261205 = tanggal UTC hari ini).
- Console / page error / failed request: **0 / 0 / 0** semua sesi.
- Vendor `vendor/makefun-game.ts` byte-identik kit starter
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).
- 4 screenshot final 1280×720 (PNG ≤256 KiB, terkompresi palette 256
  warna, tetap PNG): 01 PROPANE di buku, 02 tiga kartu relic, 03 SPELL
  HIT! −150 + boss 300/450 HP, 04 ledger Rank S 12,741. Contact sheet
  768×480 juga dibuat dan diuji keterbacaannya.
- Cacat baru Tahap 3 (kosmetik, lihat `qc-report-tahap3.md` §6): V1
  scrollbar vertikal di 1280×720; V2 partikel ember/fireworks nyaris tak
  terlihat di foto statis; V3 ruang kosong besar di layar relic & victory;
  V4 glyph kartu relic pertama tipis; V5 spell-beam tipis. Tidak ada yang
  memblokir submit.
- Balance boss TIDAK diubah (HP 450, combo tidak di-reset) — rekomendasi
  reset combo Ch5 dari Tahap 2 masih terbuka, menunggu keputusan user.

### Verdict QC Tahap 3

**CONDITIONAL PASS** — siap diajukan ke user untuk ACC; perbaikan V1–V5
opsional dan kosmetik. Jangan submit sebelum: (1) keputusan user soal
reset combo Ch5, (2) ACC segar menyebut SHA kandidat + pre-submit
disclosure, (3) entri decisions.md, (4) kit check + repo (belum dibuat).

## Tahap 3.1 — Visual polish step-by-step vs konsep (selesai, 5 Des ~23:19 WIB)

User order 23:19 WIB ("poles visual … step by step, perlahan lahan ubah
seperti gambar yang gua lampirkan") + instruksi tambahan 23:21 WIB untuk
langkah 03: Golem dibangun ulang dari dasar, cari model yang mirip.

### Langkah 01 — Cover / play screen (gate PASS, putaran 2)
- Props meja alkemis (CSS murni): lilin menyala kiri (flicker), botol
  ramuan, scroll; kuali kristal + grimoire tertutup kanan.
- Baker: `grimoireOpen()` — spread 2 halaman + rune + bingkai emas;
  `#word-book` pakai `bg-grimoire-open`.
- HUD pill emas terpisah; tombol ornate (FORGE merah-coklat, SHUFFLE
  biru, GRIMOIRE teal); buku 720px, ubin 74px.
- V1 FIXED: scrollbar hilang (`#screen-play` min-height + space-evenly).
- V2: partikel diperbesar + interval 650→420ms, cap 40→60.
- Putaran 2: kuali/grimoire diperkecil (tidak terpotong buku), Seed pill
  tidak wrap, pita bawah diisi.

### Langkah 02 — Relic Sanctuary (gate PASS, putaran 2)
- Judul plaque "Relic & Tome Sanctuary", bar "Choose a Relic", lilin/
  botol di rak bawah kiri-kanan.
- Baker: Burning Brand dipertebal (V4 FIXED — stick s*0.09→0.17, api
  s*0.38→0.55, inti oranye + glow); medali cincin emas di `relicArt`.
- Backdrop perpustakaan (V3 sebagian): rak buku atas/bawah + glow hangat.
- Putaran 2: strip spine dipersempit/diredupkan; bug posisi side props
  (spesifisitas `#screen-relic > *`) diperbaiki.

### Langkah 03 — Boss Obsidian Golem, rebuild dari dasar (gate PASS, putaran 2)
- Referensi: **Mint Stone Golem** (https://mint.gg/free-3d-models/stone-golem,
  **CC0 1.0 Universal** terverifikasi di halaman) — dipelajari dari render
  depan + 3/4 (kopi studi di /tmp saja); TIDAK ada file model yang di-embed
  ke game. Alternatif dicatat: Quaternius Ultimate Monsters (CC0).
- Baker `golem()` ditulis ulang data-driven (kaki, lengan besar, torso 2
  pecs + core, bahu raksasa, kepala + rahang) + `rock()` volumetrik
  (gradien cahaya atas-kiri, highlight, rim magma); lantai lava +
  pilar + alembik; mata oranye; core magma bintang 4 di dada. Bake
  1120×210, `GOLEM_MAX` 560→1280.
- Beam mantra 26→84px (V5 FIXED), z-index di atas HP bar; floater
  dipindah kiri-atas supaya kepala golem terlihat; `.boss-eye` DOM
  dihapus (mata sudah di-bake).
- Baker sempat 355 baris → dipangkas ke **349** (komentar header + kompak).
- Putaran 2: golem diperbesar ~1.25×, kepala dinaikkan, pilar diperkecil,
  alembik diperbesar, scrollbar boss-mode hilang.

### Langkah 04 — Victory Ledger (gate PASS, putaran 3 laurel)
- Lencana Rank S jadi daun salam prosedural (SVG: daun path lancip +
  batang busur + berry, gradien emas) — v1 cincin tipis, v2 manik-manik,
  v3 daun terbaca.
- Bilah rekap kayu gelap (`.ledger-row`, selebar panel), FINAL SCORE 40px
  emas, motto "FORGE MASTERED!" (dari rank yang ada, display-only),
  plaque "Victory Ledger", backdrop perpustakaan fixed di victory/gameover
  (V3 FIXED), fireworks 12→20/burst (2 burst) + emas CSS + glow.
- Bug ditemukan & diperbaiki: panel victory melebihi 720px (min-height
  300px + laurel 120px) → tombol DAILY SEED di bawah fold, A19 gagal;
  setelah perbaikan (min-height 0, laurel 110px, padding panel 16px)
  A19 lolos lagi.

### Verifikasi akhir Tahap 3.1 (terverifikasi, headless Chromium CDP)
- Logic probe: **9/9 kategori, 44/44, exit 0**.
- E2E (harness `qc-t31.mjs`, patch hindari huruf G keyboard): **31/32**;
  satu-satunya gagal B4b = artefak run stepwise (11,783 Rank A by design).
  Retest R1/R3/R4 PASS; r2fix R2-D2-LATENT PASS.
- Determinisme seed 20261205: sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte), 2× byte-identik — **tidak berubah**.
- Autoplay: 20261205 → 11,983 A (ZINNIA); 7 → 10,833 A (UNFAIR);
  123456 → 11,851 A (STUDENT). Pure-bot 999 → 12,741 S (PROPANE, x6).
- Console / page error / failed request: **0 / 0 / 0** semua sesi.
- File <350 baris semua: index.html 146, style.css 278, style-polish.css
  192, baker 349, renderer 327. File logika tidak disentuh.
- 4 screenshot baru 1280×720 ≤256 KiB (01: 145,021 B; 02: 112,556 B;
  03: 151,936 B; 04: 128,436 B) + contact sheet 768×480 baru
  (165,752 B); keterbacaan 768×480 dicek.

### Temuan laten (bukan dari polish, TIDAK diperbaiki — butuh keputusan)
- **Hotkey G (`6-audioAndInput.js:274`)**: `G` toggle Grimoire sebelum
  seleksi huruf → huruf G tidak bisa diketik via keyboard (mouse/bot
  tidak kena). Terungkap saat rack smoke membuat kata EGG. Perbaikan
  menyentuh file logika — laporkan ke koordinator, jangan diam-diam.
- Harness `qc-t31.mjs`: patch hindari G + fallback ketik mouse bila rak
  tanpa kata valid tanpa-G (flake sekali: rack tanpa kata tanpa-G).

### Cacat sisa Tahap 3.1 (kosmetik, LOW)
- Laurel 110px: daun kecil, di 768×480 terbaca sebagai lencana daun emas
  kecil — bukan daun besar seperti konsep 04.
- Spine rak perpustakaan masih garis vertikal abstrak (bukan buku 3D).
- Ikon Steady Hand masih samar; area tengah-atas relic masih gelap.
- Golem bust-heavy (kaki tenggelam di lava, seperti konsep); pilar tepi
  masih kerucut gelap kasar; beam 0.9 detik sempat menutup teks buku.
- Pita bawah cover sedikit kosong (ember hadir, minor).

## Tahap 3.2 — Pre-render sprite CC0 + integrasi (selesai, 6 Des ~00:17–00:26 WIB)

Tim polish visual: pre-render 12 relic (Integrator) + Golem (selesai 5 Des)
diintegrasikan ke game, tanpa perubahan logika.

### Langkah A — Pre-render 12 relic (offline, headless Chrome + three.js 0.160.0)
- 12 GLB CC0 (`concept/models/`, Mint + Poly Pizza, Quaternius NOL dipakai)
  → sprite kartu PNG transparan di `game/assets/relic-<id>.png`, total
  **~158 KiB** (terbesar vowel-crown 34.284 B; semua <150 KiB, max-dim ≤512).
- Anvil abu-abu di-tint emas saat render (`color 0xc9a227`, metalness 0,85);
  torch Burning Brand diberi api prosedural 3-lapis (model asli tanpa api).
  Quill/tome/cermin dirotasi menghadap kamera (dipilih dari 3 varian tiap
  yang bermasalah); lens/anvil di-zoom 0,85×, quill 0,7×. Page errors: 0.
- Log lengkap + gap per relic: `concept/models/RELIC-RENDER.md`.
  Gap utama: quill kecil di kartu (±45 px lebar), cermin twin-echo polos
  (permukaan putih kosong), huruf "M" emas tome tak terlihat, segel
  seperti pion, tangan steady-hand bernuansa anatomis, api torch 2D.

### Langkah B — Integrasi (tanpa ubah logika)
- Modul baru `game/src/7-spriteLoader.js` (**75 baris**): load 13 PNG →
  data-URL + cache, `status` per key, fallback `null` → renderer pakai
  art prosedural baker (layar tidak pernah kosong). Terdaftar di
  `game/index.html` (**147**) setelah `4-assetBaker.js`, sebelum
  `5-sceneRenderer.js`.
- `5-sceneRenderer.js` **327→341 baris**: boss-art pakai `golem-hero.png`
  berlapis di atas lava baker (`.sprite-golem`); kartu relic pakai sprite
  (`has-sprite`, glyph disembunyikan, nama + deskripsi DOM tetap tampil);
  `ensureSprites()` render ulang saat sprite siap. HP bar, beam, damage
  melayang, lantai lava, partikel — dipertahankan.
- `game/style-polish.css` **192→201 baris**: aturan sprite golem + relic.
- File <350 baris semua: baker **349 tidak disentuh**; file 1/2/3, main.js,
  6-audioAndInput.js tidak disentuh; hotkey G TIDAK diperbaiki.
- Insiden saat integrasi: boss-art 240px sempat membuat scrollHeight boss
  744 > 720 (scrollbar muncul) — dikembalikan ke 210px, terukur 720 lagi.

### Verifikasi akhir Tahap 3.2 (terverifikasi, headless Chromium CDP)
- Logic probe: **9/9 kategori, 44/44, exit 0**.
- E2E (harness `qc-t31.mjs`): **31/32**; satu-satunya gagal B4b = artefak
  run stepwise (11,783 Rank A by design) — SAMA seperti Tahap 3.1.
- Determinisme seed 20261205: sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte), 2× byte-identik — **tidak berubah**.
- Autoplay: 20261205 → 11,983 A (ZINNIA); 7 → 10,833 A (UNFAIR);
  123456 → 11,851 A (STUDENT). Pure-bot 999 → 12,741 S (PROPANE, x6).
- Sprite loader live: **13/13 status ok**, `ready: true`; kartu relic DOM
  terverifikasi `has-sprite` + glyph hidden + nama tampil.
- Console / page error / failed request: **0 / 0 / 0** semua sesi.
- 4 screenshot baru 1280×720 ≤256 KiB (01: 60,123 B; 02: 65,683 B;
  03: 89,727 B; 04: 76,926 B) + contact sheet 768×480 baru (63,299 B);
  keterbacaan contact sheet dicek (4 kuadran terbaca: PROPANE, 3 kartu
  relic + nama, boss SPELL HIT, ledger 11783 Rank A).

### Temuan laten (bukan dari 3.2, TIDAK diperbaiki — butuh keputusan)
- **Scrollbar victory 23px (pre-existing sejak 3.1):** di layar victory
  `scrollHeight` 743 vs viewport 720 — panel berakhir di y=719 tapi
  margin + padding `#app` menambah 24px. Bukan dari perubahan 3.2
  (victory DOM/CSS tidak disentuh ronde ini); terlihat sebagai track
  scrollbar tipis di tepi kanan shot 04 + contact sheet. Perbaikan layout
  victory di luar scope sprite — laporkan ke koordinator.
- **Hotkey G** masih terbuka (lihat 3.1); **flag top-500** masih terbuka;
  **Boss 1-kata** masih terbuka.

## Tahap 3.3 — Render 3.3: golem magma + 12 relic di-render ulang (selesai, 6 Des ~00:40–01:57 WIB)

User order 6 Des ~00:35 WIB ("golem lebih 3d ... render shader dll" +
"itu relic belom di jadiin model 3d juga. jadi gambar nya masih minus.
render shader dll."). Render ulang dari model CC0 yang sama (bukan model
baru): golem + 12 relic, lalu integrasi tanpa ubah JS/logika.

### Render (offline, headless Chrome + three.js 0.160.0, swiftshader)
- **Golem:** rig volumetrik baru — key 1,8 + castShadow (self-shadowing),
  rim merah/oranye, lava uplight dari bawah, hemisphere, env PMREM gua lava;
  magma prosedural 3 lapis dalam satu emissiveMap 1024²: 40 retakan lava
  random-walk (seed 7, 1.773 segmen) + rune/mata asli di-tint + 220 ember
  speck + fissure gelap di diffuse; obsidian 0,32 / metalness 0,15 /
  roughness 0,75 / emissiveIntensity 2,6; ACES 1,1. Framing landscape bust
  (FOV 40°, yaw −8°, sudut bawah) — koreksi framing front-plane: kepala
  tidak terpotong.
- **Relic:** studio env PMREM + 2 softbox behind-camera; key 3,0 dari atas
  + castShadow; VSMShadowMap + bayangan kontak (ShadowMaterial 0,25);
  clamp roughness ≤0,45 bila metalness >0,5; ACES 1,45; render 768² →
  downscale 512. Per-relic: quill diagonal (Euler order ZYX), twin-echo
  rotY kecil (muka cermin, bukan edge-on), theme-tome rotX +0,9 (huruf M
  emas kini terlihat), steady-hand rotY 2,6 (telapak), anvil rotY 1,3.
- Output 15 file `concept/models/render-3.3/` → `game/assets/` (sha256 15/15
  sama, terverifikasi QC): `golem-hero.png` 1280×420 41.732 B,
  `golem-strip.png` 1280×210 17.985 B (fallback, tidak dipakai aktif),
  `golem-icon.png` 256×256 15.088 B, 12 relic 512×512 total 258.420 B
  (terbesar vowel-crown 55.379 B = 54,1 KiB). Semua <150 KiB, palet 256 +
  transparan. Total 15 file 333.225 B (~325 KiB).
- Dokumen: `concept/models/RENDER-PIPELINE-3.3.md` (gabungan render golem +
  relic, lengkap dengan rig, material, framing, gap jujur, cara ulang).

### Integrasi (tanpa ubah JS — hanya `style-polish.css` +12 baris, 201→213)
- **Golem — opsi UTAMA:** `golem-hero.png` + `background-size: cover` +
  `background-position: center top` (`#boss-art.sprite-golem`,
  `!important` karena renderer set inline `contain, cover` — renderer
  TIDAK diubah, tetap 341 baris). Cover HARUS top: posisi center memotong
  kepala. Label `.boss-name` diberi pil gelap supaya terbaca di atas urat
  lava. `golem-strip.png` disalin sebagai fallback drop-in.
- **Relic:** tanpa perubahan kode — loader sudah memuat 13 PNG; 12/12
  kartu terverifikasi tampil dengan sprite baru.
- Batasan dipatuhi: baker 349 tidak disentuh; file logika (1/2/3, main.js,
  6-audioAndInput.js) tidak disentuh; hotkey G + scrollbar victory TIDAK
  diperbaiki di round ini; game tetap 100% offline.

### Verifikasi akhir Tahap 3.3 (terverifikasi independen, headless Chromium CDP)
- Logic probe: **9/9 kategori, 44/44, exit 0**.
- E2E (harness `qc-t31.mjs`, `/tmp/lfqc/qc-t3/result-t3.json`): **31/32**;
  satu-satunya gagal B4b = artefak run stepwise (11,783 Rank A by design)
  — SAMA seperti Tahap 3.1/3.2.
- Determinisme seed 20261205: sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte), 2× byte-identik — **tidak berubah**.
- Autoplay: 20261205 → 11,983 A (ZINNIA); 7 → 10,833 A (UNFAIR);
  123456 → 11,851 A (STUDENT). Pure-bot 999 → 12,741 S (PROPANE, x6).
- Sprite loader live: **13/13 status ok**, `ready: true`; kartu relic DOM
  3/3 `has-sprite` + glyph hidden + nama tampil; layar relic
  scrollHeight **720**.
- Layar boss (chapter 5): scrollHeight **720** (tanpa scrollbar);
  `#boss-art` 1134×210, `background-size: cover, cover`,
  `background-position: 50% 0%` (top — kepala utuh). Lebar golem tampil
  diukur independen dari alpha PNG: band atas y0–210 = **467 px @1280**
  (414 px @strip nyata 1134), vs ~203 px di 3.2 — **2,3× lebih besar**;
  kepala mulai y=29 (margin 29 px). Angka "586 px" di log render adalah
  lebar alpha SELURUH hero (termasuk badan bawah yang ter-crop) — bukan
  yang tampil. Komentar CSS `style-polish.css:169` masih menulis "~586px"
  (nit dokumentasi, bukan cacat game).
- Console / page error / failed request: **0 / 0 / 0** semua sesi
  (termasuk sesi verifikasi tambahan `/tmp/lfqc/qc-t33-verify.json`).
- 4 screenshot baru 1280×720 ≤256 KiB (01: 60,292 B; 02: 66,695 B;
  03: 89,233 B; 04: 76,605 B) + contact sheet 768×480 baru (67,186 B);
  keterbacaan contact sheet dicek (4 kuadran terbaca: PROPANE, 3 kartu
  relic + nama, boss SPELL HIT, ledger 11783 Rank A).
- Shot 04 = run stepwise seed 999 → **11,783 Rank A (BUKAN S)** — dicatat
  apa adanya; Rank S 12,741 hanya dari run murni bot terpisah.

### Penilaian visual QC (dilihat sendiri, shot 02 + 03 vs konsep)
- **02 Relic Sanctuary — LOLOS SEBAGIAN.** Ketiga kartu kini terbaca objek
  3D asli: obor Burning Brand (api + tongkat + bayangan kontak), botol
  Ember Ink ungu mengkilap + segel merah, tangan Steady Hand (telapak,
  hangat, di atas alas bundar). Nama + deskripsi terbaca penuh. Gap vs
  konsep 02: kartu masih persegi perkamen berbingkai tipis (konsep:
  bingkai emas ornamen + medali lingkaran); backdrop masih strip spine
  abstrak atas/bawah + pita gelap tengah yang kosong (konsep: rak buku,
  lilin, botol ramuan padat). Tangan masih di "stand museum" (alas bundar
  gelap model asli).
- **03 Boss Obsidian Golem — LOLOS SEBAGIAN (naik besar dari 3.2).**
  Golem kini dominan: kepala + bahu + dada mengisi strip, mata menyala,
  urat lava oranye terbaca di dada/bahu, rim merah di bahu. Gap vs konsep
  03: badan tetap dominan obsidian sangat gelap — urat lava tipis, bukan
  50% badan menyala seperti konsep; tanpa halo/bloom dan tanpa lantai lava
  di dalam frame; beam putih vertikal menutup sebagian teks placeholder
  buku ("Tap rack tiles to forge a word") selama ~0,9 dtk; pil nama
  "OBSIDIAN GOLEM" menimpa dada/core golem (terbaca, tapi menutup core).
- **01 Cover — LOLOS.** PROPANE di buku, HUD lengkap, props meja terbaca.
- **04 Victory — LOLOS (dengan catatan).** Ledger 11,783 Rank A, laurel
  kecil di sekitar A, tombol PLAY AGAIN + DAILY SEED terbaca; track
  scrollbar tipis terlihat di tepi kanan (cacat 743 px, lihat bawah).

### Temuan laten (bukan dari 3.3, TIDAK diperbaiki — butuh keputusan)
- **Scrollbar victory 23px (pre-existing sejak 3.1):** scrollHeight 743 vs
  viewport 720 — `#end-panel` berakhir y=719, `#app` 743 (margin + padding).
  Terlihat sebagai track scrollbar tipis di tepi kanan shot 04 + contact
  sheet. Bukan dari perubahan 3.3 (victory DOM/CSS tidak disentuh ronde ini).
- **Hotkey G** masih terbuka (lihat 3.1); **flag top-500** masih terbuka;
  **Boss 1-kata** masih terbuka.

### QC FINAL keseluruhan round (6 Des ~03:20–03:45 WIB) — sprite cleanup + input relic + verifikasi penuh

Ronde lanjutan setelah 3.3 (file `game/src` mtime 18:11–20:19 UTC = 6 Des
01:11–03:19 WIB): sprite PNG dihapus total, diganti baker prosedural;
input relic keyboard ditambah; QC final independen penuh oleh spesialis QC
(harness E2E direkonstruksi — `/tmp/lfqc/qc-t31.mjs` hilang saat /tmp
dibersihkan VM restart; checks mengikuti `qc-report-tahap3.md` §2).

#### Build yang diverifikasi (keadaan file saat QC)
- **Sprite cleanup:** `7-spriteLoader.js` DIHAPUS, `game/assets/` DIHAPUS
  (15 PNG render 3.3 tidak lagi di game; tersimpan di
  `concept/models/render-3.3/` sebagai referensi). Baker prosedural baru:
  `8-sanctuaryArt.js` (304), `9-sanctuaryBaker.js` (252),
  `10-gameplayBaker.js` (309), `11-bossBaker.js` (257),
  `8-victoryBaker.js` (276). `5-sceneRenderer.js` 341→349,
  `index.html` 147→153, `style-polish.css` 213→344, baker 349 beku.
  Golem + 12 relic kini 100% prosedural (bukan PNG render 3.3).
- **Input relic baru (perintah user):** `1/2/3` sorot kartu + `Enter`
  konfirmasi (`6-audioAndInput.js:267-271`, 348→349 baris). Klik mouse
  tetap jalan (`data-relic-id`). File logika 1/2/3 + `main.js` TIDAK
  berubah (mtime 14:xx / 15:21, sama seperti Tahap 2/3).
- **Hotkey G TIDAK berubah** (`6-audioAndInput.js:274`, masih toggle
  Grimoire sebelum seleksi huruf — huruf G tetap tidak bisa diketik
  via keyboard).

#### Verifikasi (terverifikasi independen, headless Chromium CDP)
- Logic probe: **9/9 kategori, 44/44, exit 0**.
- E2E (harness rekonstruksi `/tmp/lfqc/qc-t31.mjs`, hasil
  `/tmp/lfqc/qc-t3/result-t3.json`): **33/34**; satu-satunya gagal B4b =
  artefak run stepwise (11,783 Rank A by design) — SAMA seperti 3.1/3.2/3.3.
  Harness kini 34 checks (A15 dipecah per seed + A14b input relic baru +
  C1/C2 file). Temuan harness (BUKAN game): (1) klaim "BIT" tahap 3 tidak
  dapat direproduksi — rak awal seed 20261205 = T,A,G,E,S,E,A,T (tanpa
  B/I); uji keyboard kini pakai kata valid dari rak aktual (AID/DOOR).
  (2) klik `#btn-standard` me-reset seed ke `Date.now()` (by design,
  `main.js:151`) — run smoke memakai seed acak, determinisme hanya
  berlaku untuk `runAll()`/`bot.start(seed)` eksplisit. (3) replika
  `expectedScore` harness harus pakai `game.engine.state` LIVE, bukan
  snapshot JSON (`__LEXICON_STATE__` kehilangan method `applyScore` relic).
- Determinisme seed 20261205: sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte), 2× byte-identik — **tidak berubah**.
- Autoplay: 20261205 → 11,983 A (ZINNIA); 7 → 10,833 A (UNFAIR);
  123456 → 11,851 A (STUDENT). Pure-bot 999 → 12,741 S (PROPANE, x6).
  Ledger = stats di semua run; D2 laten PASS (ledger tetap x6 setelah
  `combo=1` + `render()`).
- Sprite: **0 referensi** spriteLoader/ensureSprites/has-sprite/`assets/`/
  nama file PNG di `game/src`, `index.html`, CSS (hanya `sprite()`
  partikel prosedural baker: ember/smoke/spark/rune). Semua file <350
  baris (baker 349, renderer 349, 6-audioAndInput 349 — 1 baris sisa).
- Layout 1280×720: scrollHeight **play 720, relic 720, boss 720,
  victory 720** — **scrollbar victory 23px FIXED** (dulu 743).
  `#boss-art` 1134×210, `background-size: cover`, `background-position:
  0% 0%` (top).
- Relic trio seed 777: `bot.start(777)` + 5× `step()` → offer
  **[ember-ink, vowel-crown, phoenix-quill]**, skor masuk relic **1,150**,
  top bar "Chapter 1/5 CLEARED / Score 1150 / ✦" — **tanpa GOLD**.
- Momen boss seed 14815 (`tests/boss-33d-verify.mjs`, log
  `/tmp/lfqc/qc-t3/boss33/verify.log`): driver **33 langkah** Ch1–4
  (late-shuffle 1×), forge **TARGET** → **CRITICAL SPELL! -413**,
  HP **37/450** (8%), combo x4 sesudahnya, scrollH 720 pre+post.
- Console / page error / failed request: **0 / 0 / 0** semua sesi.
- 4 screenshot final baru 1280×720 ≤256 KiB (01: 91,754 B; 02: 76,689 B;
  03: 109,143 B; 04: 138,036 B) + contact sheet 768×480 baru (74,035 B);
  keterbacaan contact sheet dicek (4 kuadran terbaca; cacat caption
  "VICTORYFinal" menempel sudah diperbaiki sebelum final).
  - 01 = PROPANE di buku, Ch 1, Score 83, Combo x2, THEME FIRE +50%
    (seed 999 stepwise). Rak tersisa **1 ubin (O) + 7 slot kosong** —
    "rak penuh 8 ubin" tidak mungkin bersamaan dengan kata di buku
    (seleksi memindahkan ubin ke buku, by design engine); dicatat apa adanya.
  - 02 = trio seed 777 (lihat atas).
  - 03 = momen boss seed 14815 (lihat atas).
  - 04 = ledger run MURNI bot seed 999 → **12,741 Rank S** (BUKAN 11,783 A
    stepwise — shot 04 lama diganti run murni yang jujur).

#### Penilaian visual QC FINAL (dilihat sendiri, 4 shot vs 4 konsep)
- **01 Cover — LOLOS SEBAGIAN.** Struktur + props + buku + HUD lengkap
  dan terbaca (PROPANE, Score 83, Combo x2, THEME FIRE). Gap vs konsep 01:
  halaman buku kosong (konsep: catatan tangan + diagram rune), logo HUD
  satu baris kecil (konsep: judul ornamen dua baris besar), rak 1 ubin
  (konsep: 8 ubin penuh — tidak mungkin bersamaan dengan kata di buku),
  tanpa semburan bara seperti konsep.
- **02 Relic Sanctuary — LOLOS SEBAGIAN (terdekat ke konsep).** Trio
  persis konsep (Ember Ink / Vowel Crown / Phoenix Quill), nama +
  deskripsi terbaca penuh, backdrop rak buku + lilin + botol padat,
  top bar tanpa GOLD. Gap: art kartu medali prosedural sederhana
  (botol + bulu kecil, permata mahkota titik-titik), bingkai tanpa
  ornamen emas + glow seperti konsep; konsep 02 menampilkan "120 GOLD"
  di top bar — game TIDAK punya ekonomi gold, jadi peniadaan GOLD benar
  sesuai desain game, bukan cacat.
- **03 Boss Obsidian Golem — LOLOS SEBAGIAN.** Momen terbaca penuh:
  CRITICAL SPELL! -413, HP 37/450, beam diagonal, rack 8 ubin (1 LOCKED
  + 1 BURNING). Golem prosedural poligonal (retakan lava oranye, mata
  menyala, core magma). Gap vs konsep 03: badan ~15% lava vs ~50%
  konsep; tanpa lantai lava di frame (hanya panel lava samping);
  **floater menutup sebagian wajah golem**; **beam menutup teks buku**
  "Tap rack tiles to forge a word." selama ~0,9 dtk.
- **04 Victory — LOLOS SEBAGIAN.** Ledger 12,741 Rank S, laurel di
  sekitar S, FORGE MASTERED!, 3 baris rekap, DAILY SEED + PLAY AGAIN,
  fireworks kini jelas terlihat (3 burst), tanpa scrollbar. Gap vs
  konsep 04: laurel kecil/tipis (konsep: laurel besar + pita), judul
  LEXICON FORGE lebih kecil dan mepet botol gantung, karpet oval gelap
  di bawah panel, sudut bawah masih gelap kosong.

#### Cacat lengkap QC FINAL (termasuk laten lama)
- **D-LOGO (BARU, LOW): logo O masih lencana terpisah.** Di shot 01/03,
  huruf O di "LEXICON FORGE" tampil sebagai lencana bundar oranye
  berapi (49×32 px vs tinggi teks 31 px, api di atasnya) yang memotong
  alur wordmark emas — semua huruf tetap terbaca, tapi O tidak menyatu
  dengan wordmark. Koordinator sudah menandai ini di work screenshot;
  terkonfirmasi MASIH terjadi di shot final.
- **D-RAK (INFO, by design):** rak tidak pernah "penuh 8 ubin" saat kata
  6–7 huruf di buku — seleksi memindahkan ubin; shot 01 menunjukkan
  1 ubin + 7 slot kosong. Bukan cacat; ekspektasi brief perlu dikoreksi.
- **D-FLOATER (LOW):** floater "CRITICAL SPELL! -413" menutup sebagian
  wajah/mata golem di shot 03 (lanjutan V5 3.3, kini prosedural).
- **D-BEAM (LOW):** beam mantra menutup teks placeholder buku di shot 03
  selama ~0,9 dtk (sama seperti 3.3).
- **D-LAUREL (LOW):** laurel Rank S kecil/tipis vs konsep 04 (sejak 3.1).
- **D-BOOK (LOW):** halaman buku kosong vs catatan tangan konsep 01.
- **D-GAMEOVER (BELUM DIUJI):** cabang gameover tidak dapat diuji lewat
  run kalah — engine TIDAK punya jalur kalah (grep gameover/fail/lose =
  0 di `3-wordEngine.js`; `main.js`: gameover unreachable lewat gameplay
  normal, tanpa timer/lives). Smoke render paksa (`game.screen =
  'gameover'` + `render()`) menunjukkan layar GAME OVER + end-panel
  tampil, scrollH 720 — itu BUKAN run kalah, hanya bukti render.
- **Hotkey G** masih terbuka (lihat 3.1); **flag top-500** masih terbuka;
  **Boss 1-kata** masih terbuka.
- **FIXED ronde ini:** scrollbar victory 23px (743→720).

### Verdict QC FINAL keseluruhan round

**CONDITIONAL PASS** — logika (9/9, 44/44), E2E (33/34, hanya B4b by
design), determinisme (sha tidak berubah), sprite cleanup terverifikasi
(0 referensi, art 100% prosedural), semua layar 720, trio relic +
momen boss sesuai resep, 4 screenshot final + contact sheet baru,
0 console/page error. Cacat tersisa hanya kosmetik (D-LOGO, D-FLOATER,
D-BEAM, D-LAUREL, D-BOOK) + laten lama (hotkey G, flag top-500,
Boss 1-kata, gameover belum diuji). Jangan submit sebelum: (1) keputusan
user soal reset combo Ch5, (2) ACC segar menyebut SHA kandidat +
pre-submit disclosure, (3) entri decisions.md, (4) kit check + repo
(belum dibuat).

## Tahap 3.4 — Revisi R3 layar relic vs file user "Relic & Tome Sanctuary" (selesai, 6 Des ~07:37–08:00 WIB)

User order: revisi R3 word-game layar relic 02 dari file user
`~/workspace/user/files/game-4280869b.txt` (halaman HTML "Relic & Tome
Sanctuary", DOM/CSS). KEPUTUSAN analis (final, tidak dibuka lagi): jalur
(b) PORT KE CANVAS — bahasa visual file user diterjemahkan ke renderer
canvas + baker, DOM tipis dipertahankan. Alasan: cap 350 baris (renderer/
input/baker sudah 349, style-polish sisa 6 baris) membuat DOM literal
~200 baris CSS + restruktur HTML tidak muat; model interaksi file user
(klik=pilih, klik lagi=ambil, Reroll/Skip/gold) bertabrakan dengan kontrak
game (klik=langsung ambil, 1/2/3 + Enter); Math.random file user merusak
determinisme; layout file user meluber di 720.

### Build (hanya layar relic 02; 01/03/04 TIDAK disentuh kecuali re-capture)
- **`9-sanctuaryBaker.js` 252→270 (+18):** arch hangat tengah (jendela
  gelap + rim emas ganda, puncak y=110, sisi x=330/950 ke lantai) +
  cahaya radial emas kuat di balik kartu (520px α.22 + inti 230px α.22,
  di atas glow lama); frame kartu dipertebal (halo luar warna relic 14px
  + garis tepi warna relic 2px + gradien kuningan 9px); cahaya warna
  relic di balik medali (r=128, α.4) + cincin warna relic r=93; helper
  `hexA()` (2 baris). Badge initial font → `'Noto Serif', Georgia, serif`.
- **`8-sanctuaryArt.js` 304→309 (+5):** tabel `LF.RELIC_GLOW` 12 relic —
  trio warna asli file user (ember-ink #ff7a1a, vowel-crown #ffd24a,
  phoenix-quill #ff9a2e) + 9 warna baru senada (theme-tome #b07de8,
  rare-lens #7dd3e8, golden-anvil #f5c95e, crystal-focus #aee9f7,
  first-word-seal #ff4d5e, burning-brand #ff8c42, lockbreaker #c9d1d9,
  steady-hand #ffb37a, twin-echo #aab8ff). 4 `fillText` → font
  `'Noto Serif', Georgia, serif` bold. Medali prosedural DIPERTAHANKAN
  (bukan emoji) — art khusus 12 relic + konsisten; dilaporkan di laporan.
- **`5-sceneRenderer.js` 349→348 (netral-baris):** `startFx` juga untuk
  screen 'relic' (debu/ember + lilin, interval 420ms, smoke tiap tick
  ke-3); 2 burst fireworks victory digabung jadi 1 loop (hemat 7 baris,
  urutan pemanggilan rnd() identik — perilaku victory tidak berubah);
  `renderRelics` set CSS var `--glow` per kartu dari `LF.RELIC_GLOW`
  (+1 baris). Net: −7 +6 +1 = 0 (aktual 348 karena merge menghemat 7
  bukan 6 — 1 baris sisa).
- **`game/style-sanctuary.css` BARU (18 baris) + 1 `<link>` di
  `game/index.html` (153→154):** hover 1.04, selected 1.08 + aura emas +
  pulse `sancPulse` 1.6s, kartu lain dim (`:has()`), sparkle ✦
  (`.relic-spark::before`), tint glow medali (`::before` radial
  `var(--glow)`, screen blend, α.20), font judul/tubuh Noto Serif.
- **Font:** judul `'Noto Serif Display','Noto Serif',Georgia,serif`
  (900), tubuh `'Noto Serif',Georgia,serif`; canvas `fillText` pakai
  `'Noto Serif', serif` bold. Tanpa Google Fonts (offline).
- **TIDAK diadopsi dari file user:** pool 9 relic, ekonomi gold (Reroll
  30 / Lewati +40), bonus skor/gold acak, Math.random, overlay menu/end,
  keyboard Esc/R. Pool tetap 12 relic; FIRST_OFFER tetap trio konsep;
  HUD chapter + skor asli; segmen GOLD tetap TIDAK tampil. Pemilihan
  kartu tetap klik mouse DAN 1/2/3 + Enter. Hotkey G TIDAK diperbaiki.

### Verifikasi Tahap 3.4 (harness rekonstruksi `/tmp/lfqc/qc-t34.mjs`,
  6 Des ~07:53 WIB — `/tmp/lfqc/qc-t31.mjs` hilang saat VM restart)
- Logic probe: **9/9 kategori, 44/44, exit 0**.
- E2E (34 checks, sama seperti QC FINAL): **33/34**; satu-satunya gagal
  B4b = artefak run stepwise (11,873 Rank A by design) — SAMA seperti
  3.1/3.2/3.3. Hasil: `/tmp/lfqc/qc-t34/result-t34.json`.
  Temuan harness (BUKAN game, diperbaiki saat jalan): (1) `getState()`
  mengembalikan `ownedRelics` sebagai string id (bukan objek) —
  `3-wordEngine.js:302`; (2) `game.stats` tidak punya field `.score`
  (namanya `finalScore`); (3) tie-break `findBestWord` main.js tidak ada
  di replika driver harness (kini disamakan); (4) kata terbaik PERTAMA
  seed 999 adalah FOX (skor material), PROPANE kata ke-2 — B1 kini
  loop sampai kata ≥6 huruf (sesuai QC tahap 3: Score 83, Combo x2).
- Determinisme seed 20261205: sha256
  `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`
  (2,875 byte), 2× byte-identik — **tidak berubah**.
- Autoplay: 20261205 → 11,983 A (ZINNIA); 7 → 10,833 A (UNFAIR);
  123456 → 11,851 A (STUDENT). Pure-bot 999 → 12,741 S (PROPANE, x6).
- Relic 3.4 terverifikasi (A13/A14b): `--glow` per kartu cocok
  `LF.RELIC_GLOW` (12 entri, trio = warna file user); judul computed
  font `"Noto Serif Display", "Noto Serif", Georgia, serif`; selected
  transform `matrix(1.08, 0, 0, 1.08, 0, -14)` + anim `sancPulse`;
  sibling filter `brightness(0.55) saturate(0.7)`; spark `::before`
  content `"✦"`; partikel relic `fx-layer` 14 anak setelah 1,8 dtk.
- Layout 1280×720: scrollHeight **play 720, relic 720, boss 720,
  victory 720** — tanpa scrollbar semua layar.
- Console / page error / failed request: **0 / 0 / 0** semua sesi.
- 4 screenshot baru 1280×720 ≤256 KiB (01: 203,312 B; 02: 158,571 B;
  03: 162,914 B; 04: 240,975 B) + contact sheet 768×480 baru
  (109,814 B) + bukti highlight `02b-highlight.png` (165,214 B);
  keterbacaan contact sheet dicek (4 kuadran terbaca; caption 03
  diperbaiki ke angka baru −240/210 HP + overlap caption 04 diperbaiki).
  - 01 = PROPANE di buku, Ch 1, Score 83, Combo x2, THEME FIRE +50%
    (seed 999 stepwise, kata ke-2 — kata pertama FOX).
  - 02 = trio seed 777 (5 step bot → relic-choice, skor masuk 1,150).
  - 03 = momen boss seed 999 stepwise (MET −240, HP 210/450 — bukan
    −150/300 seperti Tahap 3; material/kombo rak berbeda).
  - 04 = ledger run MURNI bot seed 999 → **12,741 Rank S**.

### Penilaian visual Tahap 3.4 (dilihat sendiri, shot 02 vs file user)
- **02 Relic Sanctuary — LOLOS SEBAGIAN (terdekat ke konsep).** Tercapai:
  trio persis konsep (Ember Ink / Vowel Crown / Phoenix Quill), nama +
  deskripsi terbaca penuh, backdrop rak buku + lilin + botol padat,
  cahaya radial emas kuat di tengah, top bar tanpa GOLD, frame emas
  tebal + halo warna relic per kartu, highlight 1.08 + aura + pulse +
  dim + ✦ terverifikasi (02b). Gap vs file user: arch tengah samar —
  rim emas + interior gelap terlihat di balik subtitle/kartu (dicek via
  crop 2×), tapi tertutup kartu + plaque judul, tidak dominan seperti
  jendela arch file user; medali prosedural sederhana vs ikon emoji besar
  file user (keputusan sadar: art khusus 12 relic + konsisten); tanpa
  badge sudut/gear putar DOM (gear + badge huruf sudah di-bake statis di
  sudut kartu); tanpa lore/rarity (data game tidak punya lore); tanpa
  menu/Reroll/Skip/gold (sengaja tidak diadopsi).
- **01 Cover — TIDAK DIUBAH (LOLOS SEBAGIAN, sama seperti QC FINAL).**
  PROPANE, Score 83, Combo x2, THEME FIRE. Gap lama: halaman buku
  kosong, logo O lencana terpisah, rak 1 ubin (by design).
- **03 Boss — TIDAK DIUBAH (LOLOS SEBAGIAN, sama seperti QC FINAL).**
  SPELL HIT! −240, HP 210/450, beam diagonal, rack 8 ubin (1 BURNING).
  Gap lama: floater + beam menutup sebagian teks buku (D-FLOATER/D-BEAM).
- **04 Victory — TIDAK DIUBAH (LOLOS SEBAGIAN, sama seperti QC FINAL).**
  Ledger 12,741 Rank S, laurel, FORGE MASTERED!, fireworks jelas,
  tanpa scrollbar. Gap lama: laurel kecil/tipis (D-LAUREL).

### Verdict Tahap 3.4
**CONDITIONAL PASS** — logika (9/9, 44/44), E2E (33/34, hanya B4b by
design), determinisme (sha tidak berubah), semua layar 720, trio relic +
highlight visual terverifikasi, 4 screenshot final + contact sheet baru,
0 console/page error. Cacat tersisa hanya kosmetik (arch samar, medali
sederhana vs emoji, D-LOGO, D-FLOATER, D-BEAM, D-LAUREL, D-BOOK) + laten
lama (hotkey G, flag top-500, Boss 1-kata, gameover belum diuji). Jangan
submit sebelum: (1) keputusan user soal reset combo Ch5, (2) ACC segar
menyebut SHA kandidat + pre-submit disclosure, (3) entri decisions.md,
(4) kit check + repo (belum dibuat).

## Yang belum dilakukan

- [ ] Keputusan user: reset combo saat masuk Chapter 5? (rekomendasi QC: ya)
- [ ] Keputusan user/koordinator: perbaiki hotkey G? (file logika, laten)
- [x] Scrollbar victory 23px — FIXED di ronde pembersihan sprite (QC FINAL 6 Des: scrollHeight victory 720)
- [ ] Flag top-500 MASIH TERBUKA (tidak diubah di round ini)
- [ ] Boss Ch5 MASIH 1-kata (tidak diubah di round ini)
- [ ] Cabang gameover BELUM DIUJI (engine tidak punya jalur kalah; hanya smoke render paksa)
- [x] Pre-render sprite CC0 Golem + 12 relic + integrasi (Tahap 3.2, 6 Des)
- [x] Render 3.3: golem magma volumetrik + 12 relic di-render ulang + integrasi cover-top (Tahap 3.3, 6 Des, QC final selesai)
- [x] Pembersihan sprite: spriteLoader + game/assets/ dihapus, baker prosedural 8/9/10/11 + input relic 1/2/3+Enter (6 Des ~01:11–03:19 WIB)
- [x] QC FINAL keseluruhan round Tahap 3.3 (6 Des ~03:20–03:45 WIB): probe 9/9, E2E 33/34, determinisme sha tidak berubah, trio 777 + momen boss 14815 terverifikasi, 4 screenshot final + contact sheet baru
- [x] Tahap 3.4 revisi R3 layar relic vs file user (6 Des ~07:37–08:00 WIB): arch + cahaya emas + frame tebal + glow per relic + style-sanctuary.css + font Noto Serif; probe 9/9, E2E 33/34 (hanya B4b), sha tidak berubah, 4 screenshot baru + contact sheet baru + 02b-highlight
- [x] Opsi pre-render sprite CC0 Mint Stone Golem vs rebuild prosedural — rebuild sudah dikirim (3.1); pre-render dipakai sejak 3.2, di-render ulang 3.3
- [x] Perbaikan kosmetik V1–V5 (selesai di Tahap 3.1)
- [ ] Repo publik + `main.ts` final + kit check (pasca-ACC)
- [ ] Submit R3 (slot terakhir — hanya atas ACC segar user)
