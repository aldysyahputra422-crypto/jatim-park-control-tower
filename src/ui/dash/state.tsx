import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DataClass, Grade } from '../../analytics/classes';
import type { SimDay } from '../../analytics/distribution';
import { DEFAULT_FILTERS, dailyAvailable, filterDays, filterRides, type Filters } from '../../analytics/filters';
import { ANNUAL_VISITORS } from '../../analytics/observed';
import { CALENDAR_PRESETS, activePreset, type PresetId } from '../../analytics/params';
import { projection, type ProjectionRow } from '../../analytics/projection';
import { rideStats, type RideProxyStats } from '../../analytics/proxy';
import { dayRevenue, summarize, type DayRevenue, type RevenueSummary } from '../../analytics/revenue';
import type { Ride } from '../../data/park';
import { yearFor } from '../../engine/events';
import { useStore } from '../../state/store';
import { href, parseFilters, parseRoute, serializeFilters, type Route } from './route';

/** Writes filters onto the page currently in the address bar, which can be ahead of React state right after a navigation. */
function writeFilters(f: Filters) {
  const live = parseRoute(window.location.hash);
  window.location.hash = href(live.page, serializeFilters(f), live.sub).slice(1);
}

export function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return useMemo(() => parseRoute(hash), [hash]);
}

/** Everything every visual reads: one derived state from params, settings and filters. */
export interface Derived {
  route: Route;
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  query: string;
  year: SimDay[];
  days: SimDay[];
  dailyOk: boolean;
  presetYears: Record<PresetId, SimDay[]>;
  preset: PresetId | null;
  rev: DayRevenue[];
  revSum: RevenueSummary;
  rides: Ride[];
  stats: RideProxyStats[];
  proj: ProjectionRow[];
  annual: typeof ANNUAL_VISITORS;
}

const Ctx = createContext<Derived | null>(null);

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const route = useHashRoute();
  const { scenario } = useStore();
  const { params, settings } = scenario;
  const filters = useMemo(() => parseFilters(route.query), [route.query]);

  const setFilters = useCallback(
    (patch: Partial<Filters>) => {
      const next = { ...filters, ...patch };
      if (next.yearFrom > next.yearTo) [next.yearFrom, next.yearTo] = [next.yearTo, next.yearFrom];
      if (next.dateFrom > next.dateTo) [next.dateFrom, next.dateTo] = [next.dateTo, next.dateFrom];
      writeFilters(next);
    },
    [filters],
  );
  const resetFilters = useCallback(() => writeFilters({ ...DEFAULT_FILTERS, tags: [], tickets: [] }), []);

  const value = useMemo<Derived>(() => {
    const year = yearFor(params);
    const days = filterDays(year, filters);
    const presetYears = Object.fromEntries((Object.keys(CALENDAR_PRESETS) as PresetId[]).map((id) => [id, yearFor({ ...params, ...CALENDAR_PRESETS[id] })])) as Record<
      PresetId,
      SimDay[]
    >;
    const rev = days.map((d) => dayRevenue(d, settings, params, filters.tickets));
    const rides = filterRides(filters);
    return {
      route,
      filters,
      setFilters,
      resetFilters,
      query: serializeFilters(filters),
      year,
      days,
      dailyOk: dailyAvailable(filters),
      presetYears,
      preset: activePreset(params),
      rev,
      revSum: summarize(rev),
      rides,
      stats: rideStats(params.queueScale, rides),
      proj: projection(params),
      annual: ANNUAL_VISITORS.filter((o) => o.year >= filters.yearFrom && o.year <= filters.yearTo),
    };
  }, [route, filters, setFilters, resetFilters, params, settings]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAnalytics(): Derived {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAnalytics outside AnalyticsProvider');
  return v;
}

export interface ProvInfo {
  title: string;
  cls: DataClass;
  grade?: Grade;
  reconstructed?: boolean;
  sources?: string[];
  indicators?: string[];
  note?: string;
}

const DrawerCtx = createContext<{ info: ProvInfo | null; open: (p: ProvInfo) => void; close: () => void } | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<ProvInfo | null>(null);
  const value = useMemo(() => ({ info, open: setInfo, close: () => setInfo(null) }), [info]);
  return <DrawerCtx.Provider value={value}>{children}</DrawerCtx.Provider>;
}

export function useDrawer() {
  const v = useContext(DrawerCtx);
  if (!v) throw new Error('useDrawer outside DrawerProvider');
  return v;
}
