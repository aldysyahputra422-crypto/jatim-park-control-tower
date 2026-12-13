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

Shown as a 4-segment freshness meter plus a word, never as a coloured pill or pulsing dot (IBCS SUCCESS "Unify/Simplify": shape carries the state, colour only flags a problem; colour is never the only signal).

| Status | Meter | Colour |
| --- | --- | --- |
| `Live` | 4/4 filled | text (neutral) |
| `Tertunda` | 3/4 | amber |
| `Sebagian` (fallback provider) | 2/4 | neutral; amber in topbar summary |
| `Usang` | 1/4 | amber |
| `Tidak tersedia` | 0/4 + red slash | muted |
| `Simulasi` | 0/4 dashed | indigo (simulation class colour) |
| `Memuat` | 0/4, segments blink | muted |

## Source access status

Harvey balls (Booz Allen consulting notation), monochrome: ● `Terverifikasi` · ◑ `Sebagian` · ○ `Belum terverifikasi`. Three levels only, matching the precision of the check. The Overview "Keandalan sumber" card is a unit chart: one ball per source, sorted best to worst, with counts.
