import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { EMPTY_META, dedupe, fetchJson, readCache, statusFor, writeCache, type FetchMeta, type FreshStatus } from './freshness';
import { LIVE_SOURCES, type LiveSource } from './registry';

interface Entry {
  meta: FetchMeta;
  data: unknown;
}

/** Monitoring re-checks due sources and re-renders ages on this cadence. */
export const REGISTRY_TICK_MS = 60_000;

const store = new Map<string, Entry>();
const subs = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

function entry(src: LiveSource<unknown>): Entry {
  let e = store.get(src.id);
  if (!e) {
    const c = readCache<unknown>(src.id);
    const data = c ? src.parse(c.payload) : null;
    e = { meta: { ...EMPTY_META, lastSuccessAt: data ? c!.fetchedAt : null }, data };
    store.set(src.id, e);
  }
  return e;
}

function patch(id: string, p: { data?: unknown; meta?: Partial<FetchMeta> }) {
  const e = store.get(id)!;
  store.set(id, { data: p.data !== undefined ? p.data : e.data, meta: { ...e.meta, ...p.meta } });
  emit();
}

export function refresh(src: LiveSource<unknown>, force = false): Promise<void> {
  const e = entry(src);
  const now = Date.now();
  if (!force && e.meta.lastSuccessAt && now - e.meta.lastSuccessAt < src.ttl.fresh) return Promise.resolve();
  return dedupe(src.id, async () => {
    patch(src.id, { meta: { inFlight: true, lastAttemptAt: Date.now(), attempts: e.meta.attempts + 1 } });
    try {
      const json = await fetchJson<unknown>(src.url, { timeoutMs: src.timeoutMs });
      const data = src.parse(json);
      if (!data) throw new Error('format tidak dikenali');
      writeCache(src.id, json, Date.now());
      patch(src.id, { data, meta: { inFlight: false, lastSuccessAt: Date.now(), lastError: null } });
    } catch (err) {
      patch(src.id, { meta: { inFlight: false, lastError: err instanceof Error ? err.message : String(err) } });
    }
  });
}

export interface LiveState<T> {
  data: T | null;
  meta: FetchMeta;
  status: FreshStatus;
  retry: () => void;
}

export function useLive<T>(src: LiveSource<T>): LiveState<T> {
  useSyncExternalStore(subscribe, () => version);
  const e = entry(src as LiveSource<unknown>);
  useEffect(() => {
    void refresh(src as LiveSource<unknown>);
    const t = setInterval(() => void refresh(src as LiveSource<unknown>), src.ttl.fresh);
    return () => clearInterval(t);
  }, [src]);
  const retry = useCallback(() => void refresh(src as LiveSource<unknown>, true), [src]);
  return { data: e.data as T | null, meta: e.meta, status: statusFor(e.meta, src.ttl, Date.now()), retry };
}

/** Snapshot of every registered feed for the monitoring views. */
export function useLiveRegistry() {
  useSyncExternalStore(subscribe, () => version);
  useEffect(() => {
    const run = () => LIVE_SOURCES.forEach((s) => void refresh(s as LiveSource<unknown>));
    run();
    const t = setInterval(() => (run(), emit()), REGISTRY_TICK_MS);
    return () => clearInterval(t);
  }, []);
  const now = Date.now();
  return LIVE_SOURCES.map((s) => {
    const e = entry(s as LiveSource<unknown>);
    return { src: s as LiveSource<unknown>, meta: e.meta, status: statusFor(e.meta, s.ttl, now), hasData: e.data != null };
  });
}
