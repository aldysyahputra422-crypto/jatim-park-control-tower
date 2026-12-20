# QA dashboard analitik v3

Tanggal uji: 2026-12-13. Lingkungan: Chromium headless (Playwright), `vite preview` build produksi.

## Hasil

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Type check + build | `npm run build` | Lolos (peringatan ukuran chunk saja) |
| Unit test | `npm run test` | 55/55 lolos (analytics, engine, hash URL, CSV) |
| Playwright | `npm run test:e2e` | 13/13 lolos |
| Video demo | `npm run demo` | `demo/jtp1-tourism-analytics-demo.mp4`, 87 dtk, 1080p |

## Cakupan Playwright (`e2e/analytics.spec.ts`, `e2e/smoke.spec.ts`)

- Filter global: kategori hari, tiket, rentang tahun; tersebar ke semua halaman lewat hash URL; panel yang tidak terpengaruh filter menampilkan keterangan.
- Hash URL: memuat `#/pengunjung?t=nasional&d=…` memulihkan filter; dasar kategori kalender asli vs model (22–23 Apr = libur nasional asli, Lebaran di model).
- Cross-filter: klik batang bulan → `m=7`, 31 hari; chip cross-filter menghapusnya.
- Drill-through: baris wahana → detail wahana (`r=waterboom`); baris tabel harian → Simulator pada tanggal itu.
- Parameter: preset, ubah indeks harga, reset per parameter, reset semua; riwayat mencatat manual, preset, dan reset; revenue berubah lintas halaman.
- Ekspor CSV: metadata kelas data, sumber, kolom `kelas_data`, 365 baris harian.
- Drawer provenance: label revenue basis harga 2026; kartu cuaca Prakiraan/Simulasi.
- 54 indikator (18/27/9); 9 panel Pending tanpa angka.
- Console error dan overflow horizontal: 13 rute pada 1440, 1024, 768, 390 px.
- Simulator lama: hujan menutup wahana outdoor, aksi menurunkan Revenue at Risk, sinkron tab portal, e-voucher pemulihan.

## Keterbatasan yang tersisa

- Endpoint publik BMKG mengalihkan (301) ke halaman HTML pada 2026-12-13, jadi browser gagal memuat JSON dan mencatat error CORS di console. Kartu cuaca jatuh ke skenario simulasi berlabel Simulasi. Error ini dikecualikan dari uji console karena berasal dari jaringan eksternal.
- Peta satelit membutuhkan WebGL; tanpa WebGL atau bila tile Esri gagal, peta skema lama dipakai sebagai cadangan.
- Bundle utama ~900 kB (MapLibre dipisah ~790 kB, dimuat hanya di Simulator).
- Seluruh keterbatasan metodologi ada di Methodology Center → Batasan (`src/analytics/limitations.ts`).
