# ASSET-REQUIREMENTS — Jatim Park Control Tower V4

Audit aset visual, identitas merek, ikonografi, tipografi, peta, dan favicon untuk redesign **Jatim Park Control Tower V4** (`aldysyahputra422-crypto/jatim-park-control-tower`, branch referensi `devin/1796887894-analytics-dashboard`). Seluruh implementasi P0 dapat berjalan paralel tanpa menunggu file dari user.

---

## 1. Asset Requirement Manifest

| Asset | Purpose | Required Format | Resolution | Priority (P0/P1/P2) | Source | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Wordmark teks `Jatim Park 1` + badge monogram netral + disclaimer non-afiliasi | Identitas header/rail V4 yang legal tanpa melanggar merek dagang | HTML/CSS + inline SVG | Vektor (skala bebas) | P0 | Dibuat mandiri di `Shell.tsx` (bukan replika logo JTP) | tidak perlu (CSS/SVG) |
| Favicon & App Icon V4 (grid/radar gelap + aksen oranye) | Ikon tab browser, bookmark, dan home screen | SVG (`favicon.svg`) + PNG (`apple-touch-icon.png`) | SVG 32×32 viewBox; PNG 180×180 | P0 | Dibuat mandiri (ganti inline SVG lime di `index.html`) | tidak perlu (CSS/SVG) |
| Icon Library (`lucide-react`) | Seluruh ikon navigasi, cuaca, transportasi, kategori wahana, finansial, status, filter, sumber data | React SVG components (`lucide-react`) | Vektor 24×24 (`strokeWidth={1.75}`) | P0 | npm `lucide-react` v1.91.0 (lisensi ISC) | open-source |
| Font utama & angka (`@fontsource-variable/inter`) | Display, heading, body, dan angka presisi (`tabular-nums`, `zero`, `opsz`) | WOFF2 variable font | Vektor (`wght` 100–900, `opsz` 14–32) | P0 | Sudah terpasang di `package.json` (`^5.3.1`, SIL OFL-1.1) | tersedia di repo |
| Basemap peta gelap (`OpenFreeMap Dark`) | Latar peta `SatMap.tsx` tema gelap tanpa API key | Vector tiles GL style JSON (`maplibre-gl`) | Vektor zoom 0–19 | P0 | `https://tiles.openfreemap.org/styles/dark` (MIT + OSM ODbL) | open-source |
| Peta skematik fallback (`ParkMap.tsx`) | Fallback saat WebGL/jaringan gagal di Simulator Operasional | Inline SVG | ViewBox 1000×600 | P0 | Sudah ada di `src/ui/live/ParkMap.tsx` (restyle tema gelap) | tersedia di repo |
| Foto kawasan / eksterior JTP 1 | Visual hero/konteks di Ringkasan Eksekutif & Portal Pengunjung | WebP / JPG (optimasi dari Commons) | ≥ 1200×675 (sumber 3264×2448) | P1 | Wikimedia Commons `File:Pemandangan_Jawa_Timur_Park_1_Dari_Jauh.jpg` (CC BY 4.0) | open-source |
| Foto Science Center (Zona C) | Thumbnail wahana `science` di halaman Wahana | WebP / JPG | ≥ 800×600 (sumber 3264×2448) | P1 | Wikimedia Commons `File:Galeri_Ilmu_Pengetahuan_-_Pintu_Masuk.jpg` (CC BY 4.0) | open-source |
| Foto Galeri Etnik (Zona C) | Thumbnail wahana `galeri` di halaman Wahana | WebP / JPG | ≥ 800×600 (sumber 3264×2448) | P1 | Wikimedia Commons `File:Galeri_Budaya_Nusantara_-_Rumah_Adat_Minang.jpg` (CC BY 4.0) | open-source |
| Foto Museum Tubuh (Zona D) | Thumbnail wahana `museumtubuh` & kartu shuttle di Simulator | WebP / JPG | ≥ 800×600 (sumber 3264×2448) | P1 | Wikimedia Commons `File:The_Bagong_Adventure_Museum_Tubuh.jpg` (CC BY 4.0) | open-source |
| Foto Area Kolam Renang (Zona B) | Visual Zona B (Air & Panorama) — bukan label spesifik perosotan Waterboom | WebP / JPG | ≥ 800×600 (sumber 3264×2448) | P1 | Wikimedia Commons `File:Kolam_Renang_Jawa_Timur_Park_1_Bagian_Atas-1.jpg` (CC BY 4.0) | open-source |
| Foto fasilitas operasional (Loket, Parkir, Pasar Wisata) | Visual pendukung Operasional & CX | WebP / JPG | ≥ 800×600 (sumber 1280–3264 px) | P2 | Wikimedia Commons (`Loket`, `Area Parkir`, `Pasar Wisata`, CC BY 4.0) | open-source |
| Empty-state & provenance badge visual | Indikator kondisi kosong / pending data / kelas data | SVG / CSS (`lucide-react` + grid/card gelap) | Vektor | P1 | Dibuat dengan CSS + ikon `lucide-react` | tidak perlu (CSS/SVG) |
| Foto 4 wahana outdoor spesifik (Superman Coaster, Gatot Kaca Coaster, Himalaya Coaster, Sky Ride) | Thumbnail foto per wahana di halaman Wahana (bila ingin 100% berfoto) | JPG / WebP | ≥ 1200×800 (3:2) | P2 | Belum ada foto bebas lisensi teridentifikasi 1-ke-1 di Commons | perlu disediakan user |
| Logo resmi Jatim Park Group & Jatim Park 1 | Hanya jika ingin menampilkan logo merek resmi (bukan wajib) | SVG / PNG transparan | ≥ 512 px lebar | P2 | Ditemukan di `jtp.id` & Commons, tapi berstatus merek dagang tanpa izin tertulis | perlu disediakan user |

