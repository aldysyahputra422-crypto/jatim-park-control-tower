# Jatim Park 1 · Tourism Analytics Dashboard — Spesifikasi v3 (final)

Status: disetujui untuk implementasi. Audit: 2026-12-10. Revisi metodologi v2 dan v3: 2026-12-10.

Perubahan v3: cuaca reanalysis dan prakiraan dipisah dari observasi, nilai 2018 ditandai terekonstruksi, faktor kalender dipisah per kategori dengan aturan overlap tanpa hitung ganda, simulasi revenue dipisah dari simulasi pengunjung dengan basis harga 2026, kalkulator harga dinamis menjadi benchmark literatur, aturan granularitas filter dan dependensi parameter ditulis.

Perubahan dari v1: pemisahan observasi vs simulasi menjadi prinsip utama, metodologi simulasi pengunjung dan proyeksi ditulis ulang, rasio pers dijadikan parameter skenario, nama indikator yang berpotensi menyesatkan diganti, pusat metodologi diperluas, chip provenance dibuat lebih tenang. Jumlah indikator tetap 54.

---

## 1. Prinsip: observasi terpisah dari simulasi

1. Setiap angka punya satu kelas data. Kelas tampil di chip provenance dan di judul KPI bila angkanya bukan observasi ("Revenue tersimulasi", bukan "Revenue").
2. Halaman analitik dibagi dua blok berurutan: **Observasi** (atas) lalu **Analisis simulasi** (bawah), masing-masing dengan judul blok. Observasi tidak pernah digambar dalam satu seri yang sama dengan simulasi.
3. Grafik yang memuat keduanya (misalnya tahunan observasi + proyeksi) memakai garis padat untuk observasi dan garis putus-putus untuk skenario, dengan legenda tertulis.
4. Filter global "Tampilkan simulasi" (default aktif). Saat nonaktif, hanya blok Observasi yang tampil.
5. Halaman operasional bernama **Simulator Operasional** dan **Simulator Portal Pengunjung**, dengan pita "SIMULASI" permanen di header.

## 2. Data Classification Matrix (deliverable 2)

### 2.1 Kelas data

| Kelas | Kode | Definisi | Boleh diklaim sebagai | Tidak boleh diklaim sebagai |
|---|---|---|---|---|
| **Observasi** | O | Data historis atau publik yang merujuk langsung ke Jatim Park 1, atau fakta resmi untuk tanggalnya (kalender libur) | Fakta dengan sumber dan grade | – |
| **Konteks termodelkan** | K | Keluaran model fisik untuk lokasi Batu, misalnya reanalysis ERA5 dari Open-Meteo | Estimasi kondisi historis lokasi | Pengamatan stasiun di JTP1 |
| **Prakiraan** | F | Prakiraan resmi ke depan, misalnya BMKG 3-jam | Prakiraan dengan waktu terbit | Kondisi yang sudah terjadi |
| **Proksi eksternal** | P | Data taman lain (PortAventura World, Tivoli Gardens) atau temuan penelitian di lokasi lain | Pola referensi | Antrean, utilisasi, downtime, atau efek cuaca aktual JTP1 |
| **Asumsi** | A | Parameter tanpa observasi aktual; default + rentang sensitivitas, bisa diubah | Parameter model | Fakta |
| **Simulasi** | S | Keluaran rumus dari kombinasi kelas di atas | Hasil analisis skenario | Pengukuran aktual |
| **Pending** | – | Indikator tanpa sumber memadai | Slot terdokumentasi + data yang dibutuhkan | Angka apa pun |

Penanda tambahan **Terekonstruksi**: nilai Observasi yang ditafsirkan dari sumber yang ambigu. Tampil di chip sebagai "Observasi · B · terekonstruksi". Saat ini hanya berlaku untuk pengunjung 2018.

Sumber resmi tidak otomatis berarti pengamatan langsung: kelas mengikuti cara data dihasilkan, bukan reputasi penerbitnya.

### 2.2 Tingkat keyakinan (Observasi)

| Grade | Arti |
|---|---|
| A | Dokumen resmi dibaca langsung dari penerbit (BPS, SKB, Dindik, jtp.id) |
| B | Publikasi ilmiah yang mengutip statistik resmi |
| C | Pernyataan manajemen di media; periode dan cakupan terbatas |
| D | Agregat platform publik pada satu waktu akses (snapshot) |

### 2.3 Registri sumber

Tanggal akses semua sumber: 2026-12-10.

