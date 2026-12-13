import { useMemo, useState, type ReactNode } from 'react';
import { CLASS_INFO, provenanceLabel, type DataClass } from '../../analytics/classes';
import { DEFAULT_FILTERS, type Filters } from '../../analytics/filters';
import { INDICATOR_BY_ID } from '../../analytics/indicators';
import { PRESET_LABEL } from '../../analytics/params';
import { ACCESS_DATE, SOURCE_BY_ID } from '../../analytics/sources';
import { download, toCsv, type CsvColumn } from './csv';
import { Icon } from './icons';
import { CLASS_COLOR } from './palette';
import { useStore } from '../../state/store';
import { useAnalytics, useDrawer, type ProvInfo } from './state';
import { Badge } from './viz';

export const CLASS_ICON: Record<DataClass, string> = {
  Observasi: 'data',
  'Konteks termodelkan': 'layers',
  Prakiraan: 'forecast',
  Proksi: 'proxy',
  Asumsi: 'scale',
  Simulasi: 'sim',
  Pending: 'lock',
};

export function ProvChip({ info, compact }: { info: ProvInfo; compact?: boolean }) {
  const { open } = useDrawer();
  const label = provenanceLabel({ cls: info.cls, grade: info.grade, reconstructed: info.reconstructed });
  return (
    <button
      type="button"
      className="prov"
      data-cls={info.cls}
      data-testid="prov-chip"
      onClick={() => open(info)}
      title={`${label}: buka sumber & metodologi`}
      aria-label={`Provenance ${label}: buka sumber dan metodologi`}
    >
      <i style={{ background: CLASS_COLOR[info.cls] }} />
      {compact ? CLASS_INFO[info.cls].label : label}
    </button>
  );
}

export function IndChips({ ids }: { ids: string[] }) {
  return (
    <span className="ind-ids">
      {ids.map((id) => (
        <span key={id} className="ind-id" title={INDICATOR_BY_ID[id]?.name}>
          {id}
        </span>
      ))}
    </span>
  );
}

/** Compact explanation: keeps panels chart-first while the full text stays one hover/focus away. */
export function Tip({ text, align = 'end' }: { text: string; align?: 'start' | 'end' }) {
  return (
    <span className={`tip tip-${align}`} tabIndex={0} role="note" aria-label={text} data-tip={text} data-testid="tip">
      <Icon name="info" size={13} />
    </span>
  );
}

export type FilterDim = 'year' | 'date' | 'tags' | 'ticket' | 'zone' | 'ride' | 'kind' | 'month';
const DIM_LABEL: Record<FilterDim, string> = {
  year: 'Tahun',
  date: 'Rentang tanggal',
  tags: 'Kategori hari',
  ticket: 'Tiket',
  zone: 'Zona',
  ride: 'Wahana',
  kind: 'Indoor/outdoor',
  month: 'Bulan',
};

export function activeDims(f: Filters): FilterDim[] {
  const D = DEFAULT_FILTERS;
  const out: FilterDim[] = [];
  if (f.yearFrom !== D.yearFrom || f.yearTo !== D.yearTo) out.push('year');
  if (f.dateFrom !== D.dateFrom || f.dateTo !== D.dateTo) out.push('date');
  if (f.tags.length) out.push('tags');
  if (f.tickets.length) out.push('ticket');
  if (f.zone !== 'all') out.push('zone');
  if (f.ride !== 'all') out.push('ride');
  if (f.kind !== 'all') out.push('kind');
  if (f.month !== null) out.push('month');
  return out;
}

export const DAILY_DIMS: FilterDim[] = ['year', 'date', 'tags', 'month'];