---

## 2. Ringkasan Audit per Domain

> **Pembaruan 2026-12-13 — keputusan pemilik project.** Pemilik project memutuskan memakai logo resmi JTP dan peta pengunjung resmi Jatim Park 1 (salinan dari jtp.id/jatimpark1) untuk studi kasus portofolio non-komersial. Konsekuensinya:
> - `public/brand/jtp-logo-on-dark.webp` dan `jtp-mark.webp`: logo resmi, teks gelap diubah ke putih agar terbaca di latar gelap. Tidak ada perubahan bentuk.
> - `public/media/jtp1-official-map.webp`: peta resmi di-crop (bagian ilustrasi saja). Pin wahana ditempatkan manual (`src/data/officialMap.ts`) dan tetap berlabel ilustratif.
> - Foto Wikimedia Commons (CC BY 4.0, Indonesiagood): kawasan, Science Center, Galeri Etnik, Museum Tubuh, kolam Zona B, semuanya diperkecil ke 960 px (WebP). Kredit ditampilkan pada tiap foto.
> - Kredit "Logo & peta © Jatim Park Group" dan keterangan "tidak berafiliasi" tampil di rail. Non-komersial tidak otomatis berarti bebas izin; aset ini dicabut bila pemegang hak keberatan.
> - "Superman Coaster" yang dimodelkan sejak v1 tidak ada di peta resmi terbaru, sehingga tampil sebagai "di luar peta". Museum Tubuh berada di gedung terpisah.

