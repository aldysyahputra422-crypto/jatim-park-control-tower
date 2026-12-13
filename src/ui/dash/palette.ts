import type { DataClass } from '../../analytics/classes';

/** One colour per data class, tuned for the near-black canvas (docs/COLOR-SEMANTICS.md). */
export const CLASS_COLOR: Record<DataClass, string> = {
  Observasi: '#f4f4f5',
  'Konteks termodelkan': '#4fb8ae',
  Prakiraan: '#6cb8e6',
  Proksi: '#e58bb4',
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
/** Categorical hues: neighbours differ in hue, not just lightness, so categories read at a glance. */
export const CAT = {
  blue: '#5e9cf0',
  orange: '#f0a35e',
  teal: '#4fc1b6',
  pink: '#ec7aa5',
  yellow: '#e8c15a',
  green: '#6cc77f',
  violet: '#a98bf0',
  red: '#ee6b6b',
  gray: '#8e8e96',
} as const;
export const CAT_SEQ = [CAT.blue, CAT.orange, CAT.teal, CAT.pink, CAT.yellow, CAT.green, CAT.violet, CAT.red];
export const PRESET_COLOR = { datar: CAT.gray, moderat: CAT.blue, tajam: CAT.orange } as const;
export const CATEGORY_COLOR: Record<string, string> = {
  biasa: '#26262b',
  ramadan: '#5e9cf0',
  sekolah: '#e8c15a',
  nasional: '#ee6b6b',
  cuti: '#4fc1b6',
  nataru: '#ec7aa5',
  lebaran: '#6cc77f',
};
export const ZONE_COLOR: Record<string, string> = { A: '#f59e4c', B: '#64a8f0', C: '#4fb8ae', D: '#a98bf0' };

/** De-emphasised fill for unselected marks after a cross-filter. */
export const DIM = '#2e2e34';
export const SIM_DIM = '#33365a';
export const BAND = 'rgba(138, 150, 240, 0.18)';

export const AXIS = { fontSize: 11, tickLine: false, axisLine: false, stroke: '#6b6b73' } as const;
export const GRID = 'rgba(255,255,255,0.06)';
