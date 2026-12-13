import { FreshMeter, AccessMark } from './viz';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CLASS_INFO, provenanceLabel } from '../../analytics/classes';
import { CATEGORY_LABEL } from '../../analytics/calendar';
import { DAY_TAGS, DAY_TAG_LABEL, MONTHS, type DayTag } from '../../analytics/filters';
import { INDICATOR_BY_ID } from '../../analytics/indicators';
import { PARAM_META, PRESET_LABEL } from '../../analytics/params';
import { ACCESS_DATE, SOURCE_BY_ID } from '../../analytics/sources';
import { RIDES, TICKETS, ZONES, type TicketId, type ZoneId } from '../../data/park';
import { useStore } from '../../state/store';
import { Icon } from './icons';
import { activeDims, Tip } from './kit';
import { CLASS_COLOR } from './palette';
import { href, type Page } from './route';
import { useAnalytics, useDrawer } from './state';
import { fmtParam } from './format';
import { useLiveRegistry } from '../../live/useLive';
import type { FreshStatus } from '../../live/freshness';

const NAV: { group: string; items: { page: Page; label: string }[] }[] = [
  {
    group: 'Overview',
    items: [
      { page: 'ringkasan', label: 'Executive Overview' },
      { page: 'brief', label: 'Executive Brief' },
    ],
  },
  {
    group: 'Commercial',
    items: [
      { page: 'revenue', label: 'Revenue Intelligence' },
      { page: 'keuangan', label: 'Financial Analytics' },
    ],
  },
  {
    group: 'Guests & Park',
    items: [
      { page: 'pengunjung', label: 'Attendance & Visitors' },
      { page: 'musim', label: 'Seasonality & Marketing' },
      { page: 'wahana', label: 'Attraction Performance' },
      { page: 'antrean', label: 'Queue & Capacity' },
    ],
  },
  {
    group: 'Operations',
    items: [
      { page: 'operasional', label: 'Operational Performance' },
      { page: 'cuaca', label: 'Weather & External' },
      { page: 'simulator', label: 'Scenario Simulator' },
      { page: 'portal', label: 'Visitor Portal' },
    ],
  },
  { group: 'Governance', items: [{ page: 'metodologi', label: 'Data Provenance & Monitoring' }] },
];

export const PAGE_TITLE: Record<Page, { title: string; crumb: string; sub: string }> = {
  ringkasan: { crumb: 'Overview', title: 'Executive Overview', sub: 'Observasi tahunan JTP1, kondisi eksternal live, dan analisis simulasi 2023 dalam satu layar' },
  brief: { crumb: 'Overview', title: 'Executive Brief', sub: 'Ringkasan satu halaman dari filter aktif. Cetak ke PDF (A4 lanskap) atau unduh PNG; kelas data dan sumber ikut tercetak.' },
  revenue: { crumb: 'Commercial', title: 'Revenue Intelligence', sub: 'Harga 2026 (observasi) · revenue tersimulasi basis harga 2026, bukan laporan historis' },
  keuangan: { crumb: 'Commercial', title: 'Financial Analytics', sub: 'Komposisi, sensitivitas, dan varians skenario revenue tersimulasi · basis harga 2026' },
  pengunjung: { crumb: 'Guests & Park', title: 'Attendance & Visitor Analytics', sub: 'Observasi 2018–2023 · distribusi harian 2023 tersimulasi · proyeksi skenario' },
  musim: { crumb: 'Guests & Park', title: 'Seasonality & Marketing', sub: 'Kalender 2023, hujan termodelkan, pola musiman tersimulasi' },
  wahana: { crumb: 'Guests & Park', title: 'Attraction Performance', sub: 'Daftar wahana JTP1 · pola antrean dan utilisasi dari proksi eksternal' },
  antrean: { crumb: 'Guests & Park', title: 'Queue & Capacity Intelligence', sub: 'Pola antrean per jam dari proksi eksternal dan kondisi simulator · bukan antrean aktual JTP1' },
  operasional: { crumb: 'Operations', title: 'Operational Performance', sub: 'Rating publik (observasi) terpisah dari simulasi beban dan feedback portal' },
  cuaca: { crumb: 'Operations', title: 'Weather & External Conditions', sub: 'Prakiraan BMKG dan Open-Meteo live, kalender libur resmi, dan konteks hujan 2023' },
  simulator: { crumb: 'Operations', title: 'Scenario Simulator', sub: 'Simulasi satu hari 2023 per 15 menit · bukan data live JTP1' },
  portal: { crumb: 'Operations', title: 'Simulator Portal Pengunjung', sub: 'Simulasi portal setelah scan QR tiket' },
  metodologi: { crumb: 'Governance', title: 'Data Provenance & Monitoring', sub: 'Status sumber live, kelas data, rumus, parameter, riwayat, dan batasan' },
};

