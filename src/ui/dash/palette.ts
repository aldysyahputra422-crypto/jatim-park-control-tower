import type { DataClass } from '../../analytics/classes';

/** One colour per data class, tuned for the near-black canvas (docs/COLOR-SEMANTICS.md). */
export const CLASS_COLOR: Record<DataClass, string> = {
  Observasi: '#f4f4f5',
  'Konteks termodelkan': '#2ec4b6',
  Prakiraan: '#5ac8fa',
  Proksi: '#b57cff',
  Asumsi: '#d6a54a',
  Simulasi: '#7c8cff',
  Pending: '#5c5c64',
};

/** Product identity and semantic status colours (mirror of tokens.css). */
export const UI = {
  orange: '#ff6b1a',
  orange2: '#ff8a45',
  green: '#32d27a',
  red: '#ff4d4f',
  amber: '#ffb224',
  blue: '#4da3ff',
  purple: '#b57cff',
  gray: '#8e8e96',
  muted: '#3a3a40',
  faint: '#26262b',
  surface: '#151518',
  text: '#f4f4f5',
  text3: '#85858d',
} as const;

export const SERIES = ['#ff6b1a', '#4da3ff', '#b57cff', '#32d27a', '#ffb224', '#2ec4b6', '#ff4d4f'];
export const PRESET_COLOR = { datar: '#5c5c64', moderat: '#7c8cff', tajam: '#c3c9ff' } as const;
export const CATEGORY_COLOR: Record<string, string> = {
  biasa: '#26262b',
  ramadan: '#4f6bd8',
  sekolah: '#d6a54a',
  nasional: '#e5484d',
  cuti: '#ff8a45',
  nataru: '#a77cff',
  lebaran: '#2fbf71',
};
export const ZONE_COLOR: Record<string, string> = { A: '#ff6b1a', B: '#4da3ff', C: '#2ec4b6', D: '#b57cff' };

/** De-emphasised fill for unselected marks after a cross-filter. */
export const DIM = '#2e2e34';
export const SIM_DIM = '#33365a';
export const BAND = 'rgba(124, 140, 255, 0.18)';

export const AXIS = { fontSize: 11, tickLine: false, axisLine: false, stroke: '#6b6b73' } as const;
export const GRID = 'rgba(255,255,255,0.06)';
