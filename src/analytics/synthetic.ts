/**
 * Data sintetis untuk slot Pending (V7, V8, V9, A8, R10, C3, C4, M3, M4).
 * Dibangkitkan secara deterministik dari hari tersimulasi yang lolos filter, dikalibrasi ke proksi publik (S09, S21–S24).
 * Bukan data JTP1: setiap angka di sini berkelas Simulasi.
 */
import type { Category } from './calendar';
import type { SimDay } from './distribution';
import { PUBLIC_RATING } from './observed';
import type { DayRevenue } from './revenue';

export const SYNTH_TAG = 'Data sintetis';
export const SYNTH_NOTE = 'Dibangkitkan dari pengunjung tersimulasi dan asumsi terkalibrasi untuk mengilustrasikan fitur. Bukan data JTP1; diganti otomatis bila data asli tersedia.';

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** mulberry32 */
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PEAK: Category[] = ['lebaran', 'nataru', 'sekolah'];
export type DayKind = 'weekday' | 'weekend' | 'peak';
export const dayKind = (d: SimDay): DayKind => (PEAK.includes(d.category) ? 'peak' : d.weekend || d.category === 'nasional' || d.category === 'cuti' ? 'weekend' : 'weekday');

type Mix = Record<DayKind, number[]>;

function mixed(days: SimDay[], labels: readonly string[], mix: Mix) {
  const out = labels.map(() => 0);
  for (const d of days) mix[dayKind(d)].forEach((w, i) => (out[i] += d.visitors * w));
  return labels.map((label, i) => ({ label, n: out[i] }));
}

const monthKey = (d: SimDay) => d.month;

/* V7 · usia × gender. Usia dewasa dikalibrasi ke S21; anak ditambahkan karena taman keluarga. */
export const AGE_GROUPS = ['< 13', '13–19', '20–29', '30–39', '40–49', '≥ 50'] as const;
const AGE_MIX: Mix = {
  weekday: [0.1, 0.14, 0.3, 0.24, 0.14, 0.08],
  weekend: [0.15, 0.1, 0.27, 0.27, 0.14, 0.07],
  peak: [0.19, 0.13, 0.24, 0.26, 0.12, 0.06],
};
const FEMALE_BY_AGE = [0.49, 0.52, 0.58, 0.59, 0.55, 0.52];

export function demographics(days: SimDay[]) {
  return mixed(days, AGE_GROUPS, AGE_MIX).map((a, i) => ({ label: a.label, female: a.n * FEMALE_BY_AGE[i], male: a.n * (1 - FEMALE_BY_AGE[i]) }));
}

/* V8 · asal daerah. Porsi Jawa Timur 72% / 68% / 53% (weekday / weekend / musim puncak), sekitar 64% di proksi JTP3. */
export const REGIONS = ['Malang Raya', 'Surabaya Raya', 'Jatim lainnya', 'Jateng & DIY', 'Jabodetabek', 'Jabar & Banten', 'Bali & Nusa Tenggara', 'Luar Jawa lainnya'] as const;
const REGION_MIX: Mix = {
  weekday: [0.38, 0.18, 0.16, 0.08, 0.08, 0.04, 0.03, 0.05],
  weekend: [0.3, 0.22, 0.16, 0.09, 0.1, 0.05, 0.03, 0.05],
  peak: [0.2, 0.18, 0.15, 0.12, 0.15, 0.08, 0.05, 0.07],
};
export const EAST_JAVA = new Set<string>(['Malang Raya', 'Surabaya Raya', 'Jatim lainnya']);

export function origins(days: SimDay[]) {
  return mixed(days, REGIONS, REGION_MIX).sort((a, b) => b.n - a.n);
}

/* V9 · baru vs ulang. S22 (90% ulang) bias sampel; asumsi konservatif lebih rendah, turun di musim puncak. */
export const REPEAT_SHARE: Record<DayKind, number> = { weekday: 0.44, weekend: 0.37, peak: 0.26 };

export function revisits(days: SimDay[]) {
  const months = new Map<number, { month: number; repeat: number; first: number }>();
  let repeat = 0;
  let total = 0;
  for (const d of days) {
    const r = d.visitors * REPEAT_SHARE[dayKind(d)];
    repeat += r;
    total += d.visitors;
    const m = months.get(monthKey(d)) ?? { month: d.month, repeat: 0, first: 0 };
    m.repeat += r;
    m.first += d.visitors - r;
    months.set(d.month, m);
  }
  return { repeat, first: total - repeat, total, monthly: [...months.values()].sort((a, b) => a.month - b.month) };
}