### A. Identitas Merek & Logo Resmi
- **Sumber resmi terverifikasi**:
  - Logo JTP 1 (PNG): `https://nos.wjv-1.neo.id/cdn-jatimpark1/2022/12/logo_jatimpark1.png` dan `https://jtp.id/jatimpark1/24hour/storage/2023/01/logo_jatimpark1-small.png`
  - Logo JTP Group (PNG): `https://nos.wjv-1.neo.id/cdn-jatimpark1/2021/12/cropped-logo-jtp-grup-small-192x192.png` (juga 180×180 & 32×32)
  - Favicon resmi JTP 1 (SVG): `https://jtp.id/jatimpark1/wp-content/uploads/fbrfg/favicon.svg`
  - Wikimedia Commons (referensi arsip): `https://commons.wikimedia.org/wiki/File:Jatim_Park_logo.svg` (828×289 SVG) dan `https://commons.wikimedia.org/wiki/File:JTP_Group_Logo.png` (512×227 PNG) — keduanya ditandai `PD-textlogo` untuk hak cipta, **tetapi tetap berstatus merek dagang terdaftar**.
  - Kanal sosial resmi: Instagram `@jawatimurpark` (Group) & `@jatimparksatu` (JTP 1), LinkedIn `linkedin.com/company/jawa-timur-park`, Facebook/X `@jawatimurpark`.
- **Dasar penggunaan & status izin**: Situs `jtp.id` mencantumkan `© 2021–2022 Jawa Timur Park Group` dan **tidak menyediakan press kit berlisensi terbuka atau izin tertulis** bagi pihak ketiga. Cakupan dashboard hanya **Jatim Park 1** (termasuk paket tiket Museum Tubuh & Museum Angkut); logo JTP 2/3 dan partner eksternal (BMKG/Open-Meteo/Kaggle) tidak perlu disematkan (cukup nama teks di Methodology Center).
- **Keputusan aman (P0)**: Gunakan **wordmark teks** (`Jatim Park 1 · Control Tower`) + monogram geometris netral (bukan replika logo resmi) + disclaimer konsisten di rail & footer: *"Studi kasus portofolio independen · Tidak berafiliasi dengan Jawa Timur Park Group"*. Penggunaan nama secara tekstual (*nominative reference*) aman untuk studi kasus analitik publik; jangan menyematkan logo grafis resmi tanpa izin tertulis.

### B. Fotografi Resmi vs Wikimedia Commons
- **Foto resmi `jtp.id`** (mis. galeri di `jtp.id/jatimpark1/foto/index.html` dan `nos.wjv-1.neo.id/cdn-jatimpark1/...`): **berhak cipta penuh (`© Jawa Timur Park Group`)**, tidak boleh diunduh atau di-hotlink untuk portofolio publik.
- **Foto berlisensi bebas di Wikimedia Commons (`Category:Jawa_Timur_Park`, 161 berkas)** — diverifikasi langsung via Commons API:
  1. **Kawasan JTP 1 (eksterior)**: `File:Pemandangan_Jawa_Timur_Park_1_Dari_Jauh.jpg` — 3264×2448, **Indonesiagood**, **CC BY 4.0** (`https://commons.wikimedia.org/wiki/File:Pemandangan_Jawa_Timur_Park_1_Dari_Jauh.jpg`)
  2. **Kawasan JTP 1 (alternatif)**: `File:East_Java_Park,_Batu,_Malang.jpg` — 1024×598, **Annisa Alwita**, **CC BY-SA 2.0** (`https://commons.wikimedia.org/wiki/File:East_Java_Park,_Batu,_Malang.jpg`)
  3. **Science Center (`science`)**: `File:Galeri_Ilmu_Pengetahuan_-_Pintu_Masuk.jpg` — 3264×2448, **Indonesiagood**, **CC BY 4.0** (`https://commons.wikimedia.org/wiki/File:Galeri_Ilmu_Pengetahuan_-_Pintu_Masuk.jpg`)
  4. **Galeri Etnik (`galeri`)**: `File:Galeri_Budaya_Nusantara_-_Rumah_Adat_Minang.jpg` & `File:Etnik_Papua_Jawa_Timur_Park_1_-_Galeri_Budaya_Papua.jpg` — 3264×2448, **Indonesiagood**, **CC BY 4.0**
  5. **Museum Tubuh (`museumtubuh`)**: `File:The_Bagong_Adventure_Museum_Tubuh.jpg` — 3264×2448, **Indonesiagood**, **CC BY 4.0** (`https://commons.wikimedia.org/wiki/File:The_Bagong_Adventure_Museum_Tubuh.jpg`)
  6. **Zona B Air / Kolam Renang**: `File:Kolam_Renang_Jawa_Timur_Park_1_Bagian_Atas-1.jpg` — 3264×2448, **Indonesiagood**, **CC BY 4.0**
  7. **Fasilitas Operasional**: `File:Loket_Jawa_Timur_Park_1.jpg` (3264×2448), `File:Area_Parkir_Jawa_Timur_Park_1-1.jpg` (3264×2448), `File:Pasar_Wisata_Jawa_Timur_Park_1-1.jpg` (1280×1280) — semuanya **Indonesiagood**, **CC BY 4.0**.
