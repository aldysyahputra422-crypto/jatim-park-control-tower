/**
 * Proksi eksternal untuk slot yang datanya belum tersedia dari pengelola.
 * Semua angka disalin dari dokumen sumber; tidak ada yang mewakili data POS/CRM/keuangan JTP1.
 */

export interface SurveyShare {
  label: string;
  n: number;
}

export interface VisitorSurvey {
  source: string;
  year: number;
  n: number;
  method: string;
  gender: SurveyShare[];
  age: SurveyShare[];
  visit?: SurveyShare[];
}

/** S21 · Tabel 4.1–4.2, n=105, kuesioner di lokasi (incidental sampling), data primer 2016. */
export const SURVEY_2016: VisitorSurvey = {
  source: 'S21',
  year: 2016,
  n: 105,
  method: 'Kuesioner di lokasi, sampel insidental',
  gender: [
    { label: 'Perempuan', n: 62 },
    { label: 'Laki-laki', n: 43 },
  ],
  age: [
    { label: '< 20', n: 14 },
    { label: '20–29', n: 49 },
    { label: '30–39', n: 31 },
    { label: '40–49', n: 10 },
    { label: '≥ 50', n: 1 },
  ],
};

/** S22 · Table 3, n=100, Google Form April 2018, responden ≥ 20 tahun (purposive). */
export const SURVEY_2018: VisitorSurvey = {
  source: 'S22',
  year: 2018,
  n: 100,
  method: 'Google Form, responden ≥ 20 tahun',
  gender: [
    { label: 'Perempuan', n: 14 },
    { label: 'Laki-laki', n: 86 },
  ],
  age: [
    { label: '< 20', n: 0 },
    { label: '20–29', n: 86 },
    { label: '30–39', n: 3 },
    { label: '40–49', n: 11 },
    { label: '≥ 50', n: 0 },
  ],
  visit: [
    { label: 'Kunjungan pertama', n: 10 },
    { label: 'Kunjungan ulang', n: 90 },
  ],
};

/** S23 · Laporan Tahunan PJAA 2023: pendapatan tiket (juta Rp) dan pengunjung per pintu gerbang. */
export const ANCOL_2023 = {
  source: 'S23',
  ticketRevenueRides: 599_815e6,
  ticketRevenueGate: 311_847e6,
  visitors: [
    { label: 'Dufan', n: 2_238_160 },
    { label: 'Samudra', n: 1_473_275 },
    { label: 'Sea World', n: 1_335_082 },
    { label: 'Atlantis', n: 657_135 },
  ],
};

export const ancolRideVisits = () => ANCOL_2023.visitors.reduce((s, v) => s + v.n, 0);

/** Pendapatan tiket wahana dibagi kunjungan berbayar ke empat wahana utama; unit lain bisa ikut di pembilang. */
export const ancolRevenuePerRideVisit = () => ANCOL_2023.ticketRevenueRides / ancolRideVisits();

/** S24 · ulasan Google Maps + TripAdvisor 2020–2025, seluruh Jatim Park Group, anotasi LLM (kesesuaian pakar 82%). */
export const REVIEW_ASPECTS_GROUP = {
  source: 'S24',
  reviews: 4_195,
  rawJtp1: 757 + 323,
  aspects: [
    { label: 'Atraksi', n: 3_822 },
    { label: 'Amenitas', n: 1_183 },
    { label: 'Aksesibilitas', n: 470 },
  ],
};

export const share = (n: number, total: number) => (total > 0 ? n / total : 0);
