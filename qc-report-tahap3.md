# QC/E2E Tahap 3 — LEXICON FORGE (revisi R3 word-game)

- Tanggal: 2026-12-05 ~23:01–23:20 WIB
- Bounty: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
- Workdir: `lexicon-forge/`
- Metode: headless Chromium (Playwright cache chromium-1255) via CDP mentah
  (Node 24, WebSocket global, tanpa puppeteer/playwright), `node serve.ts`
  port 8080, flag `--autoplay-policy=no-user-gesture-required`,
  viewport 1280×720.
- Harness + bukti mentah: `/tmp/lfqc/` (`qc-t3.mjs`, `qc-t3-retest.mjs`,
  `qc-t3-r2fix.mjs`, `qc-t3/result-t3.json`, `result-t3-retest.json`,
  `result-t3-r2fix.json`).
- Yang diverifikasi: build Tahap 3 — Builder A `4-assetBaker.js` (312 baris)
  + Builder B `5-sceneRenderer.js` (316 baris) + `game/index.html`
  (405 baris). **Tidak ada logika game yang diubah QC; tidak ada repo/submit.**

## 1. Regresi logika

| Uji | Hasil | Bukti |
|---|---|---|
| `tests/logic-probe.js` | PASS 9/9 kategori, 44/44, exit 0 | output probe lengkap, ringkasan "PROBE HIJAU SEMUA" |
| File logika tidak berubah di Tahap 3 | PASS | mtime: `1-dictionary.js` 14:36, `2-relicsAndBosses.js` 14:24, `3-wordEngine.js` 14:26, `6-audioAndInput.js` 15:03, `main.js` 15:21 (semua sebelum Tahap 3; yang berubah di Tahap 3 hanya `4-assetBaker.js` 15:44, `5-sceneRenderer.js` 15:56, `index.html` 15:58); probe hijau + E2E hijau membuktikan logika utuh |
| Vendor byte-identik kit starter | PASS | sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, sama seperti Tahap 2 |

## 2. Regresi E2E (32 checks)

Driver: `/tmp/lfqc/qc-t3.mjs` (Phase A smoke + autoplay + determinisme,
Phase B screenshot run seed 999). Hasil akhir setelah 2 retest
(masing-masing 1 check awal terbukti bug harness, bukan game — lihat §2.1):

| # | Uji | Hasil | Bukti |
|---|---|---|---|
| A1 | Boot title + seed label | PASS | screen=title, "Seed: 20261205", twist "Every letter you forge burns — the rack never forgives a wasted word." |
| A2 | Mouse Standard → play | PASS | klik `#btn-standard` |
| A3 | Ember spawn saat play | PASS | `#fx-layer` 4 children setelah 2 dtk |
| A4 | Keyboard A–Z: ubin ke buku | PASS | "BIT" diketik, book=BIT |
| A5 | Backspace: ubin terakhir kembali | PASS | BIT → BI |
| A6 | Enter kata valid: skor naik | PASS | BIT 0 → 25 |
| A7 | Enter kata invalid: toast + no-op (**D1 fix**) | PASS (retest) | "WTA" → toast "Kata tidak ada di kamus.", skor 0 → 0 (retest `qc-t3-retest.mjs` R1) |
| A8 | Enter kata terlalu pendek: toast | PASS | toast "Kata terlalu pendek — minimal 3 huruf." |
| A9 | Space: SHUFFLE | PASS | urutan rak berubah |
| A10 | G: GRIMOIRE buka/tutup | PASS | modal hidden toggle |
| A11 | Mouse ubin rak ↔ buku | PASS | uid t10 bolak-balik |
| A12 | FORGE kosong no-op + MUTE toggle | PASS | skor tetap; label MUTE → UNMUTE → MUTE |
| A13 | Relic: 3 kartu `data-action="relic"` | PASS | ids twin-echo / crystal-focus / first-word-seal |
| A14 | **KLIK KARTU RELIC (mouse)** memilih relic | PASS | owned 0 → 1, kembali play (2×: smoke run + shot run) |
| A15 | Autoplay 3 seed → Victory, ledger = stats (**D2 fix**) | PASS | 20261205 → 11,983 A (ZINNIA, 25 kata); 7 → 10,833 A (UNFAIR, 25 kata); 123456 → 11,851 A (STUDENT, 26 kata); best combo x6 ketiganya |
| A16 | Determinisme seed 20261205, 2 sesi segar | PASS | `serialize()` byte-identik, 2,875 byte |
| A17 | sha determinisme tetap | PASS | `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2` — sama seperti Tahap 2 |
| A18 | `#btn-daily-again` ada di victory | PASS | `data-action="daily"`, teks "DAILY SEED" |
| A19 | Klik DAILY SEED di victory → run daily baru | PASS | screen=play, mode=daily, seed=20261205 (tanggal UTC hari ini) |
| A20 | 0 console/page error + 0 failed request (Phase A) | PASS | `{consoleErrors:[], pageErrors:[], failedRequests:[]}` |
| B1 | Shot 01: kata 6–7 huruf di buku + ember | PASS | PROPANE, ch 1, fx=4 |
| B2 | Shot 02 + klik relic mouse di shot run | PASS | Burning Brand / Ember Ink / Steady Hand; owned 0 → 1 |
| B3 | Shot 03: kata kecil manual, boss HIDUP, floater + beam | PASS | MET −150, "SPELL HIT! -150", beam-on, HP 450 → 300 |
| B4 | Victory run 999 tercapai | PASS | skor 11,783 (run stepwise, lihat §3) |
| B5 | 0 console/page error + 0 failed request (semua) | PASS | 0 / 0 / 0 di semua sesi |
| R2 | D2 laten: ledger BEST COMBO tetap x6 setelah `combo=1` + `render()` | PASS (retest bersih) | `qc-t3-r2fix.mjs`: before x6 → after x6 |
| R3 | Run 999 **murni bot** → Victory Rank S | PASS | **12,741, Rank S**, PROPANE, x6, 5/5, fw=12 |
| R4 | Ledger run 999 murni = stats | PASS | 12741 / S / PROPANE / x6 |

