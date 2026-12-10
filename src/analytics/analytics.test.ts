import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS } from '../data/assumptions';
import { simulate } from '../engine/sim';
import { emptyScenario, toScenario, type ParkEvent } from '../engine/events';
import { categoryOf, daysOf2023, type Category } from './calendar';
import { simulateYear, largestRemainder } from './distribution';
import { DEFAULT_FILTERS, calendarCounts, dailyAvailable, filterDays, plausibility } from './filters';
import { INDICATORS } from './indicators';
import { CALENDAR_PRESETS, DEFAULT_PARAMS, PARAM_META, type AnalyticsParams, type PresetId } from './params';
import { projection } from './projection';
import { rideStats } from './proxy';
import { REVENUE_DISCLAIMER, REVENUE_LABEL, dayRevenue, dynamicPricing, summarize } from './revenue';
import { ESRI_ATTRIBUTION, SOURCE_BY_ID } from './sources';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const presets = Object.keys(CALENDAR_PRESETS) as PresetId[];

describe('calendar 2023', () => {
  it('assigns exactly one category per day with the documented counts', () => {
    const counts: Record<Category, number> = {
      lebaran: 0,
      nataru: 0,
      nasional: 0,
      cuti: 0,
      sekolah: 0,
      ramadan: 0,
      biasa: 0,
    };
    for (const d of daysOf2023()) counts[categoryOf(d)]++;
    expect(counts).toEqual({
      lebaran: 7,
      nataru: 11,
      nasional: 12,
      cuti: 5,
      sekolah: 23,
      ramadan: 23,
      biasa: 284,
    });
  });

  it('applies the overlap priority', () => {
    expect(categoryOf('2023-04-22')).toBe('lebaran'); // Idul Fitri, school holiday, Ramadan window edge
    expect(categoryOf('2023-04-18')).toBe('sekolah'); // school holiday inside Ramadan
    expect(categoryOf('2023-12-25')).toBe('nataru'); // Natal inside Nataru
    expect(categoryOf('2023-06-28')).toBe('cuti'); // cuti bersama beats school holiday
    expect(categoryOf('2023-01-22')).toBe('nasional');
  });
});

describe('daily distribution (spec 4.1)', () => {
  it('keeps the observed 2023 total for every preset', () => {
    for (const id of presets) {
      const days = simulateYear({ ...DEFAULT_PARAMS, ...CALENDAR_PRESETS[id] });
      expect(days).toHaveLength(365);
      expect(sum(days.map((d) => d.visitors))).toBe(737_650);
      expect(days.every((d) => d.visitors > 0)).toBe(true);
    }
  });

  it('keeps the total for random parameters inside their ranges', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 50; n++) {
      const p = { ...DEFAULT_PARAMS } as AnalyticsParams;
      for (const m of PARAM_META) p[m.key] = m.min + (m.max - m.min) * rand();
      const days = simulateYear(p);
      expect(sum(days.map((d) => d.visitors))).toBe(737_650);
      expect(days.every((d) => d.visitors > 0)).toBe(true);
    }
  });

  it('does not double count a holiday on a weekend', () => {
    const days = simulateYear(DEFAULT_PARAMS);
    const sunHoliday = days.find((d) => d.date === '2023-01-22')!; // Imlek, Sunday
    expect(sunHoliday.category).toBe('nasional');
    expect(sunHoliday.e).toBe(1);
    expect(sunHoliday.b).toBe(DEFAULT_PARAMS.weekend);
  });

  it('applies Nataru weekend on top of the weekend base', () => {
    const d = simulateYear(DEFAULT_PARAMS).find((x) => x.date === '2023-12-23')!; // Saturday
    expect(d.b * d.e).toBeCloseTo(DEFAULT_PARAMS.weekend * DEFAULT_PARAMS.nataruWeekend, 9);
  });

  it('moderate preset matches the documented plausibility check', () => {
    const p = plausibility(simulateYear(DEFAULT_PARAMS));
    expect(Math.round(p.weekdayAvg)).toBeGreaterThan(1600);
    expect(Math.round(p.weekdayAvg)).toBeLessThan(1720);
    expect(Math.round(p.weekendAvg)).toBeGreaterThan(2600);
    expect(Math.round(p.weekendAvg)).toBeLessThan(2750);
  });

  it('largest remainder keeps the exact total', () => {
    expect(sum(largestRemainder([1, 1, 1], 10))).toBe(10);
  });
});

