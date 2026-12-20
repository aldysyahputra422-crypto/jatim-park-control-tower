# Engine

Semua kode di `src/engine/`. Deterministik: input yang sama selalu memberi angka yang sama (hash integer, tanpa `Math.random`).

## Event log

Setiap interaksi (jam, hari, cuaca, bus, aksi, voucher, feedback, pengaturan, reset) adalah `ParkEvent`. `toScenario(events)` mereduksi log menjadi `Scenario`; `simulate(scenario)` menghitung 32 slot × 15 menit (08.30–16.15). Log disimpan di `localStorage` dan disiarkan ke tab lain lewat `BroadcastChannel`, jadi tab manajemen dan tab pengunjung selalu melihat state yang sama.

## Per slot

- **Kedatangan** = pengunjung harian (Asumsi) × kurva okupansi (Pola dataset), dikali efek cuaca. Bus menambah `busSize` orang, dibagi ke 2 slot.
- **Hujan** menutup semua wahana outdoor (status hitam) dan membuat sebagian pengunjung pulang lebih awal (`rainLeaveRate`). **Kabut** menurunkan kapasitas outdoor ke `fogCapacity`.
- **Pengalihan**: permintaan dari wahana yang tutup pindah ke wahana indoor (sebanding bobot) dan sebagian ke F&B (`fnbAbsorb`).
- **Antrean** = p50 proksi × (keramaian × beban × rasio kapasitas)^1,5 × noise deterministik, maks 240 menit. Fast-Track ×0,7, Flash Voucher menurunkan antrean zona dan menaikkan F&B.
- **Status**: hitam bila tutup; hijau < 15; kuning 15–35; merah > 35 menit.
- **Revenue** = tiket (harga Terverifikasi × campuran Asumsi) + F&B + merch + Fast-Track − biaya voucher.
- **Revenue at Risk** = pada wahana merah atau tutup: orang dalam antrean × belanja F&B+merch per orang × `abandonRate`, ditambah belanja yang hilang dari pengunjung yang pulang lebih awal.
- **Kepuasan** turun bila antrean > 15 menit, wahana tutup, dan keluhan; naik saat e-voucher pemulihan dikirim.

## Rule engine aksi

"AI Tactical Action Engine" adalah rule engine dengan skor transparan, bukan LLM. Setiap kandidat aksi disimulasikan sebagai skenario bayangan; skornya = penurunan Revenue at Risk sekarang + tambahan pendapatan sampai tutup. Hanya kandidat dengan skor positif yang ditampilkan.

| Aksi | Pemicu | Rujukan |
|---|---|---|
| Buka Fast-Track | wahana merah | Li & Li 2023, Heliyon 9(7) |
| Flash Voucher F&B | zona dengan wahana merah | Malasevska dkk. 2020, JTTM 37(7) |
| Alihkan ke indoor | hujan menutup outdoor | Coles dkk. 2026, Current Issues in Tourism |
| Shuttle ke Museum Tubuh | Museum Tubuh merah | Asumsi operasional |

E-voucher pemulihan otomatis dikirim saat pengunjung memilih "Antrean lama" di portal pengunjung.

## Uji

`src/engine/engine.test.ts`: ambang status, determinisme, total pengunjung, hujan menutup outdoor, pengalihan ke indoor, Revenue at Risk naik saat hujan, konservasi pengunjung, bus, dan rekomendasi aksi.
