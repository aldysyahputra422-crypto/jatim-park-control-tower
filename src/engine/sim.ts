import profilesJson from '../data/profiles.json';
import demandJson from '../data/demand.json';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions';
import { RIDES, SLOTS, TICKETS, type DayType, type Ride, type TicketId } from '../data/park';
import { activeBuses, isActive, visibleAt, weatherAt, type Scenario, type Weather } from './events';
import { signed, unit } from './rng';
import { statusOf, type Status } from './status';

export type ClosedReason = 'cuaca' | 'maintenance';

export interface RideState {
  id: string;
  status: Status;
  reason?: ClosedReason;
  wait: number;
  /** People in line (wait x throughput). */
  queue: number;
  /** Throughput per 15 minutes. */
  capacity: number;
  /** Revenue at Risk attributed to this ride, Rp. */
  risk: number;
}

export interface SlotResult {
  slot: number;
  weather: Weather;
  arrivals: number;
  busArrivals: number;
  exits: number;
  earlyLeavers: number;
  inPark: number;
  rides: RideState[];
  ticketCounts: Record<TicketId, number>;
  ticketRevenue: Record<TicketId, number>;
  fnbRevenue: number;
  merchRevenue: number;
  fastTrackRevenue: number;
  voucherCost: number;
  revenue: number;
  cumRevenue: number;
  cumVisitors: number;
  avgWait: number;
  satisfaction: number;
  revenueAtRisk: number;
}

export interface DayResult {
  slots: SlotResult[];
  current: SlotResult;
}

const PROFILES = profilesJson.rides;
const CURVE = demandJson.occupancyCurve;
/** Last 8 slots taper in-park occupancy before 16.30 closing (Asumsi). */
const TAPER = Array.from({ length: SLOTS }, (_, s) => (s < SLOTS - 8 ? 1 : 1 - ((s - (SLOTS - 9)) / 8) * 0.65));
/** Lunch peak for F&B around 12.15 (Asumsi). */
const LUNCH = (() => {
  const raw = Array.from({ length: SLOTS }, (_, s) => {
    const h = 8.5 + s / 4;
    return 1 + 0.8 * Math.exp(-(((h - 12.25) / 0.9) ** 2));
  });
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  return raw.map((v) => v / mean);
})();

const MAX_WAIT = 180;
const DAY_SEED: Record<DayType, number> = { weekday: 11, weekend: 29 };

function dwellSlots(a: Assumptions) {
  return Math.max(1, a.dwellHours * 4);
}

/** Baseline arrivals per slot that reproduce the dataset occupancy curve and sum to `daily`. */
export function baseArrivals(daily: number, dwell: number) {
  const target = CURVE.map((c, s) => c * TAPER[s]);
  const raw = target.map((t, s) => (s === 0 ? t : Math.max(0, t - target[s - 1] + target[s - 1] / dwell)));
  const scale = daily / raw.reduce((a, b) => a + b, 0);
  return { arrivals: raw.map((r) => r * scale), inPark: target.map((t) => t * scale) };
}


function busArrivalsAt(sc: Scenario, slot: number, size: number) {
  let n = 0;
  for (const b of activeBuses(sc)) {
    const lastSlot = b.at >= SLOTS - 1;
    if (slot === b.at) n += lastSlot ? b.count * size : (b.count * size) / 2;
    else if (slot === b.at + 1) n += (b.count * size) / 2;
  }
  return Math.max(0, n);
}

function inMaintenance(ride: Ride, index: number, slot: number, day: DayType) {
  const share = PROFILES[ride.proxy].downtimeShare * 0.6;
  return unit(DAY_SEED[day], index, Math.floor(slot / 2)) < share;
}

