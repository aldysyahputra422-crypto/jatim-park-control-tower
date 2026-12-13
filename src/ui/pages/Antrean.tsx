import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { HOURS, OCCUPANCY_CURVE, heatmap } from '../../analytics/proxy';
import { SLOTS, OPEN_MIN, SLOT_MIN } from '../../data/park';
import { useStore } from '../../state/store';
import { ChartBox, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, pct1 } from '../dash/format';
import { Block, Empty, Kpi, Panel } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID, UI } from '../dash/palette';
import { PROV } from '../dash/prov';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';

const RIDE_USES = ['zone', 'ride', 'kind'] as const;
const STATUS_LABEL = { green: 'Lancar', yellow: 'Padat', red: 'Kritis', black: 'Tutup' } as const;

function heatColor(v: number, max: number) {
  const t = Math.min(1, v / Math.max(1, max));
  if (t < 0.02) return 'rgba(255,255,255,0.04)';
  return `rgba(255, ${Math.round(150 - t * 90)}, ${Math.round(60 - t * 40)}, ${0.18 + t * 0.78})`;
}

const slotTime = (s: number) => {
  const m = OPEN_MIN + s * SLOT_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
};

export function AntreanPage() {
  const { stats, rides, filters: f, setFilters } = useAnalytics();
  const { day, scenario } = useStore();
  const hm = heatmap(scenario.params.queueScale, rides);
  const max = Math.max(1, ...hm.flatMap((r) => r.cells));
  let peak = { ride: '', hour: '', v: 0 };
  hm.forEach((r) => r.cells.forEach((v, h) => v > peak.v && (peak = { ride: r.ride.name, hour: HOURS[h], v })));
  const ranked = [...stats].sort((a, b) => b.p90Wait - a.p90Wait);
  const bottleneck = ranked[0];
  const util = stats.length ? stats.reduce((n, s) => n + s.utilization * s.capacityPer15, 0) / Math.max(1, stats.reduce((n, s) => n + s.capacityPer15, 0)) : 0;
  const capHour = stats.reduce((n, s) => n + s.capacityPer15 * 4, 0);
  const down = stats.length ? stats.reduce((n, s) => n + s.downtimeShare, 0) / stats.length : 0;
  const maxP90 = Math.max(1, ...ranked.map((s) => s.p90Wait));
  const occ = OCCUPANCY_CURVE.map((v, i) => ({ t: slotTime(i), v: Math.round(v * 100) })).slice(0, SLOTS);
  const ids = new Set(rides.map((r) => r.id));
  const live = day.current.rides.filter((r) => ids.has(r.id));
  return (
    <main className="page">
      <PageHead page="antrean" />
      <Block kind="sim" title="Pola antrean & kapasitas (proksi eksternal)" hint="Kurva dari PortAventura World / Tivoli Gardens (S14) × skala antrean. Bukan antrean, utilisasi, atau downtime aktual JTP1.">
        {rides.length === 0 ? (
          <div className="span-4">
            <Empty>Tidak ada wahana yang cocok dengan filter zona, wahana, dan tipe saat ini.</Empty>
          </div>
        ) : (
        <>
        <div className="kpis span-4">
          <Kpi ind="A4" icon="queue" label="Antrean puncak (pola)" value={`${n0(peak.v)} mnt`} sub={peak.ride ? `${peak.ride} · ${peak.hour}` : 'tidak ada wahana'} cls="Proksi" prov={PROV.proxy} testId="kpi-q-peak" accent />
          <Kpi ind="A3" icon="alert" label="Bottleneck P90" value={bottleneck ? `${n0(bottleneck.p90Wait)} mnt` : '–'} sub={bottleneck ? bottleneck.ride.name : '–'} cls="Proksi" prov={PROV.proxy} testId="kpi-q-bottleneck" />
          <Kpi ind="A5" icon="capacity" label="Utilisasi tertimbang" value={pct1(util)} sub="bobot kapasitas · proksi" cls="Proksi" prov={PROV.proxy} />
          <Kpi ind="O4" icon="ride" label="Kapasitas teoretis" value={`${n0(capHour)}/jam`} sub={`${stats.length} wahana · proksi`} cls="Proksi" prov={PROV.proxy} />
          <Kpi ind="A7" icon="clock" label="Downtime rata-rata" value={pct1(down)} sub="porsi slot tutup · proksi" cls="Proksi" prov={PROV.proxy} />
        </div>
        <Panel title="Heatmap antrean per jam" ind={['A4']} prov={PROV.proxy} uses={[...RIDE_USES]} span={4} testId="queue-heatmap" note="Menit tunggu median per jam (pola proksi × skala). Klik nama wahana untuk cross-filter.">
          <div className="heat" style={{ gridTemplateColumns: `minmax(120px, 160px) repeat(${HOURS.length}, minmax(38px, 1fr))` }}>
            <span />
            {HOURS.map((h) => (
              <span key={h} className="heat-h">
                {h}
              </span>
            ))}
            {hm.map((r) => (
              <div key={r.ride.id} style={{ display: 'contents' }}>
                <button type="button" className="heat-name" onClick={() => setFilters({ ride: f.ride === r.ride.id ? 'all' : r.ride.id })} aria-pressed={f.ride === r.ride.id}>
                  {r.ride.name}
                </button>
                {r.cells.map((v, h) => (
                  <span key={h} className="heat-cell num" style={{ background: heatColor(v, max) }} title={`${r.ride.name} · ${HOURS[h]} · ${n0(v)} mnt`}>
                    {n0(v)}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Peringkat bottleneck (P90 vs rata-rata)" ind={['A3']} prov={PROV.proxy} uses={[...RIDE_USES]} span={2} testId="queue-rank">
          <div className="rank">
            {ranked.map((s, i) => (
              <div className="rank-row" key={s.ride.id}>
                <span>
                  <b>{s.ride.name}</b>
                  <small>
                    {s.ride.kind} · zona {s.ride.zone}
                  </small>
                </span>
                <div className="rank-bar">
                  <i className="p90" style={{ width: `${(s.p90Wait / maxP90) * 100}%`, background: i < 3 ? UI.orange : UI.muted }} />
                  <i className="avg" style={{ width: `${(s.avgWait / maxP90) * 100}%` }} />
                </div>
                <b className="num">{n0(s.p90Wait)}′</b>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Okupansi taman sepanjang hari (pola)" ind={['O1']} prov={PROV.proxy} uses={[]} span={2} note="Porsi terhadap jam puncak, dari proksi eksternal.">
          <ChartBox height={230} label="Kurva okupansi intraday dari proksi">
            <AreaChart data={occ} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="occ" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={CLASS_COLOR.Proksi} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={CLASS_COLOR.Proksi} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="t" {...AXIS} interval={3} />
              <YAxis {...AXIS} width={40} unit="%" />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v}% dari puncak`, 'Okupansi (proksi)']} />
              <Area dataKey="v" stroke={CLASS_COLOR.Proksi} strokeWidth={2} fill="url(#occ)" isAnimationActive={false} />
            </AreaChart>
          </ChartBox>
        </Panel>
        <Panel title={`Status wahana di simulator · ${dateLabel(scenario.date)} ${slotTime(scenario.slot)}`} ind={['O2', 'O4']} prov={PROV.sim} uses={[...RIDE_USES]} span={4} testId="queue-live-sim">
          <div className="ride-pills">
            {live.map((r) => {
              const meta = rides.find((x) => x.id === r.id)!;
              return (
                <div key={r.id} className={`ride-pill st-${r.status}`}>
                  <span>
                    <b>{meta.name}</b>
                    <small>{r.status === 'black' ? (r.reason === 'cuaca' ? 'tutup · cuaca' : 'tutup · perawatan') : `${n0(r.queue)} antre · ${n0(r.capacity)}/15 mnt`}</small>
                  </span>
                  <em className="num">{r.status === 'black' ? '–' : `${n0(r.wait)}′`}</em>
                  <i>{STATUS_LABEL[r.status]}</i>
                </div>
              );
            })}
          </div>
        </Panel>
        </>
        )}
      </Block>
    </main>
  );
}
