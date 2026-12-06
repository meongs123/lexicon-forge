# RELIC RENDER LOG — Tahap 3.2 (pre-render 12 sprite kartu Relic)

Tanggal: 2026-12-06 ~00:30 WIB. Render engineer: subagent Integrator (tim polish visual).
Status: **SELESAI — 12/12 sprite siap dipakai integrator.** Tidak ada file game yang diubah
pada langkah ini (integrasi terpisah, lihat `game/src/7-spriteLoader.js`).

## 1. Sumber model

12 GLB CC0 di `concept/models/<relic-id>.glb` (total 9,42 MiB), sesuai
`concept/models/MODELS.md` — Mint (mint.gg) + Poly Pizza, semua CC0 1.0
terverifikasi di halaman model; **Quaternius NOL dipakai**. Tiga file >2 MB
(vowel-crown 2,38 MB, lockbreaker 2,42 MB, steady-hand 2,02 MB) tetap dipakai
karena tidak ada alternatif CC0 sebanding yang lebih kecil (dicatat di MODELS.md).

## 2. Cara render (offline, VM — pola sama seperti GOLEM-RENDER.md)

- Headless Chrome Playwright `chromium-1255` + CDP via Node 24
  (pola driver mengikuti `/tmp/golem-render/render.mjs`).
- three.js **0.160.0 lokal** dari
  `~/workspace/practice/racing-3d-foundation/qc/harness-11/node_modules/three`
  (`three.module.js` + `addons/loaders/GLTFLoader.js` +
  `addons/utils/BufferGeometryUtils.js`), dimuat lewat import map dari HTTP
  server lokal (Node `http`, `127.0.0.1:8932`).
- Flag WebGL: `--use-angle=swiftshader --enable-unsafe-swiftshader`
  (flag `--disable-gpu` gagal membuat WebGL context, sama seperti tim Golem).
- Kamera: depan + sedikit 3/4 (posisi `dist*(0.28, 0.16, 0.95)`), FOV 40°,
  model di-center ke origin, jarak dari bbox (`dist = (maxDim/2)/tan(20°) × 1,22`).
- Lampu: key directional hangat `0xffe8cc` 2,6 (depan-atas-kanan), rim point
  oranye `0xff8830` 18 + `0xff6600` 8 (belakang), ambient `0x606068` 1,0,
  fill dingin `0x8899bb` 0,6. Tone mapping ACES Filmic, exposure 1,25.
- Background: **transparan** (`alpha:true`, clear alpha 0), output
  `canvas.toDataURL('image/png')`, ukuran render 512×512.
- Script render (scratch, tidak masuk repo game): `/tmp/relic-render/index.html`
  + `/tmp/relic-render/render.mjs`. Page errors selama render: **0**.
- Post-process (PIL): trim margin transparan (+16 px pad) → kuantisasi palet
  256 warna (FASTOCTREE + dither, tRNS transparan dipertahankan, dicek:
  tiap file punya piksel fully-transparent dalam jumlah besar).

## 3. Perlakuan khusus per relic

| Relic | Perlakuan | Alasan |
|---|---|---|
| golden-anvil | **Tint emas saat render**: material `Iron - Cast` abu-abu (`baseColorFactor` 0,09) di-override → `color 0xc9a227`, `metalness 0,85`, `roughness 0,32`, emissive `0x332200` 0,4 | Model asli abu-abu; brief minta tint emas |
| burning-brand | **Api prosedural di render**: 3 lapis lidah api bezier (`#ff6a00`/`#ffb300`/`#ffe082`, glow oranye) digambar di atas kepala obor pada posisi proyeksi titik atas model | Model asli torch tanpa api |
| phoenix-quill | `rotY 90°` + `rotZ 0,35` + zoom `df 0,7` | Model panjang di sumbu Z (kedalaman); tanpa rotasi terlihat dari ujung |
| theme-tome | `rotY 1,57` + `rotX -0,9` (dipilih dari 3 varian) | Varian default: buku terlihat dari sisi blok halaman saja; varian ini menunjukkan sampul coklat + blok halaman atas + bookmark merah |
| twin-echo | `rotY 1,57` (dipilih dari 3 varian) | Model cermin tidur datar di bidang XZ; tanpa rotasi hanya terlihat garis tipis dari depan |
| rare-lens | `rotY 0,6`, `rotZ -0,15`, zoom `df 0,85` | Teleskop tripod, zoom supaya mengisi frame |
| crystal-focus | `rotY 0,5` | Sudut 3/4 supaya klaster kristal terbaca |
| steady-hand | `rotY -0,4` | Sudut 3/4, telapak menghadap kamera |
| ember-ink, vowel-crown, first-word-seal, lockbreaker | tanpa rotasi | Bbox sudah kubik, tampilan depan langsung terbaca |

## 4. Hasil

