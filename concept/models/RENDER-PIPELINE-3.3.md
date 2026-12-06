# RENDER PIPELINE 3.3 — LEXICON FORGE (Golem + 12 Relic)

Tanggal: 2026-12-06 ~00:40–01:40 WIB. Render: subagent RENDER GOLEM + subagent
RENDER RELIC (Tahap 3.3). Integrasi: subagent INTEGRATOR 3.3.
Status: **SELESAI — sprite ter-embed di `game/assets/`, terverifikasi di layar
nyata 1280×720 (loader 13/13, scrollHeight boss 720, kepala golem utuh).**

Dokumen ini menggabungkan `RENDER-3.3-GOLEM.md` + `RENDER-3.3-RELIC.md` menjadi
satu pipeline yang bisa diulang dan dinilai. User order 6 Des ~00:35 WIB:
"golem lebih 3d ... render shader dll" + "itu relic belom di jadiin model 3d
juga. jadi gambar nya masih minus. render shader dll."

Output akhir (15 file, `concept/models/render-3.3/` → disalin 1:1 ke `game/assets/`,
sha256 terverifikasi sama):

| File | Ukuran | Dimensi |
|---|---|---|
| `golem-hero.png` | 41.732 B (40,8 KiB) | 1280 × 420 |
| `golem-strip.png` | 17.985 B (17,6 KiB) | 1280 × 210 |
| `golem-icon.png` | 15.088 B (14,7 KiB) | 256 × 256 |
| 12 × `relic-<id>.png` | total ~257 KiB, terbesar `relic-vowel-crown.png` 54,1 KiB | 512 × 512 |

Semua < 150 KiB. Semua PNG palet + transparan. Total 15 file ~332 KiB.

---

## 1. Sumber model (tidak ada model baru yang di-download)

- **Golem:** Stone Golem, Mint (mint.gg), CC0 1.0 — `concept/models/golem-stone.glb`
  (2.456.944 byte, sha256 `68507fc6…fd48`). 1 mesh, 1 material, 19.696 segitiga,
  3 tekstur embed (diffuse / ORM / normal, JPEG 2048²), bbox 1,90 × 1,81 × 0,84 m,
  statis, `emissiveFactor [0,0,0]`. Model asli = golem batu abu-abu + lumut hijau +
  **rune CYAN** — BUKAN golem magma. Semua efek magma 3.3 prosedural dari model ini.
- **Relic:** 12 GLB di `/tmp/relic-render-33/` (sumber sama seperti 3.2 — model 3D
  asli; yang diperbaiki 3.3 adalah rig + framing + material, bukan modelnya).
  `golden-anvil` model aslinya abu-abu → tint emas (brief).

## 2. Renderer (offline, VM — sama untuk golem & relic)

- Scratch terpisah, basis 3.2 di-copy (tidak ditimpa): golem `/tmp/golem-render-33/`,
  relic `/tmp/relic-render-33/`. File: `index.html` + `render.mjs` (+ `post.py` relic).
- Headless Chrome Playwright `chromium-1255` + CDP via Node 24, flag
  `--use-angle=swiftshader --enable-unsafe-swiftshader` (software GL, pola 3.2).
- HTTP server lokal (golem port 8941, relic 8942 — tidak bentrok), Chrome profile
  terpisah di scratch dir. Page errors: **0** di kedua render.
- **three.js 0.160.0 lokal**, output `canvas.toDataURL('image/png')`,
  background transparan (`alpha:true`, clear alpha 0).
- Golem: render langsung di ukuran final (1280×420 / 1280×210 / 512→256 ikon).
  Relic: render **768×768** lalu downscale ke 512 (lebih tajam, terutama sprite tipis).
- Deterministik: lava cracks pakai seeded random walk (mulberry32, seed 7).

## 3. Lighting rig

### 3.1 Golem — dari flat menjadi volumetrik

