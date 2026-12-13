# Jatim Park Control Tower V4 — Free API & Real-Time Data Intelligence Research

**Audit Date:** 2026-12-13  
**Target Property:** Jatim Park 1, Kel. Sisir, Kec. Batu, Kota Batu, Jawa Timur (`-7.8847, 112.5241`, elevation ~958 m, Kemendagri `adm4`: `35.79.01.1004`)  
**App Architecture:** Static Vite + React 19 + TypeScript SPA on Netlify (no backend)  
**Test Methodology:** Every candidate endpoint was live-tested on 2026-12-13 via `curl` with `Origin: http://localhost:4173` (recording HTTP status, redirects, `Access-Control-Allow-Origin`, response schema, and rate-limit headers).

---

## Executive Summary

1. **BMKG Weather is Restorable Directly in the Browser (Zero Proxy Needed):**  
   The legacy endpoint in `src/ui/live/WeatherCard.tsx` (`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=35.79.01.1004`) returns `HTTP 301` **without** `Access-Control-Allow-Origin`, causing browser CORS failure before the redirect is followed. However, BMKG's new official direct endpoint **`https://www.bmkg.go.id/publik/cuaca/35.79.01.1004`** returns **`HTTP 200 application/json`** with **`Access-Control-Allow-Origin: *`** (and `HTTP 204` on `OPTIONS` preflight) and uses the **exact same JSON schema** (`{ lokasi, data: [{ cuaca: [[...]] }] }`).
2. **Enrich with Open-Meteo (Forecast + Air Quality + Historical Archive):**  
   Open-Meteo's Forecast (`api.open-meteo.com`), Air Quality (`air-quality-api.open-meteo.com`), and Historical ERA5 Archive (`archive-api.open-meteo.com`) all return `HTTP 200` with `Access-Control-Allow-Origin: *`, no auth, and rich hourly/daily fields (rain probability, UV index, AQI, PM2.5). **Commercial caveat:** Open-Meteo's free tier is strictly non-commercial (CC BY 4.0); commercial SaaS production requires a paid `customer-api.open-meteo.com` key behind a serverless proxy.
3. **Do NOT Use Third-Party Indonesian Holiday APIs — Bundle Official SKB 3 Menteri (2023–2027):**  
   Every tested free Indonesian holiday API (`dayoffapi.vercel.app`, `api-harilibur.vercel.app`, `date.nager.at`, `guangrei/APIHariLibur_V2`, Google Calendar ICS) had **verified 2026 errors** (missing `cuti bersama`, missing Paskah or Christmas Eve cuti bersama, wrong Hijri dates, or 404/empty for 2027). Official **SKB 3 Menteri** dates for 2023–2027 (including verified 2026: 17 national + 8 cuti bersama; 2027: 18 national + 8 cuti bersama) should be bundled as static Grade-A `Observasi` data.
4. **No Live Browser-Accessible Tourism or Live-Traffic Open API Exists Without a Proxy:**  
   BPS Kota Batu (`batukota.bps.go.id`) and Portal Data Kota Batu (`portaldata.batukota.go.id`) return `HTTP 403` Cloudflare blocks; Satu Data Indonesia (`data.go.id`) removed its CKAN JSON API (`404`); BPS Web API (`webapi.bps.go.id`) and TomTom Traffic Flow (`api.tomtom.com`) have legitimate free tiers but require API keys and therefore need a Netlify Function proxy (or build-time script for BPS annual statistics).

---

## 1. Weather & Environmental Intelligence

### 1.1 BMKG Public Weather Forecast — New Direct Endpoint (RECOMMENDED: Integrate in Browser)

