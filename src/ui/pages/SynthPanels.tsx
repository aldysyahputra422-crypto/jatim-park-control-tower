import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { MONTHS } from '../../analytics/filters';
import {
  campaigns,
  CHANNEL_MIX,
  CHANNELS,
  channels,
  demographics,
  EAST_JAVA,
  INCREMENTALITY,
  LEAKAGE,
  origins,
  PREF_N,
  preferences,
  RATING_PRIOR,
  REVIEW_RATE,
  revenueReport,
  reviews,
  revisits,
  sentiment,
  SYNTH_NOTE,
  SYNTH_TAG,
} from '../../analytics/synthetic';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, n1, pct1, rpM } from '../dash/format';
import { DataTable, Kpi, Panel, Pending } from '../dash/kit';
import { AXIS, CAT, CAT_SEQ, CLASS_COLOR, GRID, UI } from '../dash/palette';
import type { ProvInfo } from '../dash/state';
import { useAnalytics } from '../dash/state';
import { Ring, ShareBar } from '../dash/viz';

const SIM = CLASS_COLOR.Simulasi;
const SHADES = CAT_SEQ;

export const synthProv = (id: string, title: string, sources: string[] = []): ProvInfo => ({
  title: `${title} · ${SYNTH_TAG.toLowerCase()}`,
  cls: 'Simulasi',
  indicators: [id],
  sources,
  note: SYNTH_NOTE,
});

/** True when synthetic data may replace locked panels: simulation on and 2023 days in the filter. */
export function useSynthOn() {
  const { filters, dailyOk, days } = useAnalytics();
  return filters.showSim && dailyOk && days.length > 0;
}

/** Shows the synthetic panel when simulation is on; otherwise the locked Pending card. */
export function SynthOr({ id, span = 2, children }: { id: string; span?: 1 | 2 | 3 | 4; children: ReactNode }) {
  return useSynthOn() ? <>{children}</> : <Pending id={id} span={span} />;
}

function SynthPanel(props: { id: string; title: string; prov: ProvInfo; span?: 1 | 2 | 3 | 4; note: string; children: ReactNode; extra?: string[] }) {
  return (
    <Panel title={props.title} ind={[props.id, ...(props.extra ?? [])]} prov={props.prov} span={props.span ?? 2} testId={`synth-${props.id}`} note={`${SYNTH_TAG}: ${props.note} Data asli belum tersedia.`}>
      <div data-cls="Simulasi" className="synth-body">
        <span className="synth-tag">{SYNTH_TAG} · bukan data JTP1</span>
        {props.children}
      </div>
    </Panel>
  );
}

const pctAxis = (v: unknown) => `${Math.round(Number(v) * 100)}%`;

export function SynthDemographics({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days } = useAnalytics();
  const rows = demographics(days);
  const total = rows.reduce((s, r) => s + r.female + r.male, 0) || 1;
  const female = rows.reduce((s, r) => s + r.female, 0);
  const data = rows.map((r) => ({ label: r.label, f: r.female / total, m: r.male / total }));
  return (
    <SynthPanel id="V7" title="Demografi pengunjung" prov={synthProv('V7', 'Demografi pengunjung', ['S21', 'S22'])} span={span} note="usia dewasa dikalibrasi ke survei S21, porsi anak naik di musim libur.">
      <ShareBar
        parts={[
          { label: 'Perempuan', value: female, color: CAT.pink, display: pct1(female / total) },
          { label: 'Laki-laki', value: total - female, color: CAT.blue, display: pct1(1 - female / total) },
        ]}
      />
      <ChartBox height={180} label="Sebaran usia dan gender pengunjung sintetis">
        <BarChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} />
          <YAxis {...AXIS} width={40} tickFormatter={pctAxis} ticks={[0, 0.1, 0.2, 0.3]} />
          <Tooltip {...tooltipStyle} formatter={(v, k) => [pct1(Number(v)), k === 'f' ? 'Perempuan' : 'Laki-laki']} />
          <Bar dataKey="f" stackId="g" fill={CAT.pink} isAnimationActive={false} />
          <Bar dataKey="m" stackId="g" fill={CAT.blue} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ChartBox>
    </SynthPanel>
  );
}

