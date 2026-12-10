const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const num = (n: number) => nf.format(Math.round(n));

export const rp = (n: number) => `${n < 0 ? '−' : ''}Rp ${nf.format(Math.round(Math.abs(n)))}`;

export function rpShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}Rp ${nf1.format(a / 1e9)} M`;
  if (a >= 1e6) return `${sign}Rp ${nf1.format(a / 1e6)} jt`;
  if (a >= 1e3) return `${sign}Rp ${nf.format(a / 1e3)} rb`;
  return `${sign}Rp ${nf.format(a)}`;
}

export const pct = (n: number) => `${nf.format(n * 100)}%`;