function LiveSummary({ compact }: { compact?: boolean }) {
  const { query } = useAnalytics();
  const reg = useLiveRegistry();
  const live = reg.filter((r) => r.status === 'Live').length;
  const worst: FreshStatus = reg.some((r) => r.status === 'Loading')
    ? 'Loading'
    : live === reg.length
      ? 'Live'
      : reg.some((r) => r.status === 'Live' || r.status === 'Delayed')
        ? 'Partial'
        : reg.some((r) => r.status === 'Stale')
          ? 'Stale'
          : 'Unavailable';
  return (
    <a className={compact ? 'fresh' : 'fresh'} href={href('metodologi', query, 'monitoring')} data-testid="live-summary" data-status={worst} title="Buka monitoring sumber data">
      <FreshMeter status={worst} />
      <span>
        Sumber live <b className="num">{live}/{reg.length}</b>
      </span>
    </a>
  );
}

export function Rail({ page }: { page: Page }) {
  const { query } = useAnalytics();
  return (
    <nav className="rail" aria-label="Navigasi utama">
      <a className="rail-brand" href={href('ringkasan', query)} aria-label="Jatim Park 1 Control Tower, ke Executive Overview">
        <img className="brand-logo" src="/brand/jtp-logo-on-dark.webp" alt="Jatim Park" width="720" height="251" />
        <img className="brand-mark" src="/brand/jtp-mark.webp" alt="" width="240" height="105" />
        <span>
          <b>Control Tower · JTP1</b>
          <small>Tourism analytics</small>
        </span>
      </a>
      {NAV.map((g) => (
        <div className="rail-group" key={g.group}>
          <span className="rail-label">{g.group}</span>
          {g.items.map((it) => (
            <a key={it.page} href={href(it.page, query)} className={page === it.page ? 'rail-item on' : 'rail-item'} aria-current={page === it.page ? 'page' : undefined} data-testid={`nav-${it.page}`} title={it.label}>
              <Icon name={it.page} />
              <span>{it.label}</span>
            </a>
          ))}
        </div>
      ))}
      <div className="rail-foot">
        <p>Studi kasus portofolio independen · tidak berafiliasi dengan JTP Group</p>
        <p>Logo & peta © Jatim Park Group · foto Wikimedia Commons CC BY 4.0</p>
      </div>
    </nav>
  );
}

/** Neutral geometric mark (not the official Jatim Park logo). */
export function BrandMark() {
  return (
    <span className="mark" aria-hidden>
      <svg width="16" height="16" viewBox="0 0 16 16">
        <rect x="0" y="0" width="7" height="7" rx="2" fill="#1c0a00" />
        <rect x="9" y="0" width="7" height="7" rx="2" fill="#1c0a00" opacity="0.45" />
        <rect x="0" y="9" width="7" height="7" rx="2" fill="#1c0a00" opacity="0.45" />
        <rect x="9" y="9" width="7" height="7" rx="2" fill="#1c0a00" opacity="0.45" />
      </svg>
    </span>
  );
}

function Multi<T extends string>({ label, options, value, onChange, testId }: { label: string; options: { v: T; l: string }[]; value: T[]; onChange: (v: T[]) => void; testId: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);
  return (
    <details className="multi" ref={ref} data-testid={testId}>
      <summary className={value.length ? 'fctl on' : 'fctl'}>
        <small>{label}</small>
        <span>{value.length === 0 ? 'Semua' : value.length === 1 ? options.find((o) => o.v === value[0])?.l : `${value.length} dipilih`}</span>
      </summary>
      <div className="multi-pop">
        {options.map((o) => (
          <label key={o.v}>
            <input type="checkbox" checked={value.includes(o.v)} onChange={(e) => onChange(e.target.checked ? [...value, o.v] : value.filter((x) => x !== o.v))} data-testid={`${testId}-${o.v}`} />
            {o.l}
          </label>
        ))}
        {value.length > 0 && (
          <button type="button" className="link" onClick={() => onChange([])}>
            Kosongkan
          </button>
        )}
      </div>
    </details>
  );
}