/* A8 · survei sintetis n=400: peluang memilih wahana ∝ porsi penumpang^0,8 × variasi selera. */
export const PREF_N = 400;

export function preferences(rides: { id: string; name: string; riderShare: number }[]) {
  const r = rng('A8');
  const w = rides.map((x) => Math.pow(Math.max(x.riderShare, 0.001), 0.8) * (0.75 + 0.5 * r()));
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const raw = w.map((v) => (PREF_N * v) / sum);
  const out = raw.map(Math.floor);
  let left = PREF_N - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => left-- > 0 && (out[i] += 1));
  return rides.map((x, i) => ({ id: x.id, name: x.name, n: rides.length ? out[i] : 0 })).sort((a, b) => b.n - a.n);
}

/* R10 · laporan revenue sintetis: revenue tersimulasi dikurangi kebocoran (diskon, komplimen, promo) 7% ± variasi bulanan. */
export const LEAKAGE = 0.07;

export function revenueReport(rev: DayRevenue[]) {
  const months = new Map<number, { month: number; sim: number; report: number }>();
  for (const d of rev) {
    const month = Number(d.date.slice(5, 7));
    const m = months.get(month) ?? { month, sim: 0, report: 0 };
    m.sim += d.total;
    months.set(month, m);
  }
  const monthly = [...months.values()].sort((a, b) => a.month - b.month);
  for (const m of monthly) {
    const noise = (rng(`R10-${m.month}`)() - 0.5) * 0.08;
    m.report = m.sim * (1 - LEAKAGE + noise);
  }
  const sim = monthly.reduce((s, m) => s + m.sim, 0);
  const report = monthly.reduce((s, m) => s + m.report, 0);
  return { monthly, sim, report, realisation: sim > 0 ? report / sim : 0 };
}

/* C3 · ulasan sintetis bertanggal: 0,15% pengunjung menulis ulasan; bintang dikalibrasi ke distribusi TripAdvisor (S09), lebih buruk di hari puncak. */
export const REVIEW_RATE = 0.0015;
const BASE_STARS = [1, 2, 3, 4, 5].map((s) => PUBLIC_RATING.stars[s as 1 | 2 | 3 | 4 | 5] / PUBLIC_RATING.reviews);
const PEAK_SHIFT = [0.03, 0.02, 0.01, -0.03, -0.03];
export const RATING_PRIOR = { mean: 4.0, weight: 50 };

function starProbs(d: SimDay) {
  const p = BASE_STARS.map((b, i) => Math.max(0, b + (dayKind(d) === 'peak' ? PEAK_SHIFT[i] : 0)));
  const ps = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / ps);
}

export function reviews(days: SimDay[]) {
  const stars = [0, 0, 0, 0, 0];
  const months = new Map<number, { month: number; n: number; sum: number; neg: number }>();
  for (const d of days) {
    const n = d.visitors * REVIEW_RATE;
    const p = starProbs(d);
    const m = months.get(d.month) ?? { month: d.month, n: 0, sum: 0, neg: 0 };
    p.forEach((v, i) => {
      const c = n * v;
      stars[i] += c;
      m.sum += c * (i + 1);
      if (i < 2) m.neg += c;
    });
    m.n += n;
    months.set(d.month, m);
  }
  const n = stars.reduce((a, b) => a + b, 0);
  const sum = stars.reduce((a, c, i) => a + c * (i + 1), 0);
  const raw = n > 0 ? sum / n : 0;
  const adjusted = (RATING_PRIOR.mean * RATING_PRIOR.weight + sum) / (RATING_PRIOR.weight + n);
  const monthly = [...months.values()].sort((a, b) => a.month - b.month).map((m) => ({ month: m.month, n: m.n, rating: m.n > 0 ? m.sum / m.n : 0, negShare: m.n > 0 ? m.neg / m.n : 0 }));
  return { stars, n, raw, adjusted, monthly };
}

/* C4 · sentimen: bintang 4–5 positif, 3 netral, 1–2 negatif; keluhan dibagi ke aspek, antrean lebih berat di hari puncak. */
export const COMPLAINT_ASPECTS = ['Antrean', 'Harga', 'Kebersihan', 'Fasilitas rusak', 'Parkir & akses'] as const;
const COMPLAINT_MIX: Mix = {
  weekday: [0.18, 0.3, 0.18, 0.22, 0.12],
  weekend: [0.3, 0.26, 0.15, 0.17, 0.12],
  peak: [0.42, 0.2, 0.13, 0.12, 0.13],
};

