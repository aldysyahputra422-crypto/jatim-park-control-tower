# Design system V4

Dark-first enterprise dashboard. Visual references: Panora-style widget grid and Panora operations dashboard (supplied by the product owner). Tokens live in `src/styles/tokens.css`; components in `src/ui/dash/` (`kit.tsx`, `viz.tsx`, `charts.tsx`, `icons.tsx`, `palette.ts`).

## Foundations

| Token group | Values | Rule |
|---|---|---|
| Canvas | `--bg #08080a`, `--bg-2 #0d0d10` | Near-black page; never pure `#000` |
| Surfaces | `--surface #151518` → `--surface-4 #2e2e34` | One step lighter per nesting level |
| Lines | `--line` 7%, `--line-2` 12%, `--line-3` 20% white | Borders only; no coloured borders on panels |
| Text | `--text #f4f4f5`, `--text-2`, `--text-3`, `--text-4` | `--text-3` minimum for body copy (WCAG AA on surface) |
| Identity | `--orange #ff6b1a`, `--orange-2 #ff8a45` | Primary action, active nav, accent KPI, top-ranked bars |
| Semantic | green `#32d27a`, red `#ff4d4f`, amber, blue `#4da3ff`, purple `#b57cff`, gray | Status only (good / bad / warning / info / proxy / closed) |
| Radius | 10 / 14 / 20 px (`--r-m`, `--r-l`, `--r-xl`) | Panels `--r-xl`, controls `--r-l`, pills 999px |
| Type | Inter Variable, tabular numerals (`.num`) | KPI 28–32px / 650, panel title 14px / 620, labels 11px uppercase |

## Grid

- `.grid`: 4 columns ≥1181px, 2 columns ≤1180px; `span-2/3/4` collapse to full width on tablet.
- `.kpis`: 5 KPI tiles in one row on desktop, 2 per row ≤767px.
- Sidebar 244px with grouped navigation (Overview, Commercial, Guests & Park, Operations, Governance); becomes a horizontal scroll bar ≤1024px.

## Widgets

| Widget | Component | Used for |
|---|---|---|
| KPI tile with icon badge | `Kpi` + `Badge` | Every headline number; badge colour = data class |
| Ring / donut | `Ring` | Revenue composition, source reliability |
| Thin share bar | `ShareBar` | Category shares |
| Ranked thin bars | `.rank` (Antrean) | P90 vs average wait |
| Heatmap | `.heat` | Ride × hour queue pattern, calendar |
| Tape chart | `.tape` | Rainy days per month |
| Tornado | `Tornado` | Revenue sensitivity |
| Alert list | `Alerts` | Operational implications |
| Status pill | `StatusPill` | Freshness of live feeds |
| Provenance chip | `ProvChip` | Data class, opens source drawer |

## Motion

`enter` (6px rise, 260ms) on panels, `tick` on changing KPI values, width/flex transitions (500–600ms) on bars, pulsing dot only for `Live`. `prefers-reduced-motion` disables all of them.

## Identity

No official JTP / Jatim Park logo is used (no licence; see `ASSET-REQUIREMENTS.md`). The product uses a neutral four-square mark and the text wordmark "JTP1 Control Tower", plus a non-affiliation note in the sidebar footer.
