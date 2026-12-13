# Colour semantics

Colour encodes **what kind of number** you are looking at, then **whether it is good or bad**. Identity orange is never a status colour.

## Data class (provenance) colours — `CLASS_COLOR` in `src/ui/dash/palette.ts`

| Class | Colour | Meaning |
|---|---|---|
| Observasi | `#f4f4f5` white | Published figure about JTP1 (e.g. BPS annual visitors) |
| Konteks termodelkan | `#2ec4b6` teal | Reanalysis (Open-Meteo ERA5) |
| Prakiraan | `#5ac8fa` sky | Forecast (BMKG, Open-Meteo forecast, CAMS AQI) |
| Proksi | `#b57cff` purple | External pattern (PortAventura / Tivoli) |
| Asumsi | `#d6a54a` ochre | Analyst parameter |
| Simulasi | `#7c8cff` indigo | Output of the simulation engine |
| Pending | `#5c5c64` gray | No source; never shows a number |

Observed and simulated values never share one series: simulated series use the indigo class colour or dashed strokes, with an explicit legend.

## Status colours

| Colour | Use |
|---|---|
| Green | Within target, Live feed, verified source |
| Amber | Delayed / partial feed, busy queue |
| Red | Critical queue, stale/unavailable feed, downside in tornado |
| Gray | Closed ride, pending |
| Orange | Identity: active navigation, primary action, top-ranked item, accent KPI |

## Freshness status

`Live` green · `Tertunda` amber · `Usang` red · `Sebagian` amber (fallback provider) · `Simulasi` indigo (no live data, scenario only) · `Tidak tersedia` red · `Memuat` gray.
