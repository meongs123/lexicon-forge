# QC/E2E Tahap 2 — LEXICON FORGE (revisi R3 word-game)

- Tanggal: 2026-12-05 ~22:05–22:20 WIB
- Bounty: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
- Workdir: `lexicon-forge/`
- Metode: headless Chromium (Playwright cache chromium-1255) via CDP mentah
  (Node 24, WebSocket global, tanpa puppeteer/playwright), `node serve.ts`
  port 8080, flag `--autoplay-policy=no-user-gesture-required`.
- Harness + bukti mentah: `/tmp/lfqc/` (`harness.mjs`, `retest-invalid.mjs`,
  `final-checks.mjs`, `result-*.json`, `auto-*.json`).

## 1. Perbaikan kecil (dilakukan)

`main.ts` header: "vendored make.fun shim" → "vendored make.fun kit starter
file (vendor/makefun-game.ts)". Hanya komentar, logika tidak disentuh.

## 2. Hasil uji

| # | Uji | Hasil | Bukti |
|---|-----|-------|-------|
| 1 | Boot title screen, facade `game` + `__LEXICON_BOT__` + `__LEXICON_STATE__` | PASS | screen=title, seed label "Seed: 20261205" |
| 2 | Keyboard A–Z: ubin naik ke buku, currentWord terbentuk | PASS | "EVER" diketik, book=4 rack=4 |
| 3 | Keyboard Backspace: ubin terakhir kembali | PASS | EVER → EVE → EVER |
| 4 | Keyboard Enter kata valid: skor naik | PASS | skor 0 → 35, combo 1 → 2 |
| 5 | Keyboard Enter kata invalid (≥3 huruf, bukan di kamus) | PASS sebagian | "TTD": skor/combo/rak/seleksi TIDAK berubah; shake OK; **toast TIDAK tampil (D1)** |
| 6 | Keyboard Enter kata terlalu pendek (2 huruf) | PASS sebagian | "TT": no-op; shake OK; **toast TIDAK tampil (D1)** |
| 7 | Keyboard Space: SHUFFLE | PASS | combo 2 → 1, urutan rak berubah |
| 8 | Keyboard G: GRIMOIRE buka/tutup | PASS | modal hidden toggle |
| 9 | Mouse: klik ubin rak → buku; klik ubin buku → rak | PASS | uid t3 bolak-balik |
| 10 | Mouse: FORGE/SHUFFLE/GRIMOIRE/MUTE | PASS | semua jalan; label MUTE → UNMUTE → MUTE, `game.muted=true` |
| 11 | Mouse: FORGE dengan buku kosong = no-op | PASS | skor tidak berubah, tanpa error |
| 12 | Relic fallback `engine.getRelicOffer()` tidak terpicu | PASS | bot 7 langkah → relic-choice (1 panggilan via syncScreen); tekan key `1` → panggilan tetap 1, relic terpilih, kembali play ch 2 |
| 13 | Autoplay seed 20261205 / 7 / 123456 → Victory Ledger | PASS | semua tamat; ledger tampil (victory + end-panel tidak hidden) |
| 14 | Ledger vs `__LEXICON_STATE__` (3 seed) | PASS | FINAL SCORE, LONGEST WORD, BEST COMBO x6, CHAPTERS 5/5, RANK cocok semua |
| 15 | Determinisme seed 20261205, 2 sesi browser segar | PASS | `serialize()` BYTE-IDENTIK (sha256 `7cfc67268ef413d1…`, 2875 byte), ledger + stats + ch5 identik |
| 16 | Regresi probe Tahap 1 | PASS | 9/9 kategori, **44/44** sub-check |
| 17 | Vendor byte-identik kit starter | PASS | sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, `cmp` identik |
| 18 | Console error / page error (semua sesi) | PASS | **0 / 0** di smoke + retest + 9 run autoplay |

## 3. Console / page error / failed request

- Console errors: **0**. Page errors (exception): **0**. Warnings: 0.
- Failed requests: **hanya `404 /favicon.ico`** (1× per load autoplay, 2× di
  sesi smoke) — tidak ada favicon di `game/` dan tidak ada `<link rel=icon>`.
  Kosmetik (D3). Tidak ada request gagal lain; game 100% offline.

## 4. Determinisme