export function SynthOrigin({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days } = useAnalytics();
  const rows = origins(days);
  const total = rows.reduce((s, r) => s + r.n, 0) || 1;
  const jatim = rows.filter((r) => EAST_JAVA.has(r.label)).reduce((s, r) => s + r.n, 0);
  return (
    <SynthPanel id="V8" title="Asal daerah pengunjung" prov={synthProv('V8', 'Asal daerah pengunjung')} span={span} note="porsi Jawa Timur 72% hari kerja, 53% musim puncak (proksi Jatim Park 3: 64%).">
      <p className="synth-head">
        <b className="num">{pct1(jatim / total)}</b> dari Jawa Timur
      </p>
      <div className="aspect-bars">
        {rows.map((r) => (
          <div key={r.label} className="aspect-row">
            <span>{r.label}</span>
            <div className="bar2">
              <i style={{ width: `${(r.n / rows[0].n) * 100}%`, background: EAST_JAVA.has(r.label) ? CAT.teal : CAT.yellow }} />
            </div>
            <b className="num">{pct1(r.n / total)}</b>
          </div>
        ))}
      </div>
    </SynthPanel>
  );
}

export function SynthRevisit({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days } = useAnalytics();
  const r = revisits(days);
  const data = r.monthly.map((m) => ({ label: MONTHS[m.month - 1], share: m.repeat / (m.repeat + m.first || 1) }));
  return (
    <SynthPanel id="V9" title="Pengunjung baru vs ulang" prov={synthProv('V9', 'Pengunjung baru vs ulang', ['S22'])} span={span} note="kunjungan ulang 44% hari kerja, 37% akhir pekan, 26% musim puncak (lebih rendah dari 90% di survei S22 yang bias).">
      <div className="synth-stack">
        <Ring
          size={120}
          center={pct1(r.repeat / (r.total || 1))}
          sub="ulang"
          slices={[
            { label: 'Ulang', value: r.repeat, color: CAT.green, display: n0(r.repeat) },
            { label: 'Baru', value: r.first, color: CAT.blue, display: n0(r.first) },
          ]}
        />
        <ChartBox height={190} label="Porsi kunjungan ulang per bulan, sintetis">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="label" {...AXIS} />
            <YAxis {...AXIS} width={36} tickFormatter={pctAxis} domain={[0, 0.6]} />
            <Tooltip {...tooltipStyle} formatter={(v) => [pct1(Number(v)), 'Kunjungan ulang']} />
            <Line dataKey="share" stroke={CAT.green} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ChartBox>
      </div>
    </SynthPanel>
  );
}

