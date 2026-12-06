# GOLEM RENDER LOG — Tahap 3.3 (re-render: lebih 3D, lebih besar, magma meyakinkan)

Tanggal: 2026-12-06 ~00:40–01:00 WIB. Render engineer: subagent RENDER GOLEM (Tahap 3.3).
Status: **SELESAI — sprite baru siap dipakai integrator.** Tidak ada file game yang diubah
(tidak ada penulisan ke `game/assets/`, tidak ada perubahan CSS/logika game).

User order 6 Des 2026 ~00:35 WIB: "golem lebih 3d ... render shader dll."

## 1. Sumber model

Sama seperti 3.2 — **tidak ada model baru yang di-download** (sesuai brief):

- Model: **Stone Golem**, Mint (mint.gg), CC0 1.0 Universal.
- File GLB: `concept/models/golem-stone.glb` (2.456.944 byte, sha256
  `68507fc6b5dae3926a53ed9e6613bc9704aeabdc7bc60a14a63b4a3bf061fd48`).
- Isi GLB: 1 mesh, 1 material, 19.696 segitiga, 3 tekstur embed (diffuse / ORM / normal,
  masing-masing JPEG 2048×2048), bbox 1,90 × 1,81 × 0,84 m, statis, `emissiveFactor [0,0,0]`.
- Model asli adalah golem batu abu-abu + lumut hijau + **rune CYAN** — BUKAN golem magma.
  Semua efek magma di 3.3 dibuat prosedural dari model ini (lihat §3).

## 2. Pipeline render (offline, VM)

- Scratch BARU: `/tmp/golem-render-33/` (basis 3.2 di-copy, `/tmp/golem-render/` tidak ditimpa).
  File: `index.html` + `render.mjs` + `three.module.js` + `addons/` (GLTFLoader) +
  `golem-stone.glb` + `diffuse.jpg` (ekstrak 3.2).
- Headless Chrome Playwright `chromium-1255` + CDP via Node 24, flag
  `--use-angle=swiftshader --enable-unsafe-swiftshader` (software GL, pola 3.2).
- HTTP server lokal **port 8941** (relic pakai 8942 — tidak bentrok), Chrome profile terpisah
  di scratch dir (`profile-<timestamp>`).
- three.js **0.160.0 lokal**, tone mapping **ACES Filmic, exposure 1,1**, background transparan
  (`alpha:true`, clear alpha 0), output `canvas.toDataURL('image/png')`.
- Post-process (PIL 10.2.0): kuantisasi palet 256 warna (FASTOCTREE, tRNS dipertahankan),
  tanpa downscale kecuali ikon (512→256). Tidak ada trim — dimensi canvas dipertahankan
  persis agar framing landscape tidak bergeser.

## 3. Yang berubah vs 3.2

### 3.1 Magma: dari "rune di-re-tint" menjadi URAT LAVA PROSEDURAL (di ruang UV)

Masalah 3.2: yang menyala hanya rune cyan asli yang di-re-tint oranye — bukan urat lava.
Perbaikan 3.3 — tiga layer emissive digabung dalam satu `emissiveMap` (canvas 1024²):

1. **Jaringan retakan lava prosedural** (baru): 40 retakan utama + cabang, dibangkitkan dari
   *seeded random walk* (mulberry32, seed 7 — deterministik, bisa diulang) di ruang UV
   tekstur diffuse. Setiap retakan digambar 4 lapis: halo merah lebar
   (`#ff2a00`, α 0,15, ×3,0 lebar) → oranye (`#ff6a00`, α 0,5, ×2,0) → inti panas
   (`#ff9a1e`, α 0,9, ×1,1) → core kuning-putih (`#ffd97a`, α 1,0, ×0,5).
   Lebar awal 1,4–3,0 px (tekstur 1024), menipis sepanjang retakan. Total 1.773 segmen.
2. **Rune + mata asli** (mask 3.2, diperketat): `mask = clamp((min(G,B) − R − 0,12) × 8)`
   — 0,60% piksel (3.2: 0,67% dengan offset 0,08 / ×6) — di-tint `#ff7a1a` dan digabung
   dengan mode `lighter`. **Bug yang ditemukan & diperbaiki saat render:** mask 3.2
   menyimpan alpha 255 di semua piksel, sehingga `destination-in` saat tinting
   menghasilkan kanvas oranye SOLID — seluruh badan ikut emissive → hasil render pertama
   (strip-a/wide-a) overexposed kuning pucat total. Perbaikan: mask kini menyimpan
   alpha = nilai mask (latar transparan), RGB putih.
