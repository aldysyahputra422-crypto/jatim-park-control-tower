import type { SimDay } from './distribution';
import { CATEGORY_LABEL } from './calendar';

/** A user-supplied daily attendance figure. Parsed in the browser; never sent anywhere. */
export interface ActualRow {
  date: string;
  visitors: number;
}

export interface ParseIssue {
  line: number;
  message: string;
}

export interface ParseResult {
  rows: ActualRow[];
  issues: ParseIssue[];
}

export const ACTUAL_TEMPLATE = 'date,visitors\n';
const DATE_KEYS = ['date', 'tanggal', 'tgl'];
const VISITOR_KEYS = ['visitors', 'pengunjung', 'kunjungan', 'jumlah'];

function validIso(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

/** Accepts YYYY-MM-DD and DD/MM/YYYY (Indonesian order). */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return validIso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return validIso(+m[3], +m[2], +m[1]);
  return null;
}

/** RFC 4180-style split: separators inside double quotes stay in the cell, "" is an escaped quote. */
function splitLine(line: string, sep: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) cells.push(cur.trim()), (cur = '');
    else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

export function parseActualCsv(text: string): ParseResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const issues: ParseIssue[] = [];
  const headerIdx = lines.findIndex((l) => l.trim() !== '');
  if (headerIdx < 0) return { rows: [], issues: [{ line: 1, message: 'File kosong.' }] };
  const sep = (lines[headerIdx].match(/;/g)?.length ?? 0) > (lines[headerIdx].match(/,/g)?.length ?? 0) ? ';' : ',';
  const head = splitLine(lines[headerIdx], sep).map((h) => h.toLowerCase());
  const di = head.findIndex((h) => DATE_KEYS.includes(h));
  const vi = head.findIndex((h) => VISITOR_KEYS.includes(h));
  if (di < 0 || vi < 0) return { rows: [], issues: [{ line: headerIdx + 1, message: 'Header wajib berisi kolom "date" dan "visitors".' }] };
  const seen = new Map<string, number>();
  const rows: ActualRow[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    if (lines[i].trim() === '') continue;
    const cells = splitLine(lines[i], sep);
    const line = i + 1;
    const date = parseDate(cells[di] ?? '');
    if (!date) {
      issues.push({ line, message: `Tanggal tidak valid: "${cells[di] ?? ''}".` });
      continue;
    }
    const rawV = (cells[vi] ?? '').replace(/\s/g, '');
    if (!/^\d+$/.test(rawV)) {
      issues.push({ line, message: `Jumlah pengunjung harus bilangan bulat ≥ 0: "${cells[vi] ?? ''}".` });
      continue;
    }
    if (seen.has(date)) {
      issues.push({ line, message: `Tanggal ${date} duplikat (pertama di baris ${seen.get(date)}); baris ini diabaikan.` });
      continue;
    }
    seen.set(date, line);
    rows.push({ date, visitors: Number(rawV) });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date));
  return { rows, issues };
}

export interface Accuracy {
  n: number;
  /** Days with actual = 0 are excluded from MAPE; WAPE/bias are null when the matched actual total is 0. */
  zeroDays: number;
  mape: number | null;
  wape: number | null;
  bias: number | null;
  rmse: number;
  actualTotal: number;
  simTotal: number;
  from: string;
  to: string;
  byMonth: { month: number; actual: number; sim: number; days: number }[];
  byCategory: { category: string; label: string; n: number; wape: number | null }[];
  worst: { date: string; actual: number; sim: number; error: number }[];
}

/** Compares uploaded actuals against simulated days on matching dates. */
export function compareToSim(rows: ActualRow[], sim: SimDay[]): Accuracy | null {
  const byDate = new Map(sim.map((d) => [d.date, d]));
  const pairs = rows.flatMap((r) => {
    const d = byDate.get(r.date);
    return d ? [{ date: r.date, actual: r.visitors, sim: d.visitors, month: d.month, category: d.category }] : [];
  });
  if (!pairs.length) return null;
  const actualTotal = pairs.reduce((n, p) => n + p.actual, 0);
  const simTotal = pairs.reduce((n, p) => n + p.sim, 0);
  const absErr = pairs.reduce((n, p) => n + Math.abs(p.sim - p.actual), 0);
  const nz = pairs.filter((p) => p.actual > 0);
  const months = new Map<number, { month: number; actual: number; sim: number; days: number }>();
  const cats = new Map<string, { n: number; abs: number; act: number }>();
  for (const p of pairs) {
    const m = months.get(p.month) ?? { month: p.month, actual: 0, sim: 0, days: 0 };
    m.actual += p.actual;
    m.sim += p.sim;
    m.days++;
    months.set(p.month, m);
    const c = cats.get(p.category) ?? { n: 0, abs: 0, act: 0 };
    c.n++;
    c.abs += Math.abs(p.sim - p.actual);
    c.act += p.actual;
    cats.set(p.category, c);
  }
  return {
    n: pairs.length,
    zeroDays: pairs.length - nz.length,
    mape: nz.length ? nz.reduce((n, p) => n + Math.abs(p.sim - p.actual) / p.actual, 0) / nz.length : null,
    wape: actualTotal > 0 ? absErr / actualTotal : null,
    bias: actualTotal > 0 ? (simTotal - actualTotal) / actualTotal : null,
    rmse: Math.sqrt(pairs.reduce((n, p) => n + (p.sim - p.actual) ** 2, 0) / pairs.length),
    actualTotal,
    simTotal,
    from: pairs[0].date,
    to: pairs[pairs.length - 1].date,
    byMonth: [...months.values()].sort((a, b) => a.month - b.month),
    byCategory: [...cats.entries()]
      .map(([category, c]) => ({ category, label: CATEGORY_LABEL[category as keyof typeof CATEGORY_LABEL] ?? category, n: c.n, wape: c.act > 0 ? c.abs / c.act : null }))
      .sort((a, b) => (b.wape ?? -1) - (a.wape ?? -1)),
    worst: pairs
      .map((p) => ({ date: p.date, actual: p.actual, sim: p.sim, error: p.sim - p.actual }))
      .sort((a, b) => Math.abs(b.error) - Math.abs(a.error))
      .slice(0, 10),
  };
}

/** Distinct calendar months covered; the statistical forecast stays locked below 36 (spec D-forecast). */
export function monthsCovered(rows: ActualRow[]): number {
  return new Set(rows.map((r) => r.date.slice(0, 7))).size;
}
export const FORECAST_MIN_MONTHS = 36;
