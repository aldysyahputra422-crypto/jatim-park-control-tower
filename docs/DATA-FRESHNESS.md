# Live data & freshness

All live sources are keyless, CORS-enabled, and fetched directly from the browser. No API key exists in the bundle or repository. Implementation: `src/live/` (`freshness.ts`, `registry.ts`, `weather.ts`, `useLive.ts`).

## Sources

| Id | Source | Class | Endpoint | Fresh / delayed / stale | Timeout |
|---|---|---|---|---|---|
| S13 | BMKG prakiraan, Kel. Sisir (adm4 35.79.01.1004) | Prakiraan | `https://www.bmkg.go.id/publik/cuaca/35.79.01.1004` | 30 min / 3 h / 12 h | 8 s |
| S19 | Open-Meteo forecast (current, 24 h hourly, 7 d daily) | Prakiraan | `https://api.open-meteo.com/v1/forecast` | 15 min / 2 h / 12 h | 6 s |
| S20 | Open-Meteo air quality (CAMS, US AQI, PM2.5) | Prakiraan | `https://air-quality-api.open-meteo.com/v1/air-quality` | 60 min / 4 h / 24 h | 6 s |
| S17, S18 | SKB 3 Menteri holidays 2026, 2027 | Observasi A | bundled (`src/analytics/holidays.ts`) | static | – |

The legacy `api.bmkg.go.id/publik/prakiraan-cuaca` URL now answers HTTP 301 without CORS; the direct `www.bmkg.go.id` endpoint returns the same JSON schema with `Access-Control-Allow-Origin: *` (tested 2026-12-13).

## Fetch policy

- `AbortController` timeout per source.
- Retry at most 2× with jittered backoff (0.8–1.2 s, then 2–3 s) on network error, timeout, HTTP 429 (honours `Retry-After`, capped at 10 s) and 5xx. No retry on other 4xx or non-JSON responses (HTML redirect = HTTP 415).
- One in-flight request per source (dedupe), shared by every widget.
- Cache: `localStorage` key `jtp_api_v1:<id>` with `{ v, fetchedAt, payload }`; shown immediately, revalidated in the background (stale-while-revalidate). Storage errors are ignored.
- Refresh interval = fresh TTL while the tab is open.

## Status rules (`statusFor`)

| Condition | Status |
|---|---|
| No attempt yet | Memuat |
| Never succeeded, last attempt failed | Tidak tersedia |
| Age ≤ fresh TTL and last attempt OK | Live |
| Age ≤ fresh TTL but last refresh failed, or age ≤ delayed TTL | Tertunda |
| Age ≤ stale TTL | Usang |
| Older | Tidak tersedia |

Weather widgets combine BMKG (primary) with Open-Meteo (fallback): primary usable → its status; only fallback usable → `Sebagian`; neither → `Simulasi`, and no weather number is shown (the simulator keeps its own scenario weather labelled *Simulasi*).

## Decision rule (assumption)

A day is flagged as rain risk when the maximum hourly precipitation probability between 08:00 and 16:00 WIB is ≥ 60%. The threshold and the "close outdoor rides" consequence are analyst/simulator rules, not JTP1 SOP.

## Attribution & licence

BMKG must be credited ("Sumber: BMKG"). Open-Meteo data is CC BY 4.0; the free API tier is for non-commercial use, so a commercial deployment needs an Open-Meteo subscription. CAMS AQI is a ~40 km model grid, not an on-site sensor.