export function simulate(sc: Scenario): DayResult {
  const a = sc.settings;
  const dwell = dwellSlots(a);
  const daily = sc.dayVisitors;
  const base = baseArrivals(daily, dwell);
  const REF = baseArrivals(a.queueRefVisitors, dwell).inPark;
  const queueScale = sc.params.queueScale;
  const priceIndex = sc.params.priceIndex;
  const ancillary = a.fnbPerCapita + a.merchPerCapita;
  const mixMa = a.mixJp1ma;
  const mixT3 = a.mixTerusan3;
  const mix: Record<TicketId, number> = { jp1mt: Math.max(0, 1 - mixMa - mixT3), jp1ma: mixMa, terusan3: mixT3 };

  const slots: SlotResult[] = [];
  let inPark = 0;
  let cumRevenue = 0;
  let cumVisitors = 0;
  let rainSpell = 0;
  let complaints = 0;
  let recoveries = 0;

  for (let s = 0; s < SLOTS; s++) {
    const weather = weatherAt(sc, s);
    const raining = weather === 'hujan';
    rainSpell = raining ? rainSpell + 1 : 0;
    const redirect = weather !== 'cerah' && isActive(sc, 'redirect_indoor', 'indoor', s);
    const shuttle = isActive(sc, 'shuttle_museum', 'museumtubuh', s);

    const arrivals = base.arrivals[s] * (raining ? 1 + a.rainArrivalEffect : 1);
    const busArrivals = busArrivalsAt(sc, s, a.busSize);
    const earlyLeavers = raining && rainSpell <= 4 ? ((inPark * a.rainLeaveRate) / 4) * (redirect ? 0.5 : 1) : 0;
    const normalExits = s === SLOTS - 1 ? inPark - earlyLeavers : inPark / dwell;
    const exits = normalExits + earlyLeavers;
    inPark = Math.max(0, inPark + arrivals + busArrivals - exits);
    // Waits ease before closing: compare against the untapered reference crowd.
    const crowd = REF[s] > 0 ? (inPark / REF[s]) * TAPER[s] : 0;

    const closed = RIDES.map((r, i): ClosedReason | undefined =>
      raining && r.kind === 'outdoor' ? 'cuaca' : inMaintenance(r, i, s, sc.day) ? 'maintenance' : undefined,
    );
    const displaced = RIDES.reduce((n, r, i) => (closed[i] ? n + r.weight : n), 0);
    const toFnb = raining ? displaced * Math.min(1, a.fnbAbsorb + (redirect ? 0.15 : 0)) : 0;
    const toRides = displaced - toFnb;
    const receivers = RIDES.map((r, i) => !closed[i] && (!raining || r.kind === 'indoor'));
    const capOf = (r: Ride) => PROFILES[r.proxy].capacityPer15;
    const receiverTotal = RIDES.reduce((n, r, i) => (receivers[i] ? n + r.weight : n), 0);

    const rides: RideState[] = RIDES.map((r, i) => {
      const fog = weather === 'kabut' && r.kind === 'outdoor' ? a.fogCapacity : 1;
      const boost = shuttle && r.id === 'museumtubuh' ? 1.2 : 1;
      const capacity = capOf(r) * a.capacityFactor * fog * boost;
      const reason = closed[i];
      if (reason) {
        const leave = reason === 'cuaca' ? a.rainLeaveRate * (redirect ? 0.5 : 1) : a.abandonRate * 0.5;
        return { id: r.id, status: 'black', reason, wait: 0, queue: 0, capacity: 0, risk: inPark * r.weight * ancillary * leave };
      }
      const extra = receivers[i] && receiverTotal > 0 ? (toRides * r.weight) / receiverTotal : 0;
      const load = (r.weight + extra) / r.weight;
      const capRatio = (DEFAULT_ASSUMPTIONS.capacityFactor / a.capacityFactor) / fog / boost;
      let mult = 1;
      if (isActive(sc, 'fast_track', r.id, s)) mult *= 0.7;
      if (isActive(sc, 'flash_voucher', r.zone, s)) mult *= 0.85;
      if (redirect && r.kind === 'indoor') mult *= 0.85;
      const noise = 1 + 0.08 * signed(DAY_SEED[sc.day], i, s);
      const p50 = PROFILES[r.proxy].p50[s];
      const wait = Math.min(MAX_WAIT, Math.round(p50 * queueScale * (crowd * load * capRatio) ** 1.5 * noise * mult));
      const queue = (wait / 15) * capacity;
      const status = statusOf(wait, false);
      const risk = status === 'red' ? queue * ancillary * a.abandonRate : 0;
      return { id: r.id, status, wait, queue, capacity, risk };
    });

    const ticketCounts = {} as Record<TicketId, number>;
    const ticketRevenue = {} as Record<TicketId, number>;
    for (const t of TICKETS) {
      ticketCounts[t.id] = (arrivals + busArrivals) * mix[t.id];
      ticketRevenue[t.id] = ticketCounts[t.id] * t.price[sc.day] * priceIndex;
    }
    const flashZones = (['A', 'B', 'C', 'D'] as const).filter((z) => isActive(sc, 'flash_voucher', z, s));
    const fnbRevenue =
      ((inPark * a.fnbPerCapita) / dwell) * LUNCH[s] * (1 + 0.5 * toFnb) * (1 + (flashZones.length ? a.flashVoucherUplift : 0));
    const merchRevenue = normalExits * a.merchPerCapita + earlyLeavers * a.merchPerCapita * 0.5;
    const fastTrackRevenue = rides.reduce(
      (n, rs) => (isActive(sc, 'fast_track', rs.id, s) && rs.status !== 'black' ? n + Math.min(rs.queue, rs.capacity) * a.fastTrackUptake * a.fastTrackPrice : n),
      0,
    );
    const claims = visibleAt(sc.vouchers, sc.slot).filter((v) => v.at === s).length;
    const modeledRedemptions = flashZones.length ? inPark * 0.01 : 0;
    const complaintsNow = visibleAt(sc.feedback, sc.slot).filter((f) => f.at === s && f.topic === 'antrean').length;
    complaints += complaintsNow;
    recoveries += complaintsNow;
    const voucherCost = (claims + modeledRedemptions) * a.flashVoucherCost + complaintsNow * a.recoveryVoucher;

    const tickets = Object.values(ticketRevenue).reduce((x, y) => x + y, 0);
    const revenue = tickets + fnbRevenue + merchRevenue + fastTrackRevenue - voucherCost;
    cumRevenue += revenue;
    cumVisitors += arrivals + busArrivals;

    const open = rides.filter((r) => r.status !== 'black');
    const avgWait = open.length ? open.reduce((n, r) => n + r.wait, 0) / open.length : 0;
    const weatherClosed = rides.filter((r) => r.reason === 'cuaca').length;
    const maint = rides.filter((r) => r.reason === 'maintenance').length;
    const satisfaction = Math.round(
      Math.max(0, Math.min(100, 88 - 0.5 * Math.max(0, avgWait - 15) - 1.5 * weatherClosed - 2 * maint - 4 * complaints + 3 * recoveries)),
    );

    slots.push({
      slot: s,
      weather,
      arrivals,
      busArrivals,
      exits,
      earlyLeavers,
      inPark,
      rides,
      ticketCounts,
      ticketRevenue,
      fnbRevenue,
      merchRevenue,
      fastTrackRevenue,
      voucherCost,
      revenue,
      cumRevenue,
      cumVisitors,
      avgWait,
      satisfaction,
      revenueAtRisk: rides.reduce((n, r) => n + r.risk, 0),
    });
  }

  return { slots, current: slots[Math.min(Math.max(sc.slot, 0), SLOTS - 1)] };
}

/** Net revenue from the current slot to closing. */
export function projectedToClose(day: DayResult, from: number): number {
  return day.slots.slice(from).reduce((n, s) => n + s.revenue, 0);
}
