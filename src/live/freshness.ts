/** Freshness model, cache envelopes and resilient fetch for browser-side public APIs (docs/DATA-FRESHNESS.md). */

export type FreshStatus = 'Live' | 'Delayed' | 'Stale' | 'Partial' | 'Simulated' | 'Unavailable' | 'Loading';

export const STATUS_LABEL: Record<FreshStatus, string> = {
  Live: 'Live',
  Delayed: 'Tertunda',
  Stale: 'Usang',
  Partial: 'Sebagian',
  Simulated: 'Simulasi',
  Unavailable: 'Tidak tersedia',
  Loading: 'Memuat',
};

export const STATUS_HELP: Record<FreshStatus, string> = {
  Live: 'Pengambilan terakhir berhasil dan masih dalam TTL segar.',
  Delayed: 'Memakai data cache yang melewati TTL segar, atau penyegaran terakhir gagal.',
  Stale: 'Memakai cache lama karena penyegaran gagal; baca dengan hati-hati.',
  Partial: 'Sumber utama gagal, sumber cadangan berhasil.',
  Simulated: 'Tidak ada data eksternal yang valid; widget menampilkan skenario simulasi berlabel.',
  Unavailable: 'Gagal dimuat dan tidak ada cache yang masih layak.',
  Loading: 'Sedang mengambil data.',
};

export interface Ttl {
  fresh: number;
  delayed: number;
  stale: number;
}

export const MIN = 60_000;
export const HOUR = 60 * MIN;

export interface FetchMeta {
  lastAttemptAt: number | null;
  lastSuccessAt: number | null;
  lastError: string | null;
  attempts: number;
  inFlight: boolean;
}

export const EMPTY_META: FetchMeta = { lastAttemptAt: null, lastSuccessAt: null, lastError: null, attempts: 0, inFlight: false };

/** Status of one feed from the age of its last good payload and whether the latest refresh failed. */
export function statusFor(meta: FetchMeta, ttl: Ttl, now: number): FreshStatus {
  if (meta.lastSuccessAt === null) return meta.inFlight || meta.lastAttemptAt === null ? 'Loading' : 'Unavailable';
  const age = now - meta.lastSuccessAt;
  const failedSince = meta.lastError !== null && (meta.lastAttemptAt ?? 0) > meta.lastSuccessAt;
  if (age <= ttl.fresh && !failedSince) return 'Live';
  if (age <= ttl.delayed) return 'Delayed';
  if (age <= ttl.stale) return 'Stale';
  return 'Unavailable';
}

/** Primary + secondary feeds combined into the status of one widget. */
export function combineStatus(primary: FreshStatus, secondary: FreshStatus): FreshStatus {
  if (primary === 'Loading' && secondary === 'Loading') return 'Loading';
  if (primary === 'Live' || primary === 'Delayed' || primary === 'Stale') return primary;
  if (secondary === 'Live' || secondary === 'Delayed' || secondary === 'Stale') return 'Partial';
  if (primary === 'Loading' || secondary === 'Loading') return 'Loading';
  return 'Simulated';
}

export function ageLabel(ms: number): string {
  if (ms < MIN) return 'baru saja';
  if (ms < HOUR) return `${Math.round(ms / MIN)} mnt lalu`;
  if (ms < 48 * HOUR) return `${Math.round(ms / HOUR)} jam lalu`;
  return `${Math.round(ms / (24 * HOUR))} hari lalu`;
}

/* ---------- cache envelope ---------- */

export interface Envelope<T> {
  v: 1;
  fetchedAt: number;
  payload: T;
}

const KEY = (id: string) => `jtp_api_v1:${id}`;

export function readCache<T>(id: string, storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Envelope<T> | null {
  try {
    const raw = storage?.getItem(KEY(id));
    if (!raw) return null;
    const e = JSON.parse(raw) as Envelope<T>;
    return e && e.v === 1 && typeof e.fetchedAt === 'number' ? e : null;
  } catch {
    return null;
  }
}

export function writeCache<T>(id: string, payload: T, now: number, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(KEY(id), JSON.stringify({ v: 1, fetchedAt: now, payload } satisfies Envelope<T>));
  } catch {
    /* private mode or quota: run without cache */
  }
}

/* ---------- fetch with timeout, retry, backoff and de-duplication ---------- */

export class HttpError extends Error {
  constructor(
    public status: number,
    public retryAfterMs?: number,
  ) {
    super(`HTTP ${status}`);
  }
}

export interface FetchOpts {
  timeoutMs: number;
  retries?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

const retryable = (e: unknown) => !(e instanceof HttpError) || e.status === 429 || e.status >= 500;

export function backoffMs(attempt: number, random = Math.random, retryAfterMs?: number): number {
  if (retryAfterMs !== undefined) return Math.min(retryAfterMs, 10_000);
  const base = attempt === 1 ? 800 : 2000;
  return Math.round(base + random() * base * 0.5);
}

export async function fetchJson<T>(url: string, o: FetchOpts): Promise<T> {
  const f = o.fetchImpl ?? fetch;
  const sleep = o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const retries = o.retries ?? 2;
  let last: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), o.timeoutMs);
    try {
      const r = await f(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
      if (!r.ok) {
        const ra = Number(r.headers.get('Retry-After'));
        throw new HttpError(r.status, Number.isFinite(ra) && ra > 0 ? ra * 1000 : undefined);
      }
      const type = r.headers.get('content-type') ?? '';
      if (!type.includes('json')) throw new HttpError(415);
      return (await r.json()) as T;
    } catch (e) {
      last = ctl.signal.aborted && !(e instanceof HttpError) ? new Error('timeout') : e;
      if (attempt === retries || !retryable(last)) break;
      await sleep(backoffMs(attempt + 1, o.random, last instanceof HttpError ? last.retryAfterMs : undefined));
    } finally {
      clearTimeout(timer);
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}

const inflight = new Map<string, Promise<unknown>>();

/** One network call per key even when several widgets (or StrictMode) ask at once. */
export function dedupe<T>(key: string, run: () => Promise<T>): Promise<T> {
  const cur = inflight.get(key) as Promise<T> | undefined;
  if (cur) return cur;
  const p = run().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