- **Aturan ketat pemetaan wahana**: Berkas generik di Commons (`File:Wahana_Roller_Coaster_Jatim_Park_1_Indonesia.jpg` 640×445 oleh Fadhilah A CC BY-SA 4.0; `File:Wahana_Permainan_Jawa_Timur_Park_1-1..8.jpg`) tidak menyebutkan nama wahana secara spesifik. Oleh karena itu, **4 wahana outdoor** (`Superman Coaster`, `Gatot Kaca Coaster`, `Himalaya Coaster`, `Sky Ride`) **tidak boleh** diberi foto yang belum pasti cocok; gunakan kartu widget gelap berbasis ikon kategori + metrik, kecuali user menyediakan foto asli/berizin (P2).

### C. Ikonografi (`lucide-react` vs `@phosphor-icons/react`)
| Kriteria | `lucide-react` (v1.91.0) | `@phosphor-icons/react` (v2.1.10) |
| :--- | :--- | :--- |
| Lisensi | **ISC** (komersial & publik bebas) | **MIT** (komersial & publik bebas) |
| Tree-shaking & bundle | `sideEffects: false`; ~12–18 KB gzip untuk ~30 ikon | `sideEffects: false`; ~15–22 KB gzip untuk ~30 ikon |
| Gaya visual | Stroke tunggal 24×24 sangat tajam (`strokeWidth={1.75}`), konsisten dengan `icons.tsx` lama | 6 weight (`thin`–`duotone`), cocok jika butuh fill/duotone |
| Rekomendasi | **Dipilih sebagai satu-satunya icon library V4** | Cadangan jika butuh duotone (jangan dicampur) |

Daftar nama ikon konkret **`lucide-react`** pengganti `src/ui/dash/icons.tsx` (tanpa emoji):
- **Navigasi**: `LayoutDashboard` (Ringkasan), `Users` (Pengunjung), `FerrisWheel` (Wahana), `TrendingUp` (Revenue), `Activity` (Operasional & CX), `CalendarRange` (Musim), `SlidersHorizontal` (Simulator), `QrCode` (Portal), `BookOpen` (Metodologi).
- **Cuaca**: `Sun` (Cerah), `CloudSun` (Berawan), `CloudFog` (Berkabut), `CloudRain` (Hujan Deras), `Wind` (Angin), `Droplets` (Kelembapan).
- **Transportasi / Akses**: `Bus` (Shuttle Museum Tubuh), `Car` (Parkir), `Footprints` (Alur/Gerbang), `MapPin` (Lokasi wahana).
- **Kategori Wahana**: `Zap` (Zona A Thrill), `Waves` (Zona B Air & Panorama), `GraduationCap` (Zona C Edukasi / Science Center), `Landmark` (Galeri Etnik), `Building2` (Zona D Museum Tubuh / Indoor), `Trees` (Outdoor).
- **Finansial & Tiket**: `Ticket`, `Wallet`, `BadgePercent`, `ArrowUpRight`, `ArrowDownRight`.
- **Status Operasional**: `CheckCircle2` (Hijau/Normal), `AlertTriangle` (Kuning/Padat & Peringatan), `XCircle` (Merah/Kritis), `Wrench` (Maintenance/Tutup), `Clock` (Waktu tunggu).
- **Kontrol & Data Source**: `Filter`, `Download`, `RotateCcw`, `Lock`, `Info`, `X`, `Database` (Observasi), `Cpu` (Simulasi), `Cloud` (Prakiraan BMKG), `FileSpreadsheet` (Proksi/CSV), `Inbox` (Empty state).

