import { describe, expect, it } from 'vitest';
import { yearFor } from '../engine/events';
import { compareToSim, monthsCovered, parseActualCsv, parseDate } from './actuals';
import { DEFAULT_PARAMS } from './params';

describe('actual-data CSV parser', () => {
  it('accepts ISO and Indonesian dates, semicolons, BOM and quotes', () => {
    expect(parseDate('2023-02-29')).toBeNull();
    expect(parseDate('29/02/2024')).toBe('2024-02-29');
    const r = parseActualCsv('\uFEFFtanggal;pengunjung\n"02/01/2023";"1 250"\n2023-01-01;900\n');
    expect(r.issues).toEqual([]);
    expect(r.rows).toEqual([
      { date: '2023-01-01', visitors: 900 },
      { date: '2023-01-02', visitors: 1250 },
    ]);
  });

  it('reports bad rows with line numbers and keeps good ones', () => {
    const r = parseActualCsv('date,visitors\n2023-01-01,10\n2023-13-01,5\n2023-01-02,-3\n2023-01-03,1.5\n2023-01-01,7\n');
    expect(r.rows).toEqual([{ date: '2023-01-01', visitors: 10 }]);
    expect(r.issues.map((i) => i.line)).toEqual([3, 4, 5, 6]);
  });

  it('keeps separators inside quoted cells in their column', () => {
    const r = parseActualCsv('date,note,visitors\n2023-01-01,"libur, 2",1200\n2023-01-02,"a ""b"", 3",900\n');
    expect(r.issues).toEqual([]);
    expect(r.rows.map((x) => x.visitors)).toEqual([1200, 900]);
  });

  it('rejects files without the required header', () => {
    expect(parseActualCsv('day,count\n2023-01-01,1').issues[0].message).toMatch(/date.*visitors/);
    expect(parseActualCsv('').issues[0].message).toMatch(/kosong/);
  });
});

describe('accuracy vs simulation', () => {
  const sim = yearFor(DEFAULT_PARAMS);

  it('is perfect when actuals equal the simulation', () => {
    const a = compareToSim(sim.map((d) => ({ date: d.date, visitors: d.visitors })), sim)!;
    expect(a.n).toBe(365);
    expect(a.mape).toBe(0);
    expect(a.wape).toBe(0);
    expect(a.simTotal).toBe(737_650);
    expect(a.byMonth).toHaveLength(12);
  });

  it('measures a uniform 10% under-forecast', () => {
    const rows = sim.slice(0, 31).map((d) => ({ date: d.date, visitors: Math.round(d.visitors / 0.9) }));
    const a = compareToSim(rows, sim)!;
    expect(a.n).toBe(31);
    expect(a.mape!).toBeGreaterThan(0.09);
    expect(a.mape!).toBeLessThan(0.11);
    expect(a.bias).toBeLessThan(0);
    expect(a.worst).toHaveLength(10);
  });

  it('excludes zero-visitor days from MAPE and returns null without overlap', () => {
    const a = compareToSim([{ date: sim[0].date, visitors: 0 }], sim)!;
    expect(a.mape).toBeNull();
    expect(a.wape).toBeNull();
    expect(a.bias).toBeNull();
    expect(a.byCategory[0].wape).toBeNull();
    expect(a.zeroDays).toBe(1);
    expect(compareToSim([{ date: '2024-01-01', visitors: 5 }], sim)).toBeNull();
  });

  it('counts calendar months for the forecast lock', () => {
    expect(monthsCovered([{ date: '2023-01-01', visitors: 1 }, { date: '2023-01-31', visitors: 1 }, { date: '2024-01-01', visitors: 1 }])).toBe(2);
  });
});
