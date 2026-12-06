# RELIC RENDER LOG — Tahap 3.3 (re-render 12 sprite kartu Relic, rig PBR baru)

Tanggal: 2026-12-06 ~01:00–01:40 WIB. Render engineer: subagent Render Relic (Tahap 3.3).
Status: **SELESAI — 12/12 sprite di-render ulang dengan rig baru, semua diganti (0 dipertahankan dari 3.2).**
User order 6 Des ~00:35 WIB: "itu relic belom di jadiin model 3d juga. jadi gambar nya masih minus.
render shader dll." — sprite 3.2 sudah dari model 3D asli tapi terbaca datar di kartu.

Output: `concept/models/render-3.3/relic-<id>.png` (12 file, total ~257 KiB).
Tidak ada file game yang diubah (integrasi tetap tugas integrator; JANGAN tulis ke `game/assets/` dari sini).
Catatan: folder `render-3.3/` sudah berisi 3 file golem (`golem-hero/icon/strip.png`) sebelum
pekerjaan ini — bukan bagian 3.3, tidak disentuh.

## 1. Pipeline 3.3 (basis 3.2, scratch baru)

- Scratch: `/tmp/relic-render-33/` (copy basis dari `/tmp/relic-render/`, tidak ditimpa).
  Script: `index.html` + `render.mjs` + `post.py` di scratch dir itu; render mentah 768×768
  di `/tmp/relic-render-33/raw/`, hasil post-process di `/tmp/relic-render-33/out/`.
- Headless Chrome Playwright `chromium-1255` + CDP via Node 24, three.js **0.160.0 lokal**,
  flag `--use-angle=swiftshader --enable-unsafe-swiftshader`, HTTP server lokal port **8942**
  (spesialis golem pakai 8941), Chrome profile terpisah di scratch dir. Page errors: **0**.
- Render **768×768** lalu downscale (lebih tajam dari 512 langsung, terutama sprite tipis).
- Kamera: FOV **38°** (3.2: 40°), posisi `dist*(0.28, 0.16, 0.95)`,
  `dist = (maxDim/2)/tan(19°) × 1,08 × df` (3.2: faktor 1,22 — framing **lebih besar**).
- Post-process (PIL, `post.py`): trim margin transparan → scale supaya max-dim **496 px** →
  tempel di kanvas transparan 512×512 (tengah) → kuantisasi palet 256 warna (FASTOCTREE +
  dither, tRNS dipertahankan, dicek per file: piksel fully-transparent dalam jumlah besar).

## 2. Lighting rig 3.3 (yang membedakan dari 3.2)

| Elemen | 3.2 | 3.3 |
|---|---|---|
| Environment map | tidak ada | **Procedural studio env** (canvas equirect 1024×512 → PMREM): softbox hangat besar kiri-atas, strip dingin kanan, glow oranye lantai, spot terang; **+ 2 softbox "behind-camera"** (u=0,75 & 0,25, horizon) — tanpa ini cermin yang menghadap kamera memantulkan env gelap = hitam |
| Key light | directional hangat 0xffe8cc 2,6 di (2.5, 3.5, 4) | directional hangat 0xffe2b0 **3,0** di **(2.5, 5, 3.5)** (lebih dari atas → bayangan jatuh tepat di bawah objek) + **castShadow** |
| Rim | 2 point oranye belakang | directional oranye **0xff7a2a 2,4** belakang-kiri + directional dingin **0x88aaff 1,4** belakang-kanan |
| Fill | directional dingin 0,6 | directional dingin 0x9db4d6 **0,8** |
| Ambient | AmbientLight 0x606068 1,0 | HemisphereLight 0xffe8cc/0x2a1a10 0,55 + AmbientLight 0x40301e 0,5 |
| Tone mapping | ACES, exposure 1,25 | ACES, exposure **1,45** |
| Bayangan | tidak ada | **VSMShadowMap** (radius 10, blurSamples 16) + ground plane `ShadowMaterial` opacity **0,25** tepat di bawah model → bayangan kontak lembut; PCFSoft sempat dicoba — bayangan mahkota terbaca noda keras, VSM memperbaikinya |
| Material | apa adanya | `envMapIntensity` 1,0 (emas 1,25, cermin 1,6); **clamp roughness ≤0,45 untuk material metalness >0,5** — logam yang di-author rough=1 (mahkota, segel, gembok) tadinya matte-gelap, kini memantulkan softbox |

## 3. Perlakuan khusus per relic (vs 3.2)

