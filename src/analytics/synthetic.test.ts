import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS } from '../data/assumptions';
import { simulateYear } from './distribution';
import { DEFAULT_PARAMS } from './params';
import { dayRevenue } from './revenue';
import { campaigns, channels, demographics, origins, preferences, PREF_N, revenueReport, reviews, revisits, sentiment } from './synthetic';

const days = simulateYear(DEFAULT_PARAMS);
const rev = days.map((d) => dayRevenue(d, DEFAULT_ASSUMPTIONS, DEFAULT_PARAMS));
const total = days.reduce((s, d) => s + d.visitors, 0);
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6 * Math.max(1, b));

describe('synthetic data for pending slots', () => {
  it('visitor mixes sum to the simulated total', () => {
    close(demographics(days).reduce((s, r) => s + r.female + r.male, 0), total);
    close(origins(days).reduce((s, r) => s + r.n, 0), total);
    const r = revisits(days);
    close(r.repeat + r.first, total);
    close(channels(days, rev).reduce((s, c) => s + c.visitors, 0), total);
  });

  it('is deterministic and responds to filters', () => {
    expect(revenueReport(rev)).toEqual(revenueReport(rev));
    const weekend = days.filter((d) => d.weekend);
    expect(reviews(weekend).n).toBeLessThan(reviews(days).n);
  });

  it('ratings, sentiment and preferences stay in valid ranges', () => {
    const r = reviews(days);
    expect(r.adjusted).toBeGreaterThan(3);
    expect(r.adjusted).toBeLessThan(5);
    const s = sentiment(days);
    close(s.positive + s.neutral + s.negative, s.total);
    const p = preferences([{ id: 'a', name: 'A', riderShare: 0.6 }, { id: 'b', name: 'B', riderShare: 0.4 }]);
    expect(p.reduce((t, x) => t + x.n, 0)).toBe(PREF_N);
  });

  it('revenue report realises below simulation and campaigns follow the date filter', () => {
    const r = revenueReport(rev);
    expect(r.realisation).toBeGreaterThan(0.85);
    expect(r.realisation).toBeLessThan(1);
    expect(campaigns(days, rev)).toHaveLength(4);
    expect(campaigns(days.filter((d) => d.month === 1), rev)).toHaveLength(0);
  });
});