Seed 20261205, dua sesi browser segar: skor akhir 11983, 25 kata, relic
`twin-echo,first-word-seal,rare-lens,burning-brand`, ledger identik,
`serialize()` byte-identik (sha256 `7cfc67268ef413d1143fbc9af030036165eb8a39942d7abcf8ebbfa15a3363e2`).

## 5. Balance Boss Chapter 5 (auto-player, 8 seed unik)

Boss HP 450. Combo masuk Ch5 = x6 di semua run (combo tidak reset antar
chapter; bot tidak shuffle).

| seed | kata Ch5 | skor kata-1 Ch5 | total skor Ch5 |
|------|----------|-----------------|----------------|
| 1 | 1 (SICK) | 510 | 510 |
| 7 | 1 (TIDE) | 585 | 585 |
| 42 | 1 (ROD) | 810 | 810 |
| 999 | 2 (LIE, ZINC) | 375 | 2569 |
| 123456 | 1 (ARIES) | 855 | 855 |
| 55555 | 2 (GUY, DEER) | 420 | 1545 |
| 20260101 | 1 (GEM) | 810 | 810 |
| 20261205 | 1 (HIDE) | 960 | 960 |

- Kata Ch5 sampai boss mati: rata-rata **1,25**, min 1, max 2.
- Skor kata pertama Ch5: rata-rata **665,6** (148% HP boss), min 375, max 960.
- Total skor Ch5: rata-rata **1080,5**, min 510, max 2569.
- Boss mati dalam **1 kata di 6/8 seed (75%)**, 2 kata di 2/8 seed.
- Skor akhir bot 10833–12741 (rank A di 5 seed, S di 3 seed); total kata 23–29.

**Rekomendasi: RESET COMBO saat masuk Chapter 5.** Alasan: kata pertama
saja rata-rata sudah 148% HP boss karena combo x6 bawaan + pengali relic.
Menaikkan HP di atas 450 saja tidak cukup — HP 960 pun masih mati 1 kata di
seed 20261205 (960) dan 2 kata di semua seed lain; HP harus >960 dan tetap
mati 2 kata. Reset combo → kata pertama ≈ skor/6 (rata-rata ~111, range
~63–160) → boss 450 butuh ~3–5 kata, pertarungan boss jadi nyata. Perubahan
balance butuh keputusan user — QC hanya mengukur + merekomendasikan.

## 6. Cacat ditemukan

- **D1 — MEDIUM: toast tidak pernah tampil saat forge gagal.** `setToast`
  didefinisikan di renderer tapi tidak pernah dipanggil di `main.js` maupun
  `6-audioAndInput.js`. Terbukti 2× (kata invalid "TTD" dan too-short "TT"):
  `#toast` tetap `hidden`, teks kosong. Shake jalan (muncul ~120 ms, hilang
  ~370 ms). Ekspektasi kontrak: invalid = toast + shake.
- **D2 — MEDIUM-LOW (laten): ledger BEST COMBO baca field yang salah.**
  `renderLedger` memakai `stats.maxCombo`, padahal `computeStats` (main.js)
  mengembalikan `bestCombo` — `maxCombo` tidak pernah ada, jadi ledger
  selalu menampilkan combo engine *saat itu*. Demo live: setelah victory
  (bestCombo 6), set `engine.state.combo = 1` + `renderer.render()` →
  ledger berubah "x6" → **"x1"**. Di semua run bot kebetulan combo akhir
  juga 6, jadi cek autoplay lolos. Manifestasi nyata: pemain yang shuffle
  di akhir Ch5 lalu menang akan melihat BEST COMBO yang salah (x1/x2).
  (Catatan: `stats.score` juga tidak ada — tapi fallback-nya `st.score`
  yang nilainya sama, jadi tidak berdampak.)
- **D3 — LOW (kosmetik): favicon.ico 404** tiap load (lihat §3).

## 7. Blokir

Tidak ada. Tidak ada security notice selama verifikasi. Server `serve.ts`
dimatikan setelah selesai; tidak ada file game yang diubah kecuali komentar
`main.ts` (§1).

## Verdict QC

**CONDITIONAL PASS** — integrasi, input, autoplay, determinisme, regresi,
dan vendor semua hijau dengan 0 console/page error. Dua cacat perlu
diperbaiki sebelum submit: D1 (toast invalid) dan D2 (ledger BEST COMBO);
D3 opsional. Balance boss Ch5 butuh keputusan user (rekomendasi: reset
combo saat masuk Ch5).