| ID | Sumber | Terbit | Kelas · grade | Dipakai untuk | URL |
|---|---|---|---|---|---|
| S01 | Maharani, Sefaverdiana, Rakhmadian. ECODUCATION 6(3), Tabel 1, mengutip BPS Kota Batu | 2024-12-31 | Observasi · B | Pengunjung tahunan JTP1 2018–2023 | https://doi.org/10.33503/ecoducation.v6i3.999 |
| S02 | BPS Kota Batu, tabel pengunjung objek wisata | 2019–2022 | Observasi · A (belum terbaca, diblokir Cloudflare) | Verifikasi S01 | https://batukota.bps.go.id |
| S03 | JatimTIMES, wawancara Marketing & PR JTP Group | 2024-07-04 | Observasi · C | Parameter skenario weekday/weekend (libur sekolah 2024) | https://jatimtimes.com/baca/315568/20240704/014100/pengunjung-padati-tempat-wisata-di-musim-liburan-sekolah-naik-dua-kali-lipat-saat-weekend |
| S04 | SuaraMalang | 2024-07-13 | Observasi · C (level Group) | Konteks libur sekolah | https://malang.suara.com/read/2024/07/13/112008/liburan-sekolah-wisatawan-banjiri-jatim-park-dan-selecta-okupansi-hotel-melejit |
| S05 | Malang Posco Media | 2024-12-26 | Observasi · C (level Group) | Parameter skenario Nataru (+30% / +50%) | https://malangposcomedia.id/libur-natal-2024-jtp-dan-selecta-dibanjiri-pengunjung/ |
| S06 | Ketik.com | 2024-12-30 | Observasi · C (level Group) | Skenario proyeksi turun (−30% 2024) | https://ketik.com/batu/wisata-kuliner/sepanjang-2024-jumlah-kunjungan-wisatawan-jatim-park-group-turun-30-persen |
| S07 | Kompas.com, harga tiket JTP1 | 2026-08-06 | Observasi · C | Harga tiket | https://travel.kompas.com/read/2026/08/06/140000227/berlibur-ke-jatim-park-1-malang-simak-harga-tiket-dan-wahananya- |
| S08 | jtp.id, peta zona JTP1 | 2022 | Observasi · A (nama wahana, jam buka) | Nama wahana, jam 08.30–16.30 | https://jtp.id/jatimpark1/peta/ |
| S09 | TripAdvisor, Jawa Timur Park 1 | snapshot | Observasi · D | Rating 3,9; distribusi bintang n=318 | https://www.tripadvisor.co.id/Attraction_Review-g1237079-d3291951-Reviews-Jawa_Timur_Park_1-Batu_East_Java_Java.html |
| S10 | SKB 3 Menteri libur nasional & cuti bersama 2023 + perubahan kedua (Setkab) | 2022-10-11 / 2023-06-21 | Observasi · A | Kalender libur 2023 | https://setkab.go.id/pemerintah-terbitkan-skb-perubahan-libur-nasional-dan-cuti-bersama-2023-2/ |
| S11 | Dindik Jatim, kalender pendidikan 2022/2023 dan 2023/2024 | 2022 / 2023 | Observasi · A (libur Idul Fitri berstatus "perkiraan") | Libur sekolah 2023 | https://dindik.jatimprov.go.id/pages/kalender-pendidikan |
| S12 | Open-Meteo Historical (reanalysis ERA5), −7,8804 / 112,524 | – | Konteks termodelkan | Hujan harian 2023 jam 08–16, peluang hujan bulanan | https://open-meteo.com/en/docs/historical-weather-api |
| S13 | BMKG prakiraan cuaca adm4 35.79.01.1004 | live, waktu terbit ikut data | Prakiraan | Kartu cuaca simulator | https://data.bmkg.go.id/prakiraan-cuaca/ |
| S14 | Kaggle ayushtankha/hackathon (PortAventura, Tivoli) | – | Proksi eksternal | Kurva antrean, okupansi intraday, kapasitas, downtime, pola hari | https://www.kaggle.com/datasets/ayushtankha/hackathon |
| S15 | Kaggle chadwambles/walt-disney-world-wait-times (CC BY 4.0) | – | Proksi eksternal | Pembanding pola keramaian | https://www.kaggle.com/datasets/chadwambles/walt-disney-world-wait-times |
| J1 | Li & Li, Heliyon 9(7) | 2023 | Proksi eksternal (Shanghai Disney) | Logika Fast-Track | https://doi.org/10.1016/j.heliyon.2023.e18001 |
| J2 | Malasevska dkk., JTTM 37(7) | 2020 | Proksi eksternal (Norwegia) | Rentang uplift harga dinamis 0,5–7,5% | https://doi.org/10.1080/10548408.2020.1835787 |
| J3 | Coles dkk., Current Issues in Tourism | 2026 | Proksi eksternal (Inggris) | Alasan memodelkan cuaca; bukan besaran efek JTP1 | https://doi.org/10.1080/13683500.2026.2644448 |
| J4 | Madianto, JAIC 5(1) | 2021 | Referensi metode | Syarat forecast statistik; MAPE 9% bukan akurasi model ini | https://doi.org/10.30871/jaic.v5i1.3139 |
| J6 | Shaumarli & Nurwitasari, JASTH 7(2) | 2024-09-09 | Referensi metode | Rating disesuaikan 365 hari, sentimen | http://ojs2.pnb.ac.id/index.php/JASTH/article/download/2077/891 |
| J7 | Ashidqy, skripsi UIN Malang | 2026 | Referensi metode | Kerangka 3A | http://etheses.uin-malang.ac.id/88263/ |
| J8 | Maulidah & Bachtiar, JTIIK (JTP3) | 2021-10-21 | Referensi metode | 8 aspek ulasan | https://jtiik.ub.ac.id/index.php/jtiik/en/article/view/4417 |

### 2.3.1 Status akses sumber

Tiap sumber di registri aplikasi (`src/analytics/sources.ts`) membawa `access` dan `accessNote`, hasil pemeriksaan 2026-12-10:

| Status | Arti | Sumber |
|---|---|---|
| Terverifikasi | Isi yang menjadi dasar angka dibaca langsung; kutipan dicatat | S04, S05, S06, S07, S12, S13, S14, S15, J1, J4, J6, J7 |
| Sebagian | Isi dibaca saat audit atau dari cuplikan/abstrak, tetapi halaman terhalang (Cloudflare/proteksi bot/403) saat dicek ulang | S01, S03, S08, S09, S10, S11, J2, J3, J8, S16 |
| Belum terverifikasi | Isi belum pernah terbaca | S02 (tabel BPS) |

**S16 Esri World Imagery** (latar peta Simulator Operasional, bukan data analitik). Atribusi resmi dari metadata layanan: "Esri, Vantor, Earthstar Geographics, and the GIS User Community", ditampilkan di peta. Lisensi: Esri Master License Agreement. Layer tidak boleh diekspor untuk offline. Kesesuaian pemakaian di luar aplikasi ArcGIS untuk publikasi publik belum dikonfirmasi ke Esri, sehingga statusnya "Sebagian" dan tercatat sebagai batasan.

