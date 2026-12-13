import type { DataClass } from './classes';

export interface CalendarParams {
  weekend: number;
  national: number;
  cuti: number;
  school: number;
  lebaran: number;
  nataruWeekday: number;
  nataruWeekend: number;
  ramadan: number;
  rain: number;
}

export interface AnalyticsParams extends CalendarParams {
  rainThresholdMm: number;
  queueScale: number;
  priceIndex: number;
  rideParticipation: number;
  fnbParticipation: number;
  merchParticipation: number;
  projDown: number;
  projUp: number;
  dynUplift: number;
  dynShare: number;
}

export type ParamKey = keyof AnalyticsParams;
export type PresetId = 'datar' | 'moderat' | 'tajam';
export type QueuePresetId = 'rendah' | 'moderat' | 'tinggi';

export const PRESET_LABEL: Record<PresetId, string> = {
  datar: 'Datar',
  moderat: 'Moderat',
  tajam: 'Tajam',
};
export const QUEUE_PRESET_LABEL: Record<QueuePresetId, string> = {
  rendah: 'Rendah',
  moderat: 'Moderat',
  tinggi: 'Tinggi',
};

export const CALENDAR_PRESETS: Record<PresetId, CalendarParams> = {
  datar: {
    weekend: 1.25,
    national: 1.2,
    cuti: 1.1,
    school: 1.15,
    lebaran: 1.2,
    nataruWeekday: 1.15,
    nataruWeekend: 1.25,
    ramadan: 0.9,
    rain: 0.95,
  },
  moderat: {
    weekend: 1.6,
    national: 1.4,
    cuti: 1.3,
    school: 1.3,
    lebaran: 1.5,
    nataruWeekday: 1.3,
    nataruWeekend: 1.5,
    ramadan: 0.75,
    rain: 0.893,
  },
  tajam: {
    weekend: 2.0,
    national: 1.7,
    cuti: 1.5,
    school: 1.5,
    lebaran: 1.9,
    nataruWeekday: 1.45,
    nataruWeekend: 1.75,
    ramadan: 0.6,
    rain: 0.85,
  },
};

export const QUEUE_PRESETS: Record<QueuePresetId, number> = {
  rendah: 0.7,
  moderat: 1,
  tinggi: 1.3,
};

export const DEFAULT_PARAMS: AnalyticsParams = {
  ...CALENDAR_PRESETS.moderat,
  rainThresholdMm: 10,
  queueScale: 1,
  priceIndex: 1,
  rideParticipation: 0.9,
  fnbParticipation: 0.75,
  merchParticipation: 0.35,
  projDown: -0.3,
  projUp: 0.05,
  dynUplift: 0.02,
  dynShare: 1,
};

export const CALENDAR_KEYS = Object.keys(CALENDAR_PRESETS.moderat) as (keyof CalendarParams)[];

export type ParamGroup = 'Kalender & cuaca' | 'Proksi antrean' | 'Revenue' | 'Journey' | 'Proyeksi' | 'Harga dinamis';

export interface ParamMeta {
  key: ParamKey;
  group: ParamGroup;
  label: string;
  appliesTo: string;
  unit: 'x' | 'pct' | 'mm';
  cls: DataClass;
  basis: string;
  sources: string[];
  min: number;
  max: number;
  step: number;
  /** Indicator ids whose values change with this parameter. */
  affects: string[];
}

