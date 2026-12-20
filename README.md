# Jatim Park 1 · Live Operations & Dynamic Revenue Control Tower

Simulator operasi dan pendapatan untuk Jatim Park 1 (Kota Batu). 100% client-side, build statis untuk Netlify.

> **Ini simulasi, bukan sistem resmi Jatim Park.** Pola antrean berasal dari dataset taman hiburan lain (Kaggle). Angka internal yang tidak dipublikasikan pengelola diberi label **Asumsi** dan bisa diubah di layar Pengaturan.

## V4 · Control Tower enterprise

Dashboard gelap 12 modul dalam 5 grup (Overview, Commercial, Guests & Park, Operations, Governance), dengan prakiraan BMKG/Open-Meteo live, AQI termodelkan, kalender libur SKB 2026–2027, dan monitoring kesegaran sumber. Dokumentasi: `docs/ARCHITECTURE-V4.md`, `docs/DESIGN-SYSTEM.md`, `docs/COLOR-SEMANTICS.md`, `docs/DATA-FRESHNESS.md`, `docs/API-RESEARCH.md`, `docs/ASSET-REQUIREMENTS.md`, `docs/QA-V4.md`. Tidak ada API key; semua sumber live keyless.

## Layar (MVP awal)

| Layar | Isi |
|---|---|
| **Live** (`#/live`) | Skema peta 2.5D dengan antrean tiap wahana, 6 KPI, cuaca BMKG live, aksi taktis 1-klik, simulator cuaca / bus / jam |
| **Revenue** (`#/revenue`) | KPI + sparkline, kedatangan vs F&B+merch per jam, campuran tiket, komposisi pendapatan, Buku Aksi |
| **Pengunjung** (`#/v/<tiket>`) | QR tiket, rute tersepi, Flash Voucher F&B, feedback → e-voucher pemulihan |
| **Pengaturan** (`#/settings`) | Semua asumsi + label sumber, reset, daftar sumber data dan jurnal |

Tab manajemen dan tab pengunjung tersinkron lewat `BroadcastChannel` + `localStorage`, tanpa server.

## Menjalankan

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build → dist/
npm test           # unit test engine (Vitest)
npm run test:e2e   # smoke test Playwright
npm run demo       # rekam demo 1080p → demo/jtp1-control-tower-demo.mp4 (butuh ffmpeg)
```

Deploy Netlify: build command `npm run build`, publish `dist` (sudah di `netlify.toml`).

## Status wahana

| Warna | Aturan |
|---|---|
| Hijau | antrean < 15 menit |
| Kuning | 15–35 menit |
| Merah | > 35 menit (overload) |
| Hitam | tutup: cuaca atau maintenance |

## Dokumentasi

- [docs/DATA.md](docs/DATA.md): sumber data, pembersihan, label sumber.
- [docs/ENGINE.md](docs/ENGINE.md): rumus simulasi, Revenue at Risk, rule engine aksi.
- [docs/decisions/](docs/decisions/): keputusan desain.
