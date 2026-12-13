import { useMemo } from 'react';
import { CATEGORY_LABEL } from '../../analytics/calendar';
import { CLASS_INFO, CLASS_ORDER, type DataClass } from '../../analytics/classes';
import { simulateYear } from '../../analytics/distribution';
import { calendarCounts } from '../../analytics/filters';
import { INDICATORS } from '../../analytics/indicators';
import { LIMITATIONS } from '../../analytics/limitations';
import {
  CALENDAR_PRESETS,
  DEFAULT_PARAMS,
  PARAM_META,
  PARAM_META_BY_KEY,
  PRESET_LABEL,
  QUEUE_PRESET_LABEL,
  QUEUE_PRESETS,
  type ParamGroup,
  type PresetId,
  type QueuePresetId,
} from '../../analytics/params';
import { REVENUE_DISCLAIMER, REVENUE_LABEL } from '../../analytics/revenue';
import { ACCESS_DATE, ESRI_ATTRIBUTION, SOURCE_BY_ID, SOURCES } from '../../analytics/sources';
import { useStore } from '../../state/store';
import { CLASS_COLOR } from '../dash/palette';
import { dateLabel, fmtParam, n0 } from '../dash/format';
import { Icon } from '../dash/icons';
import { DataTable, Panel } from '../dash/kit';
import { ParamControl } from '../dash/ParamControl';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';
import { SettingsPage } from '../settings/SettingsPage';
import { SourceHealth } from '../live/weatherWidgets';
import { LIVE_SOURCES } from '../../live/registry';
import { STATUS_HELP, STATUS_LABEL, type FreshStatus } from '../../live/freshness';
import { StatusPill, AccessMark } from '../dash/viz';
import { ageLabel } from '../../live/freshness';
import { ActualTab } from './Aktual';

