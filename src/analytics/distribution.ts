import rainJson from './data/rain-2023.json';
import { calendarCategories, dayOfWeek, daysOf2023, type Category } from './calendar';
import { VISITORS_2023 } from './observed';
import type { AnalyticsParams } from './params';

export type PriceType = 'weekday' | 'weekend';

export interface SimDay {
  date: string;
  month: number;
  dow: number;
  weekend: boolean;
  /** Category used by the model: exactly one per day, by priority. */
  category: Category;
  /** Every original calendar category of the day. */
  calendar: Category[];
  rainMm: number;
  rainy: boolean;
  /** B(d) · E(d) · R(d) */
  b: number;
  e: number;
  r: number;
  weight: number;
  visitors: number;
  priceType: PriceType;
}

const RAIN = rainJson.mm as Record<string, number>;
const DAYS = daysOf2023();

export function eventFactor(category: Category, weekend: boolean, p: AnalyticsParams): number {
  switch (category) {
    case 'lebaran':
      return p.lebaran;
    case 'nataru':
      return weekend ? p.nataruWeekend : p.nataruWeekday;
    case 'nasional':
      return weekend ? 1 : p.national;
    case 'cuti':
      return weekend ? 1 : p.cuti;
    case 'sekolah':
      return p.school;
    case 'ramadan':
      return p.ramadan;
    default:
      return 1;
  }
}

/** Integer allocation that keeps the exact total (largest remainder). */
export function largestRemainder(weights: number[], total: number): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) out[order[k % order.length][1]] += 1;
  return out;
}

/** Spec 4.1: simulated daily visitors for 2023, summing exactly to the observed annual total. */
export function simulateYear(p: AnalyticsParams, total = VISITORS_2023): SimDay[] {
  const rows = DAYS.map((date) => {
    const dow = dayOfWeek(date);
    const weekend = dow === 0 || dow === 6;
    const calendar = calendarCategories(date);
    const category = calendar[0];
    const rainMm = RAIN[date] ?? 0;
    const rainy = rainMm >= p.rainThresholdMm;
    const b = weekend ? p.weekend : 1;
    const e = eventFactor(category, weekend, p);
    const r = rainy ? p.rain : 1;
    const priceType: PriceType = weekend || (category !== 'biasa' && category !== 'ramadan') ? 'weekend' : 'weekday';
    return {
      date,
      month: Number(date.slice(5, 7)),
      dow,
      weekend,
      category,
      calendar,
      rainMm,
      rainy,
      b,
      e,
      r,
      weight: b * e * r,
      visitors: 0,
      priceType,
    };
  });
  const v = largestRemainder(
    rows.map((x) => x.weight),
    total,
  );
  rows.forEach((x, i) => (x.visitors = v[i]));
  return rows;
}

export function dayOf(days: SimDay[], date: string): SimDay | undefined {
  return days.find((d) => d.date === date);
}
