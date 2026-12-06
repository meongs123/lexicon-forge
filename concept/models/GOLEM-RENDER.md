# GOLEM RENDER LOG — Tahap 3.2 (pre-render sprite hero Boss)

Tanggal: 2026-12-05 ~17:15 WIB. Render engineer: subagent Golem (tim polish visual).
Status: **SELESAI — sprite siap dipakai integrator.** Tidak ada file game yang diubah.

## 1. Sumber model

- Model: **Stone Golem**, Mint (mint.gg)
- Link halaman: https://mint.gg/free-3d-models/stone-golem
- File GLB: `concept/models/golem-stone.glb` (2.456.944 byte, sha256 `68507fc6b5dae3926a53ed9e6613bc9704aeabdc7bc60a14a63b4a3bf061fd48`)
- URL download langsung (ditemukan di HTML halaman, `cdn.mint.gg/owned-artifacts/...`):
  `https://cdn.mint.gg/owned-artifacts/d47d21e7eb7b41a050268557a6792b7f3f3a8ab76361c7ee45a4da671d668d97`
  — ukuran hasil download persis sama dengan angka di halaman (2.456.944 byte), magic `glTF` v2 terverifikasi.
- Lisensi: **CC0 1.0 Universal** (public domain, komersial boleh, tanpa atribusi) — sesuai halaman
  ("Free under CC0 1.0: no account, no attribution, commercial use allowed").
- Isi GLB (dibaca dari chunk JSON): 1 mesh, 1 material, 19.696 segitiga, 3 tekstur embed
  (diffuse / ORM / normal, masing-masing JPEG 2048×2048), bbox 1,90 × 1,81 × 0,84 m,
  statis (tanpa rig/animasi), `emissiveFactor [0,0,0]` (tidak ada emissive map).
- Deskripsi asli model: golem batu **abu-abu + lumut hijau + rune CYAN menyala** (mata cyan).
  BUKAN golem magma — lihat §4 untuk gap vs konsep.

## 2. Cara render (offline, VM)

- Tools yang sudah ada saja, tanpa instal baru:
  - Headless Chrome Playwright `chromium-1255` (`/home/hatch/.cache/ms-playwright/chrome-linux64/chrome`)
    + CDP via Node 24 (pola driver mengikuti `/tmp/lfqc/qc-t31.mjs`).
  - three.js **0.160.0 lokal** dari `~/workspace/practice/racing-3d-foundation/qc/harness-11/node_modules/three`
    (`three.module.js` + `addons/loaders/GLTFLoader.js` + `addons/utils/BufferGeometryUtils.js`),
    dimuat lewat import map dari HTTP server lokal (Node `http`, `127.0.0.1:8931`).
  - Script render: `/tmp/golem-render/index.html` + `/tmp/golem-render/render.mjs`
    (scratch, tidak masuk repo game).
- Kendala: Chrome dengan flag `--disable-gpu` (seperti di qc-t31) **gagal membuat WebGL context**
  (`Error creating WebGL context`). Solusi: ganti flag dengan
  `--use-angle=swiftshader --enable-unsafe-swiftshader` (software GL) — render jalan, tanpa error halaman.
- Kamera: depan (+Z), FOV 40°, model di-center ke origin, jarak dihitung dari bbox agar
  **seluruh badan masuk frame** (bukan bust): `dist = (maxDim/2)/tan(20°) × 1,12 ≈ 2,92`.
- Lampu: key directional hangat `0xffe8cc` 2,0 (depan-atas-kanan), rim point oranye
  `0xff4400` 25 + `0xff6600` 12 (dari belakang, kiri & kanan), ambient `0x35353c` 0,8,
  fill dingin `0x8899bb` 0,4. Tone mapping ACES Filmic, exposure 1,15.
- Background: **transparan** (`alpha:true`, clear alpha 0), output via `canvas.toDataURL('image/png')`.
- Material override (satu-satunya material):
  - `color.setScalar(0,30)` — diffuse digelapkan → obsidian (varian final; varian awal 0,35/0,42).
  - `metalness 0,15`, `roughness 0,85`.
  - **Emissive mask prosedural**: diffuse JPEG diekstrak dari GLB, lalu mask dibuat di canvas
    `mask = clamp((min(G,B) − R − 0,08) × 6)` — putih hanya di rune/mata cyan (0,67% piksel),
    dipakai sebagai `emissiveMap` dengan `emissive 0xff4d00`, `emissiveIntensity 3,0`.
    Alasan: diffuse mentah TIDAK bisa dipakai sebagai emissiveMap — texel cyan (0,1,1) ×
    emissive oranye (1,0,3,0) = hijau (varian a/b/c gagal: rune tetap hijau, badan ikut
    kemerahan). Mask memisahkan rune dari batu, jadi hanya rune/mata yang menyala oranye.
