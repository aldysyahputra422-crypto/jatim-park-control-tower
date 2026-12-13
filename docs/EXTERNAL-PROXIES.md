# Proksi eksternal untuk slot Pending

Kesembilan indikator Pending (V7, V8, V9, A8, R10, C3, C4, M3, M4) tetap berstatus Pending karena data internal pengelola (POS, CRM, laporan keuangan, scan gerbang, UTM) tidak dipublikasikan. Panel proksi di bawah ini diletakkan di samping kartu terkunci, berlabel **Proksi eksternal**, dan tidak pernah dipakai sebagai angka JTP1.

| Slot | Sumber | Yang diukur sumber | Khusus JTP1? | Keputusan | Batasan utama |
|---|---|---|---|---|---|
| V7 Demografi | S21 Hikmah (skripsi UIN Malang, 2016), Tabel 4.1–4.2 | Gender dan usia 105 responden | Ya, survei di JTP1 | Panel proksi | Sampel insidental; teks skripsi menulis 51,0% untuk 62/105, persentase dihitung ulang dari frekuensi |
| V7 Demografi | S22 Febinanda dkk. (JSED 1(2), 2018), Table 3 | Gender, usia, frekuensi, pendamping 100 responden | Ya | Panel proksi | Google Form, hanya ≥ 20 tahun; 86% laki-laki bertolak belakang dengan S21 |
| V8 Asal daerah | Subkelompok lansia JTP1 (UB), Jatim Park 3 (Fokus Bisnis 2025) | Asal responden | Tidak representatif | Tetap Pending | Subkelompok sempit atau taman lain |
| V9 Baru vs ulang | S22 | 10% kunjungan pertama, 90% ulang | Ya | Panel proksi | n=100, tidak acak |
| A8 Preferensi wahana | Ubaya 2008 (layout lama), proyek siswa 2019 (PDF hasil pindai) | – | – | Tetap Pending | Tidak ada ukuran preferensi yang layak |
| R10 Revenue aktual | S23 Laporan Tahunan PJAA 2023 | Pendapatan tiket wahana Rp599.815 jt; pengunjung Dufan 2.238.160, Samudra 1.473.275, Sea World 1.335.082, Atlantis 657.135 | Tidak | Pembanding industri (≈ Rp105.163 per kunjungan wahana) | Taman lain; pembilang bisa mencakup unit lain |
| C3 Rating 365 hari | – | – | – | Tetap Pending | Butuh ulasan bertanggal berizin |
| C4 Sentimen | S24 Ashidqy (skripsi UIN Malang, 2026) | Performa model, tanpa porsi positif/negatif | – | Tetap Pending | Porsi sentimen tidak dilaporkan |
| C5 (slot ulasan publik) | S24 | Ulasan bersentimen per aspek 3A: Atraksi 3.822, Amenitas 1.183, Aksesibilitas 470 dari 4.195 | Tidak, level grup | Panel proksi | Label LLM (kesesuaian pakar 82%); dataset tidak publik |
| M3 Channel, M4 Kampanye | – | – | – | Tetap Pending | Butuh kode channel/UTM di transaksi |

Tidak ada dataset Kaggle khusus JTP1. Jatim Park Group bukan emiten, jadi tidak ada laporan keuangan publik.

## Data sintetis (atas permintaan pemilik proyek)

Saat toggle **Tampilkan simulasi** aktif, kesembilan slot Pending diisi data sintetis dari `src/analytics/synthetic.ts`. Indikator tetap berstatus Pending di inventaris (data asli belum ada); panel berlabel **Simulasi** dengan tanda "Data sintetis · bukan data JTP1". Matikan toggle untuk kembali ke slot terkunci.

| Slot | Cara membangkitkan | Kalibrasi |
|---|---|---|
| V7 | Pengunjung tersimulasi × campuran usia/gender per jenis hari | Usia dewasa ke S21, anak naik di musim libur |
| V8 | Campuran 8 wilayah per jenis hari | Jawa Timur 72% / 68% / 53%, proksi JTP3 64% |
| V9 | Porsi ulang 44% / 37% / 26% per jenis hari | Lebih rendah dari 90% S22 (bias sampel) |
| A8 | Survei sintetis n=400, peluang ∝ porsi penumpang^0,8 × variasi | Proksi antrean wahana |
| R10 | Revenue tersimulasi × (1 − 7% kebocoran) ± 4% bulanan | Asumsi diskon/komplimen |
| C3 | 0,15% pengunjung menulis ulasan; bintang dari distribusi TripAdvisor (S09), lebih buruk di hari puncak; rating ditarik ke 4,0 dengan bobot 50 | S09 |
| C4 | Bintang 4–5 positif, 3 netral, 1–2 negatif; aspek keluhan per jenis hari | S09, S24 |
| M3 | Campuran 5 channel per jenis hari, revenue tiket per hari | Asumsi |
| M4 | 4 kampanye 2023 dengan kode promo, penukaran 6–10%, inkrementalitas 35% | Asumsi |

Jenis hari: hari kerja, akhir pekan/libur nasional/cuti, musim puncak (Lebaran, Nataru, libur sekolah). Semua angka deterministik dan ikut filter global.