export function Panel({
  title,
  ind,
  prov,
  uses = [],
  actions,
  children,
  span = 1,
  note,
  testId,
  className = '',
}: {
  title: ReactNode;
  ind: string[];
  prov: ProvInfo | ProvInfo[];
  uses?: FilterDim[];
  actions?: ReactNode;
  children: ReactNode;
  span?: 1 | 2 | 3 | 4;
  note?: ReactNode;
  testId?: string;
  className?: string;
}) {
  const { filters } = useAnalytics();
  const ignored = activeDims(filters).filter((d) => !uses.includes(d));
  const provs = Array.isArray(prov) ? prov : [prov];
  const noteTip = typeof note === 'string' ? note : null;
  const footNote = noteTip ? null : note;
  return (
    <section className={`panel span-${span} ${className}`} data-testid={testId ?? `panel-${ind.join('-')}`}>
      <header className="panel-head">
        <div className="panel-title">
          <h3>{title}</h3>
          <IndChips ids={ind} />
          {noteTip && <Tip text={noteTip} align="start" />}
        </div>
        <div className="panel-actions">
          {actions}
          {provs.map((p) => (
            <ProvChip key={p.cls + p.title} info={p} />
          ))}
        </div>
      </header>
      <div className="panel-body">{children}</div>
      {(footNote || ignored.length > 0) && (
        <footer className="panel-foot">
          {footNote}
          {ignored.length > 0 && (
            <span className="ignored" data-testid="filter-ignored">
              Filter tidak berlaku di visual ini: {ignored.map((d) => DIM_LABEL[d]).join(', ')}
            </span>
          )}
        </footer>
      )}
    </section>
  );
}

export function Block({ kind, title, children, hint }: { kind: 'obs' | 'sim' | 'pending' | 'live' | 'synth'; title: string; hint?: string; children: ReactNode }) {
  const { filters } = useAnalytics();
  if (kind === 'sim' && !filters.showSim) {
    return (
      <section className="block block-sim-hidden" data-testid="block-sim-hidden">
        <p>Analisis simulasi disembunyikan. Aktifkan "Tampilkan simulasi" di bilah filter.</p>
      </section>
    );
  }
  return (
    <section className={`block block-${kind}`} data-testid={`block-${kind}`}>
      <header className="block-head">
        <span className={`block-tag block-tag-${kind}`}>{kind === 'obs' ? 'Observasi' : kind === 'sim' ? 'Analisis simulasi' : kind === 'live' ? 'Live · prakiraan & kalender' : kind === 'synth' ? 'Data sintetis · ilustrasi' : 'Pending data'}</span>
        <h2>{title}</h2>
        {hint && <Tip text={hint} align="start" />}
      </header>
      <div className="grid">{children}</div>
    </section>
  );
}

export function Kpi({
  label,
  value,
  sub,
  delta,
  cls,
  testId,
  ind,
  prov,
  icon,
  accent,
  help,
}: {
  help?: string;
  icon?: string;
  accent?: boolean;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  delta?: { text: string; good?: boolean };
  cls: DataClass;
  testId?: string;
  ind: string;
  prov: ProvInfo;
}) {
  return (
    <div className={`kpi${accent ? ' accent' : ''}`} data-testid={testId} data-cls={cls}>
      <div className="kpi-top">
        <Badge icon={icon ?? CLASS_ICON[cls]} cls={cls} />
        <div>
          <span className="kpi-label">{label}</span>
          {help && <Tip text={help} align="start" />}
        </div>
        <IndChips ids={[ind]} />
      </div>
      <div className="kpi-value num">{value}</div>
      <div className="kpi-foot">
        {delta && <span className={`kpi-delta ${delta.good === false ? 'bad' : delta.good ? 'good' : ''}`}>{delta.text}</span>}
        {sub && <span className="kpi-sub">{sub}</span>}
        <ProvChip info={prov} compact />
      </div>
    </div>
  );
}

export function Pending({ id, span = 1 }: { id: string; span?: 1 | 2 | 3 | 4 }) {
  const ind = INDICATOR_BY_ID[id];
  return (
    <section className={`panel pending span-${span}`} data-testid={`pending-${id}`}>
      <header className="panel-head">
        <div className="panel-title">
          <h3>{ind.name}</h3>
          <IndChips ids={[id]} />
        </div>
        <ProvChip info={{ title: ind.name, cls: 'Pending', indicators: [id] }} />
      </header>
      <div className="pending-body">
        <Icon name="lock" size={16} />
        <div>
          <b>Belum tersedia</b>
          <p>Data yang dibutuhkan: {ind.need ?? ind.component}</p>
        </div>
      </div>
    </section>
  );
}

export function Seg<T extends string>({ value, options, onChange, label, testId }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string; testId?: string }) {
  return (
    <div className="seg2" role="radiogroup" aria-label={label} data-testid={testId}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty" data-testid="empty">
      <Icon name="info" size={16} />
      <span>{children}</span>
    </div>
  );
}