| Lampu | 3.2 | 3.3 |
|---|---|---|
| Key directional hangat `0xffd9a0` | 2,0 | **1,8 + castShadow** (3, 4,5, 5); shadow map 1024, PCFSoft, bias −0,002, frustum ±1,6 — self-shadowing aktif |
| Rim point merah `0xff3300` | 25 | 25, belakang-kiri (−3, 2,2, −2,8), decay 1,8 |
| Rim point oranye `0xff5500` | 12 | **18**, belakang-kanan (3, 1,2, −2,8) |
| Lava uplight point `0xff5500` | — | **8**, (0, −1,6, 2,2) — cahaya lava dari bawah-depan, kunci kesan volumetrik |
| Fill directional dingin `0x7f93c0` | 0,4 | 0,5, depan-kiri (−4, 0,8, 4) |
| Hemisphere `0x8a2a12 / 0x0a0505` | — | 0,35 (langit lava hangat / tanah gelap) |
| Ambient | `0x35353c` 0,8 | `0x241a16` 0,4 — ambient 3.2 ikut meratakan |
| Environment (PMREM) | — | **baru** — equirect gradient gua lava prosedural (langit gelap → horizon ember → 2 blob lava panas) via `PMREMGenerator.fromEquirectangular`, `envMapIntensity 0,3` |

### 3.2 Relic — studio env + bayangan kontak

| Elemen | 3.2 | 3.3 |
|---|---|---|
| Environment map | tidak ada | **Procedural studio env** (canvas equirect 1024×512 → PMREM): softbox hangat besar kiri-atas, strip dingin kanan, glow oranye lantai, spot terang; **+ 2 softbox "behind-camera"** (u=0,75 & 0,25, horizon) — tanpa ini cermin yang menghadap kamera memantulkan env gelap = hitam |
| Key light | directional hangat 0xffe8cc 2,6 di (2.5, 3.5, 4) | directional hangat 0xffe2b0 **3,0** di **(2.5, 5, 3.5)** (lebih dari atas → bayangan jatuh tepat di bawah objek) + **castShadow** |
| Rim | 2 point oranye belakang | directional oranye **0xff7a2a 2,4** belakang-kiri + directional dingin **0x88aaff 1,4** belakang-kanan |
| Fill | directional dingin 0,6 | directional dingin 0x9db4d6 **0,8** |
| Ambient | AmbientLight 0x606068 1,0 | HemisphereLight 0xffe8cc/0x2a1a10 0,55 + AmbientLight 0x40301e 0,5 |
| Bayangan | tidak ada | **VSMShadowMap** (radius 10, blurSamples 16) + ground plane `ShadowMaterial` opacity **0,25** tepat di bawah model → bayangan kontak lembut (PCFSoft sempat dicoba — bayangan mahkota terbaca noda keras, VSM memperbaikinya) |

## 4. Material / shader

### 4.1 Golem — magma prosedural (bukan re-tint rune)

3.2 hanya me-re-tint rune cyan asli jadi oranye — bukan urat lava. 3.3 membangun
**tiga layer emissive dalam satu `emissiveMap` (canvas 1024²)**:

1. **Jaringan retakan lava prosedural** (baru, di ruang UV tekstur diffuse):
   40 retakan utama + cabang, seeded random walk (mulberry32, seed 7). Tiap retakan
   4 lapis: halo merah lebar (`#ff2a00`, α 0,15, ×3,0) → oranye (`#ff6a00`, α 0,5,
   ×2,0) → inti panas (`#ff9a1e`, α 0,9, ×1,1) → core kuning-putih (`#ffd97a`,
   α 1,0, ×0,5). Lebar awal 1,4–3,0 px (tekstur 1024), menipis sepanjang retakan.
   Total 1.773 segmen.
2. **Rune + mata asli** (mask 3.2, diperketat): `mask = clamp((min(G,B) − R − 0,12) × 8)`
   — 0,60% piksel (3.2: 0,67% dengan offset 0,08 / ×6) — di-tint `#ff7a1a`, gabung
   mode `lighter`.
