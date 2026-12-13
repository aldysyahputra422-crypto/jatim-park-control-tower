import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { filterDays } from '../../analytics/filters';
import { CALENDAR_PRESETS, PARAM_META_BY_KEY, PRESET_LABEL, type AnalyticsParams, type PresetId } from '../../analytics/params';
import { CATEGORY_LABEL, type Category } from '../../analytics/calendar';
import { dayRevenue, summarize, REVENUE_DISCLAIMER } from '../../analytics/revenue';
import type { Assumptions } from '../../data/assumptions';
import { yearFor } from '../../engine/events';
import { useStore } from '../../state/store';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { n0, pct1, pctSigned, rpM } from '../dash/format';
import { Block, DAILY_DIMS, Empty, Kpi, Panel } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID, PRESET_COLOR, UI } from '../dash/palette';
import { PROV } from '../dash/prov';
import { PageHead } from '../dash/Shell';
import { SynthOr, SynthRevenueKpi, SynthRevenueReport, useSynthOn } from './SynthPanels';
import { useAnalytics } from '../dash/state';
import { Ring, Tornado, type TornadoRow } from '../dash/viz';

const REV_USES = [...DAILY_DIMS, 'ticket'] as const;

export const PROV_SENS = {
  title: 'Penggerak revenue tersimulasi',
  cls: 'Simulasi' as const,
  sources: ['S01', 'S07'],
  indicators: ['R2', 'R3', 'R5'],
  note: 'Satu parameter diubah ke batas rentangnya, parameter lain tetap. Rentang parameter kalender = batas di Methodology Center; belanja F&B/merch dan porsi tiket = ±20% (asumsi analis).',
};