| Field | Verified Detail |
|---|---|
| **Endpoint tested** | `https://www.bmkg.go.id/publik/cuaca/35.79.01.1004` |
| **Sample response fields** | `lokasi.{provinsi, kotkab, desa, lat, lon}`, `data[0].cuaca[][]` → `{utc_datetime, local_datetime, t, hu, ws, wd, tcc, tp, weather, weather_desc, weather_desc_en, analysis_date, image}` |
| **Auth** | None |
| **License / Terms & Attribution** | [BMKG Data Terbuka](https://www.bmkg.go.id/data/prakiraan-cuaca) & [Ketentuan Penggunaan](https://www.bmkg.go.id/ketentuan-penggunaan). **Mandatory attribution:** Display `BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)` as data source in the UI. Institutional/commercial M2M integration may require formal coordination with BMKG Biro Hukum, Humas & Kerja Sama. |
| **Rate limit** | 60 requests / minute / IP (CDN cached: `cache-control: public, max-age=3600, s-maxage=60`) |
| **CORS result** | `HTTP/2 200`, `access-control-allow-origin: *` (no redirect). `OPTIONS` preflight: `HTTP/2 204`, `access-control-allow-origin: *`, `access-control-allow-methods: GET`. |
| **Update frequency** | 2×/day (`analysis_date`); 3-hourly forecast slots across 3 days (8 slots/day) |
| **Kota Batu coverage** | Exact Kelurahan level: Kel. Sisir, Kec. Batu, Kota Batu (`-7.8804, 112.5240`) |
| **Reliability notes** | Served behind Cloudflare CDN (`cf-cache-status: HIT`). `vs`/`vs_text` can be `null`. Icon URLs (`api-apps.bmkg.go.id/...`) may contain spaces — URL-encode or map `weather` code to local icons. |
| **Data class** | `Prakiraan` |
| **Recommendation** | **Integrate in browser (Primary Indonesian weather forecast).** Drop-in URL fix for `WeatherCard.tsx` (S13) with zero schema changes. |

### 1.2 BMKG Legacy Endpoints (REJECT)

| Endpoint tested | Live Result (`Origin: http://localhost:4173`) | Recommendation |
|---|---|---|
| `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=35.79.01.1004` | `HTTP/2 301` → `https://www.bmkg.go.id/publik/cuaca/35.79.01.1004`. **No `Access-Control-Allow-Origin` on 301 response** → fails in browser with CORS error. | **Reject** (replace with direct URL in §1.1) |
| `https://data.bmkg.go.id/DataMKG/MEWS/DigitalForecast/DigitalForecast-JawaTimur.xml` | `HTTP/2 301` → `https://www.bmkg.go.id/data` (HTML portal). Legacy XML feed deprecated. | **Reject** |

### 1.3 Open-Meteo Weather Forecast API (RECOMMENDED: Integrate in Browser — Secondary / Enrichment)

| Field | Verified Detail |
|---|---|
| **Endpoint tested** | `https://api.open-meteo.com/v1/forecast?latitude=-7.8847&longitude=112.5241&elevation=958&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,is_day&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,rain,weather_code,wind_speed_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,sunrise,sunset&timezone=Asia%2FJakarta&forecast_days=7` |
| **Sample response fields** | `current.{time, temperature_2m, relative_humidity_2m, apparent_temperature, precipitation, rain, weather_code, cloud_cover, wind_speed_10m, wind_gusts_10m, is_day}`, `hourly.{time, precipitation_probability, precipitation, uv_index, weather_code}`, `daily.{time, temperature_2m_max, temperature_2m_min, precipitation_sum, precipitation_probability_max, uv_index_max, sunrise, sunset}` |
| **Auth** | None (free non-commercial tier) |
| **License / Terms & Attribution** | [Open-Meteo Terms](https://open-meteo.com/en/terms) & [Pricing](https://open-meteo.com/en/pricing). Data licensed **CC BY 4.0** (attribution: `Weather data by Open-Meteo.com`). **Non-commercial only on free tier**; commercial SaaS deployment requires paid subscription (`customer-api.open-meteo.com` + `apikey` via proxy). |
| **Rate limit** | Weighted call quotas exposed in headers: `600/min`, `5,000/hour`, `10,000/day` (`X-RateLimit-Cost: 2.6` for the 7-day query above). |
| **CORS result** | `HTTP/1.1 200 OK`, `access-control-allow-origin: *`, `access-control-allow-methods: GET, POST, OPTIONS`. |
| **Update frequency** | Current conditions every 15 min (`interval: 900`); forecast models refreshed every 1–6 h. |
| **Kota Batu coverage** | Global NWP blend (~9–11 km grid; snapped to `-7.9086, 112.5768`) with explicit `elevation=958` lapse-rate downscaling. |
| **Reliability notes** | High uptime, fast (<200 ms), exposes `X-RateLimit-*` headers. Shared IP rate limits can trigger on high-traffic Netlify sites if uncached. |
| **Data class** | `Prakiraan` |
| **Recommendation** | **Integrate in browser** as 7-day / hourly rain-probability & UV enrichment + fallback if BMKG is unreachable. Flag commercial license upgrade requirement before paid SaaS launch. |

### 1.4 Open-Meteo Historical Weather / ERA5 Archive (RECOMMENDED: Build-Time / On-Demand Browser)

| Field | Verified Detail |
|---|---|
| **Endpoint tested** | `https://archive-api.open-meteo.com/v1/archive?latitude=-7.8847&longitude=112.5241&start_date=2026-12-01&end_date=2026-12-07&hourly=temperature_2m,precipitation,rain,weather_code,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,weather_code&timezone=Asia%2FJakarta` |
| **Sample response fields** | `daily.{time, temperature_2m_max, temperature_2m_min, precipitation_sum, rain_sum, weather_code}`, `hourly.{time, temperature_2m, precipitation, rain}` |
| **Auth** | None (non-commercial free tier; commercial requires Pro plan) |
| **License / Terms & Attribution** | [Open-Meteo Terms](https://open-meteo.com/en/terms) · CC BY 4.0 (Copernicus / ECMWF ERA5). Attribution: `Open-Meteo.com / Copernicus ERA5`. |
| **Rate limit** | Weighted: `600/min`, `5,000/hour`, `10,000/day` (`X-RateLimit-Cost: 1.1` for 7-day range). |
| **CORS result** | `HTTP/1.1 200 OK`, `access-control-allow-origin: *`. |
| **Update frequency** | Daily with ~5-day reanalysis lag. |
| **Kota Batu coverage** | ERA5-Land (~9–11 km grid; snapped `-7.9086, 112.5768`, DEM elev `964 m`). Already registered as `S12`. |
| **Reliability notes** | Stable; best used for build-time dataset refreshes (`tools/data/build_analytics.py`) or cached trailing-30-day weather-impact context rather than repeated live calls. |
| **Data class** | `Konteks termodelkan` |
| **Recommendation** | **Integrate (keep S12 + optional cached trailing-30-day fetch in browser).** |

### 1.5 Open-Meteo Air Quality API (RECOMMENDED: Integrate in Browser)

| Field | Verified Detail |
|---|---|
| **Endpoint tested** | `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-7.8847&longitude=112.5241&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,uv_index&hourly=us_aqi,pm2_5,pm10,uv_index&timezone=Asia%2FJakarta&forecast_days=3` |
| **Sample response fields** | `current.{time, us_aqi, european_aqi, pm2_5, pm10, ozone, nitrogen_dioxide, carbon_monoxide, uv_index}`, `hourly.{time, us_aqi, pm2_5, uv_index}` |
| **Auth** | None (non-commercial free tier) |
| **License / Terms & Attribution** | [Open-Meteo Terms](https://open-meteo.com/en/terms) · CC BY 4.0 (Copernicus CAMS). Attribution: `Air quality data by Open-Meteo.com (CAMS)`. |
| **Rate limit** | Weighted: `600/min`, `5,000/hour`, `10,000/day` (`X-RateLimit-Cost: 1.2`). |
| **CORS result** | `HTTP/1.1 200 OK`, `access-control-allow-origin: *`. |
| **Update frequency** | Hourly values; CAMS global forecast updated every 12 h. |
| **Kota Batu coverage** | CAMS global ~40 km grid (snapped `-7.90, 112.50`, elev `964 m`). Useful for regional haze / outdoor-comfort / UV context; **not** a local ground sensor. |
| **Reliability notes** | High uptime; clearly label as modeled forecast (`Prakiraan`), not an on-site JTP1 sensor. |
| **Data class** | `Prakiraan` |
| **Recommendation** | **Integrate in browser** in Weather & External Conditions module (AQI + UV + outdoor guest comfort). |

### 1.6 BMKG Latest Earthquake / TEWS (OPTIONAL: Integrate in Browser)

| Field | Verified Detail |
|---|---|
| **Endpoint tested** | `https://www.bmkg.go.id/publik/gempa` (note: old `https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json` 301-redirects here with `ACAO: *`) |
| **Sample response fields** | `Infogempa.gempa.{Tanggal, Jam, DateTime, Coordinates, Magnitude, Kedalaman, Wilayah, Potensi, Dirasakan}` |
| **Auth / License** | None · [BMKG Data Terbuka](https://www.bmkg.go.id/data) (attribute `BMKG`) |
| **Rate limit / CORS** | 60 req/min/IP (`cache-control: public, max-age=120`) · `HTTP/2 200`, `access-control-allow-origin: *` |
| **Update frequency / Coverage** | Event-driven (minutes after M≥5.0 quake across Indonesia); filter by distance to `-7.8847, 112.5241` (<300 km) for East Java safety alerts. |
| **Data class** | `Observasi` (Grade A, official BMKG seismic network) |
| **Recommendation** | **Optional browser integration** (low-cost operational safety alert if a nearby East Java earthquake occurs). |

### 1.7 Rejected / Proxy-Only Weather & Air Quality Providers

| Source | Endpoint Tested | Live Result | Data Class | Recommendation & Reason |
|---|---|---|---|---|
| **MET Norway Locationforecast 2.0** | `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=-7.8847&lon=112.5241&altitude=958` | `HTTP 200`, `ACAO: *`, `OPTIONS 204` | `Prakiraan` | **Needs proxy / Reject for static app.** [ToS](https://api.met.no/doc/TermsOfService) strictly requires a unique `User-Agent` header identifying the app; browsers block setting `User-Agent` in `fetch()`. |
| **NASA POWER Daily** | `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,RH2M&community=RE&longitude=112.5241&latitude=-7.8847&start=20261201&end=20261205&format=JSON` | `HTTP 200`, `ACAO: *` | `Konteks termodelkan` | **Reject.** ~0.5°×0.625° (~55 km) grid is far too coarse for Kota Batu's mountain microclimate compared to Open-Meteo ERA5 (~11 km). |
| **OpenWeatherMap** | `https://api.openweathermap.org/data/2.5/weather?lat=-7.8847&lon=112.5241` | `HTTP 401`, `ACAO: *` | `Prakiraan` | **Needs proxy / Reject.** Requires API key (`OPENWEATHER_API_KEY`); exposing key in static bundle violates security rules. |
| **OpenAQ v3** | `https://api.openaq.org/v3/locations?coordinates=-7.8847,112.5241&radius=25000` | `HTTP 401` (`X-API-Key` required) | `Observasi` | **Needs proxy / Reject.** Requires API key (`OPENAQ_API_KEY`) and sparse ground-station coverage around Batu. |

---

## 2. Indonesian National Holidays & Cuti Bersama (2023–2027)

### 2.1 Verification Benchmark: Official SKB 3 Menteri (2026 & 2027)

- **2026 Official SKB:** Keputusan Bersama Menag, Menaker, MenPAN-RB **No. 1497/2025, No. 2/2025, No. 5/2025** (19 Sep 2025) — [Kemenko PMK Release](https://www.kemenkopmk.go.id/pemerintah-tetapkan-17-hari-libur-nasional-dan-8-hari-cuti-bersama-tahun-2026) & [PDF](https://www.kemenkopmk.go.id/sites/default/files/pengumuman/2025-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202026.pdf).  
  - **17 National Holidays:** Jan 1, Jan 16 (Isra Mikraj), Feb 17 (Imlek), Mar 19 (Nyepi), Mar 21–22 (Idul Fitri), Apr 3 (Wafat Yesus Kristus), Apr 5 (Paskah), May 1 (Buruh), May 14 (Kenaikan), May 27 (Idul Adha), May 31 (Waisak), Jun 1 (Pancasila), Jun 16 (1 Muharam 1448 H), Aug 17 (Kemerdekaan), Aug 25 (Maulid Nabi), Dec 25 (Natal).  
  - **8 Cuti Bersama:** Feb 16 (Imlek), Mar 18 (Nyepi), Mar 20, 23, 24 (Idul Fitri), May 15 (Kenaikan), May 28 (Idul Adha), Dec 24 (Natal).
- **2027 Official SKB:** **No. 1205/2026, No. 3/2026, No. 2/2026** (15 Sep 2026) — [Kemenko PMK Release](https://kemenkopmk.go.id/pemerintah-tetapkan-18-hari-libur-nasional-dan-8-cuti-bersama-tahun-2027) — **18 National Holidays** (includes two Isra Mikraj dates: Jan 5 & Dec 26) + **8 Cuti Bersama** (Feb 5, Mar 9/12/15, Mar 25, May 18, May 19, Dec 24).

### 2.2 Live Test Results of Candidate Holiday APIs vs. Official SKB 2026

| Source | Endpoint Tested | CORS (`Origin: http://localhost:4173`) | Years Available | 2026 Accuracy vs. Official SKB | Recommendation |
|---|---|---|---|---|---|
| **Official SKB 3 Menteri (Static Bundle)** | Curated TS/JSON in `src/analytics/calendar.ts` from Kemenko PMK / Setkab PDFs | N/A (local bundle, 0 ms) | 2023–2027 (100% verifiable) | **100% exact** (17 national + 8 cuti bersama; Grade A `Observasi`) | **Integrate (Recommended Primary).** Holidays change at most 1–2×/year via SKB; static versioned table eliminates runtime bugs and third-party downtime. |
| **dayoffapi.vercel.app** | `https://dayoffapi.vercel.app/api?year=2026` | `HTTP 200`, `ACAO: *` | 2023–2026 (**2027 = HTTP 404**) | **FAILED:** Sets `is_cuti: false` on ALL 24 rows, omits `2026-12-24` (Cuti Bersama Natal), non-zero-padded dates (`2026-01-1`). | **Reject** |
| **api-harilibur.vercel.app** | `https://api-harilibur.vercel.app/api?year=2026` | `HTTP 200`, `ACAO: *` | 2023–2026 (**2027 = 0 rows**) | **FAILED:** Omits Paskah (`2026-04-05`), omits ALL 8 cuti bersama, mixes Balinese regional holidays, non-zero-padded dates. | **Reject** |
| **Nager.Date** | `https://date.nager.at/api/v3/PublicHolidays/2026/ID` | `HTTP 200`, `ACAO: *` | 2023–2027 | **FAILED:** Only 8 fixed/Christian holidays/year; omits ALL Islamic, Imlek, Nyepi, Waisak, and cuti bersama dates. | **Reject** |
| **guangrei/APIHariLibur_V2** | `https://raw.githubusercontent.com/guangrei/APIHariLibur_V2/main/calendar.json` | `HTTP 200`, `ACAO: *` | 2026–2027 only (no 2023–2025) | **PARTIAL / INACCURATE:** Derived from Google Calendar ICS; mislabels `2026-06-16` as `Hari Kedua Muharram` & `2026-06-17` as `Satu Muharam`, and `2026-05-28` as `Idul Adha` instead of Cuti Bersama. | **Reject** |
| **Google Calendar Public ICS** | `https://calendar.google.com/calendar/ical/id.indonesian%23holiday%40group.v.calendar.google.com/public/basic.ics` | `HTTP 200`, **NO `ACAO` header** (CORS blocked) | Multi-year | **FAILED (CORS + labeling):** Same Hijri/cuti-bersama quirks as `guangrei`, blocked in browser. | **Reject** |

---

## 3. Public Tourism Open Data & Demand Proxies

| Source | Endpoint Tested | Auth | CORS / HTTP Result | Coverage for Kota Batu / JTP1 | Data Class | Recommendation & Reason |
|---|---|---|---|---|---|---|
| **BPS Web API** | `https://webapi.bps.go.id/v1/api/list/model/var/domain/3579/key/test` | Free registration API key (`webapi.bps.go.id`) | `HTTP 401` (`KEY_MISSING`), `ACAO: *` | Kota Batu domain `3579` official annual/monthly tables (hotel occupancy TPK, total tourists). No real-time JTP1 feed. | `Observasi` (Grade A) | **Needs proxy or build-time ingestion.** Key is in URL path (`/key/{KEY}`), so never call directly from browser. Best used in a build-time script (`BPS_API_KEY` env var) or Netlify Function to refresh S02/annual benchmarks. |
| **BPS Kota Batu Web** | `https://batukota.bps.go.id/id/statistics-table` | None | `HTTP 403` (`cf-mitigated: challenge`, Cloudflare) | Kota Batu tables (S02) | `Observasi` (Grade A) | **Reject for live API.** Blocked by Cloudflare managed challenge; use BPS Web API instead. |
| **Portal Data Kota Batu (CKAN)** | `https://portaldata.batukota.go.id/api/3/action/package_search?q=wisata&rows=10` | None | `HTTP 403` (Cloudflare block) | Kota Batu municipal open data | `Observasi` | **Reject.** Both root and CKAN API blocked by Cloudflare (`403`). |
| **Satu Data Indonesia** | `https://data.go.id/api/3/action/package_search?q=pariwisata+batu&rows=5` | None | `HTTP 404` (Next.js portal; CKAN API removed) | Hosts manual downloadable files (e.g., *Jumlah Pergerakan Wisatawan di Daya Tarik Wisata* Jatim, dataset `670a201a-...`). | `Observasi` | **Reject for live API.** No CORS JSON API; datasets must be downloaded manually and audited before build-time import. |
| **Open Data Jawa Timur** | `https://opendata.jatimprov.go.id/api/3/action/package_search?q=wisata+batu&rows=5` | None | `HTTP 200` (HTML of unrelated SIMPEG app) | Broken / migrated CKAN route | `Pending` | **Reject.** Endpoint does not return JSON data. |
| **Dinas Pariwisata Kota Batu** | `https://disparta.batukota.go.id/` | None | DNS NXDOMAIN (`Could not resolve host`) | Unavailable | `Pending` | **Reject.** No public machine-readable endpoint. |
| **Wikimedia Pageviews API** | `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/id.wikipedia/all-access/user/Kota_Batu/daily/20261201/20261210` | None | `HTTP 200`, `ACAO: *` (CC0 public domain, ~200 req/s) | `Kota_Batu`: ~33–49 views/day; `Jawa_Timur_Park`: 0–1 views/day (too sparse); `Jatim_Park_1`: `404`. | `Proksi` | **Reject as primary** (optional low-weight destination-interest proxy for `Kota_Batu` only; do not conflate with JTP1 attendance). |

---

## 4. Transport & Mobility Data (Legally Free)

| Source | Endpoint Tested | Auth | License & Limits | CORS / HTTP Result | Coverage for Kota Batu | Data Class | Recommendation & Reason |
|---|---|---|---|---|---|---|---|
| **TomTom Traffic Flow API** | `https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?point=-7.8847,112.5241` | Free-tier API key (`TOMTOM_API_KEY`) | [TomTom Developer Terms](https://developer.tomtom.com/terms-and-conditions); free tier 2,500 non-tile req/day; attribution `© TomTom` | `HTTP 401`, echoes `ACAO: http://localhost:4173` | Live speed vs. free-flow speed on Jl. Kartika / Malang–Batu / Singosari–Batu corridors | `Observasi` (road probe) | **Needs proxy.** Only credible free-tier source for **real-time** road congestion around Kota Batu. Requires a Netlify Function proxy + `TOMTOM_API_KEY` env var (never expose key in browser). |
| **OSRM Public Demo Server** | `https://router.project-osrm.org/route/v1/driving/112.6370,-7.9778;112.5241,-7.8847?overview=false` | None | [OSRM Demo Policy](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy): **demo/light use only, no SLA, not for production**; OSM ODbL attribution | `HTTP 200`, `ACAO: *` (Malang → JTP1: `20.2 km, 21.6 min`) | Static free-flow OSM road speeds (no live traffic) | `Proksi` | **Reject for live production.** Violates demo server policy and provides no live traffic; precompute static corridor baselines instead. |
| **OSM Overpass API** | `https://overpass-api.de/api/interpreter` | None | [ODbL 1.0](https://www.openstreetmap.org/copyright) (`© OpenStreetMap contributors`); fair-use ~2 concurrent slots | `HTTP 200` (`ACAO: *`) on call 1; **`Connection refused`** on call 2 (15 s later) | Static POIs, bus stops, parking polygons near JTP1 | `Observasi` (map geometry) | **Reject for live browser calls.** Demonstrated connection instability under sequential calls; use build-time static GeoJSON extract if needed. |
| **OpenRouteService** | `https://api.openrouteservice.org/v2/directions/driving-car?...` | Free API key (2,000 req/day) | [ORS Terms](https://openrouteservice.org/terms-of-service/) | `HTTP 410 Gone` (deprecated URL) | Static OSM routing (no live traffic) | `Proksi` | **Reject / Needs proxy.** Requires API key + new endpoint and adds no live traffic beyond static baselines. |

---

## 5. Recommended Integration Design (Static Vite + React 19 + Netlify)

### 5.1 Active Browser Sources & Fallback Chain

1. **Primary Weather Forecast (`Prakiraan`):** `GET https://www.bmkg.go.id/publik/cuaca/35.79.01.1004`  
   - *Fallback 1:* `localStorage` cached BMKG payload (up to 12 h stale window, marked `Stale`).  
   - *Fallback 2:* Open-Meteo Forecast API (marked `Partial` or `Live` with provider badge `Open-Meteo`).  
   - *Fallback 3:* Simulator scenario weather (explicitly labeled `Simulasi`, never disguised as live).
2. **Weather Enrichment & 7-Day Forecast (`Prakiraan`):** `GET https://api.open-meteo.com/v1/forecast?...&latitude=-7.8847&longitude=112.5241&elevation=958&timezone=Asia%2FJakarta&forecast_days=7`  
   - Supplies hourly precipitation probability, 7-day rain outlook, and UV index not present in BMKG JSON.
3. **Air Quality & UV (`Prakiraan`):** `GET https://air-quality-api.open-meteo.com/v1/air-quality?...&latitude=-7.8847&longitude=112.5241&timezone=Asia%2FJakarta&forecast_days=3`  
   - Supplies US/EU AQI, PM2.5, PM10, and UV index for outdoor-ride comfort.
4. **Indonesian Holidays 2023–2027 (`Observasi` · Grade A):** Static versioned module in `src/analytics/calendar.ts` sourced directly from official SKB 3 Menteri PDFs (2023–2027). Zero network dependency.
5. **Optional Hazard Banner (`Observasi` · Grade A):** `GET https://www.bmkg.go.id/publik/gempa` (display only if M ≥ 5.0 within 300 km of Kota Batu in last 24 h).
6. **Optional Future Proxy Sources (Netlify Functions + `.env.example`):**
   - `BPS_API_KEY` → build-time script or `/.netlify/functions/bps` for Kota Batu (`3579`) tourism benchmarks.
   - `TOMTOM_API_KEY` → `/.netlify/functions/traffic` (server-cached 5–10 min) for live Malang–Batu corridor traffic flow.
   - `OPEN_METEO_API_KEY` → `/.netlify/functions/weather` when upgrading from non-commercial evaluation to commercial SaaS.

### 5.2 Timeouts, Retries, Backoff & Request Deduplication

- **In-flight deduplication:** Keep a module-level `Map<string, Promise<T>>` keyed by source ID so React 19 StrictMode double-mounts and multi-widget renders trigger **one** network call per source.
- **Timeouts (`AbortController`):**
  - BMKG (`www.bmkg.go.id/publik/cuaca/...` & `/gempa`): **8,000 ms**
  - Open-Meteo (Forecast, Air Quality, Archive): **6,000 ms**
- **Retries & Backoff:**
  - Max **2 retries** (3 total attempts) only on network errors, timeouts, `HTTP 429`, or `HTTP 5xx`.
  - **Never retry** `HTTP 400/401/403/404`.
  - Exponential backoff with full jitter: attempt 1 → `800–1,200 ms`, attempt 2 → `2,000–3,000 ms`. On `HTTP 429`, honor `Retry-After` (capped at `10,000 ms`, otherwise abort and serve cache).

### 5.3 Caching Strategy (`localStorage` + Stale-While-Revalidate)

Store versioned envelopes (`jtp_api_v1:<sourceId>`) containing `{ fetchedAt, publishedAt, payload, etag? }`:

| Source | Fresh TTL (`Live`) | Delayed Window (`Delayed`) | Max Stale Retention (`Stale`) |
|---|---|---|---|
| **BMKG Forecast** | `30 min` (matches 60 req/min limit & 3-h slots) | `30 min – 3 h` | `12 h` |
| **Open-Meteo Forecast** | `15 min` (matches `interval: 900`) | `15 min – 2 h` | `12 h` |
| **Open-Meteo Air Quality** | `60 min` (hourly CAMS steps) | `1 h – 4 h` | `24 h` |
| **BMKG Gempa (optional)** | `5 min` | `5 min – 30 min` | `2 h` |
| **Open-Meteo Archive (30d)** | `24 h` | `24 h – 72 h` | `7 d` |

On mount: if cached data is within **Fresh TTL**, render immediately with no network call. If within **Delayed/Stale**, render cached data immediately and revalidate in the background. Wrap all `localStorage` reads/writes in `try/catch` (private browsing / quota safety).

### 5.4 Data Freshness Metadata & Status Rules (Phase 4C)

Every external feed exposes a uniform `DataFreshnessMeta` object:
`{ sourceId, sourceName, dataClass, lastSuccessAt, lastAttemptAt, publishedAt, updateFrequency, coverage, status, confidence, errorReason? }`.

| Status | Exact Rule | UI Treatment |
|---|---|---|
| **`Live`** | Latest fetch succeeded AND `now - lastSuccessAt <= freshTTL` AND all required fields present. | Green semantic dot; show relative age & provider attribution. |
| **`Delayed`** | Cached data in use where `freshTTL < now - lastSuccessAt <= delayedTTL`, OR latest refresh failed while cache is still within `delayedTTL`. | Blue/amber subtle badge; show last successful timestamp. |
| **`Stale`** | Cached data in use where `delayedTTL < now - lastSuccessAt <= maxStaleTTL` and refresh failed/offline. | Amber badge with manual "Retry" action; warn age. |
| **`Partial`** | Primary source (e.g., BMKG) failed, but secondary live source (e.g., Open-Meteo) succeeded, OR one of multiple widgets' feeds succeeded while another failed. | Amber/blue badge naming active vs. degraded source. |
| **`Simulated`** | No live or valid cached external data; widget is explicitly displaying the local simulator scenario (e.g., `cerah`/`kabut`/`hujan`) or modeled output. | Neutral/purple `SIMULASI` provenance chip; never labeled live. |
| **`Unavailable`** | Fetch failed, no valid cache within `maxStaleTTL`, and no simulated fallback exists (e.g., AQI or earthquake feed offline). | Muted gray empty/error state with `lastAttemptAt` and Retry button. |
