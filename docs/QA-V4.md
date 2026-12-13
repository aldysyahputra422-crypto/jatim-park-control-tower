# QA V4 (Control Tower enterprise redesign)

Tanggal: 2026-12-13. Branch `devin/1797152000-control-tower-v4`, ditumpuk di atas v3.

## Hasil

| Pemeriksaan | Hasil |
|---|---|
| `tsc --noEmit` (strict) | lolos |
| `npm run build` | lolos (peringatan ukuran chunk saja) |
| Unit test (Vitest) | 71/71 lolos (55 v3 + 16 baru untuk freshness, retry, timeout, cache, parser, registri, libur SKB) |
| Playwright | 18 uji fungsional + 4 visual + 1 demo lolos |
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

## Video demo

`demo/jtp1-control-tower-v4-demo.mp4`, 1080p, ±144 detik (`npm run demo` dengan `DEMO_OUT`).

## Keterbatasan yang tersisa

- Semua data operasional JTP1 (antrean, utilisasi, revenue) tetap simulasi atau proksi; V4 hanya mengubah tampilan dan menambah konteks eksternal live.
- Prakiraan dan AQI adalah model, bukan sensor di lokasi. Ambang risiko hujan 60% adalah asumsi analis.
- Open-Meteo gratis hanya untuk non-komersial; penggunaan komersial butuh langganan.
- BPS, TomTom, dan sumber berkunci lain belum diintegrasikan (butuh proxy/serverless; lihat `API-RESEARCH.md`).
- Status sumber live hanya per tab browser; tidak ada pemantauan server-side atau riwayat uptime.
- Lisensi Esri World Imagery untuk publikasi umum belum terkonfirmasi sepenuhnya (tetap diberi label di Methodology Center).
- Logo resmi JTP tidak dipakai; foto wahana resmi belum ada (lihat `ASSET-REQUIREMENTS.md`).
- Bundle JS utama ±970 kB (MapLibre terpisah); belum dipecah per rute.