describe('every parameter changes something', () => {
  const base = simulateYear(DEFAULT_PARAMS);
  const calendarKeys = PARAM_META.filter((m) => m.group === 'Kalender & cuaca').map((m) => m.key);
  it.each(calendarKeys)('%s reshapes the distribution', (key) => {
    const m = PARAM_META.find((x) => x.key === key)!;
    const v = DEFAULT_PARAMS[key] === m.max ? m.min : m.max;
    const days = simulateYear({ ...DEFAULT_PARAMS, [key]: v });
    expect(days.some((d, i) => d.visitors !== base[i].visitors)).toBe(true);
  });

  it('price index scales simulated ticket revenue', () => {
    const d = base[0];
    const a = dayRevenue(d, DEFAULT_ASSUMPTIONS, DEFAULT_PARAMS).ticketTotal;
    const b = dayRevenue(d, DEFAULT_ASSUMPTIONS, {
      ...DEFAULT_PARAMS,
      priceIndex: 0.8,
    }).ticketTotal;
    expect(b).toBeCloseTo(a * 0.8, 6);
  });

  it('projection and dynamic-pricing parameters change their outputs', () => {
    expect(projection({ ...DEFAULT_PARAMS, projDown: -0.5 })[6].turun).toBe(Math.round(737_650 * 0.5));
    expect(projection({ ...DEFAULT_PARAMS, projUp: 0.1 })[8].naik).toBe(Math.round(737_650 * 1.1 ** 3));
    expect(dynamicPricing(1_000_000, DEFAULT_PARAMS).delta).toBeCloseTo(20_000, 6);
  });

  it('queue scale scales proxy waits', () => {
    expect(rideStats(1.3)[0].avgWait).toBeCloseTo(rideStats(1)[0].avgWait * 1.3, 6);
  });
});

describe('revenue (spec 4.4)', () => {
  it('uses weekend prices on calendar days except Ramadan', () => {
    const days = simulateYear(DEFAULT_PARAMS);
    expect(days.find((d) => d.date === '2023-07-12')!.priceType).toBe('weekend'); // school holiday Wednesday
    expect(days.find((d) => d.date === '2023-03-29')!.priceType).toBe('weekday'); // Ramadan Wednesday
  });

  it('summarizes visitor-weighted revenue', () => {
    const days = simulateYear(DEFAULT_PARAMS);
    const s = summarize(days.map((d) => dayRevenue(d, DEFAULT_ASSUMPTIONS, DEFAULT_PARAMS)));
    expect(s.visitors).toBeCloseTo(737_650, 6);
    expect(s.total).toBeCloseTo(s.ticketTotal + s.fnb + s.merch, 3);
  });
});

describe('filters and granularity (spec 6)', () => {
  const days = simulateYear(DEFAULT_PARAMS);
  it('daily data exists only when the year range contains 2023', () => {
    expect(dailyAvailable({ ...DEFAULT_FILTERS, yearFrom: 2018, yearTo: 2022 })).toBe(false);
    expect(filterDays(days, { ...DEFAULT_FILTERS, yearTo: 2022 })).toHaveLength(0);
  });

  it('filters by date range, month and day tags', () => {
    expect(
      filterDays(days, {
        ...DEFAULT_FILTERS,
        dateFrom: '2023-07-01',
        dateTo: '2023-07-31',
      }),
    ).toHaveLength(31);
    expect(filterDays(days, { ...DEFAULT_FILTERS, month: 2 })).toHaveLength(28);
    expect(filterDays(days, { ...DEFAULT_FILTERS, tags: ['lebaran'] })).toHaveLength(7);
    expect(filterDays(days, { ...DEFAULT_FILTERS, tags: ['weekend'] })).toHaveLength(105);
  });
});

describe('registries', () => {
  it('keeps 54 indicators: 18 ada, 27 baru, 9 pending', () => {
    expect(INDICATORS).toHaveLength(54);
    expect(INDICATORS.filter((i) => i.status === 'ada')).toHaveLength(18);
    expect(INDICATORS.filter((i) => i.status === 'baru')).toHaveLength(27);
    expect(INDICATORS.filter((i) => i.status === 'pending')).toHaveLength(9);
    expect(INDICATORS.filter((i) => i.status === 'pending').every((i) => i.need)).toBe(true);
  });

  it('every parameter source exists in the source registry', () => {
    for (const m of PARAM_META) for (const s of m.sources) expect(SOURCE_BY_ID[s], s).toBeDefined();
  });
});