3. **Ember specks**: 220 titik bara kecil (radial gradient oranye, r 0,6–2,2 px).
4. **Fissure gelap di diffuse**: retakan yang sama digambar gelap
   (`rgba(8,2,1,0,88)`, lebar ×2,0) di atas diffuse — retakan terbaca sebagai celah
   terukir di batu, bukan sekadar garis cahaya.

Material: `emissive = 0xffffff` (kanvas emissive sudah membawa warna lava),
`emissiveIntensity 2,6`; `color.setScalar(0,32)` (obsidian); `metalness 0,15`,
`roughness 0,75` (3.2: 0,85 — sedikit lebih banyak sheen agar volume terbaca);
`envMapIntensity 0,3`.

**Bug yang ditemukan & diperbaiki saat render:** mask 3.2 menyimpan alpha 255 di
semua piksel, sehingga `destination-in` saat tinting menghasilkan kanvas oranye
SOLID — seluruh badan ikut emissive → render pertama overexposed kuning pucat
total. Perbaikan: mask kini menyimpan alpha = nilai mask (latar transparan),
RGB putih. Bukti kalibrasi: rig pertama (key 2,6 / rim 60+45 / lava 22 / exposure
1,25) overexposed, tapi pemotongan lampu ~60% hampir tidak mengubah gambar —
penyebabnya bukan lampu melainkan bug mask ini.

### 4.2 Relic — material PBR dikoreksi

- `envMapIntensity` 1,0 (emas 1,25, cermin 1,6).
- **Clamp roughness ≤0,45 untuk material metalness >0,5** — logam yang di-author
  rough=1 (mahkota, segel, gembok) tadinya matte-gelap, kini memantulkan softbox.
- `twin-echo` override: material terang → metalness 1,0 / roughness 0,06 + env
  behind-camera → muka cermin kini memantulkan gradien terang.
- `golden-anvil` tint emas dipertahankan: `color 0xc9a227`, metalness 0,85,
  roughness 0,32, emissive 0x332200 0,4.
- `burning-brand`: api 5 lapis + glow halo (3.2: api 3 lapis), tongues staggered
  ±0,06; `df 1,18` memberi headroom supaya lidah api tidak terpotong tepi.

## 5. Tone mapping

| | 3.2 | 3.3 |
|---|---|---|
| Golem | ACES Filmic, exposure 1,15 | **ACES Filmic, exposure 1,1** |
| Relic | ACES, exposure 1,25 | **ACES, exposure 1,45** |

## 6. Kamera / framing

### 6.1 Golem — dari portrait full-body menjadi LANDSCAPE bust

Masalah 3.2: sprite 962×995 portrait → di strip boss 1280×210 tampil ±200 px
("golem kecil di gua besar"); percobaan 240 px membuat scrollHeight 744 > 720.
Solusi 3.3 — komposisi lebar, kamera mendekat ke bust (kepala + bahu + dada):

- Kamera: FOV 40°, yaw model **−8°** (sedikit miring → kedalaman 3D), sudut kamera
  sedikit dari bawah (`camDy −0,06` — efek menjulang/mengancam).
- **Koreksi framing front-plane** (bug framing yang ditemukan saat render):
  kepala/dada berada ~0,42 m LEBIH DEKAT ke kamera daripada bidang tengah model,
  jadi framing pada bidang tengah memotong kepala (varian a3: mata terpotong).
  Jarak kini `dist = (frameH/2)/tan(FOV/2) × 1,02 + s.z/2` — framing dijamin pada
  permukaan depan badan.
- Varian final:
  - `golem-hero.png`: 1280×420, `frameH 1,10 / frameY 0,38` — kepala sampai
    pinggang; alpha-bbox penuh 586 px lebar (x 361–946), tinggi golem 391 px.
  - `golem-strip.png`: 1280×210 native, `frameH 0,58 / frameY 0,59` — kepala +
    bahu + dada; alpha-bbox 419 px lebar (x 446–864), tinggi 203 px, kepala utuh
    margin 7 px.
  - `golem-icon.png`: 512×512 render, `frameH 0,80 / frameY 0,52`, FOV 38°,
    downscale ke 256×256 — bust close-up, golem memenuhi lebar penuh.