function MonitoringTab() {
  const statuses: FreshStatus[] = ['Live', 'Delayed', 'Stale', 'Partial', 'Simulated', 'Unavailable'];
  return (
    <div className="grid">
      <Panel title="Sumber live di browser" ind={['O5', 'O7']} prov={{ title: 'Monitoring sumber live', cls: 'Prakiraan', sources: ['S13', 'S19', 'S20'] }} uses={[]} span={4} testId="monitoring">
        <SourceHealth />
      </Panel>
      <Panel title="Kebijakan pengambilan data" ind={['O7']} prov={{ title: 'Kebijakan fetch', cls: 'Observasi', note: 'Lihat docs/DATA-FRESHNESS.md dan docs/API-INTEGRATION.md.' }} uses={[]} span={2} testId="fetch-policy">
        <div className="tscroll">
          <table className="dt compact">
            <thead>
              <tr>
                <th>Sumber</th>
                <th className="num">Segar</th>
                <th className="num">Tertunda</th>
                <th className="num">Usang</th>
                <th className="num">Timeout</th>
                <th>Lisensi</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_SOURCES.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.provider}
                    <small className="block muted">{s.cls}</small>
                  </td>
                  <td className="num">≤ {ageLabel(s.ttl.fresh).replace(' lalu', '')}</td>
                  <td className="num">≤ {ageLabel(s.ttl.delayed).replace(' lalu', '')}</td>
                  <td className="num">≤ {ageLabel(s.ttl.stale).replace(' lalu', '')}</td>
                  <td className="num">{s.timeoutMs / 1000} dtk</td>
                  <td>
                    {s.license}
                    <small className="block muted">{s.attribution}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">Retry maks. 2× dengan backoff (0,8–1,2 dtk lalu 2–3 dtk) hanya untuk error jaringan, timeout, HTTP 429, dan 5xx. Cache localStorage per sumber; satu permintaan per sumber walau banyak widget.</p>
      </Panel>
      <Panel title="Arti status" ind={['O7']} prov={{ title: 'Status kesegaran', cls: 'Observasi' }} uses={[]} span={2} testId="status-legend">
        <div className="legend-st">
          {statuses.map((st) => (
            <div key={st}>
              <StatusPill status={st} />
              <small>
                {STATUS_LABEL[st]}: {STATUS_HELP[st]}
              </small>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

const TABS = [
  { id: 'monitoring', label: 'Monitoring sumber' },
  { id: 'aktual', label: 'Data aktual & akurasi' },
  { id: 'parameter', label: 'Parameter & riwayat' },
  { id: 'validasi', label: 'Validasi' },
  { id: 'sumber', label: 'Sumber' },
  { id: 'indikator', label: 'Indikator (54)' },
  { id: 'kelas', label: 'Kelas data' },
  { id: 'batasan', label: 'Batasan' },
  { id: 'asumsi', label: 'Asumsi simulator' },
] as const;

const GROUPS: ParamGroup[] = ['Kalender & cuaca', 'Proksi antrean', 'Revenue', 'Journey', 'Proyeksi', 'Harga dinamis'];

function ParamsTab() {
  const { scenario, dispatch } = useStore();
  const { preset } = useAnalytics();
  const log = [...scenario.paramLog].reverse();
  const qPreset = (Object.keys(QUEUE_PRESETS) as QueuePresetId[]).find((k) => QUEUE_PRESETS[k] === scenario.params.queueScale);
  const changed = PARAM_META.filter((m) => Math.abs(scenario.params[m.key] - DEFAULT_PARAMS[m.key]) > 1e-12).length;
  return (
    <div className="grid">
      <Panel title="Preset & tanggal simulasi" ind={['T4', 'O1']} prov={{ title: 'Preset skenario', cls: 'Asumsi', indicators: ['V3', 'T1', 'T2'] }} uses={[]} span={4} testId="presets">
        <div className="preset-row">
          <div>
            <small className="lbl">Preset kalender (bentuk distribusi)</small>
            <div className="seg2" role="radiogroup" aria-label="Preset kalender" data-testid="preset-cal">
              {(Object.keys(CALENDAR_PRESETS) as PresetId[]).map((id) => (
                <button key={id} type="button" role="radio" aria-checked={preset === id} className={preset === id ? 'on' : ''} onClick={() => dispatch({ type: 'param_preset', preset: id })} data-testid={`preset-${id}`}>
                  {PRESET_LABEL[id]}
                </button>
              ))}
            </div>
            <small className="muted">{preset ? `Aktif: ${PRESET_LABEL[preset]}` : 'Kustom: parameter kalender diubah manual'}</small>
          </div>
          <div>
            <small className="lbl">Skala antrean proksi</small>
            <div className="seg2" role="radiogroup" aria-label="Preset antrean" data-testid="preset-queue">
              {(Object.keys(QUEUE_PRESETS) as QueuePresetId[]).map((id) => (
                <button key={id} type="button" role="radio" aria-checked={qPreset === id} className={qPreset === id ? 'on' : ''} onClick={() => dispatch({ type: 'queue_preset', preset: id })}>
                  {QUEUE_PRESET_LABEL[id]}
                </button>
              ))}
            </div>
          </div>
          <label>
            <small className="lbl">Tanggal Simulator Operasional (2023)</small>
            <input type="date" min="2023-01-01" max="2023-12-31" value={scenario.date} onChange={(e) => e.target.value && dispatch({ type: 'sim_date_set', date: e.target.value })} data-testid="sim-date" />
            <small className="muted num">{n0(scenario.dayVisitors)} pengunjung tersimulasi</small>
          </label>
          <button type="button" className="btn-icon" onClick={() => dispatch({ type: 'param_reset' })} disabled={changed === 0} data-testid="reset-all">
            <Icon name="reset" size={14} /> Reset semua parameter{changed ? ` (${changed})` : ''}
          </button>
        </div>
      </Panel>
      {GROUPS.map((g) => {
        const ms = PARAM_META.filter((m) => m.group === g);
        if (!ms.length) return null;
        return (
          <Panel key={g} title={g} ind={[...new Set(ms.flatMap((m) => m.affects))].slice(0, 6)} prov={{ title: `Parameter ${g}`, cls: ms[0].cls, sources: [...new Set(ms.flatMap((m) => m.sources))], indicators: [...new Set(ms.flatMap((m) => m.affects))] }} uses={[]} span={2}>
            <div className="params">
              {ms.map((m) => (
                <div key={m.key} className="param-row">
                  <ParamControl k={m.key} />
                  <p className="param-meta">
                    <span className="prov static">
                      <i style={{ background: CLASS_COLOR[m.cls] }} />
                      {m.cls}
                    </span>{' '}
                    Default {fmtParam(m, DEFAULT_PARAMS[m.key])} · rentang {fmtParam(m, m.min)}–{fmtParam(m, m.max)} · memengaruhi {m.affects.join(', ')}
                    <br />
                    <span className="muted">{m.basis}</span>
                  </p>
                </div>
              ))}
            </div>
          </Panel>
        );
      })}
      <Panel title="Riwayat perubahan parameter" ind={['O7']} prov={{ title: 'Riwayat parameter', cls: 'Simulasi', note: 'Event log lokal (localStorage) yang tersinkron antar-tab.' }} uses={[]} span={4} testId="param-history">
        <DataTable
          name="riwayat-parameter"
          title="Riwayat perubahan parameter"
          prov={{ title: 'Riwayat parameter', cls: 'Asumsi' }}
          rows={log}
          rowKey={(c) => c.id}
          rowClass={(c) => PARAM_META_BY_KEY[c.key].cls}
          columns={[
            { key: 'ts', label: 'Waktu', value: (c) => new Date(c.ts).toLocaleString('id-ID') },
            { key: 'param', label: 'Parameter', value: (c) => PARAM_META_BY_KEY[c.key].label },
            { key: 'from', label: 'Dari', num: true, value: (c) => fmtParam(PARAM_META_BY_KEY[c.key], c.from) },
            { key: 'to', label: 'Ke', num: true, value: (c) => fmtParam(PARAM_META_BY_KEY[c.key], c.to) },
            { key: 'via', label: 'Cara', value: (c) => (c.via === 'reset' ? 'Reset' : c.via === 'preset' ? `Preset ${c.label ?? ''}`.trim() : 'Manual'), render: (c) => <span className={`tagx via-${c.via}`}>{c.via === 'reset' ? 'Reset' : c.via === 'preset' ? `Preset ${c.label ?? ''}` : 'Manual'}</span> },
          ]}
        />
      </Panel>
    </div>
  );
}

function ValidationTab() {
  const { scenario } = useStore();
  const { year } = useAnalytics();
  const rows = useMemo(
    () =>
      (Object.keys(CALENDAR_PRESETS) as PresetId[]).map((id) => {
        const days = simulateYear({ ...scenario.params, ...CALENDAR_PRESETS[id] });
        const ord = days.filter((d) => d.category === 'biasa');
        const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
        const lo = days.reduce((a, b) => (b.visitors < a.visitors ? b : a));
        const hi = days.reduce((a, b) => (b.visitors > a.visitors ? b : a));
        return {
          id,
          days: days.length,
          total: days.reduce((n, d) => n + d.visitors, 0),
          wd: avg(ord.filter((d) => !d.weekend).map((d) => d.visitors)),
          we: avg(ord.filter((d) => d.weekend).map((d) => d.visitors)),
          lo,
          hi,
          positive: days.every((d) => d.visitors > 0),
        };
      }),
    [scenario.params],
  );
  const counts = calendarCounts(year);
  const nataruWe = year.filter((d) => d.category === 'nataru' && d.weekend);
  const access = { Terverifikasi: 0, Sebagian: 0, 'Belum terverifikasi': 0 };
  SOURCES.forEach((s) => access[s.access]++);
  const ok = (b: boolean) => <span className={`check ${b ? 'ok' : 'bad'}`}>{b ? 'Lolos' : 'Gagal'}</span>;
  return (
    <div className="grid">
      <Panel title="1 · Angka simulasi per preset (parameter non-kalender aktif)" ind={['V3']} prov={{ title: 'Validasi simulasi', cls: 'Simulasi', indicators: ['V3'] }} uses={[]} span={4} testId="val-presets">
        <div className="tscroll">
          <table className="dt">
            <thead>
              <tr>
                <th>Preset</th>
                <th className="num">Hari</th>
                <th className="num">Weekday biasa</th>
                <th className="num">Weekend biasa</th>
                <th>Terendah</th>
                <th>Tertinggi</th>
                <th className="num">Total</th>
                <th>Cek</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-testid={`val-${r.id}`}>
                  <td>{PRESET_LABEL[r.id]}</td>
                  <td className="num">{r.days}</td>
                  <td className="num">{n0(r.wd)}</td>
                  <td className="num">{n0(r.we)}</td>
                  <td className="num">
                    {n0(r.lo.visitors)} · {dateLabel(r.lo.date)}
                  </td>
                  <td className="num">
                    {n0(r.hi.visitors)} · {dateLabel(r.hi.date)}
                  </td>
                  <td className="num" data-testid={`val-total-${r.id}`}>
                    {n0(r.total)}
                  </td>
                  <td>{ok(r.total === 737_650 && r.days === 365 && r.positive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Pembulatan largest-remainder menjamin total tepat 737.650 untuk setiap kombinasi parameter. Weekday/weekend biasa = hari berkategori model "Hari biasa".</p>
      </Panel>
      <Panel title="2 · Kategori kalender asli vs model" ind={['T4']} prov={{ title: 'Kalender 2023', cls: 'Observasi', grade: 'A', sources: ['S10', 'S11'], indicators: ['T4'] }} uses={[]} span={2}>
        <div className="tscroll">
          <table className="dt compact">
            <thead>
              <tr>
                <th>Kategori</th>
                <th className="num">Kalender asli</th>
                <th className="num">Model</th>
              </tr>
            </thead>
            <tbody>
              {counts.map((c) => (
                <tr key={c.category}>
                  <td>{c.label}</td>
                  <td className="num">{c.calendar}</td>
                  <td className="num">{c.model}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">
          Total model {counts.reduce((n, c) => n + c.model, 0)} hari {ok(counts.reduce((n, c) => n + c.model, 0) === 365)}. Prioritas: Lebaran → Nataru → libur nasional → cuti bersama → libur sekolah → Ramadan. Contoh 22 Apr 2023: kalender{' '}
          {year
            .find((d) => d.date === '2023-04-22')!
            .calendar.map((c) => CATEGORY_LABEL[c])
            .join(' + ')}
          ; model {CATEGORY_LABEL[year.find((d) => d.date === '2023-04-22')!.category]}.
        </p>
      </Panel>
      <Panel title="3 · Nataru" ind={['T4', 'V3']} prov={{ title: 'Faktor Nataru', cls: 'Asumsi', sources: ['S05'], indicators: ['T4'] }} uses={[]} span={2}>
        <p className="small">
          Weekend Nataru memakai <code>B × faktor Nataru weekend</code> = {fmtParam(PARAM_META_BY_KEY.weekend, scenario.params.weekend)} × {fmtParam(PARAM_META_BY_KEY.nataruWeekend, scenario.params.nataruWeekend)}. Weekday Nataru memakai faktor Nataru weekday (
          {fmtParam(PARAM_META_BY_KEY.nataruWeekday, scenario.params.nataruWeekday)}).
        </p>
        <p className="small">{nataruWe.length} hari weekend Nataru: {nataruWe.map((d) => `${dateLabel(d.date)} (E=${d.e.toFixed(2)})`).join(', ')}.</p>
        <p className="warn small">Faktor ini asumsi skenario berbasis klaim S05 di level JTP Group (+30% Nataru, +50% weekend Nataru), bukan pengukuran langsung JTP1.</p>
      </Panel>
      <Panel title="4 · Revenue" ind={['R2', 'R3']} prov={{ title: REVENUE_LABEL, cls: 'Simulasi', sources: ['S07'], indicators: ['R2', 'R3'] }} uses={[]} span={2}>
        <p className="small">
          <b>{REVENUE_LABEL}</b>. {REVENUE_DISCLAIMER}
        </p>
        <p className="small">
          Indeks harga {scenario.params.priceIndex.toFixed(2)} (default {DEFAULT_PARAMS.priceIndex.toFixed(2)}). Tipe harga: weekend, libur nasional, cuti bersama, libur sekolah, Lebaran, dan Nataru = harga weekend; hari biasa dan Ramadan weekday = harga
          weekday.
        </p>
      </Panel>
      <Panel title="5 · Provenance cuaca" ind={['O5', 'T5']} prov={[{ title: 'BMKG', cls: 'Prakiraan', sources: ['S13'], indicators: ['O5'] }, { title: 'Open-Meteo ERA5', cls: 'Konteks termodelkan', sources: ['S12'], indicators: ['T5'] }]} uses={[]} span={2}>
        <div className="tscroll">
          <table className="dt compact">
            <tbody>
              <tr>
                <td>S13 BMKG / O5 kartu cuaca</td>
                <td>{SOURCE_BY_ID.S13.cls}</td>
                <td>{ok(SOURCE_BY_ID.S13.cls === 'Prakiraan' && INDICATORS.find((i) => i.id === 'O5')!.cls.startsWith('F'))}</td>
              </tr>
              <tr>
                <td>S12 Open-Meteo ERA5 / T5</td>
                <td>{SOURCE_BY_ID.S12.cls}</td>
                <td>{ok(SOURCE_BY_ID.S12.cls === 'Konteks termodelkan' && INDICATORS.find((i) => i.id === 'T5')!.cls.startsWith('K'))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="6 · Akses sumber & lisensi" ind={['O7']} prov={{ title: 'Status akses sumber', cls: 'Observasi', sources: ['S16'] }} uses={[]} span={4}>
        <p className="small">
          {access.Terverifikasi} sumber terverifikasi, {access.Sebagian} sebagian, {access['Belum terverifikasi']} belum terverifikasi (diakses {ACCESS_DATE}). Citra peta: {ESRI_ATTRIBUTION}; lisensi Esri Master License Agreement. Kesesuaian pemakaian di luar ArcGIS untuk publikasi
          publik belum dikonfirmasi ke Esri; posisi wahana di peta ilustratif.
        </p>
      </Panel>
    </div>
  );
}

export function MetodologiPage() {
  const { route, query } = useAnalytics();
  const tab = TABS.some((t) => t.id === route.sub) ? route.sub : 'parameter';
  const counts = { ada: 0, baru: 0, pending: 0 };
  INDICATORS.forEach((i) => counts[i.status]++);
  return (
    <main className="page">
      <PageHead page="metodologi" />
      <nav className="tabs" aria-label="Bagian Methodology Center">
        {TABS.map((t) => (
          <a key={t.id} href={href('metodologi', query, t.id)} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} data-testid={`mtab-${t.id}`}>
            {t.label}
          </a>
        ))}
      </nav>
      {tab === 'monitoring' && <MonitoringTab />}
      {tab === 'aktual' && <ActualTab />}
      {tab === 'parameter' && <ParamsTab />}
      {tab === 'validasi' && <ValidationTab />}
      {tab === 'sumber' && (
        <div className="grid">
          <Panel title="Registri sumber" ind={['O7']} prov={{ title: 'Registri sumber', cls: 'Observasi' }} uses={[]} span={4} testId="sources">
            <DataTable
              name="registri-sumber"
              title="Registri sumber"
              prov={{ title: 'Registri sumber', cls: 'Observasi' }}
              rows={SOURCES}
              rowKey={(s) => s.id}
              rowClass={(s) => s.cls}
              pageSize={30}
              columns={[
                { key: 'id', label: 'ID', value: (s) => s.id },
                { key: 'title', label: 'Judul', value: (s) => s.title, render: (s) => (<a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>) },
                { key: 'pub', label: 'Penerbit', value: (s) => s.publisher },
                { key: 'date', label: 'Terbit', value: (s) => s.published },
                { key: 'acc', label: 'Diakses', value: () => ACCESS_DATE },
                { key: 'cls', label: 'Kelas', value: (s) => s.cls + (s.grade ? ` · ${s.grade}` : ''), render: (s) => (<span className="prov static"><i style={{ background: CLASS_COLOR[s.cls as DataClass] ?? '#9aa19b' }} />{s.cls}{s.grade ? ` · ${s.grade}` : ''}</span>) },
                { key: 'access', label: 'Status akses', value: (s) => s.access, render: (s) => <AccessMark access={s.access} /> },
                { key: 'note', label: 'Catatan akses', value: (s) => s.accessNote },
                { key: 'url', label: 'URL', value: (s) => s.url, render: () => null, width: '0' },
              ]}
            />
          </Panel>
        </div>
      )}
      {tab === 'indikator' && (
        <div className="grid">
          <Panel title={`Registri indikator · ${counts.ada} Ada, ${counts.baru} Baru, ${counts.pending} Pending`} ind={['O7']} prov={{ title: 'Registri indikator', cls: 'Observasi' }} uses={[]} span={4} testId="indicators">
            <DataTable
              name="registri-indikator"
              title="Registri 54 indikator"
              prov={{ title: 'Registri indikator', cls: 'Observasi' }}
              rows={INDICATORS}
              rowKey={(i) => i.id}
              rowClass={(i) => i.cls}
              pageSize={60}
              columns={[
                { key: 'id', label: 'ID', value: (i) => i.id },
                { key: 'name', label: 'Indikator', value: (i) => i.name },
                { key: 'page', label: 'Halaman', value: (i) => i.page },
                { key: 'status', label: 'Status', value: (i) => i.status, render: (i) => <span className={`status status-${i.status}`}>{i.status === 'ada' ? 'Ada' : i.status === 'baru' ? 'Baru' : 'Pending'}</span> },
                { key: 'cls', label: 'Kelas', value: (i) => i.cls },
                { key: 'formula', label: 'Rumus', value: (i) => i.formula },
                { key: 'validation', label: 'Validasi', value: (i) => i.validation },
                { key: 'need', label: 'Data dibutuhkan', value: (i) => i.need ?? '' },
              ]}
            />
          </Panel>
        </div>
      )}
      {tab === 'kelas' && (
        <div className="grid">
          {CLASS_ORDER.map((c) => (
            <Panel key={c} title={CLASS_INFO[c].label} ind={[]} prov={{ title: CLASS_INFO[c].label, cls: c }} uses={[]} span={2}>
              <p className="small">
                <b>Kode {CLASS_INFO[c].code}.</b> {CLASS_INFO[c].definition}
              </p>
              <p className="small muted">Bukan: {CLASS_INFO[c].not}</p>
            </Panel>
          ))}
        </div>
      )}
      {tab === 'batasan' && (
        <div className="grid">
          <Panel title={`${LIMITATIONS.length} batasan metodologi`} ind={[]} prov={{ title: 'Batasan', cls: 'Asumsi' }} uses={[]} span={4} testId="limitations">
            <ol className="limits">
              {LIMITATIONS.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
      {tab === 'asumsi' && (
        <div className="embed-settings">
          <SettingsPage />
        </div>
      )}
    </main>
  );
}
