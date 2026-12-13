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