describe('simulator linkage and parameter history', () => {
  const ev = (e: Record<string, unknown>, i: number) => ({ id: String(i), ts: i, at: 12, ...e }) as ParkEvent;

  it('simulator admits the simulated visitors of its date', () => {
    const sc = toScenario([ev({ type: 'sim_date_set', date: '2023-03-01' }, 1)]);
    expect(sc.dayVisitors).toBe(simulateYear(DEFAULT_PARAMS).find((d) => d.date === '2023-03-01')!.visitors);
    expect(simulate({ ...sc, slot: 31 }).current.cumVisitors).toBeCloseTo(sc.dayVisitors, 0);
  });

  it('logs parameter changes and resets them', () => {
    const sc = toScenario([
      ev({ type: 'param_set', key: 'weekend', value: 1.9 }, 1),
      ev({ type: 'param_preset', preset: 'tajam' }, 2),
      ev({ type: 'param_reset', key: 'ramadan' }, 3),
      ev({ type: 'param_reset' }, 4),
    ]);
    expect(sc.params).toEqual(DEFAULT_PARAMS);
    expect(sc.paramLog[0]).toMatchObject({
      key: 'weekend',
      from: 1.6,
      to: 1.9,
      via: 'manual',
    });
    expect(sc.paramLog.some((c) => c.via === 'preset' && c.key === 'lebaran' && c.to === 1.9)).toBe(true);
    expect(sc.paramLog.some((c) => c.via === 'reset' && c.key === 'ramadan' && c.to === 0.75)).toBe(true);
    expect(sc.paramLog.at(-1)!.via).toBe('reset');
  });

  it('clamps parameters to their range', () => {
    const sc = toScenario([ev({ type: 'param_set', key: 'weekend', value: 99 }, 1)]);
    expect(sc.params.weekend).toBe(2.5);
  });

  it('default simulator day is a school-holiday Saturday', () => {
    expect(emptyScenario().day).toBe('weekend');
  });
});

describe('six pre-implementation checks', () => {
  it('reports ordinary weekday/weekend averages, min and max per preset (check 1)', () => {
    const rows = presets.map((id) => {
      const days = simulateYear({ ...DEFAULT_PARAMS, ...CALENDAR_PRESETS[id] });
      const avg = (xs: number[]) => sum(xs) / xs.length;
      const ord = days.filter((d) => d.category === 'biasa');
      const wd = ord.filter((d) => !d.weekend).map((d) => d.visitors);
      const we = ord.filter((d) => d.weekend).map((d) => d.visitors);
      const lo = days.reduce((a, b) => (b.visitors < a.visitors ? b : a));
      const hi = days.reduce((a, b) => (b.visitors > a.visitors ? b : a));
      expect(sum(days.map((d) => d.visitors))).toBe(737_650);
      expect(wd.length + we.length).toBe(284);
      return { id, weekday: Math.round(avg(wd)), weekend: Math.round(avg(we)), min: `${lo.visitors} (${lo.date})`, max: `${hi.visitors} (${hi.date})` };
    });
    console.table(rows);
    expect(rows[0].weekend / rows[0].weekday).toBeLessThan(rows[2].weekend / rows[2].weekday);
  });

  it('keeps every original calendar category beside the model category (check 2)', () => {
    const days = simulateYear(DEFAULT_PARAMS);
    const idulFitri = days.find((d) => d.date === '2023-04-22')!;
    expect(idulFitri.category).toBe('lebaran');
    expect(idulFitri.calendar).toEqual(['lebaran', 'nasional', 'sekolah']);
    const counts = calendarCounts(days);
    expect(sum(counts.map((c) => c.model))).toBe(365);
    expect(counts.find((c) => c.category === 'sekolah')!.calendar).toBeGreaterThan(counts.find((c) => c.category === 'sekolah')!.model);
    const sekolahModel = filterDays(days, { ...DEFAULT_FILTERS, tags: ['sekolah'], tagBasis: 'model' }).length;
    const sekolahCal = filterDays(days, { ...DEFAULT_FILTERS, tags: ['sekolah'] }).length;
    expect(sekolahModel).toBe(23);
    expect(sekolahCal).toBeGreaterThan(sekolahModel);
  });

  it('documents Nataru factors as JTP Group scenario assumptions (check 3)', () => {
    for (const k of ['nataruWeekday', 'nataruWeekend'] as const) {
      const m = PARAM_META.find((x) => x.key === k)!;
      expect(m.cls).toBe('Asumsi');
      expect(m.basis).toMatch(/JTP Group.*bukan pengukuran langsung JTP1/);
    }
  });

  it('labels revenue on the 2026 price basis with index 1.00 (check 4)', () => {
    expect(DEFAULT_PARAMS.priceIndex).toBe(1);
    expect(REVENUE_LABEL).toBe('Revenue tersimulasi · basis harga 2026');
    expect(REVENUE_DISCLAIMER).toMatch(/Bukan laporan revenue historis 2023/);
  });

  it('classifies BMKG as forecast and Open-Meteo as modelled context (check 5)', () => {
    expect(SOURCE_BY_ID.S13.cls).toBe('Prakiraan');
    expect(SOURCE_BY_ID.S12.cls).toBe('Konteks termodelkan');
    expect(INDICATORS.find((i) => i.id === 'O5')!.cls).toBe('F·S');
    expect(INDICATORS.find((i) => i.id === 'T5')!.cls).toMatch(/^K/);
  });

  it('records access status for every source and the Esri attribution (check 6)', () => {
    for (const s of Object.values(SOURCE_BY_ID)) expect(s.accessNote.length).toBeGreaterThan(10);
    expect(SOURCE_BY_ID.S02.access).toBe('Belum terverifikasi');
    expect(SOURCE_BY_ID.S16.note).toContain(ESRI_ATTRIBUTION);
  });
});
