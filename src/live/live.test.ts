import { describe, expect, it } from 'vitest';
import { HOLIDAYS, daysUntil, localISO, upcomingHolidays } from '../analytics/holidays';
import { SOURCE_BY_ID } from '../analytics/sources';
import { EMPTY_META, HOUR, HttpError, MIN, backoffMs, combineStatus, dedupe, fetchJson, readCache, statusFor, writeCache } from './freshness';
import { BMKG, LIVE_SOURCES, OM_AIR, OM_FORECAST } from './registry';
import { aqiBand, bmkgIcon, parseAir, parseBmkg, parseOpenMeteo, wmo } from './weather';

const TTL = { fresh: 30 * MIN, delayed: 3 * HOUR, stale: 12 * HOUR };
const T0 = Date.parse('2026-12-13T09:00:00Z');

describe('freshness status', () => {
  it('Loading before any attempt, Unavailable after a failed first attempt', () => {
    expect(statusFor(EMPTY_META, TTL, T0)).toBe('Loading');
    expect(statusFor({ ...EMPTY_META, lastAttemptAt: T0, lastError: 'timeout' }, TTL, T0)).toBe('Unavailable');
  });
  it('ages through Live → Delayed → Stale → Unavailable', () => {
    const m = { ...EMPTY_META, lastSuccessAt: T0, lastAttemptAt: T0 };
    expect(statusFor(m, TTL, T0 + 10 * MIN)).toBe('Live');
    expect(statusFor(m, TTL, T0 + 2 * HOUR)).toBe('Delayed');
    expect(statusFor(m, TTL, T0 + 6 * HOUR)).toBe('Stale');
    expect(statusFor(m, TTL, T0 + 13 * HOUR)).toBe('Unavailable');
  });
  it('a failed refresh inside the fresh window is Delayed, not Live', () => {
    expect(statusFor({ ...EMPTY_META, lastSuccessAt: T0, lastAttemptAt: T0 + MIN, lastError: 'HTTP 503' }, TTL, T0 + 2 * MIN)).toBe('Delayed');
  });
  it('combines primary and fallback feeds', () => {
    expect(combineStatus('Live', 'Unavailable')).toBe('Live');
    expect(combineStatus('Unavailable', 'Live')).toBe('Partial');
    expect(combineStatus('Unavailable', 'Unavailable')).toBe('Simulated');
    expect(combineStatus('Loading', 'Loading')).toBe('Loading');
  });
});

const json = (body: unknown, status = 200, type = 'application/json', headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': type, ...headers } });

describe('fetchJson', () => {
  const noSleep = { sleep: async () => {}, random: () => 0 };
  it('retries 5xx then succeeds', async () => {
    let n = 0;
    const f = (async () => (++n < 3 ? json({}, 503) : json({ ok: 1 }))) as typeof fetch;
    await expect(fetchJson('x', { timeoutMs: 1000, fetchImpl: f, ...noSleep })).resolves.toEqual({ ok: 1 });
    expect(n).toBe(3);
  });
  it('does not retry 404', async () => {
    let n = 0;
    const f = (async () => (n++, json({}, 404))) as typeof fetch;
    await expect(fetchJson('x', { timeoutMs: 1000, fetchImpl: f, ...noSleep })).rejects.toBeInstanceOf(HttpError);
    expect(n).toBe(1);
  });
  it('rejects HTML redirects (the old BMKG failure mode)', async () => {
    const f = (async () => new Response('<html>', { status: 200, headers: { 'content-type': 'text/html' } })) as typeof fetch;
    await expect(fetchJson('x', { timeoutMs: 1000, fetchImpl: f, retries: 0, ...noSleep })).rejects.toThrow('HTTP 415');
  });
  it('times out', async () => {
    const f = ((_: string, init?: RequestInit) => new Promise((_r, rej) => init?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))) as typeof fetch;
    await expect(fetchJson('x', { timeoutMs: 10, fetchImpl: f, retries: 0, ...noSleep })).rejects.toThrow('timeout');
  });
  it('honours Retry-After on 429 with a 10 s cap', () => {
    expect(backoffMs(1, () => 0, 30_000)).toBe(10_000);
    expect(backoffMs(1, () => 0)).toBe(800);
    expect(backoffMs(2, () => 1)).toBe(3000);
  });
  it('dedupes concurrent calls', async () => {
    let n = 0;
    const run = () => new Promise<number>((r) => setTimeout(() => r(++n), 5));
    const [a, b] = await Promise.all([dedupe('k', run), dedupe('k', run)]);
    expect(a).toBe(1);
    expect(b).toBe(1);
  });
});

