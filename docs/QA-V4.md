# QA V4 (Control Tower enterprise redesign)

Tanggal: 2026-12-13. Branch `devin/1797152000-control-tower-v4`, ditumpuk di atas v3.

## Hasil

| Pemeriksaan | Hasil |
|---|---|
| `tsc --noEmit` (strict) | lolos |
| `npm run build` | lolos (peringatan ukuran chunk saja) |
| Unit test (Vitest) | 72/72 lolos (55 v3 + 17 baru untuk freshness, retry, timeout, cache, parser, registri, libur SKB, tanggal WIB) |
| Playwright | 18 uji fungsional + 4 visual + 1 demo lolos (dijalankan ulang setelah logo, peta resmi, dan notasi status) |
| Console error aplikasi | 0 di 15 rute × 4 lebar; filter BMKG dihapus dari pengecualian karena endpoint langsung kini berfungsi |
| Overflow horizontal | 0 px di 1440, 1024, 768, 390 |
| 54 indikator | 18 Ada · 27 Baru · 9 Pending, 9 panel pending tanpa angka |

## Uji baru (`e2e/v4.spec.ts`)

- Navigasi grup mencapai 12 modul; alias `finance`, `weather` tetap terarah.
- BMKG primer (mock): suhu tampil berlabel Prakiraan; AQI berlabel Prakiraan; status sumber Live.
- Kegagalan API: BMKG 503 → Open-Meteo dipakai, status **Sebagian**, BMKG **Tidak tersedia**; semua feed gagal → tidak ada angka cuaca, simulator berlabel **Simulasi**; tanpa console error.
- Heatmap antrean memfilter wahana lewat URL (`r=`); revenue Financial Analytics berubah saat indeks harga diubah; tornado 7 parameter; R10 tetap Pending.
- Tab Monitoring menampilkan ketiga sumber live, kebijakan fetch, dan arti status.

## Visual regression

`docs/visual-regression/before/` (v3) dan `after/` (V4): 12 rute × 4 lebar. Perbaikan selama iterasi: pill status raksasa karena kelas `.live` bentrok dengan layar simulator lama (diganti prefiks `sd-`), label filter dipersingkat agar strip filter 2 baris di 1440, angka tengah ring diperkecil untuk nilai panjang, KPI ganjil terakhir dilebarkan penuh di HP.

## Pembaruan visual: aset resmi & notasi status

- Sidebar memakai logo resmi (teks diubah putih untuk latar gelap); kredit dan keterangan tidak berafiliasi di kaki rail.
- Peta resmi JTP1 menjadi peta interaktif di Overview (status simulator), Queue & Capacity (P90 / utilisasi / downtime, klik pin = filter wahana) dan Attraction Performance (rider share). Superman Coaster tidak ada di peta terbaru dan Museum Tubuh di gedung terpisah, jadi keduanya tampil di bawah peta, bukan sebagai pin palsu.
- Foto Wikimedia Commons (CC BY 4.0) di hero Overview dan drill-through 4 wahana yang subjeknya jelas.
- Status sumber: pill hijau/kuning/merah dan titik berdenyut diganti meter kesegaran 4 segmen + kata; status akses sumber memakai Harvey ball (● ◑ ○); kartu Keandalan sumber menjadi unit chart 1 bola per sumber. Lihat `COLOR-SEMANTICS.md`.
- Penjelasan panjang di judul halaman dipindah ke ikon ⓘ (tooltip, bisa difokus dengan keyboard).
- Perbaikan selama QA: tooltip tersembunyi masih ikut menghitung lebar halaman sehingga overflow di 1440/768/390 (diubah ke `display: none` sampai hover/fokus); jam buka di hero terpotong (kolom fakta kini `auto`).

## Video demo

`demo/jtp1-control-tower-v4-demo.mp4`, 1080p, ±144 detik (`npm run demo` dengan `DEMO_OUT`).

## Keterbatasan yang tersisa

- Semua data operasional JTP1 (antrean, utilisasi, revenue) tetap simulasi atau proksi; V4 hanya mengubah tampilan dan menambah konteks eksternal live.
- Prakiraan dan AQI adalah model, bukan sensor di lokasi. Ambang risiko hujan 60% adalah asumsi analis.
- Open-Meteo gratis hanya untuk non-komersial; penggunaan komersial butuh langganan.
- BPS, TomTom, dan sumber berkunci lain belum diintegrasikan (butuh proxy/serverless; lihat `API-RESEARCH.md`).
- Status sumber live hanya per tab browser; tidak ada pemantauan server-side atau riwayat uptime.
- Lisensi Esri World Imagery untuk publikasi umum belum terkonfirmasi sepenuhnya (tetap diberi label di Methodology Center).
- Logo dan peta resmi JTP dipakai atas keputusan pemilik project (studi kasus non-komersial, dengan kredit dan keterangan tidak berafiliasi); izin tertulis tidak ada. Posisi pin di peta ditempatkan manual dan berlabel ilustratif. Foto 4 coaster dan Sky Ride belum ada; wahana itu tidak diberi foto pengganti (lihat `ASSET-REQUIREMENTS.md`).
- Bundle JS utama ±970 kB (MapLibre terpisah); belum dipecah per rute.