const CAL_AFFECTS = ['V3', 'V6', 'T1', 'T2', 'T3', 'T4', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R9', 'O3', 'V11', 'O1', 'O2', 'R8'];

export const PARAM_META: ParamMeta[] = [
  {
    key: 'weekend',
    group: 'Kalender & cuaca',
    label: 'Weekend biasa',
    appliesTo: 'Sabtu, Minggu',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Datar = proksi S14 (1,25–1,33); Tajam = klaim S03 (libur sekolah 2024); Moderat = asumsi tengah',
    sources: ['S14', 'S03'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'national',
    group: 'Kalender & cuaca',
    label: 'Libur nasional',
    appliesTo: '12 hari di luar Lebaran/Nataru, Senin–Jumat',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: ['S10'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'cuti',
    group: 'Kalender & cuaca',
    label: 'Cuti bersama',
    appliesTo: '5 hari di luar Lebaran/Nataru, Senin–Jumat',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: ['S10'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'school',
    group: 'Kalender & cuaca',
    label: 'Libur sekolah',
    appliesTo: 'Libur sekolah Jatim di luar Lebaran/Nataru',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: ['S11'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'lebaran',
    group: 'Kalender & cuaca',
    label: 'Lebaran',
    appliesTo: '19–25 Apr 2023',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: ['S10'],
    min: 0.5,
    max: 3,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'nataruWeekday',
    group: 'Kalender & cuaca',
    label: 'Nataru, weekday',
    appliesTo: '1 Jan dan 22–31 Des 2023, Senin–Jumat',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi skenario. Moderat = klaim S05 (+30%) di level JTP Group untuk Nataru 2024, bukan pengukuran langsung JTP1',
    sources: ['S05'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'nataruWeekend',
    group: 'Kalender & cuaca',
    label: 'Nataru, weekend',
    appliesTo: 'Jendela Nataru, Sabtu/Minggu; dikalikan dengan weekend',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi skenario, dipakai sebagai B × faktor ini. Moderat = klaim S05 (+50% di weekend Nataru) di level JTP Group, bukan pengukuran langsung JTP1',
    sources: ['S05'],
    min: 1,
    max: 2.5,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'ramadan',
    group: 'Kalender & cuaca',
    label: 'Ramadan',
    appliesTo: '23 Mar–20 Apr 2023 di luar kategori lain',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: [],
    min: 0.3,
    max: 1.2,
    step: 0.05,
    affects: CAL_AFFECTS,
  },
  {
    key: 'rain',
    group: 'Kalender & cuaca',
    label: 'Hari hujan',
    appliesTo: 'Hujan reanalysis ≥ ambang pada jam 08–16',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Moderat = proksi S14 (−10,7%); bukan efek empiris JTP1',
    sources: ['S14', 'S12'],
    min: 0.5,
    max: 1,
    step: 0.005,
    affects: CAL_AFFECTS,
  },
  {
    key: 'rainThresholdMm',
    group: 'Kalender & cuaca',
    label: 'Ambang hari hujan',
    appliesTo: 'Total hujan jam 08–16',
    unit: 'mm',
    cls: 'Asumsi',
    basis: 'Pilihan model',
    sources: ['S12'],
    min: 1,
    max: 30,
    step: 1,
    affects: [...CAL_AFFECTS, 'T6'],
  },
  {
    key: 'queueScale',
    group: 'Proksi antrean',
    label: 'Skala antrean proksi',
    appliesTo: 'Median antrean PortAventura/Tivoli',
    unit: 'x',
    cls: 'Asumsi',
    basis: 'Rendah 0,7 · Moderat 1,0 · Tinggi 1,3',
    sources: ['S14'],
    min: 0.3,
    max: 2,
    step: 0.05,
    affects: ['A3', 'A4', 'A9', 'O1', 'O2', 'R8'],
  },
  {
    key: 'priceIndex',
    group: 'Revenue',
    label: 'Indeks harga terhadap 2026',
    appliesTo: 'Semua harga tiket',
    unit: 'x',
    cls: 'Asumsi',
    basis: '1,00 = harga 2026 tanpa penyesuaian',
    sources: ['S07'],
    min: 0.5,
    max: 1.5,
    step: 0.01,
    affects: ['R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'],
  },
  {
    key: 'rideParticipation',
    group: 'Journey',
    label: 'Partisipasi wahana',
    appliesTo: 'Porsi pengunjung yang naik ≥1 wahana',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Asumsi; tidak ada tracking individu',
    sources: [],
    min: 0,
    max: 1,
    step: 0.01,
    affects: ['R9'],
  },
  {
    key: 'fnbParticipation',
    group: 'Journey',
    label: 'Partisipasi F&B',
    appliesTo: 'Porsi pengunjung yang belanja F&B',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Asumsi; tidak ada tracking individu',
    sources: [],
    min: 0,
    max: 1,
    step: 0.01,
    affects: ['R9'],
  },
  {
    key: 'merchParticipation',
    group: 'Journey',
    label: 'Partisipasi merchandise',
    appliesTo: 'Porsi pengunjung yang belanja merch',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Asumsi; tidak ada tracking individu',
    sources: [],
    min: 0,
    max: 1,
    step: 0.01,
    affects: ['R9'],
  },
  {
    key: 'projDown',
    group: 'Proyeksi',
    label: 'Skenario Turun, 2024',
    appliesTo: 'Perubahan 2024 vs 2023; 2025–2026 datar',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'S06: −30% level JTP Group',
    sources: ['S06'],
    min: -0.6,
    max: 0,
    step: 0.01,
    affects: ['V5'],
  },
  {
    key: 'projUp',
    group: 'Proyeksi',
    label: 'Skenario Naik, per tahun',
    appliesTo: '2024–2026',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: [],
    min: 0,
    max: 0.3,
    step: 0.01,
    affects: ['V5'],
  },
  {
    key: 'dynUplift',
    group: 'Harga dinamis',
    label: 'Uplift revenue yang diasumsikan',
    appliesTo: 'Revenue tiket tersimulasi',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Benchmark J2: 0,5–7,5% (industri ski Norwegia)',
    sources: ['J2'],
    min: 0,
    max: 0.15,
    step: 0.005,
    affects: ['R7'],
  },
  {
    key: 'dynShare',
    group: 'Harga dinamis',
    label: 'Porsi hari dengan harga dinamis',
    appliesTo: 'Hari dalam rentang terpilih',
    unit: 'pct',
    cls: 'Asumsi',
    basis: 'Asumsi',
    sources: [],
    min: 0,
    max: 1,
    step: 0.05,
    affects: ['R7'],
  },
];

export const PARAM_META_BY_KEY = Object.fromEntries(PARAM_META.map((m) => [m.key, m])) as Record<ParamKey, ParamMeta>;

export function clampParam(key: ParamKey, value: number): number {
  const m = PARAM_META_BY_KEY[key];
  if (!Number.isFinite(value)) return DEFAULT_PARAMS[key];
  return Math.min(m.max, Math.max(m.min, value));
}

export function activePreset(p: AnalyticsParams): PresetId | null {
  for (const id of Object.keys(CALENDAR_PRESETS) as PresetId[]) {
    if (CALENDAR_KEYS.every((k) => Math.abs(CALENDAR_PRESETS[id][k] - p[k]) < 1e-9)) return id;
  }
  return null;
}