| Relic | 3.3 | Alasan / bukti |
|---|---|---|
| phoenix-quill | `rotY 90°` + `rotZ 0,62` + `df 0,58` + **`rotation.order 'ZYX'`** | Temuan kunci: Euler order XYZ = `Ry·Rz`, jadi rotZ 3.2 "bocor" ke bidang kedalaman (tilt tak terlihat dari depan). Order ZYX menerapkan Rz SETELAH Ry → bulu kini **diagonal di bidang layar**, inkwell kanan-bawah; sprite mengisi frame diagonal |
| twin-echo | `rotY 0,35`, `rotZ 0,3`, `df 0,95`, mirror-override | 3.2 pakai `rotY 1,57` — ternyata itu memutar muka cermin jadi **edge-on** (sprite 3.2 yang 94 px lebar itu memang cermin dari samping!). Muka cermin aslinya menghadap +Z; rotY kecil saja sudah cukup. Override: material terang → metalness 1,0 / roughness 0,06 + env behind-camera → muka cermin kini **memantulkan gradien terang** (terbaca cermin, bukan sendok) |
| theme-tome | `rotY 0,3`, `rotX +0,9` | Bukti GLB: huruf M emas (Material.006 #e7bf4d, accessor 17) adalah inlay tipis di muka **+Y (sampul atas)** — `rotX −0,9` di 3.2 justru memiringkan sampul MENJAUH dari kamera. rotX + mencondongkan sampul ke kamera; sweep 7 varian membuktikan M kini terlihat jelas |
| first-word-seal | `rotX 0,5`, `rotY 0,3`, `df 0,95` | Tilt memperlihatkan **alas merah** di depan-bawah + gagang kayu; terbaca stempel, bukan pion |
| steady-hand | `rotY 2,6` (was −0,4), key hangat 3,4 | Sisi punggung tangan = urat merah/biru (medis). `rotY 2,6` menunjukkan **telapak tangan** — kulit bersih, hangat, heroik |
| golden-anvil | tint emas (sama) + `rotY 1,3` | Model panjang di Z; dari depan terbaca balok emas. rotY 1,3 (sweep 0,5/0,9/1,3) → **tanduk + pinggang + alas bertingkat** terbaca sebagai landasan |
| burning-brand | api 5 lapis + glow halo + `df 1,18` | 3.2: api 3 lapis, kepala obor nyaris menyentuh tepi → lidah api terpotong. df 1,18 memberi headroom; api kini utuh + halo radial volumetrik; tongues staggered ±0,06 |
| rare-lens | `rotY 0,6`, `rotZ −0,15`, `df 0,95` | Sama dengan 3.2 tapi framing 1,08 → kaki tripod kini di dalam frame (margin pad 8 px post-process) |
| crystal-focus | `rotY 0,5` | Sama; rig baru memberi highlight faset lebih hidup |
| ember-ink, vowel-crown, lockbreaker | tanpa rotasi | Sama; rig baru: kilau botol/mahkota/gembok + bayangan kontak |
| golden-anvil tint | (tetap) `color 0xc9a227`, metalness 0,85, roughness 0,32, emissive 0x332200 0,4 | Model asli abu-abu; brief minta tint emas |

## 4. Hasil (semua di-render ulang — 0 dipertahankan dari 3.2)

Keempat yang "BAGUS" di 3.2 (vowel-crown, ember-ink, crystal-focus, lockbreaker) tetap
di-render ulang karena rig baru terbukti memperbaikinya semua: framing lebih besar,
highlight specular dari env, bayangan kontak. Tidak ada yang dipertahankan apa adanya.

| File | Ukuran | Dimensi | Opaque | SHA-256 (16 hex awal) | vs 3.2 |
|---|---|---|---|---|---|
| `relic-ember-ink.png` | 28.928 B (28,2 KiB) | 512×512, palet + transparan | 48,5% | `fb11a89a9cb31f8b…` | lebih besar + kilau botol |
| `relic-vowel-crown.png` | 55.379 B (54,1 KiB) | 512×512, palet + transparan | 46,1% | `3d62dc1add65573f…` | emas kini berkilau, permata pop |
| `relic-phoenix-quill.png` | 10.474 B (10,2 KiB) | 512×512, palet + transparan | 15,6% | `5c3e0e351cfc426e…` | diagonal, isi frame (3.2: 145 px lebar) |
| `relic-theme-tome.png` | 10.881 B (10,6 KiB) | 512×512, palet + transparan | 48,2% | `0cef57bf0106dc6d…` | **huruf M emas kini terlihat** |
| `relic-rare-lens.png` | 12.790 B (12,5 KiB) | 512×512, palet + transparan | 9,3% | `b4dad0675212235e…` | tripod di dalam frame |
| `relic-golden-anvil.png` | 8.904 B (8,7 KiB) | 512×512, palet + transparan | 29,7% | `413fa9f5f2b1476c…` | terbaca landasan (tanduk kiri) |
| `relic-crystal-focus.png` | 18.826 B (18,4 KiB) | 512×512, palet + transparan | 40,5% | `eaa4bcb124e4e223…` | faset lebih hidup |
| `relic-first-word-seal.png` | 21.434 B (20,9 KiB) | 512×512, palet + transparan | 48,6% | `f70afcc2c57536a2…` | alas merah menandai stempel |
| `relic-burning-brand.png` | 13.406 B (13,1 KiB) | 512×512, palet + transparan | 22,7% | `dc4b0db5e7adda22…` | api utuh + halo |
| `relic-lockbreaker.png` | 45.359 B (44,3 KiB) | 512×512, palet + transparan | 35,3% | `9ebc79afb8a42d21…` | kilau kuningan + kunci |
| `relic-steady-hand.png` | 26.053 B (25,4 KiB) | 512×512, palet + transparan | 24,3% | `c746e3070727f02c…` | telapak bersih, hangat |
| `relic-twin-echo.png` | 10.986 B (10,7 KiB) | 512×512, palet + transparan | 19,2% | `5794ff0eeb3afe4a…` | muka cermin memantul, diagonal |

Total 12 sprite: **~257 KiB**. Semua **<150 KiB** (terbesar vowel-crown 54,1 KiB),
semua max-dim 512 px, semua transparan (piksel fully-transparent 134–236 ribu per file).
Sheet QC akhir: `/tmp/relic-render-33/sheet-final12.png` (komposit di background kartu coklat).

## 5. Gap jujur vs konsep 02 (`concept/02-relic-sanctuary.png`)

- **phoenix-quill: MEMBAIK BESAR, masih paling tipis.** Diagonal + inkwell mengisi frame;
  tapi objeknya memang bulu tipis (opaque 15,6%, terendah kedua setelah rare-lens) — di kartu
  320 px, lebar efektif bulu ~50–70 px. Jauh lebih baik dari 45 px di 3.2, tapi tetap relic
  paling ramping. Tidak bisa diperbesar lagi tanpa memotong ujung bulu/inkwell.
- **twin-echo: MEMBAIK.** Muka cermin kini gradien terang (pantulan env), diagonal, terbaca
  cermin tangan. Tapi pantulannya gradien abstrak, bukan pantulan ruangan nyata — masih
  polos dibanding kartu konsep (yang cerminnya memantulkan cahaya jendela). Bingkai putih
  model aslinya memang tanpa ornamen; tidak ditambah ornamen (di luar scope render).
- **theme-tome: TERATASI.** Huruf M emas terlihat jelas di sampul coklat + bookmark merah.
  Catatan jujur: bentuk M-nya bergaya (seperti petir/M rune), bukan huruf M serif klasik —
  itu bentuk model aslinya, bukan pilihan render.
- **first-word-seal: TERATASI.** Alas merah + gagang kayu + blok tan terbaca stempel.
- **steady-hand: TERATASI SEBAGIAN.** Telapak bersih & hangat, tidak lagi medis. Tapi model
  aslinya tangan anatomis di atas alas bundar gelap — alasnya masih terbaca seperti "stand
  pajangan museum". Tidak bisa dihilangkan tanpa mengedit model.
- **burning-brand: MEMBAIK.** Api 5 lapis + halo menyatu dengan obor; tapi tetap api 2D
  prosedural di atas kepala obor, bukan api 3D — dari depan menyatu, dari sudut lain tidak ada.
  (Batasan yang sama seperti 3.2; model torch aslinya memang tanpa api.)
- **golden-anvil: TERATASI (bentuk), catatan tint tetap.** Kini terbaca landasan; tint tetap
  emas penuh (bukan besi beraksen emas) — sesuai nama relic.
- **rare-lens: TERATASI.** Tripod di dalam frame; teleskop terbaca jelas.
- **Umum — bayangan kontak:** bayangan VSM lembut di bawah tiap objek memberi kesan
  "duduk di kartu", tapi ini bayangan di bidang datar, bukan bayangan di lingkungan kartu
  (kartu game punya background lingkaran gelap sendiri; bayangan sprite mungkin double
  dengan shading kartu — integrator yang menilai di konteks kartu).
- **Umum — bukan render path-traced:** SwiftShader + env prosedural memberi specular/
  rim yang meyakinkan untuk sprite kartu 320 px, tapi pantulan bukan ray-traced dan
  material tetap PBR standar three.js — di-zoom besar akan terlihat batasnya.