3. **Ember specks**: 220 titik bara kecil (radial gradient oranye, r 0,6–2,2 px) tersebar
   sebagai pori batu yang membara.
4. **Fissure gelap di diffuse**: retakan yang sama digambar gelap (`rgba(8,2,1,0,88)`,
   lebar ×2,0) di atas diffuse yang dimodifikasi, jadi retakan terbaca sebagai celah
   terukir di batu, bukan sekadar garis cahaya.
- Material: `emissive = 0xffffff` (kanvas emissive sudah membawa warna lava),
  `emissiveIntensity 2,6`; `color.setScalar(0,32)` (obsidian); `metalness 0,15`,
  `roughness 0,75` (3.2: 0,85 — sedikit lebih banyak sheen agar volume terbaca);
  `envMapIntensity 0,3`.
- Hasil: urat lava oranye menyala di SELURUH badan (dada, perut, lengan, kaki, wajah) +
  rune + mata oranye. Bukan retakan geometri sejati (model tidak punya), tapi secara visual
  sudah berupa jaringan urat lava, bukan lagi "rune di-re-tint" saja — lihat §6 untuk gap jujur.

### 3.2 Lighting rig: dari flat menjadi volumetrik

| Lampu | 3.2 | 3.3 | Catatan |
|---|---|---|---|
| Key directional hangat `0xffd9a0` | 2,0 | **1,8 + castShadow** | depan-atas-kanan (3, 4,5, 5); shadow map 1024, PCFSoft, bias −0,002, frustum ±1,6 — self-shadowing aktif |
| Rim point merah `0xff3300` | 25 | 25 | belakang-kiri (−3, 2,2, −2,8), decay 1,8 |
| Rim point oranye `0xff5500` | 12 | 18 | belakang-kanan (3, 1,2, −2,8) |
| Lava uplight point `0xff5500` | — | **8** | (0, −1,6, 2,2) — cahaya lava dari bawah-depan, kunci kesan volumetrik |
| Fill directional dingin `0x7f93c0` | 0,4 | 0,5 | depan-kiri (−4, 0,8, 4) |
| Hemisphere `0x8a2a12 / 0x0a0505` | — | 0,35 | langit lava hangat / tanah gelap |
| Ambient `0x241a16` | `0x35353c` 0,8 | 0,4 | diturunkan — ambient 3.2 ikut meratakan |
| Environment (PMREM) | — | **baru** | equirect gradient gua lava prosedural (langit gelap → horizon ember → 2 blob lava panas) via `PMREMGenerator.fromEquirectangular`, `envMapIntensity 0,3` |
| Tone mapping | ACES 1,15 | **ACES 1,1** | |

Catatan kalibrasi: rig pertama (key 2,6 / rim 60+45 / lava 22 / exposure 1,25) overexposed,
tapi pemotongan lampu ~60% hampir tidak mengubah gambar — yang membuktikan penyebabnya
bukan lampu melainkan bug mask emissive (§3.1). Setelah bug diperbaiki, nilai di tabel
di atas menghasilkan eksposur yang benar.

### 3.3 Framing: dari portrait full-body menjadi LANDSCAPE bust (golem dominan)

Masalah 3.2: sprite 962×995 portrait → di strip boss 1280×210 tampil ±200 px lebar
("golem kecil di gua besar"); percobaan 240 px membuat scrollHeight 744 > 720.
Solusi 3.3 — komposisi lebar, kamera mendekat ke bust (kepala + bahu + dada):

- Kamera: FOV 40°, yaw model **−8°** (sedikit miring → kedalaman 3D, bukan tampak depan datar),
  sudut kamera sedikit dari bawah (`camDy −0,06` — efek menjulang/mengancam).
- **Koreksi framing front-plane** (bug framing yang ditemukan saat render): kepala/dada
  berada ~0,42 m LEBIH DEKAT ke kamera daripada bidang tengah model, jadi framing pada
  bidang tengah memotong kepala (varian a3: mata terpotong). Jarak kini dihitung
  `dist = (frameH/2)/tan(FOV/2) × 1,02 + s.z/2` — framing dijamin pada permukaan depan badan.