### 2.4 Klasifikasi per kelompok data

| Data | Kelas | Grade | Catatan |
|---|---|---|---|
| Pengunjung tahunan 2019–2023 | Observasi | B | Dari Tabel 1 S01 |
| Pengunjung 2018 = 403.960 | Observasi · terekonstruksi | B | Jurnal menulis "403,96"; 403.960 adalah satu-satunya nilai yang cocok dengan rata-rata 434.745 di jurnal. Belum diverifikasi langsung dari BPS |
| Pengunjung harian, mingguan, bulanan | Simulasi | – | Distribusi dari total tahunan observasi |
| Weekday 1.000–1.200, weekend ±2× | Observasi (sebagai klaim) → **parameter skenario** | C | Periode libur sekolah 2024; tidak diberlakukan sepanjang tahun |
| Nataru +30% / +50% | Observasi (klaim) → parameter skenario | C | Level JTP Group, Desember 2024 |
| Kalender libur nasional, cuti bersama, libur sekolah 2023 | Observasi | A | |
| Hujan harian Batu 2023 | Konteks termodelkan | – | Reanalysis ERA5; 64 hari dengan ≥10 mm pada jam 08–16 |
| Prakiraan cuaca simulator | Prakiraan | – | BMKG; tidak dipakai untuk analisis historis |
| Harga tiket | Observasi | C | Harga berlaku 2026; menjadi basis harga simulasi revenue, bukan harga 2023 |
| Nama wahana, jam buka | Observasi | A | |
| Pembagian zona, indoor/outdoor | Asumsi | – | Bukan pembagian resmi |
| Posisi wahana di peta | Asumsi (ilustratif) | – | Ditandai "posisi ilustratif" |
| Antrean, okupansi intraday, kapasitas, downtime | Proksi eksternal | – | PortAventura/Tivoli |
| Efek hujan −10,7% | Proksi eksternal | – | Dari PortAventura/Tivoli |
| Mix tiket, belanja F&B/merch, Fast-Track, voucher | Asumsi | – | |
| Revenue, per-capita, Revenue at Risk, funnel | Simulasi | – | |
| Rating 3,9, distribusi bintang | Observasi | D | Snapshot; teks ulasan tidak disalin |
| Feedback di portal pengunjung | Simulasi | – | Disimpan terpisah dari ulasan publik |
| Demografi, asal, frekuensi, channel, kampanye, sentimen, rating 365 hari, preferensi, revenue aktual | Pending | – | Lihat bagian 3 |

## 3. Revised Traceability Matrix (deliverable 1)

Kelas: **O** Observasi · **K** Konteks termodelkan · **F** Prakiraan · **P** Proksi eksternal · **A** Asumsi · **S** Simulasi · **–** Pending.
Status: **Ada** (di MVP, diperbarui ke aturan v2) · **Baru** · **Pending data** (slot dibangun, panel "Belum tersedia").