export function SynthPreference({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { stats } = useAnalytics();
  const rows = preferences(stats.map((s) => ({ id: s.ride.id, name: s.ride.name, riderShare: s.riderShare })));
  return (
    <SynthPanel id="A8" title="Wahana favorit pengunjung" prov={synthProv('A8', 'Wahana favorit pengunjung')} span={span} note={`survei sintetis n=${PREF_N}; peluang dipilih mengikuti porsi penumpang plus variasi selera.`}>
      <div className="aspect-bars">
        {rows.map((r, i) => (
          <div key={r.id} className="aspect-row">
            <span>{r.name}</span>
            <div className="bar2">
              <i style={{ width: `${(r.n / (rows[0]?.n || 1)) * 100}%`, background: i < 3 ? CAT.orange : CAT.gray }} />
            </div>
            <b className="num">{pct1(r.n / PREF_N)}</b>
          </div>
        ))}
      </div>
    </SynthPanel>
  );
}

export function useRevenueReport() {
  const { rev } = useAnalytics();
  return revenueReport(rev);
}

export function SynthRevenueKpi({ testId }: { testId?: string }) {
  const r = useRevenueReport();
  return (
    <Kpi
      ind="R10"
      label="Laporan revenue (sintetis)"
      help={`Data sintetis: revenue tersimulasi dikurangi diskon, komplimen, dan promo ±${pct1(LEAKAGE)}. Laporan keuangan asli JTP1 tidak dipublikasikan.`}
      value={rpM(r.report)}
      sub={`${pct1(r.realisation)} dari simulasi`}
      cls="Simulasi"
      prov={synthProv('R10', 'Laporan revenue')}
      testId={testId}
    />
  );
}

export function SynthRevenueReport({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const r = useRevenueReport();
  const data = r.monthly.map((m) => ({ label: MONTHS[m.month - 1], report: m.report, sim: m.sim }));
  return (
    <SynthPanel id="R10" title="Laporan revenue vs simulasi" prov={synthProv('R10', 'Laporan revenue')} span={span} note={`revenue tersimulasi dikurangi kebocoran ${pct1(LEAKAGE)} (diskon, komplimen, promo) ± variasi bulanan.`}>
      <p className="synth-head">
        <b className="num">{rpM(r.report)}</b> · realisasi {pct1(r.realisation)} dari simulasi
      </p>
      <ChartBox height={200} label="Batang laporan revenue sintetis dan garis revenue tersimulasi per bulan">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} />
          <YAxis {...AXIS} width={60} tickFormatter={(v) => rpM(Number(v)).replace('Rp ', '')} />
          <Tooltip {...tooltipStyle} formatter={(v, k) => [rpM(Number(v)), k === 'report' ? 'Laporan (sintetis)' : 'Simulasi']} />
          <Bar dataKey="report" fill={CAT.teal} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Line dataKey="sim" stroke={SIM} strokeDasharray="5 4" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ChartBox>
      <Legend2 items={[{ color: CAT.teal, label: 'Laporan revenue · sintetis' }, { color: SIM, label: 'Revenue tersimulasi', dashed: true }]} />
    </SynthPanel>
  );
}

export function SynthRating({ span = 1 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days } = useAnalytics();
  const r = reviews(days);
  const data = r.monthly.map((m) => ({ label: MONTHS[m.month - 1], rating: m.rating }));
  return (
    <SynthPanel
      id="C3"
      title="Rating disesuaikan"
      prov={synthProv('C3', 'Rating disesuaikan', ['S09'])}
      span={span}
      note={`${n0(r.n)} ulasan bertanggal (${pct1(REVIEW_RATE)} pengunjung), bintang dikalibrasi ke TripAdvisor S09. Disesuaikan = rata-rata ditarik ke ${n1(RATING_PRIOR.mean)} dengan bobot ${RATING_PRIOR.weight} ulasan.`}
    >
      <p className="synth-head">
        <b className="num">{n1(r.adjusted)}</b> / 5 · {n0(r.n)} ulasan
      </p>
      <ChartBox height={120} label="Rating rata-rata per bulan, sintetis">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} />
          <YAxis {...AXIS} width={30} domain={[3, 5]} />
          <Tooltip {...tooltipStyle} formatter={(v) => [n1(Number(v)), 'Rating']} />
          <Line dataKey="rating" stroke={CAT.yellow} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ChartBox>
    </SynthPanel>
  );
}

export function SynthSentiment({ span = 1 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days } = useAnalytics();
  const s = sentiment(days);
  const t = s.total || 1;
  return (
    <SynthPanel id="C4" title="Sentimen ulasan" prov={synthProv('C4', 'Sentimen ulasan', ['S09', 'S24'])} span={span} note="bintang 4–5 positif, 3 netral, 1–2 negatif. Keluhan antrean lebih banyak di musim puncak.">
      <Ring
        size={112}
        center={pct1(s.negative / t)}
        sub="negatif"
        slices={[
          { label: 'Positif', value: s.positive, color: CAT.green, display: pct1(s.positive / t) },
          { label: 'Netral', value: s.neutral, color: CAT.gray, display: pct1(s.neutral / t) },
          { label: 'Negatif', value: s.negative, color: UI.red, display: pct1(s.negative / t) },
        ]}
      />
      <div className="aspect-bars synth-aspects">
        {s.aspects.map((a) => (
          <div key={a.label} className="aspect-row">
            <span>{a.label}</span>
            <div className="bar2">
              <i style={{ width: `${a.share * 100}%`, background: UI.red, opacity: 0.7 }} />
            </div>
            <b className="num">{pct1(a.share)}</b>
          </div>
        ))}
      </div>
    </SynthPanel>
  );
}

