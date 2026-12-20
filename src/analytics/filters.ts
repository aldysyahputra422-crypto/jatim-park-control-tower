import { RIDES, type RideKind, type TicketId, type ZoneId } from '../data/park';
import { CATEGORY_LABEL, type Category } from './calendar';
import type { SimDay } from './distribution';

export type DayTag = Category | 'weekend';
export const DAY_TAGS: DayTag[] = ['biasa', 'weekend', 'nasional', 'cuti', 'sekolah', 'lebaran', 'nataru', 'ramadan'];
export const DAY_TAG_LABEL: Record<DayTag, string> = {
  ...CATEGORY_LABEL,
  biasa: 'Hari kerja biasa',
  weekend: 'Weekend',
};

export interface Filters {
  yearFrom: number;
  yearTo: number;
  dateFrom: string;
  dateTo: string;
  tags: DayTag[];
  /** Match day tags against the original calendar categories or the model category. */
  tagBasis: 'kalender' | 'model';
  tickets: TicketId[];
  zone: ZoneId | 'all';
  ride: string | 'all';
  kind: RideKind | 'all';
  showSim: boolean;
  /** Cross-filter from chart clicks. */
  month: number | null;
}

export const OBS_YEARS = { from: 2018, to: 2023 };
export const SIM_YEAR = 2023;

export const DEFAULT_FILTERS: Filters = {
  yearFrom: 2018,
  yearTo: 2023,
  dateFrom: '2023-01-01',
  dateTo: '2023-12-31',
  tags: [],
  tagBasis: 'kalender',
  tickets: [],
  zone: 'all',
  ride: 'all',
  kind: 'all',
  showSim: true,
  month: null,
};

/** Spec 6 granularity rule: daily simulation exists only for 2023. */
export function dailyAvailable(f: Filters): boolean {
  return f.yearFrom <= SIM_YEAR && f.yearTo >= SIM_YEAR;
}

export function dailyRangeActive(f: Filters): boolean {
  return f.dateFrom !== DEFAULT_FILTERS.dateFrom || f.dateTo !== DEFAULT_FILTERS.dateTo || f.month !== null || f.tags.length > 0;
}

export function matchesTag(d: SimDay, tag: DayTag, basis: Filters['tagBasis'] = 'kalender'): boolean {
  if (tag === 'weekend') return d.weekend;
  if (tag === 'biasa') return d.category === 'biasa' && !d.weekend;
  return basis === 'model' ? d.category === tag : d.calendar.includes(tag);
}

/** Days per category under both readings: the model (one per day) and the original calendar (overlapping). */
export function calendarCounts(days: SimDay[]) {
  return (Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({
    category: c,
    label: CATEGORY_LABEL[c],
    model: days.filter((d) => d.category === c).length,
    calendar: days.filter((d) => d.calendar.includes(c)).length,
  }));
}

export function filterDays(days: SimDay[], f: Filters): SimDay[] {
  if (!dailyAvailable(f)) return [];
  return days.filter(
    (d) => d.date >= f.dateFrom && d.date <= f.dateTo && (f.month === null || d.month === f.month) && (f.tags.length === 0 || f.tags.some((t) => matchesTag(d, t, f.tagBasis))),
  );
}

export function filterRides(f: Filters) {
  return RIDES.filter((r) => (f.zone === 'all' || r.zone === f.zone) && (f.kind === 'all' || r.kind === f.kind) && (f.ride === 'all' || r.id === f.ride));
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const DOW = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function byMonth(days: SimDay[]) {
  return MONTHS.map((label, i) => {
    const ds = days.filter((d) => d.month === i + 1);
    return {
      month: i + 1,
      label,
      visitors: ds.reduce((n, d) => n + d.visitors, 0),
      days: ds.length,
      rainy: ds.filter((d) => d.rainy).length,
    };
  });
}

export function byDow(days: SimDay[]) {
  return [1, 2, 3, 4, 5, 6, 0].map((dow) => {
    const ds = days.filter((d) => d.dow === dow);
    return {
      dow,
      label: DOW[dow],
      avg: ds.length ? ds.reduce((n, d) => n + d.visitors, 0) / ds.length : 0,
      days: ds.length,
    };
  });
}

export function byWeek(days: SimDay[]) {
  const out = new Map<number, number>();
  for (const d of days) {
    const doy = Math.floor((Date.parse(d.date) - Date.parse('2023-01-01')) / 86_400_000);
    const w = Math.floor(doy / 7) + 1;
    out.set(w, (out.get(w) ?? 0) + d.visitors);
  }
  return [...out.entries()].map(([week, visitors]) => ({ week, visitors }));
}

export function byCategory(days: SimDay[]) {
  const cats: Category[] = ['biasa', 'ramadan', 'sekolah', 'nasional', 'cuti', 'nataru', 'lebaran'];
  return cats.map((c) => {
    const ds = days.filter((d) => d.category === c);
    return {
      category: c,
      label: CATEGORY_LABEL[c],
      days: ds.length,
      visitors: ds.reduce((n, d) => n + d.visitors, 0),
      avg: ds.length ? ds.reduce((n, d) => n + d.visitors, 0) / ds.length : 0,
    };
  });
}

export function plausibility(days: SimDay[]) {
  const wd = days.filter((d) => d.category === 'biasa' && !d.weekend);
  const we = days.filter((d) => d.category === 'biasa' && d.weekend);
  const avg = (xs: SimDay[]) => (xs.length ? xs.reduce((n, d) => n + d.visitors, 0) / xs.length : 0);
  const vs = days.map((d) => d.visitors);
  return {
    weekdayAvg: avg(wd),
    weekendAvg: avg(we),
    min: Math.min(...vs),
    max: Math.max(...vs),
    dailyAvg: avg(days),
  };
}
