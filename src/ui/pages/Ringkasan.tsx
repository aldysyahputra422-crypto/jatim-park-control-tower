import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceArea, Tooltip, XAxis, YAxis } from 'recharts';
import { byMonth, filterRides, MONTHS } from '../../analytics/filters';
import { INDICATORS } from '../../analytics/indicators';
import { ANNUAL_VISITORS, PUBLIC_RATING } from '../../analytics/observed';
import { REVENUE_LABEL } from '../../analytics/revenue';
import { CATEGORY_LABEL } from '../../analytics/calendar';
import { TICKETS } from '../../data/park';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { n0, n1, pct1, pctSigned, rpM } from '../dash/format';
import { Block, DAILY_DIMS, Empty, Kpi, Panel } from '../dash/kit';
import { AXIS, CLASS_COLOR, DIM, GRID, SIM_DIM } from '../dash/palette';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';
import { Alerts } from '../dash/viz';
import { SOURCES } from '../../analytics/sources';
import { HolidayList, PROV_HOL, PROV_WX, WeatherNow, useWeather } from '../live/weatherWidgets';
import { useExternalAlerts } from './Cuaca';
import { AccessGrid, StatusPill } from '../dash/viz';
import { ProvChip } from '../dash/kit';
import { OfficialMap, type Tone } from '../dash/OfficialMap';
import { PARK_PHOTO } from '../../data/officialMap';
import { RIDES } from '../../data/park';
import { useStore } from '../../state/store';
import { slotLabel } from '../../engine/clock';
import { useActuals } from '../../analytics/actualStore';
import { compareToSim } from '../../analytics/actuals';
import { Icon } from '../dash/icons';

const V2019 = ANNUAL_VISITORS.find((o) => o.year === 2019)!.visitors;