**Koreksi integrator (pengukuran piksel, bukan klaim render):** angka "586 px"
di log render adalah lebar alpha SELURUH hero (termasuk badan bawah y 210–420
yang ter-crop di strip). Band atas yang benar-benar tampil (y 0–210, cover+top)
alpha-bbox-nya x 416–883 = **467 px @1280** (414 px pada strip nyata 1134 px).
Tetap 2,3× vs 3.2 (~203 px), kepala utuh dengan margin 29 px dari tepi atas.

### 6.2 Relic — framing lebih besar + rotasi yang dibuktikan

- Kamera: FOV **38°** (3.2: 40°), posisi `dist*(0.28, 0.16, 0.95)`,
  `dist = (maxDim/2)/tan(19°) × 1,08 × df` (3.2: faktor 1,22 — framing lebih besar).
- Perlakuan khusus per relic (semua dibuktikan lewat sweep varian):
  - `phoenix-quill`: `rotY 90°` + `rotZ 0,62` + `df 0,58` + **`rotation.order 'ZYX'`**.
    Temuan kunci: Euler order XYZ = `Ry·Rz`, jadi rotZ 3.2 "bocor" ke bidang
    kedalaman (tilt tak terlihat dari depan). Order ZYX menerapkan Rz SETELAH Ry
    → bulu kini **diagonal di bidang layar**, inkwell kanan-bawah.
  - `twin-echo`: `rotY 0,35`, `rotZ 0,3`, `df 0,95`. 3.2 pakai `rotY 1,57` —
    ternyata itu memutar muka cermin jadi **edge-on** (sprite 3.2 yang 94 px lebar
    itu memang cermin dari samping!). Muka cermin aslinya menghadap +Z; rotY kecil
    saja sudah cukup.
  - `theme-tome`: `rotY 0,3`, `rotX +0,9`. Bukti GLB: huruf M emas (Material.006
    #e7bf4d, accessor 17) adalah inlay tipis di muka **+Y (sampul atas)** —
    `rotX −0,9` di 3.2 justru memiringkan sampul MENJAUH dari kamera. rotX +
    mencondongkan sampul ke kamera; sweep 7 varian membuktikan M kini terlihat jelas.
  - `first-word-seal`: `rotX 0,5`, `rotY 0,3`, `df 0,95` — alas merah di
    depan-bawah + gagang kayu; terbaca stempel, bukan pion.
  - `steady-hand`: `rotY 2,6` (was −0,4), key hangat 3,4 — sisi punggung tangan =
    urat merah/biru (medis); rotY 2,6 menunjukkan **telapak tangan**.
  - `golden-anvil`: `rotY 1,3` (sweep 0,5/0,9/1,3) — model panjang di Z; tanduk +
    pinggang + alas bertingkat terbaca sebagai landasan.
  - `rare-lens`: `rotY 0,6`, `rotZ −0,15`, `df 0,95` — kaki tripod kini di dalam
    frame (margin pad 8 px post-process).
  - `crystal-focus`: `rotY 0,5`. `ember-ink`, `vowel-crown`, `lockbreaker`:
    tanpa rotasi (rig baru saja yang memperbaiki).

## 7. Post-process

- **Golem** (PIL 10.2.0): kuantisasi palet 256 warna (FASTOCTREE, tRNS
  dipertahankan), tanpa downscale kecuali ikon (512→256). Tidak ada trim — dimensi
  canvas dipertahankan persis agar framing landscape tidak bergeser.
- **Relic** (PIL, `post.py`): trim margin transparan → scale supaya max-dim
  **496 px** → tempel di kanvas transparan 512×512 (tengah) → kuantisasi palet 256
  warna (FASTOCTREE + dither, tRNS dipertahankan; dicek per file: piksel
  fully-transparent 134–236 ribu per file).
- Palet 256 tidak merusak retakan tipis golem maupun detail relic (dicek visual
  setelah kuantisasi).

## 8. Perbandingan vs 3.2 (dicek side-by-side)

### Golem (komposit strip 1280×210)

| | 3.2 | 3.3 |
|---|---|---|
| Lebar tampil di strip | ~203 px | **~467 px** (hero cover+top @1280; 414 px @strip nyata 1134) / 419 px (strip native) |
| Magma | rune saja, sedikit, bentuk rune | jaringan retakan lava di seluruh badan + rune + mata + ember specks + fissure gelap |
| Volume/3D | key + rim + ambient, permukaan relatif rata | key + shadow (self-shadowing) + lava uplight + hemisphere + env lava-cave + yaw −8° + sudut bawah → bahu/dada bulat, rim merah, bayangan di lipatan batu |
| Warna badan | obsidian gelap | tetap obsidian gelap (0,32); lumut hijau asli hampir tidak kelihatan |
| Kualitas file | — | palet 256 aman; total 3 file 73,1 KiB |

### Relic (sheet QC akhir `/tmp/relic-render-33/sheet-final12.png`)

Keempat yang "BAGUS" di 3.2 (vowel-crown, ember-ink, crystal-focus, lockbreaker)
tetap di-render ulang — rig baru terbukti memperbaiki semuanya. **0 dipertahankan.**

| Relic | 3.3 vs 3.2 |
|---|---|
| ember-ink | lebih besar + kilau botol (opaque 48,5%) |
| vowel-crown | emas berkilau, permata pop (54,1 KiB, terbesar) |
| phoenix-quill | diagonal, isi frame (3.2: 145 px lebar → kini lebar efektif di kartu ~50–70 px) |
| theme-tome | **huruf M emas kini terlihat** |
| rare-lens | tripod di dalam frame |
| golden-anvil | terbaca landasan (tanduk kiri) |
| crystal-focus | faset lebih hidup |
| first-word-seal | alas merah menandai stempel |
| burning-brand | api utuh + halo |
| lockbreaker | kilau kuningan + kunci |
| steady-hand | telapak bersih, hangat (bukan medis) |
| twin-echo | muka cermin memantul, diagonal (3.2: cermin dari samping, 94 px) |

## 9. Integrasi ke game (Tahap 3.3, integrator)

- Salin 15 file `concept/models/render-3.3/` → `game/assets/` (sha256 15/15 sama).
  `golem-strip.png` ikut disalin sebagai fallback drop-in (tidak dipakai aktif).
- **Golem — opsi UTAMA dipakai:** `golem-hero.png` + `background-size: cover` +
  `background-position: center top` (padanan `object-fit: cover; object-position:
  top` untuk background-image — `#boss-art` adalah div, bukan `<img>`).
  Perubahan HANYA di `game/style-polish.css` (+12 baris): rule
  `#boss-art.sprite-golem { background-size: cover, cover !important;
  background-position: center top, center !important; }`.
  `!important` diperlukan karena renderer set inline `backgroundSize =
  'contain, cover'` — JS renderer TIDAK diubah (tetap 341 baris).
  **Cover HARUS top:** band tengah (posisi default `center`) MEMOTONG kepala —
  sudah diverifikasi render 3.3 (komposit `compare-hero-center.png` vs
  `compare-hero-top.png`) dan dikonfirmasi integrator (kepala utuh, margin 29 px).
- **Label nama:** sprite 3.3 yang besar membuat `.boss-name` menimpa dada golem —
  ditambah pil gelap (`rgba(10,6,4,.55)` + text-shadow) di `style-polish.css`
  supaya tetap terbaca di atas urat lava terang.
- **Relic:** tanpa perubahan kode — loader sudah memuat 13 PNG → data-URL + cache,
  renderer menimpa art kartu dengan sprite (`has-sprite`). 12/12 kartu terverifikasi
  tampil dengan sprite baru (halaman uji offer 12 relic).
- **Bayangan kontak relic di konteks kartu — DINILAI OK, bukan gap:** bayangan VSM
  lembut di bawah tiap objek terbaca sebagai bayangan grounding alami di atas
  gradien perkamen kartu; kartu tidak punya shading dalam yang beradu dengannya.
  Tidak ada doubling yang terlihat pada 12/12 kartu (dicek di screenshot
  `relic-all12-33.png`).
- **Hasil ukur (headless Chrome, 1280×720, bot autoplay seed 20261205):**
  sprite loader **13/13 ok**; layar relic scrollHeight **720** (tanpa scrollbar);
  layar boss (chapter 5) scrollHeight **720** (tanpa scrollbar); `#boss-art`
  1134×210, `background-size: cover, cover`, `background-position: 50% 0%`;
  page errors 0. Strip `golem-strip.png` TIDAK dipakai — fallback siap bila cover
  bermasalah.
- Batasan keras dipatuhi: baker 349 baris tidak disentuh; file logika (1/2/3,
  main.js, 6-audioAndInput.js) tidak disentuh; hotkey G + scrollbar victory TIDAK
  diperbaiki di round ini; game tetap 100% offline, asset lokal.

## 10. GAP JUJUR

### Golem vs konsep 03 (`concept/03-boss-obsidian-golem.png`)

- **Retakan bukan geometri sejati.** Urat lava adalah tekstur emissive prosedural
  di ruang UV + fissure gelap di diffuse — TIDAK mengikuti anatomi/lekuk batu
  secara sadar (random walk di UV), tanpa displacement/relief 3D di celah. Dari
  jarak tampil game (strip 210 px) meyakinkan sebagai lava-vein; di-zoom dekat
  (ikon 512 px) terlihat retakan kadang melintasi sambungan batu secara acak dan
  ada yang berakhir tiba-tiba di tepi UV island. Lantai lava + percikan konsep
  TIDAK ada di sprite (transparan, sesuai brief; milik layar Boss).
- **Rune asli tetap tebal/blob.** Rune dada model aslinya balok tebal; mask yang
  diperketat menipiskan sedikit, tapi di close-up ikon rune tetap terlihat seperti
  "tambalan lava" oranye, bukan garis rune tajam. Di ukuran tampil strip tidak
  mengganggu.
- **Pose: mirip, tidak identik.** Model statis, lengan menggantung lurus; konsep
  lengannya sedikit terangkat/terbuka dan berdiri di lantai lava. Yaw −8° memberi
  sedikit dinamika, tapi pose dasar tidak berubah (tidak ada rig/animasi di GLB).
- **Densitas lava vs konsep:** konsep 03 badannya hampir 50% lava menyala. 3.3
  lebih hemat: retakan tersebar merata, badan tetap dominan obsidian gelap dengan
  lava sebagai urat. Pilihan sadar (badan terlalu terang = hilang kesan obsidian);
  kalau mau "lebih lava lagi": `crackN` 40→60 dan `emi` 2,6→3,2 (varian strip-b
  di angka itu sudah dicoba — masih terbaca).
- **Tidak ada bloom/glow halo.** Renderer polos tanpa post-process bloom (addon
  UnrealBloomPass tidak tersedia di scratch 3.2); cahaya lava hanya dari emissive
  + tone mapping. Di layar gelap tetap terbaca menyala, tapi tidak ada halo cahaya
  yang "bocor" ke sekitar badan seperti di konsep.
- **Batas geometri strip:** strip 6,1:1 tidak bisa menampilkan golem lebih lebar
  dari ~467 px (@1280) tanpa memotong kepala — lebar bahu pada irisan kepala+bahu
  hanya ~1,15 m dari total lebar badan 1,90 m. 467 px adalah batas praktis dengan
  kepala utuh (koreksi integrator atas klaim 586 px di log render — lihat §6.1).

### Relic vs konsep 02 (`concept/02-relic-sanctuary.png`)

- **phoenix-quill: MEMBAIK BESAR, masih paling tipis.** Diagonal + inkwell mengisi
  frame; tapi objeknya memang bulu tipis (opaque 15,6%) — di kartu 320 px, lebar
  efektif bulu ~50–70 px. Tidak bisa diperbesar lagi tanpa memotong ujung
  bulu/inkwell.
- **twin-echo: MEMBAIK.** Muka cermin kini gradien terang, diagonal, terbaca cermin
  tangan. Tapi pantulannya gradien abstrak, bukan pantulan ruangan nyata — masih
  polos dibanding kartu konsep (cerminnya memantulkan cahaya jendela). Bingkai
  putih model aslinya memang tanpa ornamen; tidak ditambah ornamen (di luar scope).
- **theme-tome: TERATASI.** Huruf M emas terlihat jelas di sampul coklat + bookmark
  merah. Catatan: bentuk M-nya bergaya (seperti petir/M rune), bukan huruf M serif
  klasik — itu bentuk model aslinya.
- **steady-hand: TERATASI SEBAGIAN.** Telapak bersih & hangat, tidak lagi medis.
  Tapi model aslinya tangan anatomis di atas alas bundar gelap — alasnya masih
  terbaca seperti "stand pajangan museum". Tidak bisa dihilangkan tanpa mengedit model.
- **burning-brand: MEMBAIK.** Api 5 lapis + halo menyatu dengan obor; tapi tetap
  api 2D prosedural di atas kepala obor, bukan api 3D (batasan yang sama seperti 3.2;
  model torch aslinya memang tanpa api).
- **golden-anvil: TERATASI (bentuk), catatan tint tetap.** Kini terbaca landasan;
  tint tetap emas penuh (bukan besi beraksen emas) — sesuai nama relic.
- **Umum — bukan render path-traced:** SwiftShader + env prosedural memberi
  specular/rim yang meyakinkan untuk sprite kartu 320 px, tapi pantulan bukan
  ray-traced dan material tetap PBR standar three.js — di-zoom besar akan terlihat
  batasnya.

## 11. Cara mengulang (repro)

1. Copy scratch 3.2 ke scratch baru (`/tmp/golem-render-33/`, `/tmp/relic-render-33/`)
   — jangan timpa basis.
2. three.js 0.160.0 lokal + GLTFLoader dari `addons/`; headless Chrome Playwright
   `chromium-1255`, flag `--use-angle=swiftshader --enable-unsafe-swiftshader`;
   HTTP server lokal (port 8941 golem / 8942 relic); `node render.mjs`.
3. Golem: emissiveMap 1024² (crack random walk mulberry32 seed 7 + mask rune
   diperketat + ember specks), material obsidian 0,32 / metalness 0,15 / roughness
   0,75 / emissiveIntensity 2,6; rig §3.1; ACES 1,1; framing front-plane (§6.1).
4. Relic: studio env PMREM + 2 softbox behind-camera; key 3,0 dari atas +
   castShadow; VSMShadowMap + ShadowMaterial 0,25; clamp roughness ≤0,45 bila
   metalness >0,5; ACES 1,45; render 768² → post.py (trim → max-dim 496 →
   kanvas 512² → palet 256 FASTOCTREE + dither).
5. Post-process golem: kuantisasi palet 256 FASTOCTREE, tanpa trim/downscale
   (kecuali ikon 512→256).
6. Varian gagal yang sudah diketahui (jangan ulangi): mask emissive alpha-255
   (oranye solid), framing bidang tengah (kepala terpotong), rotY 1,57 pada
   twin-echo (cermin edge-on), rotX −0,9 pada theme-tome (sampul menjauh),
   Euler order XYZ pada phoenix-quill (tilt bocor ke kedalaman), PCFSoft untuk
   bayangan mahkota (noda keras).