describe('cache envelope', () => {
  it('round-trips and survives broken storage', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    writeCache('bmkg', { a: 1 }, T0, st);
    expect(readCache('bmkg', st)).toEqual({ v: 1, fetchedAt: T0, payload: { a: 1 } });
    mem.set('jtp_api_v1:bad', '{oops');
    expect(readCache('bad', st)).toBeNull();
    expect(() => writeCache('x', 1, T0, { setItem: () => { throw new Error('quota'); } })).not.toThrow();
  });
});

describe('weather parsers', () => {
  const bmkgJson = {
    data: [
      {
        cuaca: [
          [
            { utc_datetime: '2026-12-13 09:00:00', local_datetime: '2026-12-13 16:00:00', t: 20, hu: 98, ws: 3.6, weather: 10, weather_desc: 'Udara Kabur', analysis_date: '2026-12-13T00:00:00' },
            { utc_datetime: '2026-12-13 12:00:00', local_datetime: '2026-12-13 19:00:00', t: 18, hu: 95, ws: 2, weather: 61, weather_desc: 'Hujan Sedang' },
          ],
        ],
      },
    ],
  };
  it('parses BMKG nearest slot', () => {
    const b = parseBmkg(bmkgJson, T0)!;
    expect(b.now.temp).toBe(20);
    expect(b.now.icon).toBe('fog');
    expect(b.slots).toHaveLength(2);
    expect(parseBmkg({ data: [] })).toBeNull();
  });
  it('parses Open-Meteo and opening-hour rain probability', () => {
    const hours = Array.from({ length: 24 }, (_, h) => `2026-12-13T${String(h).padStart(2, '0')}:00`);
    const om = parseOpenMeteo({
      current: { time: '2026-12-13T15:45', temperature_2m: 21.5, relative_humidity_2m: 97, wind_speed_10m: 1.4, weather_code: 81 },
      hourly: { time: hours, temperature_2m: hours.map(() => 20), precipitation_probability: hours.map((_, h) => (h === 3 ? 99 : h === 14 ? 70 : 10)), weather_code: hours.map(() => 3) },
      daily: { time: ['2026-12-13'], weather_code: [81], temperature_2m_max: [24], temperature_2m_min: [17], precipitation_probability_max: [99], precipitation_sum: [6], uv_index_max: [5] },
    })!;
    expect(om.now.desc).toBe('Hujan lokal');
    expect(om.openPop[0].pop).toBe(70);
    expect(om.hours[0].label).toBe('15:00');
    expect(parseOpenMeteo({})).toBeNull();
  });
  it('maps codes and AQI bands', () => {
    expect(wmo(0).icon).toBe('sun');
    expect(wmo(95).icon).toBe('storm');
    expect(bmkgIcon(3)).toBe('cloud');
    expect(aqiBand(130).tone).toBe('bad');
    expect(parseAir({ current: { time: '2026-12-13T15:00', us_aqi: 42, pm2_5: 9 } })!.aqi).toBe(42);
  });
});

describe('live registry and holidays', () => {
  it('every live feed is forecast-class, keyless, and registered as a source', () => {
    for (const s of LIVE_SOURCES) {
      expect(s.cls).toBe('Prakiraan');
      expect(s.url).not.toMatch(/key=|apikey|token/i);
      expect(SOURCE_BY_ID[s.sourceId]).toBeDefined();
      expect(s.ttl.fresh).toBeLessThan(s.ttl.delayed);
      expect(s.ttl.delayed).toBeLessThan(s.ttl.stale);
    }
    expect(BMKG.url).toContain('www.bmkg.go.id/publik/cuaca/35.79.01.1004');
    expect(OM_FORECAST.url).toContain('timezone=Asia%2FJakarta');
    expect(OM_AIR.url).toContain('us_aqi');
  });
  it('holiday tables match the SKB counts', () => {
    const c = (y: string, k: string) => HOLIDAYS.filter((h) => h.date.startsWith(y) && h.kind === k).length;
    expect(c('2026', 'nasional')).toBe(17);
    expect(c('2026', 'cuti')).toBe(8);
    expect(c('2027', 'nasional')).toBe(18);
    expect(c('2027', 'cuti')).toBe(8);
    expect([...HOLIDAYS].map((h) => h.date)).toEqual([...HOLIDAYS].map((h) => h.date).sort());
    expect(upcomingHolidays('2026-12-13', 2).map((h) => h.date)).toEqual(['2026-12-24', '2026-12-25']);
    expect(daysUntil('2026-12-13', '2026-12-25')).toBe(12);
  });
});

describe('Kota Batu calendar date', () => {
  it('uses WIB regardless of device time zone', () => {
    expect(localISO(new Date('2026-12-13T16:59:00Z'))).toBe('2026-12-13');
    expect(localISO(new Date('2026-12-13T17:00:00Z'))).toBe('2026-12-14');
  });
});