export function RingkasanPage() {
  const { filters: f, annual, days, revSum, stats, setFilters, dailyOk, query } = useAnalytics();
  const last = annual[annual.length - 1];
  const prev = ANNUAL_VISITORS.find((o) => o.year === last.year - 1);
  const months = byMonth(days);
  const total = days.reduce((n, d) => n + d.visitors, 0);
  const top = [...stats].sort((a, b) => b.riderShare - a.riderShare)[0];
  const rainy = days.filter((d) => d.rainy);
  const dry = days.filter((d) => !d.rainy);
  const avg = (xs: typeof days) => (xs.length ? xs.reduce((n, d) => n + d.visitors, 0) / xs.length : 0);
  const peak = [...months].sort((a, b) => b.visitors - a.visitors)[0];
  const cats = (['lebaran', 'nataru', 'sekolah', 'nasional'] as const).map((c) => ({ c, v: avg(days.filter((d) => d.category === c)) })).filter((x) => x.v > 0);
  const ordinary = avg(days.filter((d) => d.category === 'biasa' && !d.weekend));
  const bestCat = cats.sort((a, b) => b.v - a.v)[0];
  const counts = { ada: 0, baru: 0, pending: 0 };
  INDICATORS.forEach((i) => counts[i.status]++);
  const actuals = useActuals();
  const acc = actuals ? compareToSim(actuals.rows, days) : null;

  return (
    <main className="page">
      <PageHead
        page="ringkasan"
        right={
          <a className="btn-icon" href={href('brief', query)} data-testid="open-brief">
            <Icon name="print" size={15} /> Brief 1 halaman
          </a>
        }
      />
      <ParkHero />
      <TodayBlock />
      <Block kind="obs" title="Kunjungan tahunan Jatim Park 1" hint="Satu-satunya observasi pengunjung JTP1: total tahunan BPS yang dikutip jurnal (S01).">
        <div className="kpis span-4">
          <Kpi
            ind="V1"
            label={`Pengunjung ${last.year}`}
            value={n0(last.visitors)}
            sub={last.reconstructed ? 'terekonstruksi dari "403,96"' : 'BPS via S01'}
            cls="Observasi"
            prov={{ ...PROV.annual, reconstructed: !!last.reconstructed }}
            testId="kpi-v1"
          />
          <Kpi
            ind="V2"
            label={`Pertumbuhan ${last.year} vs ${last.year - 1}`}
            value={prev ? pctSigned(last.visitors / prev.visitors - 1) : '–'}
            sub={prev ? `${n0(prev.visitors)} → ${n0(last.visitors)}` : 'Tidak ada tahun sebelumnya'}
            delta={prev ? { text: last.visitors >= prev.visitors ? 'naik' : 'turun', good: last.visitors >= prev.visitors } : undefined}
            cls="Observasi"
            prov={PROV.annualNoRecon}
            testId="kpi-v2"
          />
          <Kpi ind="V4" label={`Pemulihan ${last.year} vs 2019`} value={last.year >= 2020 ? pct1(last.visitors / V2019) : '–'} sub="Pra-COVID 2019 = 100%" cls="Observasi" prov={PROV.annualNoRecon} testId="kpi-v4" />
          <Kpi ind="C1" label="Rating publik" value={`${n1(PUBLIC_RATING.rating)} / 5`} sub={`TripAdvisor · n=${PUBLIC_RATING.reviews} · snapshot`} cls="Observasi" prov={PROV.rating} />
          <Kpi ind="R1" label="Tiket termurah 2026" value={rpM(TICKETS[0].price.weekday)} sub="JP1 + Museum Tubuh, weekday" cls="Observasi" prov={PROV.price} />
        </div>
        <Panel title="Pengunjung tahunan 2018–2023" ind={['V1', 'V4']} prov={PROV.annual} uses={['year']} span={3} note="Klik titik tahun untuk memfilter. Titik berongga = terekonstruksi.">
          <ChartBox height={250} label="Garis pengunjung tahunan Jatim Park 1 2018 sampai 2023">
            <LineChart data={ANNUAL_VISITORS} margin={{ top: 16, right: 16, bottom: 0, left: 0 }} onClick={(s) => s?.activeLabel && setFilters({ yearFrom: Number(s.activeLabel), yearTo: Number(s.activeLabel) })}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <ReferenceArea x1={2020} x2={2021} fill="rgba(255,77,79,0.06)" label={{ value: 'COVID-19', position: 'insideTop', fontSize: 11, fill: '#85858d' }} />
              <XAxis dataKey="year" {...AXIS} />
              <YAxis {...AXIS} width={58} tickFormatter={(v) => `${Math.round(v / 1000)} rb`} />
              <Tooltip {...tooltipStyle} formatter={(v) => [n0(Number(v)), 'Pengunjung (observasi)']} />
              <Line
                dataKey="visitors"
                stroke={CLASS_COLOR.Observasi}
                strokeWidth={2.5}
                isAnimationActive={false}
                dot={(p: { cx?: number; cy?: number; payload?: { year: number; reconstructed?: boolean } }) => {
                  const inRange = p.payload && p.payload.year >= f.yearFrom && p.payload.year <= f.yearTo;
                  return (
                    <circle key={p.payload?.year} cx={p.cx} cy={p.cy} r={inRange ? 5 : 3.5} fill={p.payload?.reconstructed ? '#151518' : inRange ? CLASS_COLOR.Observasi : DIM} stroke={CLASS_COLOR.Observasi} strokeWidth={2} />
                  );
                }}
              />
            </LineChart>
          </ChartBox>
          <Legend2 items={[{ color: CLASS_COLOR.Observasi, label: 'Observasi · B' }, { color: CLASS_COLOR.Observasi, label: '2018 terekonstruksi', hollow: true }]} />
        </Panel>
        <Panel title="Cakupan indikator" ind={['O7']} prov={{ title: 'Registri 54 indikator', cls: 'Observasi', indicators: [] }} testId="coverage">
          <div className="coverage">
            <b className="num">54</b>
            <span>indikator</span>
            {(
              [
                ['ada', 'Ada (MVP)'],
                ['baru', 'Baru'],
                ['pending', 'Pending data'],
              ] as const
            ).map(([k, l]) => (
              <div key={k} className="cov-row">
                <span>{l}</span>
                <div className="bar2">
                  <i className={`cov-${k}`} style={{ width: `${(counts[k] / 54) * 100}%` }} />
                </div>
                <b className="num" data-testid={`cov-${k}`}>
                  {counts[k]}
                </b>
              </div>
            ))}
            <a className="link" href={href('metodologi', query, 'indikator')}>
              Lihat registri indikator
            </a>
          </div>
        </Panel>
      </Block>

      {acc && (
        <Block kind="obs" title="Data aktual unggahan" hint="Data harian yang diunggah pengguna, pada tanggal di dalam filter aktif. Belum diverifikasi dashboard.">
          <div className="kpis span-4">
            <Kpi
              ind="V3"
              label="Pengunjung aktual (unggahan)"
              value={n0(acc.actualTotal)}
              sub={`${acc.n} hari cocok${f.showSim && acc.wape !== null ? ` · simulasi meleset ${pct1(acc.wape)}` : ''}`}
              cls="Observasi"
              prov={PROV.actual}
              testId="kpi-actual"
            />
          </div>
        </Block>
      )}

      <Block kind="sim" title="Analisis simulasi 2023" hint="Distribusi harian dikunci ke total observasi 737.650. Semua angka di blok ini hasil simulasi.">
        {!dailyOk ? (
          <div className="span-4">
            <Empty>Rentang tahun {f.yearFrom}–{f.yearTo} tidak mencakup 2023, jadi simulasi harian tidak tersedia. Data tahunan tetap tampil di atas.</Empty>
          </div>
        ) : (
          <>
            <div className="kpis span-4">
              <Kpi ind="V3" label="Pengunjung tersimulasi" value={n0(total)} sub={`${days.length} hari terfilter`} cls="Simulasi" prov={PROV.daily} testId="kpi-sim-visitors" />
              <Kpi ind="V3" label="Rata-rata per hari" value={n0(days.length ? total / days.length : 0)} sub="tersimulasi" cls="Simulasi" prov={PROV.daily} />
              <Kpi ind="R2" label="Revenue tersimulasi" value={rpM(revSum.total)} sub="basis harga 2026" cls="Simulasi" prov={PROV.revenue} testId="kpi-sim-revenue" />
              <Kpi ind="R5" label="Per-capita tersimulasi" value={rpM(revSum.perCapita)} sub="basis harga 2026" cls="Simulasi" prov={PROV.revenue} />
              <Kpi ind="A2" label="Wahana paling ramai" help="Porsi penumpang = rider share: bagian dari seluruh penumpang wahana yang naik wahana ini." value={top ? pct1(top.riderShare) : '–'} sub={top ? `${top.ride.name} · proksi` : 'Tidak ada wahana'} cls="Simulasi" prov={PROV.riderShare} />
            </div>
            <Panel title="Pengunjung tersimulasi per bulan" ind={['V3']} prov={PROV.daily} uses={DAILY_DIMS} span={3} note="Klik batang bulan untuk menyaring seluruh halaman.">
              <ChartBox height={240} label="Batang pengunjung tersimulasi per bulan 2023">
                <BarChart data={months} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis {...AXIS} width={58} tickFormatter={(v) => `${Math.round(v / 1000)} rb`} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [n0(Number(v)), 'Pengunjung tersimulasi']} />
                  <Bar dataKey="visitors" radius={[4, 4, 0, 0]} isAnimationActive={false} cursor="pointer" onClick={(_, i) => setFilters({ month: f.month === i + 1 ? null : i + 1 })}>
                    {months.map((m) => (
                      <Cell key={m.month} fill={f.month === null || f.month === m.month ? CLASS_COLOR.Simulasi : SIM_DIM} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Insight dari simulasi" ind={['V3', 'T2', 'T6']} prov={PROV.daily} uses={DAILY_DIMS} testId="insights">
              <ul className="insights">
                {peak && peak.visitors > 0 && (
                  <li>
                    Puncak tersimulasi: <b>{MONTHS[peak.month - 1]}</b> ({n0(peak.visitors)} pengunjung).
                  </li>
                )}
                {bestCat && ordinary > 0 && (
                  <li>
                    Hari {CATEGORY_LABEL[bestCat.c].toLowerCase()} rata-rata <b>{n1(bestCat.v / ordinary)}×</b> weekday biasa. Faktor ini asumsi skenario.
                  </li>
                )}
                {rainy.length > 0 && dry.length > 0 && (
                  <li>
                    {rainy.length} hari hujan termodelkan; rata-ratanya <b>{pctSigned(avg(rainy) / avg(dry) - 1)}</b> dibanding hari kering. Efek hujan berasal dari proksi.
                  </li>
                )}
                <li className="muted">{REVENUE_LABEL}.</li>
              </ul>
            </Panel>
          </>
        )}
      </Block>
    </main>
  );
}

function TodayBlock() {
  const w = useWeather();
  const alerts = useExternalAlerts();
  const { query } = useAnalytics();
  return (
    <Block kind="live" title="Kondisi hari ini" hint="Prakiraan live dan kalender resmi untuk keputusan operasional. Tidak ada data operasional aktual JTP1 di sini.">
      <Panel title="Cuaca Kota Batu" ind={['O5']} prov={PROV_WX} uses={[]} className="wx" testId="today-weather" actions={<StatusPill status={w.status} testId="today-wx-status" />}>
        <WeatherNow days={false} />
      </Panel>
      <Panel title="Perlu perhatian" ind={['O5', 'T3']} prov={[PROV_WX, PROV_HOL]} uses={[]} span={2} testId="today-alerts" note={<a className="link" href={href('cuaca', query)}>Buka Weather & External Conditions</a>}>
        <Alerts items={alerts.slice(0, 3)} />
      </Panel>
      <Panel title="Keandalan sumber" ind={['O7']} prov={{ title: 'Registri sumber', cls: 'Observasi', note: 'Status akses tiap sumber yang dipakai dashboard.' }} uses={[]} testId="today-sources" note={<a className="link" href={href('metodologi', query, 'monitoring')}>Monitoring</a>}>
        <AccessGrid items={SOURCES.map((s) => s.access)} testId="access-grid" />
      </Panel>
      <Panel title="Libur resmi mendatang" ind={['T3']} prov={PROV_HOL} uses={[]} span={4} className="hol-wide" testId="today-holidays">
        <HolidayList n={4} />
      </Panel>
    </Block>
  );
}

const SIM_TONE: Record<string, Tone> = { green: 'ok', yellow: 'warn', red: 'bad', black: 'off' };
const PARK_FACTS = { attractions: 63, hours: '08.30–16.30' };

function ParkHero() {
  const { scenario, day } = useStore();
  const { filters: f, setFilters } = useAnalytics();
  const obs2023 = ANNUAL_VISITORS.find((o) => o.year === 2023)!;
  const inScope = new Set(filterRides({ ...f, ride: 'all' }).map((r) => r.id));
  const items = (f.showSim ? day.current.rides : []).filter((r) => inScope.has(r.id)).map((r) => ({
    id: r.id,
    name: RIDES.find((x) => x.id === r.id)?.name ?? r.id,
    value: r.status === 'black' ? '–' : `${n0(r.wait)}′`,
    tone: SIM_TONE[r.status],
  }));
  return (
    <section className="hero" data-testid="park-hero">
      <figure className="hero-photo">
        <img src={PARK_PHOTO.src} alt={PARK_PHOTO.alt} />
        <div className="hero-facts">
          <div>
            <b className="num">{n0(obs2023.visitors)}</b>
            <span>pengunjung 2023</span>
            <ProvChip info={PROV.annual} compact />
          </div>
          <div>
            <b className="num">{PARK_FACTS.attractions}</b>
            <span>titik wahana & atraksi</span>
            <ProvChip info={PROV.rides} compact />
          </div>
          <div>
            <b className="num">{PARK_FACTS.hours}</b>
            <span>jam buka WIB</span>
            <ProvChip info={PROV.rides} compact />
          </div>
        </div>
        <figcaption>
          <a href={PARK_PHOTO.url} target="_blank" rel="noreferrer">
            {PARK_PHOTO.credit}
          </a>
        </figcaption>
      </figure>
      <div className="hero-map">
        <header>
          <h2>Antrean wahana · simulator</h2>
          <span className="num">{slotLabel(scenario.slot)}</span>
          <ProvChip info={PROV.sim} compact />
        </header>
        <OfficialMap
          testId="hero-map"
          items={items}
          selected={f.ride}
          onPick={(id) => setFilters({ ride: f.ride === id ? 'all' : id })}
          legend={
            f.showSim
              ? [
                  { tone: 'ok', label: 'Lancar' },
                  { tone: 'warn', label: 'Padat' },
                  { tone: 'bad', label: 'Kritis' },
                  { tone: 'off', label: 'Tutup' },
                ]
              : undefined
          }
        />
        {!f.showSim && (
          <p className="block-sim-hidden" data-testid="hero-sim-hidden">
            Antrean simulator disembunyikan karena toggle Tampilkan simulasi nonaktif.
          </p>
        )}
      </div>
    </section>
  );
}