Total: **32/32 PASS** (20 Phase A + 3 Phase B + 1 victory + 1 error + 4 retest,
setelah 2 koreksi harness di §2.1).

### 2.1 Dua "FAIL" awal — keduanya bug harness QC, bukan game

1. **A7 (run pertama):** generator kata invalid QC membolehkan huruf
   berulang → "VVV", padahal rak hanya punya 1 ubin V; keyboard hanya
   memilih 1 huruf → yang ter-forge 1 huruf → toast too-short (benar
   untuk input itu). Retest dengan huruf DISTINCT ("WTA", `W`+`T`+`A`
   semua tersedia) → toast "Kata tidak ada di kamus." + skor tetap 0.
   **D1 terverifikasi FIXED.**
2. **B4b (shot 04 Rank S):** run stepwise seed 999 selesai 11,783 Rank A,
   bukan 12,741 Rank S — karena run itu memang menyimpang dari bot murni:
   relic dipilih via klik kartu pertama (bukan heuristik bot) dan Ch5
   dibuka kata kecil MET (−150). Itu disengaja untuk shot 03 (lihat §3).
   Retest run 999 **murni** `runAll()` → **12,741 Rank S**, dan shot 04
   diambil ulang dari run murni itu. **Bukan cacat game.**
3. **R2 (retest pertama):** demo laten D2 gagal (bestCombo 0) karena
   harness memanggil `runAll()` tanpa membersihkan seleksi "WTA" yang
   tersisa dari uji invalid — seleksi gagal-forge memang TIDAK dibersihkan
   engine (no-op total, sesuai kontrak Tahap 2), sehingga bot menabrak
   ubin yang sudah terpilih dan tidak pernah menang. Retest bersih
   (navigate baru → `runAll()` langsung) → **PASS**: ledger tetap x6
   setelah `engine.state.combo = 1` + `render()`. **D2 terverifikasi FIXED.**
   Catatan perilaku (INFO, bukan cacat): forge gagal membiarkan ubin tetap
   terpilih; pemain harus Backspace manual. Sesuai kontrak no-op Tahap 2.

## 3. Screenshot final (1280×720, PNG ≤256 KiB)

Semua diambil dari gameplay nyata (state asli, aksi nyata — bot stepwise
+ aksi manual via `game.actions`, tanpa mock/staging). Kompresi: quantize
palette 256 warna (PIL), tetap PNG 1280×720.

