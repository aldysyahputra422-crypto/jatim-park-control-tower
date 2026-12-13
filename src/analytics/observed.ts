/** Observasi · B (S01). 2018 terekonstruksi from "403,96". */
export const ANNUAL_VISITORS: {
  year: number;
  visitors: number;
  reconstructed?: boolean;
}[] = [
  { year: 2018, visitors: 403_960, reconstructed: true },
  { year: 2019, visitors: 453_873 },
  { year: 2020, visitors: 119_462 },
  { year: 2021, visitors: 170_339 },
  { year: 2022, visitors: 723_187 },
  { year: 2023, visitors: 737_650 },
];

export const VISITORS_2023 = 737_650;

/** Observasi · D (S09), snapshot on ACCESS_DATE. */
export const PUBLIC_RATING = {
  platform: 'TripAdvisor',
  rating: 3.9,
  reviews: 318,
  stars: { 5: 101, 4: 119, 3: 78, 2: 7, 1: 13 } as Record<1 | 2 | 3 | 4 | 5, number>,
};

/** Observasi · C (S03): JTP1, school holiday July 2024. Used only as a scenario bound and plausibility check. */
export const PRESS_SCHOOL_HOLIDAY_2024 = {
  weekdayLow: 1000,
  weekdayHigh: 1200,
  weekendRatio: 2,
};
