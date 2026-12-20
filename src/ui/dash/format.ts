import type { ParamMeta } from '../../analytics/params';

const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export const n0 = (v: number) => nf.format(Math.round(v));
export const n1 = (v: number) => nf1.format(v);
export const n2 = (v: number) => nf2.format(v);
export const pct1 = (v: number) => `${nf1.format(v * 100)}%`;
export const pctSigned = (v: number) => `${v >= 0 ? '+' : '−'}${nf1.format(Math.abs(v) * 100)}%`;
export function rpM(v: number) {
  const a = Math.abs(v);
  if (a >= 1e9) return `Rp ${nf2.format(v / 1e9)} M`;
  if (a >= 1e6) return `Rp ${nf1.format(v / 1e6)} jt`;
  return `Rp ${nf.format(v)}`;
}
export const kShort = (v: number) => (Math.abs(v) >= 1e6 ? `${nf1.format(v / 1e6)} jt` : Math.abs(v) >= 1e3 ? `${nf.format(v / 1e3)} rb` : nf.format(v));

export function fmtParam(m: ParamMeta, v: number): string {
  if (m.unit === 'pct') return `${nf1.format(v * 100)}%`;
  if (m.unit === 'mm') return `${nf1.format(v)} mm`;
  return `${nf2.format(v)}×`;
}

export function dateLabel(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
