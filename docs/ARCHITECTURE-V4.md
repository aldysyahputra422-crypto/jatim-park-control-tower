# Architecture V4

V4 is a presentation and live-data layer on top of the v3 engine. The v3 analytics engine, 54-indicator registry, filters, URL hash, parameter history, CSV export and simulator are unchanged.

```
src/
  analytics/   v3 engine (calendar, visitor simulation, revenue, proxy, projections, sources, indicators)
               + holidays.ts (SKB 2026–2027)
  live/        freshness.ts (status, cache, fetchJson, dedupe), registry.ts (BMKG, Open-Meteo forecast, AQ),
               weather.ts (parsers, WMO/BMKG vocab, AQI bands), useLive.ts (external store hook)
  state/       store (simulator scenario, params, history)
  ui/dash/     Shell (grouped nav, filter strip, live summary), kit (Kpi, Panel, Block, ProvChip, DataTable),
               viz (Ring, ShareBar, Tornado, Alerts, StatusPill, Badge), charts, palette, icons (lucide-react), route
  ui/live/     weatherWidgets (WeatherNow, AirChip, HolidayList, SourceHealth), WeatherCard (simulator)
  ui/pages/    12 modules
```

## Modules and routes

| Group | Route | Module | New in V4 |
|---|---|---|---|
| Overview | `#/ringkasan` | Executive Overview | "Kondisi hari ini" block (weather, alerts, source reliability, holidays) |
| Commercial | `#/revenue` | Revenue Intelligence | restyled |
| Commercial | `#/keuangan` | Financial Analytics | new: composition ring, tornado sensitivity, 7-day moving average, preset variance, per-capita by day category |
| Guests & Park | `#/pengunjung` | Attendance & Visitor Analytics | restyled |
| Guests & Park | `#/musim` | Seasonality & Marketing | restyled |
| Guests & Park | `#/wahana` | Attraction Performance | restyled |
| Guests & Park | `#/antrean` | Queue & Capacity Intelligence | new: ride × hour heatmap (cross-filter), bottleneck ranking, occupancy curve, simulator ride status |
| Operations | `#/operasional` | Operational Performance | restyled |
| Operations | `#/cuaca` | Weather & External Conditions | new: live forecast, AQI, rain-risk alerts, holidays, source health, 2023 rain tape |
| Operations | `#/simulator` | Scenario Simulator | weather card uses live registry |
| Operations | `#/portal` | Visitor Portal | restyled |
| Governance | `#/metodologi` | Data Provenance & Monitoring | new "Monitoring sumber" tab |

Aliases: `overview`, `finance`, `queue`, `weather`, `monitoring`, plus v3 aliases `live`, `settings`.

## Indicator coverage

New modules reuse existing indicator ids (no indicator added or removed): 54 total, 18 Ada, 27 Baru, 9 Pending. The registry test and the e2e "all 54 indicators" test still pass.

## Data flow

Filters and parameters → `useAnalytics()` (one derived state) → every page. Finance sensitivity recomputes `yearFor(params)` for calendar parameters so the total stays 737,650 while the weekday/weekend mix changes revenue. Live data → `useLive(src)` → widgets; it never feeds the simulation engine.