export function sentiment(days: SimDay[]) {
  const r = reviews(days);
  const positive = r.stars[3] + r.stars[4];
  const neutral = r.stars[2];
  const negative = r.stars[0] + r.stars[1];
  const negDays = days.map((d) => {
    const p = starProbs(d);
    return { ...d, visitors: d.visitors * REVIEW_RATE * (p[0] + p[1]) };
  });
  const aspects = mixed(negDays, COMPLAINT_ASPECTS, COMPLAINT_MIX);
  const aspectSum = aspects.reduce((s, a) => s + a.n, 0) || 1;
  return { positive, neutral, negative, total: r.n, aspects: aspects.map((a) => ({ label: a.label, share: a.n / aspectSum })), monthly: r.monthly };
}

/* M3 · channel pembelian. */
export const CHANNELS = ['Loket (walk-in)', 'Website/app JTP', 'OTA (Traveloka, tiket.com)', 'Rombongan & agen travel', 'Korporat & voucher'] as const;
export const CHANNEL_MIX: Mix = {
  weekday: [0.34, 0.14, 0.18, 0.28, 0.06],
  weekend: [0.42, 0.18, 0.26, 0.08, 0.06],
  peak: [0.36, 0.2, 0.32, 0.07, 0.05],
};

export function channels(days: SimDay[], rev: DayRevenue[]) {
  const byDate = new Map(rev.map((r) => [r.date, r]));
  const out = CHANNELS.map((label) => ({ label, visitors: 0, revenue: 0 }));
  for (const d of days) {
    const r = byDate.get(d.date);
    CHANNEL_MIX[dayKind(d)].forEach((w, i) => {
      out[i].visitors += d.visitors * w;
      out[i].revenue += (r?.ticketTotal ?? 0) * w;
    });
  }
  return out;
}

/* M4 · kampanye sintetis 2023 dengan kode promo. */
export interface Campaign {
  id: string;
  name: string;
  code: string;
  from: string;
  to: string;
  weekdayOnly?: boolean;
  redemption: number;
  discount: number;
  cost: number;
}

export const CAMPAIGNS: Campaign[] = [
  { id: 'ramadan', name: 'Ramadan Ceria', code: 'RAMADAN23', from: '2023-03-23', to: '2023-04-20', redemption: 0.08, discount: 0.15, cost: 45e6 },
  { id: 'sekolah', name: 'Liburan Sekolah', code: 'LIBURAN23', from: '2023-06-24', to: '2023-07-16', redemption: 0.1, discount: 0.1, cost: 80e6 },
  { id: 'pelajar', name: 'Pelajar Weekday', code: 'PELAJAR23', from: '2023-09-01', to: '2023-11-30', weekdayOnly: true, redemption: 0.06, discount: 0.2, cost: 30e6 },
  { id: 'nataru', name: 'Nataru', code: 'NATARU23', from: '2023-12-16', to: '2023-12-31', redemption: 0.07, discount: 0.1, cost: 60e6 },
];
/** Porsi penukaran kode yang benar-benar tambahan (tidak akan datang tanpa promo). */
export const INCREMENTALITY = 0.35;

export function campaigns(days: SimDay[], rev: DayRevenue[]) {
  const byDate = new Map(rev.map((r) => [r.date, r]));
  return CAMPAIGNS.map((c) => {
    let redemptions = 0;
    let revenue = 0;
    let discountGiven = 0;
    for (const d of days) {
      if (d.date < c.from || d.date > c.to || (c.weekdayOnly && d.weekend)) continue;
      const r = byDate.get(d.date);
      const perHead = r && r.visitors > 0 ? r.ticketTotal / r.visitors : 0;
      const k = (r?.visitors ?? d.visitors) * c.redemption;
      redemptions += k;
      revenue += k * perHead * (1 - c.discount);
      discountGiven += k * perHead * c.discount;
    }
    const incremental = revenue * INCREMENTALITY;
    /** Diskon yang diberikan ke penukar yang tetap akan datang tanpa promo. */
    const cannibalised = discountGiven * (1 - INCREMENTALITY);
    return { ...c, redemptions, revenue, incremental, roi: redemptions > 0 ? (incremental - cannibalised - c.cost) / c.cost : null };
  }).filter((c) => c.redemptions > 0);
}