export function FilterBar() {
  const { filters: f, setFilters, resetFilters, dailyOk, days } = useAnalytics();
  const years = [2018, 2019, 2020, 2021, 2022, 2023];
  const n = activeDims(f).length + (f.showSim ? 0 : 1);
  const rides = RIDES.filter((r) => (f.zone === 'all' || r.zone === f.zone) && (f.kind === 'all' || r.kind === f.kind));
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768);
  return (
    <div className={`filterbar${open ? '' : ' collapsed'}`} data-testid="filterbar" role="search" aria-label="Filter global">
      <button type="button" className="fb-title" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="fb-controls" data-testid="f-toggle">
        <Icon name="filter" size={15} /> Filter{n > 0 && <b className="num">{n}</b>}
      </button>
      <div className="fb-controls" id="fb-controls">
      <label className="fctl">
        <small>Tahun obs.</small>
        <span className="pair">
          <select value={f.yearFrom} onChange={(e) => setFilters({ yearFrom: Number(e.target.value) })} aria-label="Tahun dari" data-testid="f-year-from">
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          –
          <select value={f.yearTo} onChange={(e) => setFilters({ yearTo: Number(e.target.value) })} aria-label="Tahun sampai" data-testid="f-year-to">
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </span>
      </label>
      <label className={`fctl ${dailyOk ? '' : 'disabled'}`} title={dailyOk ? 'Data harian tersimulasi hanya tersedia untuk 2023' : 'Rentang tahun tidak mencakup 2023: data harian tidak tersedia'}>
        <small>Harian 2023 · sim.</small>
        <span className="pair">
          <input type="date" min="2023-01-01" max="2023-12-31" value={f.dateFrom} disabled={!dailyOk} onChange={(e) => e.target.value && setFilters({ dateFrom: e.target.value })} aria-label="Tanggal dari" data-testid="f-date-from" />
          –
          <input type="date" min="2023-01-01" max="2023-12-31" value={f.dateTo} disabled={!dailyOk} onChange={(e) => e.target.value && setFilters({ dateTo: e.target.value })} aria-label="Tanggal sampai" data-testid="f-date-to" />
        </span>
      </label>
      <Multi<DayTag> label="Hari" testId="f-tags" value={f.tags} onChange={(tags) => setFilters({ tags })} options={DAY_TAGS.map((t) => ({ v: t, l: DAY_TAG_LABEL[t] }))} />
      <label className="fctl">
        <small>Dasar</small>
        <select value={f.tagBasis} onChange={(e) => setFilters({ tagBasis: e.target.value as 'kalender' | 'model' })} aria-label="Dasar kategori hari" data-testid="f-basis">
          <option value="kalender">Kalender asli</option>
          <option value="model">Kategori model</option>
        </select>
      </label>
      <Multi<TicketId> label="Tiket" testId="f-tickets" value={f.tickets} onChange={(tickets) => setFilters({ tickets })} options={TICKETS.map((t) => ({ v: t.id, l: t.short }))} />
      <label className="fctl">
        <small>Zona</small>
        <select value={f.zone} onChange={(e) => setFilters({ zone: e.target.value as ZoneId | 'all', ride: 'all' })} aria-label="Zona" data-testid="f-zone">
          <option value="all">Semua</option>
          {Object.values(ZONES).map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </label>
      <label className="fctl">
        <small>Wahana</small>
        <select value={f.ride} onChange={(e) => setFilters({ ride: e.target.value })} aria-label="Wahana" data-testid="f-ride">
          <option value="all">Semua</option>
          {rides.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label className="fctl">
        <small>Tipe</small>
        <select value={f.kind} onChange={(e) => setFilters({ kind: e.target.value as 'all' | 'indoor' | 'outdoor', ride: 'all' })} aria-label="Indoor atau outdoor" data-testid="f-kind">
          <option value="all">Semua</option>
          <option value="indoor">Indoor</option>
          <option value="outdoor">Outdoor</option>
        </select>
      </label>
      <label className="fctl toggle">
        <small>Simulasi</small>
        <span>
          <input type="checkbox" checked={f.showSim} onChange={(e) => setFilters({ showSim: e.target.checked })} data-testid="f-showsim" /> {f.showSim ? 'Aktif' : 'Mati'}
        </span>
      </label>
      </div>
      <div className="fb-end">
        {f.month !== null && (
          <button type="button" className="xchip" onClick={() => setFilters({ month: null })} data-testid="xfilter-month">
            Bulan: {MONTHS[f.month - 1]} <Icon name="close" size={12} />
          </button>
        )}
        <span className="fb-scope num" data-testid="f-scope">
          {dailyOk ? `${days.length} hari 2023` : 'Hanya data tahunan'}
        </span>
        <button type="button" className="btn-icon" onClick={resetFilters} disabled={n === 0} data-testid="f-reset">
          <Icon name="reset" size={14} /> Reset filter{n ? ` (${n})` : ''}
        </button>
      </div>
    </div>
  );
}

export function Drawer() {
  const { info, close } = useDrawer();
  const { scenario, dispatch } = useStore();
  const { query, preset } = useAnalytics();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!info) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [info, close]);
  if (!info) return null;
  const c = CLASS_INFO[info.cls];
  const inds = (info.indicators ?? []).map((id) => INDICATOR_BY_ID[id]).filter(Boolean);
  const params = PARAM_META.filter((m) => m.affects.some((a) => info.indicators?.includes(a)));
  return (
    <div className="drawer-wrap" onClick={close}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`Sumber dan metodologi: ${info.title}`} ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()} data-testid="drawer">
        <header>
          <div>
            <span className="prov static">
              <i style={{ background: CLASS_COLOR[info.cls] }} />
              {provenanceLabel(info)}
            </span>
            <h2>{info.title}</h2>
          </div>
          <button type="button" className="btn-icon" onClick={close} aria-label="Tutup" data-testid="drawer-close">
            <Icon name="close" />
          </button>
        </header>
        <section>
          <h4>Kelas data: {c.label}</h4>
          <p>{c.definition}</p>
          <p className="muted">Tidak boleh dibaca sebagai: {c.not}</p>
          {info.reconstructed && <p className="warn">Nilai 2018 terekonstruksi dari tulisan "403,96" di jurnal; belum diverifikasi langsung dari BPS.</p>}
          {info.note && <p>{info.note}</p>}
        </section>
        {inds.length > 0 && (
          <section>
            <h4>Indikator & rumus</h4>
            {inds.map((i) => (
              <div key={i.id} className="drawer-ind">
                <b>
                  {i.id} · {i.name}
                </b>
                <span className={`status status-${i.status}`}>{i.status === 'ada' ? 'Ada (MVP)' : i.status === 'baru' ? 'Baru' : 'Pending data'}</span>
                <p>
                  <small>Rumus</small> {i.formula}
                </p>
                <p>
                  <small>Validasi</small> {i.validation}
                </p>
                {i.need && (
                  <p>
                    <small>Data dibutuhkan</small> {i.need}
                  </p>
                )}
              </div>
            ))}
          </section>
        )}
        {(info.sources ?? []).length > 0 && (
          <section>
            <h4>Sumber</h4>
            {(info.sources ?? []).map((id) => {
              const s = SOURCE_BY_ID[id];
              if (!s) return null;
              return (
                <div key={id} className="drawer-src">
                  <b>
                    {id} · {s.title}
                  </b>
                  <p className="muted">
                    {s.publisher} · terbit {s.published} · diakses {ACCESS_DATE} · {s.cls}
                    {s.grade ? ` · grade ${s.grade}` : ''}
                  </p>
                  <p>
                    <AccessMark access={s.access} /> {s.accessNote}
                  </p>
                  {s.note && <p className="muted">{s.note}</p>}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.url}
                  </a>
                </div>
              );
            })}
          </section>
        )}
        {params.length > 0 && (
          <section>
            <h4>Parameter yang memengaruhi visual ini</h4>
            <div className="tscroll">
              <table className="dt compact">
                <tbody>
                  {params.map((m) => (
                    <tr key={m.key}>
                      <td>
                        {m.label}
                        <small className="block muted">{m.cls}</small>
                      </td>
                      <td className="num">{fmtParam(m, scenario.params[m.key])}</td>
                      <td>
                        <button type="button" className="link" onClick={() => dispatch({ type: 'param_reset', key: m.key })}>
                          Reset
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">Preset kalender aktif: {preset ? PRESET_LABEL[preset] : 'kustom'}</p>
          </section>
        )}
        <a className="btn-dark-link" href={href('metodologi', query)} onClick={close}>
          Buka Methodology Center
        </a>
      </aside>
    </div>
  );
}

export function PageHead({ page, right }: { page: Page; right?: ReactNode }) {
  const t = PAGE_TITLE[page];
  return (
    <header className="pagehead">
      <div>
        <p className="crumb">
          {t.crumb} <span aria-hidden>/</span> {t.title}
        </p>
        <h1>
          {t.title} <Tip text={t.sub} align="start" />
        </h1>
      </div>
      <div className="pagehead-right">
        {right}
        <LiveSummary />
      </div>
    </header>
  );
}

export { CATEGORY_LABEL };
