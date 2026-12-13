import profilesJson from '../data/profiles.json';
import demandJson from '../data/demand.json';
import proxyJson from './data/proxy-stats.json';
import { RIDES, SLOTS, type Ride } from '../data/park';

const PROFILES = profilesJson.rides;
const UTIL = proxyJson.utilization as Record<string, number>;

export interface RideProxyStats {
  ride: Ride;
  avgWait: number;
  p90Wait: number;
  utilization: number;
  downtimeShare: number;
  capacityPer15: number;
  riderShare: number;
}

/** A3, A5, A7, A2: proxy patterns from PortAventura/Tivoli; not JTP1 measurements. */
export function rideStats(queueScale: number, rides: Ride[] = RIDES): RideProxyStats[] {
  const base = RIDES.map((r) => {
    const pr = PROFILES[r.proxy];
    return {
      ride: r,
      avgWait: (pr.p50.reduce((a, b) => a + b, 0) / pr.p50.length) * queueScale,
      p90Wait: Math.max(...pr.p90) * queueScale,
      utilization: UTIL[r.proxy] ?? 0,
      downtimeShare: pr.downtimeShare,
      capacityPer15: pr.capacityPer15,
      riderShare: 0,
    };
  });
  const totalRiders = base.reduce((n, s) => n + s.capacityPer15 * s.utilization, 0);
  base.forEach((s) => (s.riderShare = (s.capacityPer15 * s.utilization) / totalRiders));
  const ids = new Set(rides.map((r) => r.id));
  return base.filter((s) => ids.has(s.ride.id));
}

export const HOURS = Array.from({ length: SLOTS / 4 }, (_, h) => `${String(8 + h).padStart(2, '0')}.30`);

/** A4: hourly proxy wait pattern per ride (mean of 4 slots). */
export function heatmap(queueScale: number, rides: Ride[] = RIDES) {
  return rides.map((r) => {
    const p50 = PROFILES[r.proxy].p50;
    return {
      ride: r,
      cells: HOURS.map((_, h) => (p50.slice(h * 4, h * 4 + 4).reduce((a, b) => a + b, 0) / 4) * queueScale),
    };
  });
}

/** Intraday occupancy curve (proxy), normalised to share of peak. */
export const OCCUPANCY_CURVE = demandJson.occupancyCurve as number[];

export const RAIN_BINS = proxyJson.rainBins as {
  facility: string;
  bin: string;
  days: number;
  index: number | null;
}[];
export const RAIN_BINS_NOTE = proxyJson.rainBinsNote as string;
export const WEEKEND_INDEX_PROXY = demandJson.weekendIndex;
export const RAIN_EFFECT_PROXY = demandJson.rainDayEffect;
