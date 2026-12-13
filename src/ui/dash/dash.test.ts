import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, type Filters } from '../../analytics/filters';
import { toCsv } from './csv';
import { parseFilters, parseRoute, serializeFilters } from './route';

describe('URL hash state', () => {
  it('default filters serialize to an empty query', () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe('');
  });

  it('round-trips every non-default filter', () => {
    const f: Filters = {
      ...DEFAULT_FILTERS,
      yearFrom: 2019,
      yearTo: 2023,
      dateFrom: '2023-04-01',
      dateTo: '2023-04-30',
      tags: ['weekend', 'nasional'],
      tagBasis: 'model',
      tickets: ['terusan3'],
      zone: 'B',
      ride: 'waterboom',
      kind: 'outdoor',
      showSim: false,
      month: 4,
    };
    expect(parseFilters(serializeFilters(f))).toEqual(f);
  });

  it('ignores invalid values instead of producing a broken state', () => {
    const f = parseFilters('y=1990-2050&d=bad&t=xyz.weekend&m=13');
    expect(f.yearFrom).toBeGreaterThanOrEqual(2018);
    expect(f.yearTo).toBeLessThanOrEqual(2023);
    expect(f.tags).toEqual(['weekend']);
    expect(f.month).toBeNull();
  });

  it('parses page, sub-route and legacy routes', () => {
    expect(parseRoute('#/metodologi/validasi?t=weekend')).toMatchObject({ page: 'metodologi', sub: 'validasi', query: 't=weekend' });
    expect(parseRoute('#/live').page).toBe('simulator');
    expect(parseRoute('#/v/JTP1-0412')).toMatchObject({ page: 'portal' });
    expect(parseRoute('').page).toBe('ringkasan');
    expect(parseRoute('#/monitoring')).toMatchObject({ page: 'metodologi', sub: 'monitoring' });
  });
});

describe('CSV export', () => {
  it('writes provenance metadata, a data-class column and escapes values', () => {
    const csv = toCsv(
      [{ a: 'x, "y"', b: 1 }],
      [
        { key: 'a', label: 'A', value: (r) => r.a },
        { key: 'b', label: 'B', value: (r) => r.b },
      ],
      ['Kelas data: Simulasi', 'Sumber: S01'],
      () => 'Simulasi',
    );
    const lines = csv.split('\n');
    expect(lines[0]).toBe('# Kelas data: Simulasi');
    expect(lines).toContain('A,B,kelas_data');
    expect(lines).toContain('"x, ""y""",1,Simulasi');
  });
});
