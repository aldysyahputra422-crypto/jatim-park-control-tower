import type { Assumptions } from '../data/assumptions';
import { TICKETS, type TicketId } from '../data/park';
import type { SimDay } from './distribution';
import type { AnalyticsParams } from './params';

export const REVENUE_LABEL = 'Revenue tersimulasi · basis harga 2026';
export const REVENUE_DISCLAIMER = 'Pengunjung tersimulasi 2023 × harga tiket 2026 × indeks harga. Bukan laporan revenue historis 2023.';

export interface DayRevenue {
  date: string;
  visitors: number;
  counts: Record<TicketId, number>;
  tickets: Record<TicketId, number>;
  ticketTotal: number;
  fnb: number;
  merch: number;
  total: number;
}

export function ticketMix(a: Assumptions): Record<TicketId, number> {
  return {
    jp1mt: Math.max(0, 1 - a.mixJp1ma - a.mixTerusan3),
    jp1ma: a.mixJp1ma,
    terusan3: a.mixTerusan3,
  };
}

/** Spec 4.4: simulated revenue on a 2026 price basis; not a historical 2023 revenue report. */
export function dayRevenue(d: SimDay, a: Assumptions, p: AnalyticsParams, only?: TicketId[]): DayRevenue {
  const mix = ticketMix(a);
  const counts = {} as Record<TicketId, number>;
  const tickets = {} as Record<TicketId, number>;
  let visitors = 0;
  let ticketTotal = 0;
  for (const t of TICKETS) {
    const included = !only || only.length === 0 || only.includes(t.id);
    counts[t.id] = included ? d.visitors * mix[t.id] : 0;
    tickets[t.id] = counts[t.id] * t.price[d.priceType] * p.priceIndex;
    visitors += counts[t.id];
    ticketTotal += tickets[t.id];
  }
  const fnb = visitors * a.fnbPerCapita;
  const merch = visitors * a.merchPerCapita;
  return {
    date: d.date,
    visitors,
    counts,
    tickets,
    ticketTotal,
    fnb,
    merch,
    total: ticketTotal + fnb + merch,
  };
}

export interface RevenueSummary {
  visitors: number;
  counts: Record<TicketId, number>;
  tickets: Record<TicketId, number>;
  ticketTotal: number;
  fnb: number;
  merch: number;
  total: number;
  perCapita: number;
}

export function summarize(rows: DayRevenue[]): RevenueSummary {
  const s: RevenueSummary = {
    visitors: 0,
    counts: { jp1mt: 0, jp1ma: 0, terusan3: 0 },
    tickets: { jp1mt: 0, jp1ma: 0, terusan3: 0 },
    ticketTotal: 0,
    fnb: 0,
    merch: 0,
    total: 0,
    perCapita: 0,
  };
  for (const r of rows) {
    s.visitors += r.visitors;
    s.ticketTotal += r.ticketTotal;
    s.fnb += r.fnb;
    s.merch += r.merch;
    s.total += r.total;
    for (const t of TICKETS) {
      s.counts[t.id] += r.counts[t.id];
      s.tickets[t.id] += r.tickets[t.id];
    }
  }
  s.perCapita = s.visitors ? s.total / s.visitors : 0;
  return s;
}

/** Spec 4.5: literature-benchmark calculator. */
export function dynamicPricing(ticketBase: number, p: AnalyticsParams) {
  return {
    base: ticketBase,
    uplift: p.dynUplift,
    share: p.dynShare,
    delta: ticketBase * p.dynShare * p.dynUplift,
    benchmarkLow: ticketBase * p.dynShare * 0.005,
    benchmarkHigh: ticketBase * p.dynShare * 0.075,
  };
}

/** R9: estimated participation per journey stage; no individual tracking. */
export function participation(visitors: number, p: AnalyticsParams) {
  return [
    { stage: 'Masuk gerbang', people: visitors, share: 1 },
    {
      stage: 'Naik ≥1 wahana',
      people: visitors * p.rideParticipation,
      share: p.rideParticipation,
    },
    {
      stage: 'Belanja F&B',
      people: visitors * p.fnbParticipation,
      share: p.fnbParticipation,
    },
    {
      stage: 'Belanja merch',
      people: visitors * p.merchParticipation,
      share: p.merchParticipation,
    },
  ];
}