export function KeuanganPage() {
  const { filters: f, rev, revSum, dailyOk, presetYears, days } = useAnalytics();
  const synthOn = useSynthOn();
  const { scenario } = useStore();
  const { params, settings } = scenario;

  const sens = useMemo(() => {
    if (!dailyOk) return [] as TornadoRow[];
    const total = (p: AnalyticsParams, a: Assumptions, recompute: boolean) => {
      const ds = recompute ? filterDays(yearFor(p), f) : days;
      return ds.reduce((n, d) => n + dayRevenue(d, a, p, f.tickets).total, 0);
    };
    const rows: TornadoRow[] = [];
    const pk = (key: keyof AnalyticsParams, hint: string, recompute: boolean) => {
      const m = PARAM_META_BY_KEY[key];
      rows.push({ label: m.label, hint, lo: total({ ...params, [key]: m.min }, settings, recompute), hi: total({ ...params, [key]: m.max }, settings, recompute), loLabel: String(m.min), hiLabel: String(m.max) });
    };
    pk('priceIndex', 'Asumsi · rentang Methodology Center', false);
    pk('weekend', 'Asumsi kalender · geser porsi weekend', true);
    pk('nataruWeekend', 'Asumsi kalender', true);
    pk('school', 'Asumsi kalender', true);
    const sk = (key: keyof Assumptions, label: string, cap = Infinity) =>
      rows.push({ label, hint: 'Asumsi · ±20%', lo: total(params, { ...settings, [key]: settings[key] * 0.8 }, false), hi: total(params, { ...settings, [key]: Math.min(cap, settings[key] * 1.2) }, false), loLabel: '−20%', hiLabel: '+20%' });
    sk('fnbPerCapita', 'Belanja F&B / orang');
    sk('merchPerCapita', 'Belanja merch / orang');
    sk('mixTerusan3', 'Porsi tiket Terusan 3', Math.max(settings.mixTerusan3, 1 - settings.mixJp1ma));
    return rows.filter((r) => Number.isFinite(r.lo) && Number.isFinite(r.hi));
  }, [dailyOk, f, days, params, settings]);

  const ma = useMemo(() => {
    const out = rev.map((r, i) => {
      const win = rev.slice(Math.max(0, i - 6), i + 1);
      return { date: r.date.slice(5), total: Math.round(r.total), ma7: win.length === 7 ? Math.round(win.reduce((n, x) => n + x.total, 0) / 7) : null };
    });
    return out;
  }, [rev]);

  const variance = (Object.keys(CALENDAR_PRESETS) as PresetId[]).map((id) => {
    const p = { ...params, ...CALENDAR_PRESETS[id] };
    const s = summarize(filterDays(presetYears[id], f).map((d) => dayRevenue(d, settings, p, f.tickets)));
    return { id, label: PRESET_LABEL[id], total: s.total };
  });
  const perCat = (['biasa', 'nasional', 'cuti', 'sekolah', 'lebaran', 'nataru', 'ramadan'] as Category[])
    .map((c) => {
      const idx = days.map((d, i) => (d.category === c ? i : -1)).filter((i) => i >= 0);
      const s = summarize(idx.map((i) => rev[i]));
      return { c, label: CATEGORY_LABEL[c], perCapita: s.perCapita, n: idx.length };
    })
    .filter((x) => x.n > 0);

  const nonTicket = revSum.fnb + revSum.merch;
  return (
    <main className="page">
      <PageHead page="keuangan" />
      <Block kind="sim" title="Analitik keuangan tersimulasi · basis harga 2026" hint={REVENUE_DISCLAIMER}>
        {!dailyOk ? (
          <div className="span-4">
            <Empty>Rentang tahun tidak mencakup 2023, jadi revenue tersimulasi tidak tersedia.</Empty>
          </div>
        ) : (
          <>
            <div className="kpis span-4">
              <Kpi ind="R3" icon="wallet" label="Total revenue tersimulasi" value={rpM(revSum.total)} sub="basis harga 2026" cls="Simulasi" prov={PROV.revenue} testId="kpi-fin-total" accent />
              <Kpi ind="R3" icon="chart" label="Rata-rata per hari" value={rpM(rev.length ? revSum.total / rev.length : 0)} sub={`${rev.length} hari terfilter`} cls="Simulasi" prov={PROV.revenue} />
              <Kpi ind="R4" icon="ticket" label="Porsi tiket" value={pct1(revSum.total ? revSum.ticketTotal / revSum.total : 0)} sub={rpM(revSum.ticketTotal)} cls="Simulasi" prov={PROV.revenue} />
              <Kpi ind="R3" icon="wallet" label="Porsi non-tiket" value={pct1(revSum.total ? nonTicket / revSum.total : 0)} sub="F&B + merch · asumsi belanja" cls="Simulasi" prov={PROV.revenue} />
              <SynthRevenueKpi testId="kpi-fin-actual" />
            </div>
            <Panel title="Komposisi revenue" ind={['R3', 'R4']} prov={PROV.revenue} uses={[...REV_USES]} span={2} testId="fin-ring">
              <Ring
                center={rpM(revSum.total).replace('Rp ', '')}
                sub="total tersimulasi"
                size={156}
                slices={[
                  { label: 'Tiket', value: revSum.ticketTotal, color: UI.orange, display: rpM(revSum.ticketTotal) },
                  { label: 'F&B (asumsi belanja)', value: revSum.fnb, color: UI.blue, display: rpM(revSum.fnb) },
                  { label: 'Merchandise (asumsi)', value: revSum.merch, color: UI.purple, display: rpM(revSum.merch) },
                ]}
              />
            </Panel>
            <Panel title="Apa yang paling menggerakkan revenue?" ind={['R2', 'R3']} prov={PROV_SENS} uses={[...REV_USES]} span={2} testId="fin-tornado" note="Batang terpanjang = asumsi yang paling mengubah revenue. Merah = skenario rendah, hijau = skenario tinggi. Angka kanan = ± dampak. (Analisis sensitivitas / tornado.)">
              <Tornado rows={sens} base={revSum.total} fmt={rpM} />
            </Panel>
            <Panel title="Revenue harian & tren 7 hari" ind={['R3']} prov={PROV.revenue} uses={[...REV_USES]} span={4} testId="fin-ma" note="Rata-rata bergerak dihitung atas hari yang lolos filter, berurutan menurut tanggal.">
              <ChartBox height={240} label="Revenue harian tersimulasi dan rata-rata bergerak 7 hari">
                <LineChart data={ma} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="date" {...AXIS} minTickGap={28} />
                  <YAxis {...AXIS} width={64} tickFormatter={(v) => rpM(Number(v)).replace('Rp ', '')} />
                  <Tooltip {...tooltipStyle} formatter={(v, k) => [rpM(Number(v)), k === 'ma7' ? 'Rata-rata 7 hari' : 'Revenue harian']} />
                  <Line dataKey="total" stroke={CLASS_COLOR.Simulasi} strokeOpacity={0.45} strokeWidth={1.2} dot={false} isAnimationActive={false} />
                  <Line dataKey="ma7" stroke={UI.orange} strokeWidth={2.2} dot={false} connectNulls isAnimationActive={false} />
                </LineChart>
              </ChartBox>
              <Legend2 items={[{ color: CLASS_COLOR.Simulasi, label: 'Revenue harian tersimulasi' }, { color: UI.orange, label: 'Rata-rata bergerak 7 hari' }]} />
            </Panel>
            <Panel title="Selisih revenue antar skenario kalender" ind={['R3', 'T2']} prov={PROV.revenue} uses={[...REV_USES]} span={2} testId="fin-variance" note="Total pengunjung tetap 737.650; selisihnya muncul karena pergeseran hari kerja/akhir pekan yang mengubah harga tiket.">
              <div className="variance">
                {variance.map((v) => {
                  const base = variance.find((x) => x.id === 'moderat')!.total || 1;
                  return (
                    <div className="var-row" key={v.id}>
                      <span style={{ ['--c' as string]: PRESET_COLOR[v.id] }}>
                        <i />
                        {v.label}
                      </span>
                      <b className="num">{rpM(v.total)}</b>
                      <em className={`num ${v.total >= base ? 'up' : 'down'}`}>{v.id === 'moderat' ? 'acuan' : pctSigned(v.total / base - 1)}</em>
                    </div>
                  );
                })}
              </div>
            </Panel>
            <Panel title="Revenue per pengunjung per kategori hari" ind={['R5']} prov={PROV.revenue} uses={[...REV_USES]} span={2} testId="fin-percap">
              <ChartBox height={220} label="Revenue per kapita tersimulasi per kategori hari">
                <BarChart data={perCat} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} horizontal={false} />
                  <XAxis type="number" {...AXIS} tickFormatter={(v) => `${Math.round(Number(v) / 1000)} rb`} />
                  <YAxis type="category" dataKey="label" {...AXIS} width={96} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [rpM(Number(v)), 'Per kapita tersimulasi']} />
                  <Bar dataKey="perCapita" radius={[0, 6, 6, 0]} barSize={12} isAnimationActive={false}>
                    {perCat.map((x) => (
                      <Cell key={x.c} fill={x.c === 'biasa' ? UI.muted : UI.orange} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartBox>
              <p className="small muted">{n0(revSum.visitors)} pengunjung tersimulasi dalam filter.</p>
            </Panel>
          </>
        )}
      </Block>
      <Block kind={synthOn ? 'synth' : 'pending'} title="Data keuangan aktual">
        <SynthOr id="R10" span={4}>
          <SynthRevenueReport span={4} />
        </SynthOr>
      </Block>
    </main>
  );
}