| # | Indikator (nama tampil) | Referensi | Kelas | Komponen | Status |
|---|---|---|---|---|---|
| **Visitor Analytics** |||||
| V1 | Pengunjung tahunan (observasi; 2018 terekonstruksi) | S01, J5 | O·B | Ringkasan: KPI + line 2018–2023 | Baru |
| V2 | Pertumbuhan YoY (observasi) | S01 | O·B | KPI delta + tabel | Baru |
| V3 | Distribusi harian/mingguan/bulanan tersimulasi | S01, S10–S12 | S | Pengunjung: line harian + agregasi, pita 3 skenario | Baru |
| V4 | Pemulihan pasca-COVID 2020–2023 | S01 | O·B | Anotasi pada line tahunan | Baru |
| V5 | Proyeksi kunjungan (skenario) · forecast statistik: slot pending | J4, S06 | S / – | Pengunjung: line observasi + kipas skenario; panel forecast terkunci | Baru |
| V6 | Segmen tiket tersimulasi | Asumsi mix | A·S | Stacked bar | Baru |
| V7 | Demografi usia/gender | master | – | Panel pending: data POS/CRM | Pending data |
| V8 | Asal daerah | master | – | Panel peta pending: domisili di tiket/POS | Pending data |
| V9 | Frekuensi kunjungan baru vs ulang | master | – | Panel pending: ID pelanggan/CRM | Pending data |
| V10 | Rombongan bus (simulator) | MVP | A·S | Simulator + tabel kedatangan | Ada |
| V11 | Pengunjung aktif (simulator) | MVP | S | KPI simulator | Ada |
| **Attraction & Experience** |||||
| A1 | Daftar wahana, zona usulan | S08 | O (nama) · A (zona) | Wahana: tabel master | Ada |
| A2 | Rider share tersimulasi | S14 | P·S | Bar terurut | Baru |
| A3 | Pola antrean rata-rata & P90 (proksi) | S14, J1 | P | Bar + tabel | Ada |
| A4 | Heatmap pola antrean jam × wahana (proksi) | S14 | P | Heatmap | Baru |
| A5 | Pola utilisasi kapasitas (proksi) | S14 | P | Bar + kolom tabel | Baru |
| A6 | Kategori wahana & indoor/outdoor | Asumsi | A | Filter + stacked bar | Baru |
| A7 | Pola downtime (proksi) | S14 | P | Tabel + bar | Baru |
| A8 | Preferensi pengunjung per wahana | master | – | Panel pending: survei/scan gerbang wahana | Pending data |
| A9 | Detail wahana (drill-through) | gabungan | per elemen | Panel detail | Baru |
| **Ticketing & Revenue** |||||
| R1 | Harga tiket per kategori & hari | S07 | O·C | Tabel harga | Ada |
| R2 | Revenue tiket tersimulasi · basis harga 2026 | S01, S07, asumsi | S | Line + KPI | Baru |
| R3 | Komposisi revenue tersimulasi · basis harga 2026 | Asumsi | A·S | Stacked bar | Ada |
| R4 | Kontribusi kategori tiket tersimulasi · basis harga 2026 | Asumsi | A·S | Bar 100% | Baru |
| R5 | Per-capita spending tersimulasi · basis harga 2026 | Asumsi | A·S | KPI | Ada |
| R6 | Weekday vs weekend: harga (observasi) + volume (simulasi) | S07, S03 | O·C / S | Grouped bar, dua seri berlabel | Baru |
| R7 | Benchmark literatur harga dinamis (kalkulator simulasi) | J2 | P·A·S | Kalkulator dengan asumsi tertulis; 0,5–7,5% tampil sebagai benchmark | Baru |
| R8 | Revenue at Risk (simulator · basis harga 2026) | MVP | S | KPI simulator | Ada |
| R9 | Estimasi partisipasi journey (bukan tracking individu) | Asumsi | A·S | Funnel berlabel estimasi | Ada |
| R10 | Revenue aktual JTP1 | master | – | Catatan di KPI revenue | Pending data |
| **Operational** |||||
| O1 | Status RAG wahana (simulator) | MVP | S | Simulator Operasional: peta + matriks | Ada |
| O2 | Antrean rata-rata (simulator) | MVP | S | KPI simulator | Ada |
| O3 | Distribusi pengunjung per zona per jam tersimulasi | S14, asumsi | S | Stacked area | Baru |
| O4 | Kapasitas vs beban tersimulasi | S14, asumsi | P·A·S | Bullet chart per wahana | Baru |
| O5 | Simulator cuaca & bus (kartu cuaca: prakiraan BMKG) | MVP, S13 | F·S | Kontrol simulator | Ada |
| O6 | Aksi taktis + buku aksi (simulator) | J1, J2 | S | Simulator + tabel | Ada |
| O7 | Event log, replay, sinkron tab | MVP | – (infrastruktur) | Infrastruktur | Ada |
| **Customer Experience** |||||
| C1 | Rating publik TripAdvisor | S09 | O·D | KPI dengan tanggal akses | Baru |
| C2 | Distribusi bintang publik | S09 | O·D | Bar horizontal n=318 | Baru |
| C3 | Rating disesuaikan 365 hari | J6 | – | Panel pending: ulasan bertanggal berizin | Pending data |
| C4 | Sentimen & porsi ulasan negatif | J6, J7 | – | Panel pending: teks ulasan berizin | Pending data |
| C5 | Aspek keluhan dari feedback portal (simulasi) · aspek ulasan publik: slot pending | J7, J8 | S / – | Bar per aspek 8 kategori, blok terpisah dari C1–C2 | Baru |
| C6 | Feedback & service recovery (simulasi) | MVP | S | Simulator Portal + tabel | Ada |
| C7 | Skor kepuasan (simulator) | MVP | S | KPI simulator | Ada |
| **Marketing & Promotion** |||||
| M1 | Flash Voucher tersimulasi | MVP | A·S | Tabel klaim & uplift | Ada |
| M2 | Fast-Track tersimulasi | J1 | A·S | KPI + line | Baru |
| M3 | Channel akuisisi | master | – | Panel pending: kode channel di POS | Pending data |
| M4 | Performa kampanye | master | – | Panel pending: UTM/kode promo | Pending data |
| **Temporal & Seasonal** |||||
| T1 | Pola hari-dalam-minggu (parameter skenario) | S03, S14 | A (dari O·C dan P) | Bar 7 hari per skenario | Baru |
| T2 | Pola bulanan tersimulasi | S10–S12 | S | Line bulanan + pita skenario | Baru |
| T3 | Libur nasional, cuti bersama, Lebaran, Nataru 2023 | S10, S05 | O·A (kalender) · A (efek) | Kalender heatmap 365 hari | Baru |
| T4 | Libur sekolah Jatim 2023 | S11 | O·A (kalender) · A (efek) | Anotasi kalender | Baru |
| T5 | Peluang hujan per bulan, Batu (reanalysis) | S12 | K | Bar | Ada |
| T6 | Hujan vs pengunjung: pola proksi · JTP1 empiris: slot pending | S14, S12, J3 | P·K / – | Scatter proksi + panel pending | Baru |

**Rekap:** 54 indikator · 18 Ada · 27 Baru · 9 Pending data. Tiga indikator Baru memiliki sub-komponen pending yang tampil sebagai panel terkunci: V5 (forecast statistik), C5 (aspek ulasan publik), T6 (efek hujan empiris JTP1).


## 4. Simulation Methodology (deliverable 3)

### 4.1 Distribusi pengunjung harian 2023 (simulasi pengunjung)

Tujuan: menyebar total tahunan observasi ke 365 hari tanpa mengubah totalnya. Semua keluaran berlabel "Pengunjung tersimulasi 2023". Simulasi ini tidak memakai harga.

\[ w_d = B(d)\cdot E(d)\cdot R(d) \]
\[ V_d = \operatorname{round}_{LR}\!\left(737.650\cdot\frac{w_d}{\sum_{d'} w_{d'}}\right),\qquad \sum_d V_d = 737.650 \]