| File | Ukuran | Seed / run | Isi terverifikasi |
|---|---|---|---|
| `screenshots/01-cover-lexicon-forge.png` | 131,762 B | 999, run stepwise | PROPANE (7 huruf) di buku, Ch 1/5 Ember Hollow, Score 83, Combo x2, THEME: FIRE +50%, Target 83/1000, fx-layer 4 children |
| `screenshots/02-relic-sanctuary.png` | 153,478 B | 999, run stepwise | Choose a Relic: Burning Brand / Ember Ink / Steady Hand, deskripsi lengkap terbaca |
| `screenshots/03-boss-obsidian-golem.png` | 151,136 B | 999, run stepwise | "SPELL HIT! -150", beam menyala, Golem 300/450 HP, HP bar 2/3, rack 8 ubin (1 BURNING "W", 1 EMBER "I") |
| `screenshots/04-victory-ledger.png` | 233,761 B | 999, **run bot murni** | VICTORY, Final 12,741, PROPANE, x6, 5/5, **Rank S** (medali emas), PLAY AGAIN + DAILY SEED |
| `screenshots/contact-sheet-768x480.png` | 214,681 B | — | Cover 512×288 + 3 thumb 248×140 + caption |

**Provenance jujur (wajib dicatat):**
- 01–03 dari SATU run stepwise seed 999. Kata 01 (PROPANE) adalah kata
  terbaik prediksi bot (replika `findBestWord` main.js di harness), dipilih
  via `game.actions.selectTile`, difoto saat masih di buku, lalu di-forge.
- 03 memakai solusi yang diperintahkan: di Ch5, bot stepwise diganti SATU
  kata kecil manual via `game.actions` (MET, skor 150 — kata valid
  3-huruf skor terendah dari rak) supaya boss tidak one-shot; floater +
  beam difoto ~120 ms setelah forge. State nyata, aksi nyata.
- Konsekuensi: run stepwise itu selesai **11,783 Rank A** (bukan 12,741),
  karena (a) relic Ch1 dipilih klik kartu pertama (Burning Brand) bukan
  pilihan heuristik bot, (b) kata pertama Ch5 MET 150 bukan kata terbaik
  bot. Karena itu shot 04 diambil dari run KEDUA seed 999 yang murni bot
  (`runAll()`, tanpa intervensi): **12,741 Rank S**. Kedua run seed 999,
  deterministik, dan perbedaan skornya dijelaskan penuh oleh kedua
  intervensi di atas.
- 01 dari run stepwise (bukan run murni) tidak mengubah apa pun: PROPANE
  juga kata terpanjang run murni (longest word PROPANE di ledger 04).

## 4. Contact sheet 768×480 (seperti yang juri lihat)

`contact-sheet-768x480.png`: cover 512×288 + thumb 02/03/04 @ 248×140 +
caption 4 baris. Dibaca langsung oleh QC:

- **Masih terbaca:** HUD cover (Chapter 1/5, Score 83, Combo x2, THEME
  FIRE +50%); kata PROPANE di ubin; tombol FORGE/SHUFFLE/GRIMOIRE/MUTE;
  "SPELL HIT! -150" di thumb boss; bar HP boss; "VICTORY", angka 12,741,
  medali Rank S; caption bawah (4 baris).