| File | Ukuran | Dimensi | SHA-256 (16 hex awal) |
|---|---|---|---|
| `game/assets/relic-ember-ink.png` | 17.852 B (17,4 KiB) | 363×475, palet + transparan | `cf35d6d57456e587…` |
| `game/assets/relic-vowel-crown.png` | 34.284 B (33,5 KiB) | 479×358, palet + transparan | `a7415538f6cd9c4e…` |
| `game/assets/relic-phoenix-quill.png` | 3.650 B (3,6 KiB) | 145×479, palet + transparan | `acb46a9aeb7bfdb9…` |
| `game/assets/relic-theme-tome.png` | 4.895 B (4,8 KiB) | 393×381, palet + transparan | `a6737e52a567a970…` |
| `game/assets/relic-rare-lens.png` | 10.347 B (10,1 KiB) | 294×512, palet + transparan | `5ed2f391087a119c…` |
| `game/assets/relic-golden-anvil.png` | 4.215 B (4,1 KiB) | 333×367, palet + transparan | `463d6ce3162b77f4…` |
| `game/assets/relic-crystal-focus.png` | 9.491 B (9,3 KiB) | 342×369, palet + transparan | `5368a7b3e2a6bbce…` |
| `game/assets/relic-first-word-seal.png` | 15.939 B (15,6 KiB) | 464×506, palet + transparan | `396204c549969646…` |
| `game/assets/relic-burning-brand.png` | 5.169 B (5,0 KiB) | 210×492, palet + transparan | `24937418dc0084dc…` |
| `game/assets/relic-lockbreaker.png` | 24.713 B (24,1 KiB) | 279×479, palet + transparan | `1709578ec0964b7a…` |
| `game/assets/relic-steady-hand.png` | 24.620 B (24,0 KiB) | 237×496, palet + transparan | `918a986fe4c47998…` |
| `game/assets/relic-twin-echo.png` | 2.718 B (2,7 KiB) | 94×451, palet + transparan | `3f0d19f4dff8d260…` |

Total 12 sprite: **~158 KiB**. Semua **<150 KiB** (terbesar vowel-crown 33,5 KiB),
semua max-dim ≤512 px, semua transparan. Render mentah 512×512 tersimpan di
`/tmp/relic-render/raw/` (scratch, bukan repo).

## 5. Gap jujur vs konsep 02 (`concept/02-relic-sanctuary.png`)

- **phoenix-quill: KECIL.** Quill biru + inkwell terbaca, tapi objeknya tipis
  (lebar sprite hanya 145 px, 6,3% piksel opaque di render mentah) — di kartu
  320 px lebarnya tampil ~45 px. Sudah di-zoom 0,7×; zoom lebih jauh akan
  memotong ujung bulu/inkwell. Masih jauh lebih baik dari glyph prosedural
  lama, tapi ini relic paling kecil di sanctuary.
- **twin-echo: POLOS.** Cermin tangan vertikal terbaca (oval putih + gagang),
  tapi permukaan cermin putih kosong tanpa pantulan/detail bingkai — model
  aslinya memang cermin putih polos. Di kartu kecil terlihat seperti
  sendok/lolipop putih bila tidak dibaca namanya.
- **theme-tome: huruf "M" emas TIDAK terlihat.** Sampul coklat + halaman +
  bookmark merah terbaca sebagai buku tua, tapi huruf "M" emas dari deskripsi
  model tidak menghadap kamera pada sudut yang dipilih (varian lain malah
  hanya menunjukkan blok halaman).
- **first-word-seal: seperti pion.** Stempel kayu terbaca (gagang bulat +
  alas merah), tapi gagang oranye-bulatnya mirip bidak/pion; alas merahnya
  yang menandakan "stempel".
- **steady-hand: menyeramkan.** Tangan anatomis dengan urat merah/biru
  terbaca jelas sebagai tangan — tapi nuansanya medis/anatomis, bukan
  "tangan mantap" heroik. Cocok dengan nama, tidak cocok dengan tone
  fantasi hangat kartu lain.
- **rare-lens: kaki tripod menyentuh tepi frame.** Teleskop terbaca jelas,
  tapi kaki tripod mencapai tepi atas/bawah render (bbox 0–512); di kartu
  ada pad 16 px dari post-process, jadi tidak terpotong di game.
- **burning-brand: api prosedural, bukan model.** Api digambar 2D di atas
  kepala obor (posisi proyeksi titik atas model) — dari depan terlihat
  menyatu, tapi bukan api 3D; dari sudut lain tidak ada.
- **golden-anvil: tint penuh, bukan emas asli.** Seluruh permukaan jadi emas
  (termasuk alas), bukan aksen emas di besi — efeknya "anvil emas", sesuai
  nama relic, tapi bukan besi beraksen emas.
- **vowel-crown / ember-ink / crystal-focus / lockbreaker: BAGUS.** Mahkota
  emas berpermata, botol potion ungu + segel lilin merah, kristal biru,
  gembok baja — semuanya langsung terbaca tanpa membaca nama.