- \(B(d)\): faktor hari dasar. Sabtu/Minggu = parameter weekend, Senin–Jumat = 1.
- \(E(d)\): **satu** faktor kategori kalender per hari, dipilih dengan urutan prioritas di 4.1.2. Kategori lain pada hari yang sama diabaikan.
- \(R(d)\): faktor hujan, berlaku independen bila hujan reanalysis ≥10 mm pada jam 08–16.
- `round_LR` = pembulatan largest-remainder, sehingga total tepat 737.650.

#### 4.1.1 Parameter (semua Asumsi kecuali disebut lain)

| Parameter | Berlaku pada | Datar | Moderat (default) | Tajam | Asal nilai |
|---|---|---|---|---|---|
| Weekend biasa \(B\) | Sabtu, Minggu | 1,25 | 1,60 | 2,00 | Datar = proksi S14 (1,25–1,33); Tajam = klaim S03 (libur sekolah 2024, level JTP1); Moderat = asumsi tengah |
| Libur nasional | 12 hari libur nasional di luar jendela Lebaran/Nataru, hanya Senin–Jumat | 1,20 | 1,40 | 1,70 | Asumsi |
| Cuti bersama | 5 hari cuti bersama di luar jendela Lebaran/Nataru, hanya Senin–Jumat | 1,10 | 1,30 | 1,50 | Asumsi |
| Libur sekolah | Hari libur sekolah Jatim di luar jendela Lebaran/Nataru | 1,15 | 1,30 | 1,50 | Asumsi |
| Lebaran | 19–25 Apr 2023 (cuti bersama + Idul Fitri, S10) | 1,20 | 1,50 | 1,90 | Asumsi |
| Nataru, weekday | 1 Jan 2023 dan 22–31 Des 2023, Senin–Jumat | 1,15 | 1,30 | 1,45 | Moderat = klaim S05 (+30%, level Group, Nataru 2024) |
| Nataru, weekend | Jendela Nataru, Sabtu/Minggu (dikalikan dengan \(B\)) | 1,25 | 1,50 | 1,75 | Moderat = klaim S05 (+50% vs weekend biasa) |
| Ramadan | 23 Mar–20 Apr 2023 di luar kategori lain | 0,90 | 0,75 | 0,60 | Asumsi |
| Hujan \(R\) | Hari hujan ≥10 mm jam 08–16 (64 hari) | 0,95 | 0,893 | 0,85 | Moderat = proksi S14 (−10,7%) |

Setiap parameter dapat diubah satu per satu; preset Datar/Moderat/Tajam mengisi semuanya sekaligus dan berfungsi sebagai rentang sensitivitas.

#### 4.1.2 Aturan overlap kalender

Urutan prioritas \(E(d)\): **Lebaran → Nataru → libur nasional → cuti bersama → libur sekolah → Ramadan → hari biasa (1,0)**.

| Situasi | Perlakuan | Alasan |
|---|---|---|
| Libur nasional/cuti bersama jatuh di Sabtu/Minggu | \(E = 1\), hanya \(B\) weekend | Hari itu sudah hari libur; tidak dihitung dua kali |
| Hari di jendela Lebaran atau Nataru yang juga libur sekolah, libur nasional, atau cuti bersama | Hanya faktor Lebaran/Nataru | Faktor jendela sudah mewakili musim liburnya |
| Libur sekolah Idul Fitri 17–29 Apr | 17–18 dan 26–29 Apr = libur sekolah; 19–25 Apr = Lebaran | Satu faktor per hari |
| Ramadan bertemu kategori lain | Kategori lain menang | Ramadan hanya berlaku pada hari tanpa kategori |
| Hujan | Selalu dikalikan | Variabel cuaca, bukan kalender |
| Weekend di jendela Nataru | \(B \times\) Nataru weekend | Klaim S05 relatif terhadap weekend biasa |

Hitungan hari 2023 per kategori: Lebaran 7 · Nataru 11 · libur nasional 12 · cuti bersama 5 · libur sekolah 23 · Ramadan 23 · hari biasa 284. Jumlah 365.

Pemeriksaan otomatis (unit test):
- \(\sum V_d = 737.650\) untuk setiap preset dan setiap kombinasi parameter acak dalam rentang.
- Tidak ada \(V_d \le 0\).
- Setiap hari tepat satu kategori; hitungan kategori sama dengan tabel di atas.
- Rata-rata weekday dan weekend biasa dilaporkan dan dibandingkan dengan klaim S03 hanya sebagai uji kewajaran, bukan kalibrasi.

Hasil uji kewajaran dari engine TypeScript (unit test `check 1`; hari biasa = kategori model "biasa", 284 hari):

| Preset | Rata-rata weekday biasa | Rata-rata weekend biasa | Hari terendah | Hari tertinggi | Total |
|---|---|---|---|---|---|
| Datar | 1.853 | 2.320 | 1.596 (24 Mar, Ramadan, hujan) | 2.916 (1 Jan, Nataru weekend) | 737.650 |
| Moderat | 1.667 | 2.676 | 1.133 (3 Apr, Ramadan, hujan) | 4.061 (1 Jan, Nataru weekend) | 737.650 |
| Tajam | 1.485 | 2.982 | 773 (24 Mar, Ramadan, hujan) | 5.762 (23 Apr, Lebaran weekend) | 737.650 |

#### 4.1.3 Kategori kalender asli vs kategori model

Setiap hari menyimpan dua hal:
- `calendar`: semua kategori kalender asli yang berlaku (misalnya 22 Apr = Lebaran, libur nasional, libur sekolah).
- `category`: satu kategori yang dipakai model, hasil aturan prioritas di atas.

Filter kategori hari secara default memakai kategori kalender asli, sehingga tidak ada informasi yang hilang; pengguna bisa beralih ke kategori model. Kalender (T3) dan tabel harian menampilkan keduanya di kolom terpisah. Methodology Center menampilkan jumlah hari per kategori untuk kedua bacaan; hanya kategori model yang dijumlahkan menjadi 365.