- Varian final:
  - `golem-hero.png`: 1280×420, `frameH 1,10 / frameY 0,38` — kepala sampai pinggang,
    golem **586 px lebar** (diukur dari kanal alpha, x 361–946), tinggi golem 391 px.
  - `golem-strip.png`: 1280×210 native, `frameH 0,58 / frameY 0,59` — kepala + bahu + dada,
    golem **419 px lebar** (x 446–864), tinggi 203 px, kepala utuh dengan margin 7 px.
  - `golem-icon.png`: 512×512 render, `frameH 0,80 / frameY 0,52`, FOV 38°, di-downscale
    ke 256×256 — bust close-up, golem memenuhi lebar penuh (alpha x 0–256).

Ukuran tampil di strip 1280×210 (diukur, bukan estimasi):

| Sprite | Cara pakai di strip | Lebar tampil golem | vs 3.2 (±203 px) |
|---|---|---|---|
| 3.2 `golem-hero.png` (962×995) | diskala ke tinggi 210 | ~203 px | 1,0× |
| 3.3 `golem-strip.png` (1280×210) | native, tanpa CSS khusus | **419 px** | **2,1×** |
| 3.3 `golem-hero.png` (1280×420) | `object-fit: cover` + `object-position: top` | **586 px** | **2,9×** |

PENTING: cover-crop hero HARUS `object-position: top` (atau potong band y 0–210).
Band tengah (y 105–315, posisi default `center`) MEMOTONG kepala — sudah diverifikasi
dengan komposit (`/tmp/golem-render-33/out/compare-hero-center.png` vs `compare-hero-top.png`).
Batas geometri jujur: strip 6,1:1 tidak bisa menampilkan golem lebih lebar dari ~586 px
tanpa memotong kepala — lebar bahu pada irisan kepala+bahu hanya ~1,15 m dari total
lebar badan 1,90 m (lengan menggantung di bawah irisan). 586 px adalah batas praktis
dengan kepala utuh.

## 4. Hasil

| File | Ukuran | Dimensi | SHA-256 |
|---|---|---|---|
| `concept/models/render-3.3/golem-hero.png` | 41.732 byte (40,8 KiB) | 1280 × 420 px, PNG palet + transparan | `c25bc5d41ce2281bd51200abb175b1909f21dfed23e75da402cef21cc7727a1e` |
| `concept/models/render-3.3/golem-strip.png` | 17.985 byte (17,6 KiB) | 1280 × 210 px, PNG palet + transparan | `34747ea77e5b240a28c12821ef254402887f6a250677b119a85268fe0926ef21` |
| `concept/models/render-3.3/golem-icon.png` | 15.088 byte (14,7 KiB) | 256 × 256 px, PNG palet + transparan | `aa4d2abd39a472f624ce1ef93dfb627d9c1b405fb2c50878b11aa34369e678c5` |

Semua di bawah target 150 KiB (total ketiganya 74.805 byte = 73,1 KiB). Transparan, dicek komposit di
background merah-gelap ala layar Boss (`/tmp/golem-render-33/out/compare-stack.png`).

Rekomendasi pemakaian (untuk integrator — BUKAN tugas render ini, jangan ubah CSS di sini):
1. **Utama:** `golem-hero.png` di strip boss dengan `object-fit: cover; object-position: top`
   (atau container 1280×210 `overflow: hidden` dengan sprite di-align ke atas) → golem 586 px.
2. Alternatif tanpa CSS khusus: `golem-strip.png` langsung (419 px, drop-in 1:1).
3. Jika strip boleh dinaikkan sedikit: hero tampil penuh 1280×420 tanpa crop.
4. `golem-icon.png` untuk kartu/ikon (pengganti `game/assets/golem-icon.png` 3.2 bila diinginkan).

## 5. Perbandingan vs 3.2 (dicek side-by-side, komposit strip 1280×210)

- **Ukuran tampil:** 203 px → 419 px (strip native) / 586 px (hero cover-crop). Golem kini
  dominan di strip, bukan lagi "kecil di gua besar". ✓
- **Magma:** 3.2 = rune saja, sedikit, bentuk rune. 3.3 = jaringan retakan lava di seluruh
  badan + rune + mata + ember specks + fissure gelap. ✓ (dengan catatan §6)
- **Volume/3D:** 3.2 = key + rim + ambient, permukaan relatif rata. 3.3 = key + shadow
  (self-shadowing) + lava uplight + hemisphere + environment lava-cave + yaw −8° +
  sudut bawah → bahu/dada terbaca bulat, rim merah di tepi, bayangan di lipatan batu. ✓
