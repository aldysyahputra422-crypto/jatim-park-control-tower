import { DAY_TAGS, DEFAULT_FILTERS, type DayTag, type Filters } from '../../analytics/filters';
import { RIDES, TICKETS, type TicketId, type ZoneId } from '../../data/park';

export type Page = 'ringkasan' | 'brief' | 'revenue' | 'keuangan' | 'pengunjung' | 'musim' | 'wahana' | 'antrean' | 'operasional' | 'cuaca' | 'simulator' | 'portal' | 'metodologi';

export interface Route {
  page: Page;
  sub: string;
  ticket?: string;
  query: string;
}

const ALIASES: Record<string, Page> = { live: 'simulator', settings: 'metodologi', overview: 'ringkasan', finance: 'keuangan', queue: 'antrean', weather: 'cuaca', monitoring: 'metodologi' };
const ALIAS_SUB: Record<string, string> = { monitoring: 'monitoring' };
export const PAGES: Page[] = ['ringkasan', 'brief', 'revenue', 'keuangan', 'pengunjung', 'musim', 'wahana', 'antrean', 'operasional', 'cuaca', 'simulator', 'portal', 'metodologi'];

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const [head = '', sub = ''] = path.split('/');
  if (head === 'v') return { page: 'portal', sub: '', ticket: /^[A-Za-z0-9-]{3,24}$/.test(sub) ? sub : 'JTP1-0412', query };
  const page = (ALIASES[head] ?? (PAGES.includes(head as Page) ? head : 'ringkasan')) as Page;
  return { page, sub: sub || (ALIAS_SUB[head] ?? ''), query };
}

export function href(page: Page, query: string, sub = ''): string {
  const p = page === 'portal' ? 'v/JTP1-0412' : sub ? `${page}/${sub}` : page;
  return `#/${p}${query ? `?${query}` : ''}`;
}

const ISO = /^2023-\d\d-\d\d$/;

export function parseFilters(query: string): Filters {
  const q = new URLSearchParams(query);
  const f: Filters = { ...DEFAULT_FILTERS, tags: [], tickets: [] };
  const y = q.get('y')?.match(/^(\d{4})-(\d{4})$/);
  if (y) {
    const a = Math.max(2018, Math.min(2023, Number(y[1])));
    const b = Math.max(2018, Math.min(2023, Number(y[2])));
    f.yearFrom = Math.min(a, b);
    f.yearTo = Math.max(a, b);
  }
  const d = q.get('d')?.split('_');
  if (d && d.length === 2 && ISO.test(d[0]) && ISO.test(d[1]) && d[0] <= d[1]) [f.dateFrom, f.dateTo] = d;
  f.tags = (q.get('t')?.split('.') ?? []).filter((t): t is DayTag => DAY_TAGS.includes(t as DayTag));
  if (q.get('b') === 'model') f.tagBasis = 'model';
  f.tickets = (q.get('k')?.split('.') ?? []).filter((t): t is TicketId => TICKETS.some((x) => x.id === t));
  const z = q.get('z');
  if (z && ['A', 'B', 'C', 'D'].includes(z)) f.zone = z as ZoneId;
  const r = q.get('r');
  if (r && RIDES.some((x) => x.id === r)) f.ride = r;
  const io = q.get('io');
  if (io === 'indoor' || io === 'outdoor') f.kind = io;
  if (q.get('sim') === '0') f.showSim = false;
  const m = Number(q.get('m'));
  if (Number.isInteger(m) && m >= 1 && m <= 12) f.month = m;
  return f;
}

export function serializeFilters(f: Filters): string {
  const q = new URLSearchParams();
  const D = DEFAULT_FILTERS;
  if (f.yearFrom !== D.yearFrom || f.yearTo !== D.yearTo) q.set('y', `${f.yearFrom}-${f.yearTo}`);
  if (f.dateFrom !== D.dateFrom || f.dateTo !== D.dateTo) q.set('d', `${f.dateFrom}_${f.dateTo}`);
  if (f.tags.length) q.set('t', f.tags.join('.'));
  if (f.tagBasis !== D.tagBasis) q.set('b', f.tagBasis);
  if (f.tickets.length) q.set('k', f.tickets.join('.'));
  if (f.zone !== 'all') q.set('z', f.zone);
  if (f.ride !== 'all') q.set('r', f.ride);
  if (f.kind !== 'all') q.set('io', f.kind);
  if (!f.showSim) q.set('sim', '0');
  if (f.month !== null) q.set('m', String(f.month));
  return q.toString();
}
