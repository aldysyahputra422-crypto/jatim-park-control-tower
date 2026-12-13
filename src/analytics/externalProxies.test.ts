import { describe, expect, it } from 'vitest';
import { ANCOL_2023, ancolRevenuePerRideVisit, ancolRideVisits, REVIEW_ASPECTS_GROUP, SURVEY_2016, SURVEY_2018 } from './externalProxies';
import { INDICATORS } from './indicators';
import { SOURCE_BY_ID } from './sources';

const sum = (xs: { n: number }[]) => xs.reduce((s, x) => s + x.n, 0);

describe('external proxies', () => {
  it('survey frequencies add up to the reported sample sizes', () => {
    for (const s of [SURVEY_2016, SURVEY_2018]) {
      expect(sum(s.gender)).toBe(s.n);
      expect(sum(s.age)).toBe(s.n);
    }
    expect(sum(SURVEY_2018.visit!)).toBe(SURVEY_2018.n);
  });

  it('Ancol benchmark matches the annual report arithmetic', () => {
    expect(ancolRideVisits()).toBe(5_703_652);
    expect(Math.round(ancolRevenuePerRideVisit())).toBe(105_163);
    expect(ANCOL_2023.ticketRevenueGate).toBe(311_847e6);
  });

  it('review aspect counts never exceed the corpus', () => {
    for (const a of REVIEW_ASPECTS_GROUP.aspects) expect(a.n).toBeLessThanOrEqual(REVIEW_ASPECTS_GROUP.reviews);
  });

  it('every proxy source is registered as Proksi and pending indicators stay pending', () => {
    for (const id of ['S21', 'S22', 'S23', 'S24']) expect(SOURCE_BY_ID[id].cls).toBe('Proksi');
    for (const id of ['V7', 'V8', 'V9', 'A8', 'R10', 'C3', 'C4', 'M3', 'M4']) expect(INDICATORS.find((i) => i.id === id)!.status).toBe('pending');
  });
});
