import type { DataClass, Grade } from './classes';

export const ACCESS_DATE = '2026-12-10';

export interface SourceEntry {
  id: string;
  title: string;
  publisher: string;
  published: string;
  cls: DataClass | 'Referensi metode';
  grade?: Grade;
  usedFor: string;
  url: string;
  note?: string;
}

export const SOURCES: SourceEntry[] = [
  { id: 'S01', title: 'Dampak Pengunjung Objek Wisata Jatim Park 1 terhadap Tingkat Pengangguran Masyarakat Kota Batu (Tabel 1, mengutip BPS Kota Batu)', publisher: 'Maharani, Sefaverdiana, Rakhmadian · ECODUCATION 6(3)', published: '2024-12-31', cls: 'Observasi', grade: 'B', usedFor: 'Pengunjung tahunan JTP1 2018–2023', url: 'https://doi.org/10.33503/ecoducation.v6i3.999', note: 'Nilai 2018 tertulis "403,96"; dibaca 403.960 (terekonstruksi).' },
  { id: 'S02', title: 'Jumlah pengunjung objek wisata menurut tempat wisata di Kota Batu', publisher: 'BPS Kota Batu', published: '2019–2022', cls: 'Observasi', grade: 'A', usedFor: 'Verifikasi S01 (belum terbaca)', url: 'https://batukota.bps.go.id', note: 'Halaman tabel menampilkan verifikasi Cloudflare saat diakses otomatis; belum dibaca langsung.' },
  { id: 'S03', title: 'Pengunjung padati tempat wisata di musim liburan sekolah, naik dua kali lipat saat weekend', publisher: 'JatimTIMES', published: '2024-07-04', cls: 'Observasi', grade: 'C', usedFor: 'Batas preset Tajam untuk weekend; uji kewajaran', url: 'https://jatimtimes.com/baca/315568/20240704/014100/pengunjung-padati-tempat-wisata-di-musim-liburan-sekolah-naik-dua-kali-lipat-saat-weekend', note: 'Klaim manajemen untuk periode libur sekolah 2024.' },
  { id: 'S04', title: 'Liburan sekolah, wisatawan banjiri Jatim Park dan Selecta', publisher: 'SuaraMalang', published: '2024-07-13', cls: 'Observasi', grade: 'C', usedFor: 'Konteks libur sekolah (level Group)', url: 'https://malang.suara.com/read/2024/07/13/112008/liburan-sekolah-wisatawan-banjiri-jatim-park-dan-selecta-okupansi-hotel-melejit' },
  { id: 'S05', title: 'Libur Natal 2024, JTP dan Selecta dibanjiri pengunjung', publisher: 'Malang Posco Media', published: '2024-12-26', cls: 'Observasi', grade: 'C', usedFor: 'Faktor Nataru moderat (+30% weekday, +50% weekend)', url: 'https://malangposcomedia.id/libur-natal-2024-jtp-dan-selecta-dibanjiri-pengunjung/', note: 'Level JTP Group.' },
  { id: 'S06', title: 'Sepanjang 2024 jumlah kunjungan wisatawan Jatim Park Group turun 30 persen', publisher: 'Ketik.com', published: '2024-12-30', cls: 'Observasi', grade: 'C', usedFor: 'Skenario proyeksi Turun', url: 'https://ketik.com/batu/wisata-kuliner/sepanjang-2024-jumlah-kunjungan-wisatawan-jatim-park-group-turun-30-persen', note: 'Level JTP Group.' },
  { id: 'S07', title: 'Berlibur ke Jatim Park 1 Malang, simak harga tiket dan wahananya', publisher: 'Kompas.com', published: '2026-08-06', cls: 'Observasi', grade: 'C', usedFor: 'Harga tiket (basis harga 2026)', url: 'https://travel.kompas.com/read/2026/08/06/140000227/berlibur-ke-jatim-park-1-malang-simak-harga-tiket-dan-wahananya-' },
  { id: 'S08', title: 'Peta Jatim Park 1', publisher: 'jtp.id', published: '2022', cls: 'Observasi', grade: 'A', usedFor: 'Nama wahana, jam buka 08.30–16.30', url: 'https://jtp.id/jatimpark1/peta/' },
  { id: 'S09', title: 'Jawa Timur Park 1, Batu', publisher: 'TripAdvisor', published: 'snapshot', cls: 'Observasi', grade: 'D', usedFor: 'Rating 3,9 dan distribusi bintang n=318', url: 'https://www.tripadvisor.co.id/Attraction_Review-g1237079-d3291951-Reviews-Jawa_Timur_Park_1-Batu_East_Java_Java.html', note: 'Hanya agregat; teks ulasan tidak disalin.' },
  { id: 'S10', title: 'SKB 3 Menteri libur nasional dan cuti bersama 2023 beserta perubahannya', publisher: 'Kemenko PMK · Setkab', published: '2023-06-21', cls: 'Observasi', grade: 'A', usedFor: 'Kalender libur nasional, cuti bersama, Lebaran 2023', url: 'https://setkab.go.id/pemerintah-terbitkan-skb-perubahan-libur-nasional-dan-cuti-bersama-2023-2/' },
  { id: 'S11', title: 'Kalender pendidikan Jawa Timur 2022/2023 dan 2023/2024', publisher: 'Dinas Pendidikan Provinsi Jawa Timur', published: '2022–2023', cls: 'Observasi', grade: 'A', usedFor: 'Libur sekolah 2023', url: 'https://dindik.jatimprov.go.id/pages/kalender-pendidikan', note: 'Libur Idul Fitri berstatus "perkiraan".' },
  { id: 'S12', title: 'Historical Weather API (ERA5 reanalysis), −7,8804 / 112,524', publisher: 'Open-Meteo', published: '–', cls: 'Konteks termodelkan', usedFor: 'Hujan harian 2023 jam 08–16; peluang hujan bulanan', url: 'https://open-meteo.com/en/docs/historical-weather-api' },
  { id: 'S13', title: 'Prakiraan cuaca Kel. Sisir, Kota Batu (adm4 35.79.01.1004)', publisher: 'BMKG', published: 'live', cls: 'Prakiraan', usedFor: 'Kartu cuaca Simulator Operasional', url: 'https://data.bmkg.go.id/prakiraan-cuaca/' },
  { id: 'S14', title: 'Hackathon dataset: waiting times, attendance, weather (PortAventura World, Tivoli Gardens)', publisher: 'Kaggle · ayushtankha', published: '–', cls: 'Proksi', usedFor: 'Kurva antrean, okupansi intraday, kapasitas, utilisasi, downtime, pola hari, efek hujan', url: 'https://www.kaggle.com/datasets/ayushtankha/hackathon', note: 'Data cuaca di dataset berada di koordinat Paris, bukan lokasi taman.' },
  { id: 'S15', title: 'Walt Disney World wait times', publisher: 'Kaggle · chadwambles (CC BY 4.0)', published: '–', cls: 'Proksi', usedFor: 'Pembanding pola keramaian', url: 'https://www.kaggle.com/datasets/chadwambles/walt-disney-world-wait-times' },
  { id: 'J1', title: 'Queuing model with Fast Pass, Shanghai Disney', publisher: 'Li & Li · Heliyon 9(7)', published: '2023', cls: 'Proksi', usedFor: 'Logika Fast-Track', url: 'https://doi.org/10.1016/j.heliyon.2023.e18001' },
  { id: 'J2', title: 'Dynamic pricing in ski resorts', publisher: 'Malasevska dkk. · JTTM 37(7)', published: '2020', cls: 'Proksi', usedFor: 'Benchmark uplift revenue 0,5–7,5% (industri ski Norwegia)', url: 'https://doi.org/10.1080/10548408.2020.1835787' },
  { id: 'J3', title: 'Weather and visitor attractions: National Trust', publisher: 'Coles dkk. · Current Issues in Tourism', published: '2026', cls: 'Proksi', usedFor: 'Alasan memodelkan cuaca; bukan besaran efek JTP1', url: 'https://doi.org/10.1080/13683500.2026.2644448' },
  { id: 'J4', title: 'Peramalan jumlah pengunjung Jatim Park dengan Holt-Winters', publisher: 'Madianto · JAIC 5(1)', published: '2021', cls: 'Referensi metode', usedFor: 'Syarat forecast statistik; MAPE 9% bukan akurasi dashboard ini', url: 'https://doi.org/10.30871/jaic.v5i1.3139' },
  { id: 'J6', title: 'Analisis kepuasan pengunjung taman hiburan dari ulasan Google', publisher: 'Shaumarli & Nurwitasari · JASTH 7(2)', published: '2024-09-09', cls: 'Referensi metode', usedFor: 'Rating disesuaikan 365 hari, sentimen', url: 'http://ojs2.pnb.ac.id/index.php/JASTH/article/download/2077/891' },
  { id: 'J7', title: 'Kerangka 3A destinasi wisata', publisher: 'Ashidqy · UIN Malang', published: '2026', cls: 'Referensi metode', usedFor: 'Kerangka aspek 3A', url: 'http://etheses.uin-malang.ac.id/88263/' },
  { id: 'J8', title: 'Analisis aspek ulasan Jatim Park 3', publisher: 'Maulidah & Bachtiar · JTIIK', published: '2021-10-21', cls: 'Referensi metode', usedFor: '8 aspek ulasan', url: 'https://jtiik.ub.ac.id/index.php/jtiik/en/article/view/4417' },
];

export const SOURCE_BY_ID: Record<string, SourceEntry> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