- **Warna badan:** tetap obsidian gelap (0,32), lumut hijau asli hampir tidak kelihatan
  (samar di lengan, sama seperti 3.2). ✓
- **Kualitas file:** palet 256 tidak merusak retakan tipis (dicek visual setelah kuantisasi);
  ukuran jauh di bawah batas. ✓

## 6. GAP JUJUR vs konsep 03 (`concept/03-boss-obsidian-golem.png`)

- **Retakan bukan geometri sejati.** Urat lava 3.3 adalah tekstur emissive prosedural di
  ruang UV + fissure gelap di diffuse — retakan TIDAK mengikuti anatomi/lekuk batu secara
  sadar (random walk di UV), dan tidak ada displacement/relief 3D di celahnya. Dari jarak
  tampil game (strip 210 px) efeknya meyakinkan sebagai lava-vein; di-zoom dekat (ikon
  512 px) terlihat bahwa retakan kadang melintasi sambungan batu secara acak dan ada yang
  berakhir tiba-tiba di tepi UV island. Konsep 03 punya retakan yang mengikuti bentuk
  batu + lantai lava + percikan — lantai/percikan TIDAK ada di sprite (transparan, sesuai
  brief; milik layar Boss).
- **Rune asli tetap tebal/blob.** Rune dada model aslinya bentuk balok tebal; mask yang
  diperketat (0,60%) menipiskan sedikit, tapi di close-up ikon rune tetap terlihat seperti
  "tambalan lava" oranye, bukan garis rune tajam. Di ukuran tampil strip tidak mengganggu.
- **Pose: mirip, tidak identik.** Model statis, lengan menggantung lurus; konsep lengannya
  sedikit terangkat/terbuka dan berdiri di lantai lava. Yaw −8° memberi sedikit dinamika,
  tapi pose dasar tidak berubah (tidak ada rig/animasi di GLB).
- **Densitas lava vs konsep:** konsep 03 badannya hampir 50% lava menyala (dada/perut
  terbuka membara). 3.3 lebih hemat: retakan tersebar merata, badan tetap dominan obsidian
  gelap dengan lava sebagai urat. Ini pilihan sadar (badan terlalu terang = hilang kesan
  obsidian), tapi kalau user mau "lebih lava lagi", tinggal naikkan `crackN` 40→60 dan
  `emi` 2,6→3,2 (varian strip-b di render awal sudah dicoba di angka itu — masih terbaca).
- **Tidak ada bloom/glow halo.** Renderer polos tanpa post-process bloom (addon
  UnrealBloomPass tidak tersedia di scratch 3.2); cahaya lava hanya dari emissive +
  tone mapping. Di layar gelap tetap terbaca menyala, tapi tidak ada halo cahaya
  yang "bocor" ke sekitar badan seperti di konsep.

## 7. Varian yang di-render (scratch `/tmp/golem-render-33/out/`)

| Varian | Hasil |
|---|---|
| strip-a / wide-a (emi 2,6, crack 30) | GAGAL — overexposed kuning pucat (bug mask alpha, §3.1) |
| strip-a2 / wide-a2 (lampu dipotong ~60%) | GAGAL — tetap overexposed (membuktikan penyebab bukan lampu) |
| strip-a3 / wide-a3 (bug mask diperbaiki) | OK visual magma, TAPI kepala terpotong (bug framing bidang tengah, §3.3) |
| strip-b2 / wide-b2 / icon-b2 (framing front-plane, crack 40, mask diperketat) | OK — wide-b2 & icon-b2 = FINAL |
| strip-final (frameH 0,58 / frameY 0,59) | OK — FINAL strip native |
| strip-b (emi 3,2, crack 48) | OK tapi tidak dipilih — lava terlalu ramai, rune makin blob |

Total render: 9 varian, 0 page error, 0 timeout. Semua varian mentah tersimpan di
`/tmp/golem-render-33/out/` (scratch, bukan repo game).

## 8. Kesiapan integrasi

**SIAP.** Tiga file di `concept/models/render-3.3/` bisa langsung dipakai integrator;
tidak ada dependensi runtime (PNG statis), tidak ada file game yang diubah oleh tahap ini.
Yang perlu diputuskan integrator: opsi 1 (hero + `object-fit: cover; object-position: top`,
golem 586 px) atau opsi 2 (strip native, 419 px, tanpa perubahan CSS).