- Varian yang di-render: a (emi 1,0/dark 0,42), b (1,8/0,42), c (2,6/0,30) — ketiganya GAGAL
  warna (rune hijau); d (mask 2,0/dark 0,35), **e (mask 3,0/dark 0,30) — DIPILIH**.
- Post-process (PIL): trim margin transparan (+16 px pad) → 962×995; kuantisasi palet 256 warna
  (FASTOCTREE, tRNS transparan dipertahankan) → **73.471 byte (71,7 KiB)**, jauh di bawah batas
  400 KiB, tanpa downscale (tinggi akhir 995 px ≈ target ~1024 px). RGBA penuh butuh
  downscale ke 700 px untuk lolos 400 KiB — palet dipilih karena kualitas di ukuran tampil
  game tidak berbeda (dicek komposit di background merah-gelap, baca §5).

## 3. Hasil

| File | Ukuran | Dimensi | SHA-256 |
|---|---|---|---|
| `game/assets/golem-hero.png` | 73.471 byte (71,7 KiB) | 962 × 995 px, PNG palet + transparan | `389777070c2c26fd4cfb772c264daf7b7481f16dfb5726468da0537b3421062a` |
| `game/assets/golem-icon.png` | 63.720 byte (62,2 KiB) | 256 × 265 px, PNG transparan | `3c615dea6328ff1fd52dbdb6a6cb2e6cc5644cbebd93416ce5ebff538ab2a309` |
| `concept/models/golem-stone.glb` | 2.456.944 byte | GLB (sumber, CC0) | `68507fc6b5dae3926a53ed9e6613bc9704aeabdc7bc60a14a63b4a3bf061fd48` |

Verifikasi akhir: hero 962×995, mode palet (P) + transparansi, 402.383 px transparan penuh;
komposit di background merah-gelap (ala layar Boss) terbaca jelas: siluet hitam obsidian,
rim merah di tepi, rune + mata oranye menyala.

## 4. Gap jujur vs konsep 03 (`concept/03-boss-obsidian-golem.png`)

- **Magma: SEBAGIAN.** Model asli TIDAK punya retakan magma — yang menyala oranye adalah
  **rune cyan asli yang di-re-tint**, bukan jaringan retakan lava. Rune-nya sedikit (dada,
  perut, lengan, mata) dan bentuknya rune, bukan urat retakan acak seperti konsep.
  Efeknya tetap meyakinkan sebagai "golem obsidian dengan simbol menyala", tapi BUKAN
  magma-vein penuh badan seperti konsep. Untuk retakan magma sejati perlu edit tekstur
  manual / model lain — di luar scope pre-render ini.
- **Rune terlihat tebal** (seperti tambalan lava, bukan garis tipis): halo cyan lembut di
  sekitar rune ikut masuk threshold mask. Masih terlihat bagus, tapi bukan garis rune tajam.
- **Pose: mirip, tidak identik.** Model statis, lengan menggantung lurus ke bawah;
  konsep lengannya sedikit terangkat/terbuka dan berdiri di lantai lava. Full body ✓
  (kepala–kaki semua terlihat), pose depan ✓. Tidak ada lantai lava di sprite
  (transparan, sesuai brief — lantai milik layar Boss, bukan sprite).
- **Lumut hijau** asli masih samar terlihat sebagai noda gelap di batu (terutama lengan).
  Tertutup sebagian besar oleh penggelapan; di layar gelap hampir tidak kelihatan.
- **Badan sangat gelap.** Di background gelap, siluet mengandalkan rim merah + rune oranye.
  Sudah dicek komposit di merah-gelap: terbaca. Di background terang/putih akan terlihat
  nyaris siluet hitam — integrator sebaiknya menaruhnya di atas background gelap Boss.

## 5. Kesiapan integrasi

**SIAP.** `game/assets/golem-hero.png` (962×995, transparan, 71,7 KiB) bisa langsung dipakai
menggantikan bust prosedural di layar Boss; `golem-icon.png` untuk kartu/ikon. Tidak ada
dependensi runtime (PNG statis). Catatan untuk integrator: tampilkan di atas background
gelap, dan jangan upscale di atas ~1000 px (resolusi asli 962×995).
