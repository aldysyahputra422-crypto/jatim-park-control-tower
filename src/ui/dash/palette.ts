import type { DataClass } from '../../analytics/classes';

/** One colour per data class; observation is ink, everything modelled is lighter or dashed. */
export const CLASS_COLOR: Record<DataClass, string> = {
  Observasi: '#1d2621',
  'Konteks termodelkan': '#0e9384',
  Prakiraan: '#2b8a9e',
  Proksi: '#7c5cd6',
  Asumsi: '#b7791f',
  Simulasi: '#3b6df6',
  Pending: '#9aa19b',
};

export const SERIES = ['#3b6df6', '#f59e0b', '#7c5cd6', '#16a34a', '#ef4444', '#0e9384', '#db2777'];
export const PRESET_COLOR = { datar: '#94a3b8', moderat: '#3b6df6', tajam: '#1e3a8a' } as const;
export const CATEGORY_COLOR: Record<string, string> = {
  biasa: '#eef1ec',
  ramadan: '#c7d7fe',
  sekolah: '#fde68a',
  nasional: '#fca5a5',
  cuti: '#fdba74',
  nataru: '#a78bfa',
  lebaran: '#34d399',
};
export const ZONE_COLOR: Record<string, string> = { A: '#3b6df6', B: '#0e9384', C: '#f59e0b', D: '#7c5cd6' };

export const AXIS = { fontSize: 11, tickLine: false, axisLine: false, stroke: '#7b847c' } as const;
export const GRID = '#edf0ea';
