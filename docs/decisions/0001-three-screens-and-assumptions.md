# 0001 · Tiga layar, satu engine, asumsi berlabel

Tanggal: 2026-12-10 · Disetujui user.

- **Tampilan sederhana, isi end-to-end.** Tiga layar inti (Live gelap ala peta GolfX, Revenue terang ala Payment Analytics, Pengunjung mobile) + Pengaturan. Kompleksitas ada di event log, simulasi, dan rule engine, bukan di jumlah panel.
- **Angka tidak publik = Asumsi** yang bisa diubah di Pengaturan. Pola dari dataset diberi label "Pola dataset"; harga dan jam buka "Terverifikasi".
- **Peta**: skema 2.5D digambar sendiri dengan acuan peta zona jtp.id 2022. Gambar resmi tidak ditempel. Wahana yang tidak ada di peta 2022 ditandai `*`.
- **Rule engine, bukan LLM**, supaya rekomendasi bisa diaudit dan demo deterministik.
- **Repo publik** agar bisa ditampilkan di portofolio.
- **Demo video**: satu jendela 1920×1080 yang berpindah Live → Pengunjung → Revenue (state sama), bukan dua jendela berdampingan; sinkron antar-tab diuji terpisah di `e2e/smoke.spec.ts`.