Ketegangan data yang terlihat: total 2023 (rata-rata ±2.021/hari) lebih tinggi daripada klaim S03 untuk 2024 (weekday 1.000–1.200, weekend ±2×, setara ±1.300/hari). Penjelasan yang mungkin, tanpa bisa dipastikan: kunjungan 2024 memang turun (S06 menyebut −30% untuk Group), klaim pers adalah angka kasar, atau definisi "pengunjung" berbeda. Dashboard menampilkan ketegangan ini di Methodology Center dan tidak memaksa simulasi 2023 mengikuti angka 2024.

### 4.2 Turunan pengunjung

| Keluaran | Rumus | Kelas input |
|---|---|---|
| Pengunjung per jam | \(V_d \times\) kurva okupansi intraday S14 (32 slot × 15 menit) | S × P |
| Rider share wahana | \(\text{kapasitas proksi}_r \times \text{okupansi proksi}_r / \sum\) | P |
| Estimasi partisipasi journey | \(V_d \times\) peluang partisipasi tiap tahap (asumsi) | S × A |
| Simulator Operasional | Engine MVP; pengunjung dasar = \(V_d\) hari terpilih, menggantikan default 6.000 | S |

### 4.4 Simulasi revenue (terpisah dari simulasi pengunjung)

Simulasi revenue adalah lapisan kedua di atas \(V_d\). Semua keluaran berlabel **"Revenue tersimulasi · basis harga 2026"** dan disertai catatan "Bukan laporan revenue historis 2023".

| Keluaran | Rumus | Kelas input |
|---|---|---|
| Revenue tiket hari \(d\) | \(V_d \sum_k \text{mix}_k \cdot \text{harga}^{2026}_k(\text{tipe hari})\) | S × A × O |
| Tipe harga | Weekend dan semua hari dengan kategori kalender selain Ramadan memakai harga weekend | A |
| Revenue F&B / merch | \(V_d \times (\text{F\&B}/\text{orang} + \text{merch}/\text{orang})\) | S × A |
| Per-capita | revenue total / \(V_d\) | S |

Parameter tambahan: indeks harga terhadap 2026, default 1,00 (tanpa penyesuaian). Pengguna yang ingin mendekati harga 2023 dapat menurunkannya; nilainya tetap Asumsi.

### 4.5 Kalkulator benchmark harga dinamis

J2 melaporkan potensi kenaikan **revenue** 0,5–7,5% dari harga dinamis pada industri ski Norwegia. Angka ini bukan kenaikan harga tiket dan bukan koefisien JTP1.

| Input | Default | Kelas |
|---|---|---|
| Basis revenue tiket tersimulasi (rentang tanggal terpilih) | dari 4.4 | S |
| Uplift revenue yang diasumsikan | 2,0% (pengguna memilih; garis bantu 0,5% dan 7,5% dari J2) | A, benchmark P |
| Porsi hari yang memakai harga dinamis | 100% | A |

Keluaran: \(\Delta = \text{basis} \times \text{porsi} \times \text{uplift}\), berlabel "Simulasi · benchmark literatur". Kalkulator menampilkan semua input di atas di samping hasil.

### 4.3 Pemakaian proksi eksternal

- Data PortAventura/Tivoli hanya memberi bentuk kurva dan rasio. Judul grafik selalu memuat kata "pola" atau "proksi", contoh: "Pola antrean per jam (proksi PortAventura/Tivoli)".
- Skala antrean memakai pengali skenario Rendah / Moderat / Tinggi (0,7 / 1,0 / 1,3) terhadap median proksi, dapat diubah.
- Musiman bulanan Eropa dari dataset Kaggle **tidak dipakai**; musim JTP1 berasal dari kalender Indonesia dan hujan Batu.
- Efek cuaca dari J3 dan S14 ditulis sebagai "skenario berbasis penelitian eksternal", bukan dampak empiris JTP1.

## 5. Forecasting Methodology (deliverable 4)

| Lapisan | Isi | Tampilan | Status |
|---|---|---|---|
| Historical Observation | Pengunjung tahunan 2018–2023, n = 6, dengan putus struktural COVID 2020–2021 | Garis padat + titik | Dibangun |
| Scenario Projection | \(P_{2024} = V_{2023}(1+g_{2024})\), lalu \(P_{y+1} = P_y(1+g)\) sampai 2026 | Kipas putus-putus berlabel "Proyeksi skenario, bukan forecast" | Dibangun |
| Statistical Forecast | Model statistik dengan interval prediksi | Panel terkunci berisi syarat data | Pending |

Parameter skenario proyeksi (dapat diubah):

| Skenario | \(g_{2024}\) | \(g\) 2025–2026 | Dasar |
|---|---|---|---|
| Turun | −30% | 0% | S06: penurunan level Group 2024; belum tentu berlaku untuk JTP1 |
| Datar | 0% | 0% | Asumsi |
| Naik | +5% | +5% | Asumsi |

Forecast statistik baru diaktifkan bila tersedia:
- ≥36 observasi bulanan berurutan JTP1, atau ≥2 tahun data harian;
- 2020–2021 ditangani sebagai intervensi atau dikeluarkan dan didokumentasikan;
- backtest holdout 12 bulan terakhir, dengan MAPE dan MASE terhadap baseline seasonal-naive;
- interval prediksi 80% / 95%.

Holt-Winters tidak dilatih pada seri simulasi. MAPE 9% dari J4 hanya tampil sebagai referensi literatur, bukan akurasi model dashboard.

## 6. Revised Information Architecture (deliverable 5)

