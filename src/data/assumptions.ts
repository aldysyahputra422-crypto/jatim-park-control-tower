import demand from './demand.json';

export type Source = 'Terverifikasi' | 'Pola dataset' | 'Asumsi';

export interface Assumptions {
  visitorsWeekday: number;
  visitorsWeekend: number;
  fnbPerCapita: number;
  merchPerCapita: number;
  mixJp1ma: number;
  mixTerusan3: number;
  dwellHours: number;
  capacityFactor: number;
  busSize: number;
  rainArrivalEffect: number;
  rainLeaveRate: number;
  fnbAbsorb: number;
  abandonRate: number;
  fogCapacity: number;
  fastTrackPrice: number;
  fastTrackUptake: number;
  flashVoucherUplift: number;
  flashVoucherCost: number;
  recoveryVoucher: number;
}

export interface AssumptionMeta {
  key: keyof Assumptions;
  label: string;
  hint: string;
  unit: 'rp' | 'orang' | 'pct' | 'jam' | 'x';
  source: Source;
  min: number;
  max: number;
  step: number;
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  visitorsWeekday: 6000,
  visitorsWeekend: Math.round((6000 * demand.weekendIndex) / 100) * 100,
  fnbPerCapita: 45_000,
  merchPerCapita: 15_000,
  mixJp1ma: 0.2,
  mixTerusan3: 0.1,
  dwellHours: 4.5,
  capacityFactor: 0.5,
  busSize: 50,
  rainArrivalEffect: demand.rainDayEffect,
  rainLeaveRate: 0.15,
  fnbAbsorb: 0.4,
  abandonRate: 0.2,
  fogCapacity: 0.7,
  fastTrackPrice: 35_000,
  fastTrackUptake: 0.05,
  flashVoucherUplift: 0.1,
  flashVoucherCost: 10_000,
  recoveryVoucher: 25_000,
};

export const ASSUMPTION_META: AssumptionMeta[] = [
  { key: 'visitorsWeekday', label: 'Pengunjung / hari kerja', hint: 'Total masuk Senin–Jumat', unit: 'orang', source: 'Asumsi', min: 1000, max: 20000, step: 100 },
  { key: 'visitorsWeekend', label: 'Pengunjung / akhir pekan', hint: 'Default = hari kerja × indeks weekend dataset', unit: 'orang', source: 'Pola dataset', min: 1000, max: 25000, step: 100 },
  { key: 'fnbPerCapita', label: 'Belanja F&B / orang', hint: 'Makan + minum per kunjungan', unit: 'rp', source: 'Asumsi', min: 0, max: 200000, step: 1000 },
  { key: 'merchPerCapita', label: 'Belanja merch / orang', hint: 'Suvenir per kunjungan', unit: 'rp', source: 'Asumsi', min: 0, max: 200000, step: 1000 },
  { key: 'mixJp1ma', label: 'Porsi tiket + Museum Angkut', hint: 'Sisanya JP1 + Museum Tubuh', unit: 'pct', source: 'Asumsi', min: 0, max: 0.6, step: 0.01 },
  { key: 'mixTerusan3', label: 'Porsi tiket terusan 3', hint: 'JP1 + Angkut + Tubuh', unit: 'pct', source: 'Asumsi', min: 0, max: 0.4, step: 0.01 },
  { key: 'dwellHours', label: 'Lama kunjungan', hint: 'Rata-rata jam di dalam taman', unit: 'jam', source: 'Asumsi', min: 2, max: 8, step: 0.5 },
  { key: 'capacityFactor', label: 'Skala kapasitas wahana', hint: '× kapasitas wahana pembanding', unit: 'x', source: 'Asumsi', min: 0.1, max: 2, step: 0.05 },
  { key: 'busSize', label: 'Penumpang / bus', hint: 'Datang dalam 30 menit', unit: 'orang', source: 'Asumsi', min: 20, max: 60, step: 1 },
  { key: 'rainArrivalEffect', label: 'Efek hujan ke kedatangan', hint: 'Hari hujan vs kering, dataset', unit: 'pct', source: 'Pola dataset', min: -0.6, max: 0, step: 0.01 },
  { key: 'rainLeaveRate', label: 'Pulang awal saat hujan', hint: 'Dari pengunjung di dalam', unit: 'pct', source: 'Asumsi', min: 0, max: 0.5, step: 0.01 },
  { key: 'fnbAbsorb', label: 'Pindah ke F&B saat hujan', hint: 'Sisanya ke wahana indoor', unit: 'pct', source: 'Asumsi', min: 0, max: 1, step: 0.05 },
  { key: 'abandonRate', label: 'Batal belanja di antrean merah', hint: 'Dari orang yang antre', unit: 'pct', source: 'Asumsi', min: 0, max: 0.6, step: 0.01 },
  { key: 'fogCapacity', label: 'Kapasitas outdoor saat kabut', hint: '× kapasitas normal', unit: 'x', source: 'Asumsi', min: 0.3, max: 1, step: 0.05 },
  { key: 'fastTrackPrice', label: 'Harga Fast-Track', hint: 'Per orang per wahana', unit: 'rp', source: 'Asumsi', min: 0, max: 150000, step: 5000 },
  { key: 'fastTrackUptake', label: 'Pembeli Fast-Track', hint: 'Dari orang yang antre', unit: 'pct', source: 'Asumsi', min: 0, max: 0.3, step: 0.01 },
  { key: 'flashVoucherUplift', label: 'Kenaikan F&B dari voucher', hint: 'Selama voucher aktif', unit: 'pct', source: 'Asumsi', min: 0, max: 0.5, step: 0.01 },
  { key: 'flashVoucherCost', label: 'Nilai Flash Voucher', hint: 'Potongan per klaim', unit: 'rp', source: 'Asumsi', min: 0, max: 50000, step: 1000 },
  { key: 'recoveryVoucher', label: 'E-voucher pemulihan', hint: 'Per keluhan antrean', unit: 'rp', source: 'Asumsi', min: 0, max: 100000, step: 5000 },
];
