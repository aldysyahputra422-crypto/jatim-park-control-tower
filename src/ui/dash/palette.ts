import type { DataClass } from '../../analytics/classes';

/** One colour per data class, tuned for the near-black canvas (docs/COLOR-SEMANTICS.md). */
export const CLASS_COLOR: Record<DataClass, string> = {
  Observasi: '#f4f4f5',
  'Konteks termodelkan': '#4fb8ae',
  Prakiraan: '#6cb8e6',
  Proksi: '#a98bf0',
  Asumsi: '#c9a25a',
  Simulasi: '#8a96f0',
  Pending: '#5c5c64',
};

/** Product identity and semantic status colours (mirror of tokens.css). */
export const UI = {
  orange: '#f59e4c',
  orange2: '#f7b37a',
  green: '#4cc38a',
  red: '#f06a6a',
  amber: '#e8b44c',
  blue: '#64a8f0',
  purple: '#a98bf0',
  gray: '#8e8e96',
  muted: '#3a3a40',
  faint: '#26262b',
  surface: '#151518',
  text: '#f4f4f5',
  text3: '#85858d',
} as const;

export const SERIES = ['#f59e4c', '#64a8f0', '#a98bf0', '#4cc38a', '#e8b44c', '#4fb8ae', '#f06a6a'];
export const PRESET_COLOR = { datar: '#5c5c64', moderat: '#8a96f0', tajam: '#c3c9ff' } as const;
export const CATEGORY_COLOR: Record<string, string> = {
  biasa: '#26262b',
  ramadan: '#6a7fd6',
  sekolah: '#c9a25a',
  nasional: '#e06464',
  cuti: '#f7b37a',
  nataru: '#a28be8',
  lebaran: '#4cb880',
};
export const ZONE_COLOR: Record<string, string> = { A: '#f59e4c', B: '#64a8f0', C: '#4fb8ae', D: '#a98bf0' };

/** De-emphasised fill for unselected marks after a cross-filter. */
export const DIM = '#2e2e34';
export const SIM_DIM = '#33365a';
export const BAND = 'rgba(138, 150, 240, 0.18)';

export const AXIS = { fontSize: 11, tickLine: false, axisLine: false, stroke: '#6b6b73' } as const;
export const GRID = 'rgba(255,255,255,0.06)';