### D. Tipografi (Inter vs Geist vs SF Pro)
- **SF Pro**: Ditolak — lisensi Apple melarang distribusi webfont untuk situs web publik.
- **Inter (`@fontsource-variable/inter` v5.3.1 — sudah di repo)** vs **Geist (`@fontsource-variable/geist` v5.3.1 / `geist` v1.10.0)**: keduanya berlisensi **SIL OFL-1.1** dan mendukung `tabular-nums` (`tnum`). **Inter Variable tetap direkomendasikan** karena: (1) sudah terpasang di `package.json`, (2) memiliki axis **optical size (`opsz` 14–32)** dan **slashed zero (`zero`)** yang tidak ada di Geist, serta (3) x-height lebih tinggi (0.546 vs 0.530) sehingga lebih terbaca di kartu widget gelap 12–13px.
- **Sistem Tipografi V4** (`font-family: 'Inter Variable', system-ui, sans-serif`):
  - **Display / KPI Utama**: `clamp(1.75rem, 2.6vw, 2.5rem)`, weight `700`, `letter-spacing: -0.03em`, `line-height: 1.05`, `font-variant-numeric: tabular-nums lining-nums`, `font-feature-settings: "tnum" 1, "zero" 1`.
  - **Page Heading (H1)**: `clamp(1.375rem, 2vw, 1.75rem)`, weight `700`, `letter-spacing: -0.025em`.
  - **Section / Widget Title (H2/H3)**: `0.875rem–0.9375rem` (14–15px), weight `600`, `letter-spacing: -0.01em`.
  - **Body & Label**: `0.8125rem–0.875rem` (13–14px), weight `400–500`, `line-height: 1.45`; micro-label uppercase `0.6875rem` (11px), weight `600`, `letter-spacing: 0.06em`.
  - **Numeric (KPI, tabel, sumbu grafik)**: selalu terapkan kelas `.num` dengan `font-variant-numeric: tabular-nums lining-nums`.

### E. Peta & Basemap Gelap
| Layanan | Gaya Gelap | Tanpa API Key? | Status Legal untuk Static Portfolio Publik |
| :--- | :--- | :--- | :--- |
| **OpenFreeMap Dark** (`https://tiles.openfreemap.org/styles/dark`) | Ya (vector GL) | **Ya** | **Aman & direkomendasikan (P0)** — MIT + data OSM (ODbL), gratis tanpa batas, diizinkan komersial/publik, langsung kompatibel dengan `maplibre-gl` di repo. |
| Esri World Imagery (saat ini di `SatMap.tsx`) | Tidak (satelit) | Ya | **Berisiko** — Esri Master License Agreement; pemakaian publik di luar aplikasi ArcGIS belum terkonfirmasi legal (tercatat di `S16`). |
| CARTO Dark Matter | Ya | **Tidak** (per Terms 29 Sep 2026 wajib API key) | Gratis 5M req/bln non-komersial dengan API key CARTO + atribusi. |
| MapTiler Dark | Ya | **Tidak** (wajib API key) | Gratis 5.000 sesi/bln non-komersial + wajib logo MapTiler. |
| OSM `tile.openstreetmap.org` | Tidak (terang) | Ya | Dilarang untuk beban produksi/komersial berat (*Tile Usage Policy*). |

- **Integritas data peta**: Tetap tampilkan marker wahana sebagai *status antrean tersimulasi* dengan catatan posisi ilustratif. **Jangan** menampilkan animasi pergerakan pengunjung aktual karena tidak ada data tracking.

### F. Favicon & App Icon
- Ganti data-URI SVG lime di `index.html` dengan `public/favicon.svg` + `public/apple-touch-icon.png` (180×180): ikon geometris original berbentuk **grid widget 2×2 / radar menara kontrol** berlatar gelap (`#0B0C0E`) dengan satu sel aksen oranye (`#FF5C1A`) sesuai arah visual referensi V4 — **tanpa menggunakan atau meniru logo JTP**.

