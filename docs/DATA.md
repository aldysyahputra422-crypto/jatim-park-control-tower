# Data

Setiap angka di aplikasi memakai salah satu label berikut.

| Label | Arti |
|---|---|
| **Terverifikasi** | Informasi publik dari sumber yang disebut di bawah |
| **Pola dataset** | Dihitung dari dataset Kaggle / Open-Meteo, lalu dipetakan ke Jatim Park 1 |
| **Asumsi** | Tidak dipublikasikan pengelola; nilai default bisa diubah di Pengaturan |
| **Simulasi** | Hasil mesin simulasi dari kombinasi di atas |

## Sumber

| Sumber | Dipakai untuk | Lisensi / catatan |
|---|---|---|
| [Kaggle · ayushtankha/hackathon](https://www.kaggle.com/datasets/ayushtankha/hackathon) | Kurva antrean per 15 menit, kapasitas, okupansi, efek hari hujan, indeks weekend | Lisensi "other". Deskripsi menyebut Walt Disney World, isinya PortAventura & Tivoli. **Bukan data Jatim Park.** |
| [Kaggle · chadwambles/walt-disney-world-wait-times](https://www.kaggle.com/datasets/chadwambles/walt-disney-world-wait-times) | Pembanding pola keramaian | CC BY 4.0 |
| [BMKG prakiraan cuaca](https://data.bmkg.go.id/prakiraan-cuaca/) | Kartu cuaca live, `adm4=35.79.01.1004` (Kel. Sisir, Kota Batu) | Dipanggil langsung dari browser (CORS terbuka). Gagal → aplikasi tetap jalan |
| [Open-Meteo archive](https://open-meteo.com/) | Peluang jam hujan 08–16 per bulan di Kota Batu, 2023–2025 | `src/data/batu-rain.json` |
| [jtp.id peta zona](https://jtp.id/jatimpark1/peta/) | Acuan posisi skema peta dan jam buka 08.30–16.30 | Peta resmi tidak ditempel; skema digambar ulang. Himalaya Coaster, Gatot Kaca Coaster, Museum Tubuh tidak ada di peta 2022 → posisi perkiraan (`*`) |
| [Kompas.com, 6 Agu 2026](https://travel.kompas.com/read/2026/08/06/140000227/berlibur-ke-jatim-park-1-malang-simak-harga-tiket-dan-wahananya-) | Harga tiket weekday/weekend | Mengutip harga resmi Jawa Timur Park |

## Pipeline

Data mentah tidak di-commit. Untuk membangun ulang JSON di `src/data/`:

```bash
KAGGLE_API_TOKEN=... bash tools/data/fetch_kaggle.sh .data
npm run data
```

`tools/data/build_profiles.py`:

1. `waiting_times.csv` (3.509.324 baris, 2018-01-01 s.d. 2022-08-18): buang baris `OPEN_TIME = 0` dan `WAIT_TIME_MAX > 240`. Tersisa 1.881.061 baris (53,6%).
2. Ambil 7 wahana proksi, hitung median antrean per slot 15 menit (32 slot, digeser ke jam buka 08.30) dan kapasitas rata-rata.
3. `attendance.csv` + `weather_data.csv`: indeks weekend (1,247) dan efek hari hujan terhadap kunjungan (−10,7%, 164 hari hujan vs 981 hari kering).
4. Open-Meteo: peluang jam hujan per bulan.

## Pemetaan wahana

| Wahana Jatim Park 1 | Zona | Tipe | Proksi dataset |
|---|---|---|---|
| Superman Coaster | A · Thrill | outdoor | Superman Ride |
| Gatot Kaca Coaster* | A · Thrill | outdoor | Inverted Coaster |
| Himalaya Coaster* | A · Thrill | outdoor | Roller Coaster |
| Waterboom | B · Air & Panorama | outdoor | Water Ride |
| Sky Ride | B · Air & Panorama | outdoor | Skyway |
| Science Center | C · Edukasi | indoor | Haunted House |
| Galeri Etnik | C · Edukasi | indoor | Oz Theatre |
| Museum Tubuh* | D · Museum Tubuh | indoor | Haunted House |

Pengelompokan zona adalah usulan aplikasi, bukan pembagian resmi pengelola.

## Lapisan analitik (spesifikasi v3)

Metodologi lengkap ada di `docs/ANALYTICS-SPEC.md`. Ringkasnya:

- `src/analytics/data/rain-2023.json`: hujan harian jam 08–16 WIB di Batu, Open-Meteo ERA5 (konteks termodelkan). Dibuat oleh `tools/data/build_analytics.py`.
- `src/analytics/data/proxy-stats.json`: utilisasi wahana proksi (Σ GUEST_CARRIED / Σ CAPACITY) dan indeks kunjungan per kelas hujan dari dataset Kaggle (proksi eksternal). Cuaca dataset itu berada di koordinat Paris, bukan lokasi taman.
- `src/analytics/distribution.ts`: pengunjung harian 2023 tersimulasi, total tepat 737.650.
- Simulator operasional memakai pengunjung tersimulasi pada tanggal yang dipilih, menggantikan asumsi lama 6.000 per hari.