Shell: rail kiri, filter bar global, konten grid 12 kolom. Setiap halaman analitik: blok **Observasi** lalu blok **Analisis simulasi**.

| Halaman | Blok Observasi | Blok Analisis simulasi | Slot pending |
|---|---|---|---|
| Ringkasan Eksekutif | V1, V2, V4, C1, R1 (ringkas) | V3 bulanan, R2, R5, A2 teratas, 3 insight (masing-masing menyebut kelas datanya) | – |
| Pengunjung | V1, V4 | V3, V5 skenario, V6, T1, V10 | V5 forecast, V7, V8, V9 |
| Wahana | A1 (nama) | A2, A3, A4, A5, A6, A7, A9 | A8 |
| Revenue & Tiket | R1, R6 harga | R2, R3, R4, R5, R6 volume, R7, R9 | R10 |
| Operasional & CX | C1, C2 | O3, O4, A7, C5 (feedback simulasi, blok sendiri) | C3, C4, C5 publik |
| Pemasaran & Musim | T3, T4, T5 | T1, T2, T6 proksi, M1, M2 | M3, M4, T6 JTP1 |
| Simulator Operasional | Cuaca BMKG live (O·A) | O1, O2, O5, O6, V11, R8, C7 | – |
| Simulator Portal Pengunjung | – | C6, voucher, rute | – |
| Data Confidence & Methodology Center | registri sumber, kelas, grade | registri indikator, parameter, skenario, riwayat parameter | daftar data yang dibutuhkan |

Filter global: periode, kategori kalender (hari biasa/weekend/libur nasional/cuti bersama/libur sekolah/Lebaran/Nataru/Ramadan), preset skenario (Datar/Moderat/Tajam), kategori tiket, zona, wahana, indoor/outdoor, tampilkan simulasi. Cross-filter dari klik bar/sel; reset satu tombol; state di URL hash; ekspor CSV setiap tabel dengan kolom kelas data.

Aturan granularitas periode:

| Granularitas visual | Data | Perilaku filter periode |
|---|---|---|
| Tahunan | Observasi 2018–2023, proyeksi 2024–2026 | Filter memilih rentang tahun. Bila pengguna memilih rentang harian di 2023, visual tahunan menyorot 2023 dan menampilkan catatan "Visual tahunan; filter harian tidak berlaku" |
| Harian / mingguan / bulanan | Simulasi 2023 | Filter memilih rentang tanggal dalam 2023. Bila rentang tahun tidak memuat 2023, visual menampilkan keadaan kosong "Simulasi harian hanya tersedia untuk 2023" |
| Per jam / per wahana | Simulasi per hari terpilih | Mengikuti tanggal tunggal; default hari dengan \(V_d\) tertinggi dalam rentang |

Parameter: semua visual membaca satu state turunan yang dihitung ulang dari parameter (selector memoized). Setiap indikator di registri mencantumkan parameter yang memengaruhinya; unit test memastikan perubahan tiap parameter mengubah semua visual yang bergantung padanya.

## 7. Data Confidence & Methodology Center

| Bagian | Isi |
|---|---|
| Registri sumber | ID, judul, penerbit, URL, tanggal terbit, tanggal akses, kelas, grade, indikator pemakai |
| Registri indikator | 54 baris: definisi, rumus, parameter, kelas input, batasan, status validasi (Tervalidasi sumber / Uji kewajaran / Belum tervalidasi / Pending) |
| Parameter & skenario | Semua parameter bagian 4–5 dengan default, rentang, asal nilai |
| Riwayat parameter | Waktu, parameter, nilai lama → baru, preset aktif; tersimpan di event log (localStorage). Reset per parameter dan reset semua; reset tercatat sebagai entri riwayat; diuji di Playwright |
| Dependensi parameter | Per parameter: indikator dan visual yang ikut berubah |
| Aturan kalender | Tabel prioritas dan overlap 4.1.2 dan daftar tanggal per kategori |
| Batasan | Daftar bagian 9 |
| Data yang dibutuhkan | Untuk 9 indikator pending + 3 sub-komponen: data apa, dari siapa, format minimum |

Chip provenance: pill 20px, teks 11px abu ("Observasi · B", "Observasi · B · terekonstruksi", "Konteks termodelkan", "Prakiraan", "Proksi", "Asumsi", "Simulasi", "Pending"), titik 6px berwarna desaturasi di kiri, tanpa border berwarna pada kartu. Klik membuka drawer kanan berisi sumber, tanggal, rumus, parameter, batasan, dan tautan ke baris registri.

## 8. Design system

Tetap seperti v1 dengan dua perubahan: border kiri berwarna per kartu dihapus (diganti chip), dan blok Observasi/Simulasi dipisah dengan judul blok + hairline.

- Latar `#F6F7F5`, kartu putih, hairline `rgba(20,24,20,.10)`, radius 8.
- Inter Variable 12/13/15/20/28/40, `tabular-nums` rata kanan.
- Tinta data slate `#3F4A44`; 5 warna seri desaturasi; lime `#B8E04A` hanya untuk filter/seleksi aktif.
- Observasi = garis padat; simulasi/skenario = putus-putus atau isian bertekstur.
- Status RAG `#2F8F5B` / `#C99A1E` / `#C2412D`, tutup arang bergaris, selalu dengan kata/ikon.
- Breakpoint 1440 / 1024 / 768 / 390; di HP rail menjadi tab bar bawah dan tabel menjadi kartu baris.

## 9. Methodological limitations (deliverable 6)

