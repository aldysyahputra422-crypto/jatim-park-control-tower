# QA V4 (Control Tower enterprise redesign)

Tanggal: 2026-12-13. Branch `devin/1797152000-control-tower-v4`, ditumpuk di atas v3.

## Hasil

| Pemeriksaan | Hasil |
|---|---|
| `tsc --noEmit` (strict) | lolos |
| `npm run build` | lolos (peringatan ukuran chunk saja) |
| Unit test (Vitest) | 79/79 lolos (55 v3 + 17 V4 + 7 parser/akurasi data aktual) |
| Playwright | 20 uji fungsional + 4 visual lolos (termasuk 2 uji baru `e2e/v5.spec.ts`); 1 uji smoke lama sempat timeout saat beban paralel tinggi, lolos 3/3 saat diulang |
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

## Fitur end-to-end: Executive Brief & data aktual

**Executive Brief** (`#/brief`, tombol "Brief 1 halaman" di Overview)
- Satu lembar A4 lanskap (1123×794 px) dari filter aktif: 4 KPI, 3 chart, temuan otomatis, kepercayaan data (Harvey ball + 54 indikator), batasan, sumber.
- Setiap KPI/chart membawa label kelas data (Observasi, Simulasi, Proksi). Revenue tetap "Revenue tersimulasi · basis harga 2026".
- `Cetak / PDF` memakai print browser (`@page A4 landscape`, rail/filter disembunyikan); `Unduh PNG` 2× resolusi via `html-to-image`.
- Uji: filter `z=B` tercetak; PNG valid >50 kB; PDF Chromium tepat 1 halaman; `sim=0` mengosongkan KPI simulasi; tanpa overflow di 390 px.

**Data aktual & akurasi** (Methodology Center → tab "Data aktual & akurasi")
- CSV `date,visitors` (atau `tanggal;pengunjung`), tanggal ISO atau DD/MM/YYYY, BOM/tanda kutip/pemisah `;` didukung. Baris tidak valid dan tanggal duplikat dilaporkan dengan nomor baris; baris valid tetap dipakai.
- Data hanya disimpan di `localStorage` browser (`jtp_actual_v1`), tidak dikirim ke server; tombol hapus tersedia.
- Akurasi terhadap simulasi parameter aktif pada tanggal yang sama: MAPE (hari bernilai 0 dikecualikan), WAPE, bias, RMSE, per bulan, per kategori hari, 10 selisih terbesar (CSV dengan kelas data).
- Panel harian Attendance berubah menjadi "Pengunjung aktual vs simulasi" hanya untuk periode yang tertutup penuh oleh data unggahan; simulasi tetap tampil putus-putus sebagai pembanding. Overview menambah KPI "Pengunjung aktual (unggahan)".
- Forecast statistik tetap terkunci sampai ada ≥ 36 bulan data aktual (indikator progres).
- Data unggahan berkelas Observasi dengan catatan "diunggah pengguna, belum diverifikasi dashboard".

**Publikasi**: meta Open Graph + gambar pratinjau 1200×630 (`public/og.jpg`).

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
- Data aktual unggahan tidak diverifikasi asal-usulnya; akurasi hanya bermakna bila datanya benar-benar data harian JTP1.
- Bundle JS utama ±970 kB (MapLibre terpisah); belum dipecah per rute.


## Bahasa manajer dan proksi eksternal

- Istilah teknis di label diganti istilah awam: P90 → antrean jam padat, utilisasi → keterisian kapasitas, downtime → waktu tutup, rider share → porsi penumpang, MAPE/WAPE/bias/RMSE → rata-rata meleset per hari / meleset dari total / arah meleset / selisih tipikal. Definisi teknis tetap ada di tooltip ⓘ dan Metodologi.
- Panel proksi baru (S21–S24) di samping slot Pending: lihat `docs/EXTERNAL-PROXIES.md`. Kesembilan indikator tetap Pending.
- Uji: `src/analytics/externalProxies.test.ts` (frekuensi = n, aritmetika Ancol, kelas Proksi, 9 Pending tetap) dan e2e `external proxies sit beside locked panels without unlocking them`.