export function SynthChannels({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days, rev } = useAnalytics();
  const rows = channels(days, rev);
  const total = rows.reduce((s, r) => s + r.visitors, 0) || 1;
  return (
    <SynthPanel id="M3" title="Channel pembelian tiket" prov={synthProv('M3', 'Channel pembelian tiket')} span={span} note="OTA dan app naik di musim puncak, rombongan sekolah dominan di hari kerja.">
      <Ring
        size={128}
        center={pct1(rows[0].visitors / total)}
        sub="loket"
        slices={rows.map((r, i) => ({ label: r.label, value: r.visitors, color: SHADES[i], display: `${pct1(r.visitors / total)} · ${rpM(r.revenue)}` }))}
      />
      <div className="survey-gender">
        {(['weekday', 'weekend', 'peak'] as const).map((k) => (
          <div key={k}>
            <small className="muted">{k === 'weekday' ? 'Hari kerja' : k === 'weekend' ? 'Akhir pekan & libur' : 'Musim puncak'}</small>
            <div className="sharebar" role="img" aria-label={CHANNEL_MIX[k].map((w, i) => `${CHANNELS[i]} ${pct1(w)}`).join(', ')}>
              {CHANNEL_MIX[k].map((w, i) => (
                <i key={i} title={`${CHANNELS[i]} ${pct1(w)}`} style={{ flexGrow: w, ['--c' as string]: SHADES[i] }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </SynthPanel>
  );
}

export function SynthCampaigns({ span = 2 }: { span?: 1 | 2 | 3 | 4 }) {
  const { days, rev } = useAnalytics();
  const rows = campaigns(days, rev);
  const prov = synthProv('M4', 'Performa kampanye');
  return (
    <SynthPanel id="M4" title="Performa kampanye" prov={prov} span={span} note={`kode promo sintetis; ROI memakai asumsi ${pct1(INCREMENTALITY)} penukaran benar-benar tambahan.`}>
      {rows.length === 0 ? (
        <p className="muted small">Tidak ada kampanye di rentang filter.</p>
      ) : (
        <DataTable
          name="kampanye-sintetis"
          title="Performa kampanye (data sintetis)"
          prov={prov}
          rows={rows}
          rowKey={(c) => c.id}
          searchable={false}
          testId="table-campaigns"
          columns={[
            { key: 'name', label: 'Kampanye', value: (c) => c.name },
            { key: 'period', label: 'Periode', value: (c) => `${dateLabel(c.from).replace(' 2023', '')} – ${dateLabel(c.to).replace(' 2023', '')}` },
            { key: 'red', label: 'Penukaran kode', num: true, value: (c) => Math.round(c.redemptions), render: (c) => n0(c.redemptions) },
            { key: 'rev', label: 'Revenue lewat kode', num: true, value: (c) => Math.round(c.revenue), render: (c) => rpM(c.revenue) },
            { key: 'cost', label: 'Biaya (asumsi)', num: true, value: (c) => c.cost, render: (c) => rpM(c.cost) },
            { key: 'roi', label: 'ROI tambahan', num: true, value: (c) => (c.roi === null ? '' : Math.round(c.roi * 100) / 100), render: (c) => (c.roi === null ? '–' : `${n1(c.roi)}×`) },
          ]}
        />
      )}
    </SynthPanel>
  );
}