1. Satu-satunya observasi pengunjung JTP1 adalah total tahunan 2018–2023 (grade B), belum dicocokkan langsung dengan tabel BPS.
2. Nilai 2018 (403.960) terekonstruksi dari "403,96" berdasarkan konsistensi rata-rata, belum diverifikasi dari BPS.
3. Semua angka harian, bulanan, per jam, per wahana, dan revenue adalah simulasi.
4. Rasio weekday/weekend dari pers hanya berlaku untuk libur sekolah 2024 dan dipakai sebagai batas preset Tajam.
5. Klaim Nataru dan penurunan 2024 adalah level JTP Group, bukan JTP1, dan hanya dipakai untuk kategori Nataru dan skenario proyeksi Turun.
6. Faktor libur nasional, cuti bersama, libur sekolah, Lebaran, dan Ramadan adalah asumsi tanpa observasi.
7. Jendela Lebaran dan Nataru ditetapkan dari SKB dan kalender sekolah; efek sebelum dan sesudah jendela tidak dimodelkan.
8. Libur sekolah Idul Fitri 2023 berstatus "perkiraan" di kalender Dindik.
9. Hujan berasal dari reanalysis ERA5 (konteks termodelkan), bukan stasiun di lokasi; ambang 10 mm adalah pilihan model.
10. Kartu cuaca simulator memakai prakiraan BMKG, bukan pengamatan.
11. Efek hujan −10,7% berasal dari PortAventura/Tivoli; J3 dari atraksi Inggris.
12. Pola antrean, kapasitas, okupansi, dan downtime berasal dari taman Eropa dengan wahana berbeda; pemetaan wahana adalah analogi.
13. Revenue tersimulasi memakai harga 2026 untuk pengunjung tersimulasi 2023; ini bukan revenue historis 2023.
14. Mix tiket, belanja F&B/merch, Fast-Track, voucher, indeks harga, dan partisipasi journey adalah asumsi.
15. Revenue aktual tidak dipublikasikan; tidak ada validasi revenue.
16. Uplift 0,5–7,5% adalah potensi kenaikan revenue di industri ski Norwegia, dipakai hanya sebagai benchmark.
17. Rating TripAdvisor adalah snapshot dengan n kecil (318) dan sampel yang memilih sendiri.
18. Feedback portal pengunjung adalah simulasi dan tidak mewakili opini nyata.
19. Tidak ada forecast statistik; proyeksi adalah skenario.
20. Pembagian zona dan posisi wahana di peta bersifat ilustratif.
21. Citra satelit Esri dipakai dengan atribusi resmi untuk portofolio non-komersial, di bawah Esri Master License Agreement; kesesuaian pemakaian di luar aplikasi ArcGIS untuk publikasi publik belum dikonfirmasi ke Esri.
22. Data 2020–2021 terdampak penutupan COVID; tidak dipakai untuk distribusi harian.
23. Simulasi harian hanya untuk 2023, karena hanya kalender 2023 yang sudah diverifikasi.
24. Total 2023 (±2.021/hari) tidak cocok dengan klaim pers 2024 (±1.300/hari); penyebabnya belum bisa dipastikan.
25. Satu sumber belum terverifikasi (S02) dan sembilan sumber hanya terverifikasi sebagian karena halaman terhalang saat dicek ulang (bagian 2.3.1).

## 10. Keputusan metodologis (final)

Status semua keputusan: disetujui user pada review v2 dan v3.

| # | Keputusan | Ketetapan |
|---|---|---|
| D1 | Tahun simulasi harian | 2023 saja |
| D2 | Preset default | Moderat |
| D3 | Overlap kalender | Satu kategori per hari dengan prioritas Lebaran → Nataru → libur nasional → cuti bersama → libur sekolah → Ramadan; libur di weekend tidak diberi faktor tambahan; hujan selalu dikalikan |
| D4 | Ramadan | Faktor tersendiri, default 0,75 |
| D5 | Hari hujan | ≥10 mm pada jam 08–16, reanalysis ERA5 |
| D6 | Proyeksi 2024–2026 | Turun −30% / Datar 0% / Naik +5% |
| D7 | Harga di hari kategori kalender | Harga weekend, kecuali Ramadan |
| D8 | Nilai 2018 | 403.960, berlabel terekonstruksi |
| D9 | Rating TripAdvisor | Hanya agregat, dengan tanggal akses |
| D10 | Peta | Citra Esri + label "posisi ilustratif" |
| D11 | Toggle "Tampilkan simulasi" | Default aktif |
| D12 | Kelas cuaca | Open-Meteo = konteks termodelkan; BMKG = prakiraan |
| D13 | Kategori kalender | Weekend, libur nasional, cuti bersama, libur sekolah, Lebaran, Nataru (weekday & weekend), Ramadan, masing-masing parameter dengan rentang |
| D14 | Revenue | Lapisan terpisah, basis harga 2026, indeks harga default 1,00, label "bukan laporan revenue historis 2023" |
| D15 | Harga dinamis | Kalkulator benchmark; uplift revenue asumsi default 2,0%; 0,5–7,5% sebagai garis bantu literatur |
| D16 | Granularitas filter | Aturan tabel di bagian 6 |

## 11. Rencana implementasi

1. Data: `tools/data/build_analytics.py` → `src/data/analytics/` (tahunan, kalender 2023, hujan harian 2023, profil proksi, rating, registri sumber).
2. Engine `src/analytics/`: distribusi harian (4.1), turunan (4.2), proyeksi (5), filter & agregasi; unit test untuk total, positivitas, skenario, filter.
3. Shell, filter global, chip + drawer provenance, Methodology Center.
4. Enam halaman analitik, Simulator Operasional (peta satelit), Simulator Portal Pengunjung.
5. QA: build, unit, Playwright (filter, cross-filter, drill-through, console bersih, tanpa overflow di 4 lebar), video demo.