export interface Column<T> extends CsvColumn<T> {
  num?: boolean;
  render?: (row: T) => ReactNode;
  width?: string;
}

export function DataTable<T>({
  name,
  title,
  rows,
  columns,
  prov,
  rowClass,
  pageSize = 10,
  onRow,
  rowKey,
  testId,
  searchable = true,
}: {
  name: string;
  title: string;
  rows: T[];
  columns: Column<T>[];
  prov: ProvInfo;
  rowClass?: (row: T) => string;
  pageSize?: number;
  onRow?: (row: T) => void;
  rowKey: (row: T) => string;
  testId?: string;
  searchable?: boolean;
}) {
  const { scenario, preset } = useTableContext();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let r = ql ? rows.filter((row) => columns.some((c) => String(c.value(row) ?? '').toLowerCase().includes(ql))) : rows;
    if (sort) {
      const col = columns.find((c) => c.key === sort.key)!;
      r = [...r].sort((a, b) => {
        const va = col.value(a);
        const vb = col.value(b);
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sort.dir;
        return String(va ?? '').localeCompare(String(vb ?? ''), 'id') * sort.dir;
      });
    }
    return r;
  }, [rows, columns, q, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const view = filtered.slice(cur * pageSize, cur * pageSize + pageSize);
  const label = provenanceLabel({ cls: prov.cls, grade: prov.grade, reconstructed: prov.reconstructed });

  const exportCsv = () => {
    const meta = [
      `Jatim Park 1 Analytics · ${title}`,
      `Kelas data: ${label}. ${CLASS_INFO[prov.cls].definition}`,
      `Bukan: ${CLASS_INFO[prov.cls].not}`,
      `Sumber: ${(prov.sources ?? []).map((s) => `${s} ${SOURCE_BY_ID[s]?.title ?? ''} (${SOURCE_BY_ID[s]?.url ?? ''})`).join(' | ') || '–'}`,
      `Indikator: ${(prov.indicators ?? []).join(', ') || '–'}`,
      `Preset kalender: ${preset ? PRESET_LABEL[preset] : 'kustom'} · tanggal simulator ${scenario}`,
      `Tanggal akses sumber: ${ACCESS_DATE} · diekspor ${new Date().toISOString().slice(0, 10)}`,
      ...(prov.note ? [prov.note] : []),
    ];
    download(`jtp1-${name}.csv`, toCsv(filtered, columns, meta, rowClass ?? (() => label)));
  };

  return (
    <div className="dtable" data-testid={testId ?? `table-${name}`}>
      <div className="dtable-bar">
        {searchable && <input type="search" placeholder="Cari…" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} aria-label={`Cari di ${title}`} />}
        <span className="dtable-count num">{filtered.length} baris</span>
        <button type="button" className="btn-icon" onClick={exportCsv} data-testid="export-csv" title="Ekspor CSV dengan kelas data dan provenance">
          <Icon name="download" size={15} /> CSV
        </button>
      </div>
      <div className="dtable-scroll">
        <table className="dt">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.num ? 'num' : ''} style={c.width ? { width: c.width } : undefined}>
                  <button
                    type="button"
                    onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }))}
                    aria-label={`Urutkan ${c.label}`}
                  >
                    {c.label}
                    {sort?.key === c.key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={onRow ? 'clickable' : ''} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? (e) => e.key === 'Enter' && onRow(r) : undefined}>
                {columns.map((c) => (
                  <td key={c.key} className={c.num ? 'num' : ''}>
                    {c.render ? c.render(r) : String(c.value(r) ?? '–')}
                  </td>
                ))}
              </tr>
            ))}
            {view.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="muted">
                  Tidak ada baris untuk filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="dtable-pages">
          <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Halaman sebelumnya">
            ‹
          </button>
          <span className="num">
            {cur + 1} / {pages}
          </span>
          <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Halaman berikutnya">
            ›
          </button>
        </div>
      )}
    </div>
  );
}

function useTableContext() {
  const { scenario } = useStore();
  const { preset } = useAnalytics();
  return { scenario: scenario.date, preset };
}