---

## 3. Permintaan ke User

**Tidak ada aset P0/P1 yang memblokir pengembangan V4.** Daftar di bawah **bersifat opsional (P2)** — hanya sediakan jika Anda ingin peningkatan tersebut:

1. **Foto 4 wahana outdoor spesifik JTP 1** *(Opsional — P2)*
   - **Contoh visual**: Foto nyata masing-masing wahana: (a) Superman Coaster, (b) Gatot Kaca Coaster, (c) Himalaya Coaster, (d) Sky Ride di Jatim Park 1 (milik pribadi atau memiliki izin publikasi).
   - **Format file**: `.jpg` atau `.webp` (tanpa watermark).
   - **Resolusi / dimensi**: Minimal 1200×800 px (rasio 3:2 atau 16:9).
   - **Alasan kebutuhan**: Wikimedia Commons tidak memiliki foto berlisensi bebas yang teridentifikasi pasti untuk keempat wahana ini, dan foto wahana lain tidak boleh disubstitusi.
   - **Modul dashboard**: Halaman **Wahana & Pengalaman** (`Wahana.tsx`) & **Portal Pengunjung** (`Portal.tsx`).

2. **Logo resmi Jatim Park 1 / JTP Group + surat/bukti izin penggunaan** *(Opsional — P2)*
   - **Contoh visual**: File vektor resmi versi dark-background (putih/monokrom atau berwarna transparan).
   - **Format file**: `.svg` atau `.png` transparan.
   - **Resolusi / dimensi**: Vektor SVG atau PNG lebar minimal 512 px.
   - **Alasan kebutuhan**: Logo resmi berstatus merek dagang tanpa izin publik terbuka; tanpa izin tertulis, V4 akan menggunakan wordmark teks + disclaimer non-afiliasi secara default.
   - **Modul dashboard**: Sidebar rail (`Shell.tsx`) dan header ekspor/presentasi.

---

## 4. Lisensi & Atribusi

Cantumkan atribusi berikut di halaman **Data & Metodologi** (`Metodologi.tsx`) serta pada kontrol peta:

- **Merek Dagang & Non-Afiliasi**: *"Jatim Park 1 dan Jawa Timur Park Group adalah merek dagang milik PT Bunga Wangsa Sedjati / Jawa Timur Park Group. Dashboard ini adalah studi kasus portofolio independen dan tidak berafiliasi maupun disponsori oleh JTP Group."*
- **Peta Basemap (`OpenFreeMap` + `OpenStreetMap`)**: Otomatis tampil di pojok peta `maplibre-gl` — `OpenFreeMap © OpenMapTiles · Data © OpenStreetMap contributors (ODbL 1.0)`. Kode & style OpenFreeMap berlisensi **MIT**.
- **Foto Wikimedia Commons**:
  - Foto oleh **Indonesiagood** (`Pemandangan Jawa Timur Park 1 Dari Jauh`, `Galeri Ilmu Pengetahuan - Pintu Masuk`, `Galeri Budaya Nusantara - Rumah Adat Minang`, `The Bagong Adventure Museum Tubuh`, `Kolam Renang Jawa Timur Park 1 Bagian Atas-1`, `Loket`, `Area Parkir`, `Pasar Wisata`): lisensi **CC BY 4.0** (`https://creativecommons.org/licenses/by/4.0/`), wajib sebut nama penulis + tautan berkas Commons + perubahan jika di-crop/resize.
  - Jika memakai `East Java Park, Batu, Malang.jpg` oleh **Annisa Alwita**: lisensi **CC BY-SA 2.0** (wajib ShareAlike).
- **Ikon (`lucide-react`)**: Lisensi **ISC** (`https://lucide.dev/license`).
- **Tipografi (`@fontsource-variable/inter`)**: Lisensi **SIL Open Font License 1.1** (`OFL-1.1`).
