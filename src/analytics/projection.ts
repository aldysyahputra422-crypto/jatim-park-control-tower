import { ANNUAL_VISITORS } from './observed';
import type { AnalyticsParams } from './params';

export interface ProjectionRow {
  year: number;
  observed?: number;
  reconstructed?: boolean;
  turun?: number;
  datar?: number;
  naik?: number;
}

/** Spec 5: historical observation + scenario projection. No statistical forecast. */
export function projection(p: AnalyticsParams, to = 2026): ProjectionRow[] {
  const rows: ProjectionRow[] = ANNUAL_VISITORS.map((o) => ({
    year: o.year,
    observed: o.visitors,
    reconstructed: o.reconstructed,
  }));
  const last = ANNUAL_VISITORS[ANNUAL_VISITORS.length - 1];
  rows[rows.length - 1] = {
    ...rows[rows.length - 1],
    turun: last.visitors,
    datar: last.visitors,
    naik: last.visitors,
  };
  let turun = last.visitors;
  let naik = last.visitors;
  for (let y = last.year + 1; y <= to; y++) {
    turun = y === last.year + 1 ? turun * (1 + p.projDown) : turun;
    naik = naik * (1 + p.projUp);
    rows.push({
      year: y,
      turun: Math.round(turun),
      datar: last.visitors,
      naik: Math.round(naik),
    });
  }
  return rows;
}

export function yoy(): {
  year: number;
  visitors: number;
  change: number | null;
  reconstructed?: boolean;
}[] {
  return ANNUAL_VISITORS.map((o, i) => ({
    ...o,
    change: i === 0 ? null : o.visitors / ANNUAL_VISITORS[i - 1].visitors - 1,
  }));
}

/** Statistical forecast stays locked until these hold (spec 5). */
export const FORECAST_REQUIREMENTS = [
  '≥36 observasi bulanan berurutan JTP1, atau ≥2 tahun data harian',
  '2020–2021 ditangani sebagai intervensi atau dikeluarkan dan didokumentasikan',
  'Backtest holdout 12 bulan terakhir: MAPE dan MASE terhadap baseline seasonal-naive',
  'Interval prediksi 80% dan 95%',
];
