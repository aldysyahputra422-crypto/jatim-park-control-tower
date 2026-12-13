import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { MONTHS } from '../../analytics/filters';
import { dynamicPricing, participation, REVENUE_DISCLAIMER, REVENUE_LABEL } from '../../analytics/revenue';
import { PRICE_SOURCE, TICKETS } from '../../data/park';
import { useStore } from '../../state/store';
import { ChartBox, tooltipStyle } from '../dash/charts';
import { n0, n2, pct1, rpM, n1 } from '../dash/format';
import { Block, DAILY_DIMS, DataTable, Empty, Kpi, Panel, Pending } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID, SERIES } from '../dash/palette';
import { ParamControl } from '../dash/ParamControl';
import { PROV } from '../dash/prov';
import { PageHead } from '../dash/Shell';
import { AncolBenchmarkPanel } from './ProxyPanels';
import { useAnalytics } from '../dash/state';

const REV_USES = [...DAILY_DIMS, 'ticket'] as const;

export function RevenuePage() {
  const { rev, revSum, days, dailyOk, filters: f } = useAnalytics();
  const { scenario } = useStore();
  const p = scenario.params;
  const monthly = MONTHS.map((label, i) => {
    const rows = rev.filter((r) => Number(r.date.slice(5, 7)) === i + 1);
    const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + f(r), 0);
    return { label, month: i + 1, tiket: sum((r) => r.ticketTotal) / 1e6, fnb: sum((r) => r.fnb) / 1e6, merch: sum((r) => r.merch) / 1e6, total: sum((r) => r.total) / 1e6, has: rows.length > 0 };
  }).filter((m) => m.has);
  const contrib = TICKETS.map((t) => ({ name: t.short, v: revSum.ticketTotal ? (revSum.tickets[t.id] / revSum.ticketTotal) * 100 : 0, rp: revSum.tickets[t.id] }));
  const byType = (['weekday', 'weekend'] as const).map((pt) => {
    const ds = days.filter((d) => d.priceType === pt);
    return { name: pt === 'weekday' ? 'Weekday' : 'Weekend/libur', visitors: ds.length ? ds.reduce((n, d) => n + d.visitors, 0) / ds.length : 0, price: TICKETS[0].price[pt] / 1000, days: ds.length };
  });
  const dyn = dynamicPricing(revSum.ticketTotal, p);
  const funnel = participation(revSum.visitors, p);

  return (
    <main className="page">
      <PageHead page="revenue" />
      <div className="banner" data-testid="revenue-banner">
        <b>{REVENUE_LABEL}</b>
        <span>{REVENUE_DISCLAIMER} Indeks harga saat ini {n2(p.priceIndex)}.</span>
      </div>
      <Block kind="obs" title="Harga tiket 2026" hint="Harga berlaku 2026 dari S07; dipakai sebagai basis harga simulasi, bukan harga 2023.">
        <Panel title="Harga per kategori & tipe hari" ind={['R1', 'R6']} prov={PROV.price} uses={['ticket']} span={2} note={<a href={PRICE_SOURCE.url} target="_blank" rel="noreferrer">{PRICE_SOURCE.label}</a>}>
          <DataTable
            name="harga-tiket-2026"
            title="Harga tiket JTP1 2026"
            prov={PROV.price}
            rows={TICKETS.filter((t) => f.tickets.length === 0 || f.tickets.includes(t.id))}
            rowKey={(t) => t.id}
            searchable={false}
            columns={[
              { key: 'name', label: 'Kategori', value: (t) => t.name },
              { key: 'wd', label: 'Senin–Jumat', num: true, value: (t) => t.price.weekday, render: (t) => rpM(t.price.weekday) },
              { key: 'we', label: 'Sabtu–Minggu & libur*', num: true, value: (t) => t.price.weekend, render: (t) => rpM(t.price.weekend) },
            ]}
          />
          <p className="muted small">* Harga hari libur nasional, cuti bersama, libur sekolah, Lebaran, dan Nataru disamakan dengan harga weekend (keputusan D7, asumsi). Ramadan memakai harga hari biasa.</p>
        </Panel>
        <Pending id="R10" span={2} />
        <AncolBenchmarkPanel simTicketPerCapita={f.showSim && dailyOk && revSum.visitors > 0 ? revSum.ticketTotal / revSum.visitors : null} />
      </Block>

      <Block kind="sim" title="Revenue tersimulasi · basis harga 2026" hint="Setiap angka di blok ini = pengunjung tersimulasi 2023 × harga 2026 × indeks harga × asumsi mix dan belanja.">
        {!dailyOk ? (
          <div className="span-4">
            <Empty>Revenue tersimulasi membutuhkan simulasi harian 2023. Perluas filter tahun sampai 2023.</Empty>
          </div>
        ) : (
          <>
            <div className="kpis span-4">
              <Kpi ind="R2" label="Revenue tiket tersimulasi" value={rpM(revSum.ticketTotal)} sub="basis harga 2026" cls="Simulasi" prov={PROV.revenue} testId="kpi-r2" />
              <Kpi ind="R3" label="Total revenue tersimulasi" value={rpM(revSum.total)} sub="tiket + F&B + merch" cls="Simulasi" prov={PROV.revenue} testId="kpi-rev-total" />
              <Kpi ind="R5" label="Per-capita tersimulasi" value={rpM(revSum.perCapita)} sub="basis harga 2026" cls="Simulasi" prov={PROV.revenue} />
              <Kpi ind="V6" label="Pengunjung dalam filter tiket" value={n0(revSum.visitors)} sub="tersimulasi" cls="Simulasi" prov={PROV.segment} />
              <Kpi ind="R10" label="Revenue aktual JTP1" value="Belum tersedia" sub="tidak dipublikasikan" cls="Pending" prov={{ title: 'Revenue aktual JTP1', cls: 'Pending', indicators: ['R10'] }} />
            </div>
            <Panel title="Revenue tiket tersimulasi per bulan" ind={['R2']} prov={PROV.revenue} uses={[...REV_USES]} span={2}>
              <ChartBox height={230} label="Garis revenue tiket tersimulasi per bulan">
                <LineChart data={monthly} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis {...AXIS} width={52} tickFormatter={(v: number) => (v >= 1000 ? `${n1(v / 1000)} M` : `${v} jt`)} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [rpM(Number(v) * 1e6), 'Revenue tiket tersimulasi']} />
                  <Line dataKey="tiket" stroke={CLASS_COLOR.Simulasi} strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ChartBox>
            </Panel>
            <Panel title="Komposisi revenue tersimulasi" ind={['R3']} prov={PROV.revenue} uses={[...REV_USES]} span={2}>
              <ChartBox height={230} label="Batang bertumpuk tiket, F&B, merch per bulan">
                <BarChart data={monthly} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis {...AXIS} width={52} tickFormatter={(v: number) => (v >= 1000 ? `${n1(v / 1000)} M` : `${v} jt`)} />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [rpM(Number(v) * 1e6), String(n)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="tiket" name="Tiket" stackId="r" fill={SERIES[0]} isAnimationActive={false} />
                  <Bar dataKey="fnb" name="F&B (asumsi)" stackId="r" fill={SERIES[1]} isAnimationActive={false} />
                  <Bar dataKey="merch" name="Merch (asumsi)" stackId="r" fill={SERIES[2]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Kontribusi kategori tiket" ind={['R4']} prov={PROV.revenue} uses={[...REV_USES]}>
              <ul className="bars2" data-testid="r4">
                {contrib.map((c, i) => (
                  <li key={c.name}>
                    <div>
                      <span>{c.name}</span>
                      <b className="num">{pct1(c.v / 100)}</b>
                    </div>
                    <div className="bar2">
                      <i style={{ width: `${c.v}%`, background: SERIES[i] }} />
                    </div>
                    <small className="num">{rpM(c.rp)}</small>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Weekday vs weekend: harga & volume" ind={['R6']} prov={[PROV.price, PROV.daily]} uses={DAILY_DIMS} span={2} note="Dua seri berbeda kelas: harga = observasi (S07); pengunjung per hari = simulasi.">
              <ChartBox height={220} label="Harga observasi dan pengunjung tersimulasi per tipe hari">
                <BarChart data={byType} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="name" {...AXIS} />
                  <YAxis yAxisId="v" {...AXIS} width={44} />
                  <YAxis yAxisId="p" orientation="right" {...AXIS} width={48} tickFormatter={(v: number) => `${Math.round(v / 1000)} rb`} />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [String(n).startsWith('Harga') ? rpM(Number(v) * 1000) : n0(Number(v)), String(n)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Bar yAxisId="v" dataKey="visitors" name="Pengunjung/hari (simulasi)" fill={CLASS_COLOR.Simulasi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar yAxisId="p" dataKey="price" name="Harga JP1+MT (observasi)" fill={CLASS_COLOR.Observasi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Estimasi partisipasi journey" ind={['R9']} prov={PROV.funnel} uses={[...REV_USES]} note="Estimasi dari asumsi partisipasi, bukan tracking individu.">
              <ol className="funnel" data-testid="funnel">
                {funnel.map((s) => (
                  <li key={s.stage} style={{ ['--w' as string]: `${Math.max(18, s.share * 100)}%` }}>
                    <span>{s.stage}</span>
                    <b className="num">{n0(s.people)}</b>
                    <small className="num">{pct1(s.share)}</small>
                  </li>
                ))}
              </ol>
              <ParamControl k="rideParticipation" compact />
            </Panel>
            <Panel title="Benchmark literatur harga dinamis" ind={['R7']} prov={PROV.dyn} uses={[...REV_USES]} span={3} testId="dyn-calc">
              <div className="dyn">
                <div className="dyn-inputs">
                  <ParamControl k="dynUplift" compact />
                  <ParamControl k="dynShare" compact />
                  <ParamControl k="priceIndex" compact />
                </div>
                <div className="dyn-out">
                  <div className="dyn-formula">
                    <small>Rumus</small>
                    <code>Δ = basis revenue tiket × porsi × uplift asumsi</code>
                    <code className="num">
                      {rpM(dyn.base)} × {pct1(dyn.share)} × {pct1(dyn.uplift)}
                    </code>
                  </div>
                  <div className="dyn-result" data-testid="dyn-delta">
                    <small>Δ revenue tersimulasi</small>
                    <b className="num">{rpM(dyn.delta)}</b>
                  </div>
                  <div className="dyn-bench">
                    <div className="dyn-track">
                      <i style={{ left: `${(0.005 / 0.1) * 100}%` }} title="0,5%" />
                      <i style={{ left: `${(0.075 / 0.1) * 100}%` }} title="7,5%" />
                      <span className="dyn-range" style={{ left: '5%', width: `${(0.07 / 0.1) * 100}%` }} />
                      <b style={{ left: `${Math.min(100, (dyn.uplift / 0.1) * 100)}%` }} />
                    </div>
                    <p className="muted small">
                      Garis bantu benchmark literatur 0,5–7,5% ({rpM(dyn.benchmarkLow)}–{rpM(dyn.benchmarkHigh)}): potensi kenaikan revenue di industri ski Norwegia, bukan koefisien empiris JTP1 dan bukan kenaikan harga
                      tiket.
                    </p>
                  </div>
                  <ul className="assume">
                    <li>Basis = revenue tiket tersimulasi dalam filter (pengunjung 2023 × harga 2026 × indeks harga).</li>
                    <li>Porsi tiket berharga dinamis: asumsi ({pct1(p.dynShare)}).</li>
                    <li>Uplift: asumsi default 2%, bukan temuan untuk JTP1.</li>
                    <li>Respons permintaan terhadap harga tidak dimodelkan.</li>
                  </ul>
                </div>
              </div>
            </Panel>
          </>
        )}
      </Block>
    </main>
  );
}