- **Hilang / nyaris hilang:** deskripsi kartu relic (teks kecil di thumb
  02 — hanya nama kartu terbaca); label HUD kecil (Target, Seed #999);
  sub-teks ubin (GOLD x2 / WOOD x1); teks placeholder buku di thumb boss;
  partikel ember/fireworks (titik-titik kecil, tidak terbaca sebagai api).
- **Kesimpulan:** cover + boss + victory menyampaikan game dalam sekali
  lihat pada skala juri; relic thumb hanya menyampaikan "pilih 1 dari 3
  kartu". Tidak ada teks yang overlap / terpotong di skala ini.

## 5. Penilaian visual per screenshot vs VISUAL BAR user

Bar: referensi = THE BAR — padat, berlapis, mewah, mudah dibaca; HARAM
geometri polos. Dinilai dari gambar yang benar-benar dilihat QC:

- **01 cover — LOLOS (dengan catatan).** Buku perkamen bertekstur urat +
  ubin GOLD/WOOD bertekstur jelas; HUD emas terbaca penuh; rune ring
  samar di belakang buku memberi lapis. Catatan: rak hampir kosong
  (7 dari 8 ubin dipakai kata — wajar), partikel ember hanya titik-titik
  kecil di tepi bawah, nyaris tak terlihat (lihat V2).
- **02 relic — LOLOS (dengan catatan).** Kartu perkamen berbingkai emas,
  nama + deskripsi relic terbaca jelas, glyph tiap kartu berbeda. Catatan:
  ruang kosong gelap besar di atas (±30%) dan bawah (±25%) frame (V3);
  glyph Burning Brand tipis seperti garis "I" (V4).
- **03 boss — LOLOS.** Terbaik dari empat: golem batu vulkanik berurat
  magma + mata menyala, floater "SPELL HIT! -150" besar dan terbaca,
  beam menyala di bawah boss art, HP bar merah 2/3, rack penuh 8 ubin
  dengan ubin BURNING merah menyala. Satu-satunya shot yang "hidup".
- **04 victory — LOLOS (dengan catatan).** Ledger perkamen berbingkai emas
  ganda, angka 12,741 besar, medali Rank S emas mencolok, tombol jelas.
  Catatan: ruang kosong gelap besar atas + bawah (V3); fireworks hampir
  tak terlihat (1 titik kecil, V2).

Tidak ada teks terpotong / overlap di keempat shot. Tidak ada elemen
geometri polos yang dominan — semua permukaan bertekstur (gradient
berlapis / pola ulang / tekstur baker). **Keempat shot LOLOS visual bar
dengan catatan kosmetik V1–V5.**

## 6. Cacat baru (Tahap 3)

| ID | Severity | Cacat | Lokasi |
|---|---|---|---|
| V1 | LOW | Scrollbar vertikal muncul di viewport 1280×720 (konten `#app` sedikit lebih tinggi dari 720 px) — terlihat di tepi kanan shot 01/03/04 | `game/index.html:28` (`#app … min-height: 100vh`, padding bawah 28 px) + `:221` (`#screen-play min-height: calc(100vh - 28px)`) |
| V2 | LOW | Partikel ember (play) & fireworks (victory) nyaris tak terlihat di foto statis: `#fx-layer` hanya 4 children saat play, 12 saat victory, tapi titiknya kecil/redup | `game/src/5-sceneRenderer.js:84,100` (spawn interval) + `game/index.html:55-56` (`#fx-layer span` 3–7 px) |
| V3 | LOW | Layar relic & victory punya ruang kosong gelap besar (±30% atas, ±25% bawah frame) — konten tidak mengisi frame 720 px | `game/index.html:223` (`#screen-relic` justify-center, min-height 100vh) + `:225` (`#screen-victory` padding-top 100 px) |
| V4 | LOW | Glyph kartu relic pertama (Burning Brand) terbaca seperti garis tipis "I" + api kecil; ikon relic sederhana dibanding tekstur kartu | `game/index.html:239` (`.relic-glyph`, font 64 px) + `game/src/4-assetBaker.js` (`relicArt`) |
| V5 | INFO | Spell-beam tipis (26 px) dan sebagian tertutup HP bar — masih terlihat, tapi floater yang dominan di shot 03 | `game/index.html:140-143` (`#spell-beam`, `bottom: -14px`, animasi 0,9 dtk) |

Tidak ada cacat MEDIUM ke atas di Tahap 3. D1, D2, D3 dari Tahap 2
**semuanya terverifikasi FIXED** (D1 §2 A7, D2 §2 R2 + A15, D3 favicon
inline `game/index.html:9` — 0 failed request).

## 7. Balance Boss Chapter 5 (tidak diubah, sesuai perintah)

HP 450 tetap; combo tidak di-reset. Data Tahap 2 tetap berlaku (kata
pertama Ch5 rata-rata 665,6 = 148% HP boss; boss mati 1 kata di 6/8 seed).
Bukti Tahap 3: di run stepwise, kata kecil MET (−150) menyisakan boss
300/450 HP — boss HANYA bertahan karena kata yang dimainkan sengaja kecil,
bukan karena pertarungan seimbang. Rekomendasi Tahap 2 (reset combo saat
masuk Ch5) masih berlaku dan masih menunggu keputusan user.

## 8. Console / page error / failed request

- Console errors: **0**. Page errors: **0**. Failed requests: **0** —
  di semua sesi (smoke, 3 autoplay, 2 determinisme, shot run, 2 retest).
- Server `serve.ts` dimatikan setelah selesai.

## Verdict QC

**CONDITIONAL PASS** — logika (9/9, 44/44), E2E (32/32), determinisme
(sha `7cfc67268ef413d1…` tidak berubah), vendor byte-identik, D1/D2/D3
fixed, 4 screenshot final + contact sheet terverifikasi dan LOLOS visual
bar. Cacat baru hanya kosmetik (V1–V5, LOW/INFO) — tidak memblokir
pengajuan ke user. Balance boss masih butuh keputusan user (reset combo
Ch5?) sebelum submit. **Tidak ada repo/submit yang dibuat.**
