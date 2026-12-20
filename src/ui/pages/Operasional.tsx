import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { PUBLIC_RATING } from '../../analytics/observed';
import { RIDES, ZONES, type ZoneId } from '../../data/park';
import { ledger } from '../../engine/actions';
import { slotLabel } from '../../engine/clock';
import { useStore } from '../../state/store';
import { ChartBox, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, n1, pct1, rpM } from '../dash/format';
import { Block, DataTable, Empty, Kpi, Panel } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID, ZONE_COLOR } from '../dash/palette';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { ReviewAspectsPanel } from './ProxyPanels';
import { SynthOr, SynthRating, SynthSentiment } from './SynthPanels';
import { useAnalytics } from '../dash/state';

const TOPIC = { antrean: 'Antrean terlalu lama', puas: 'Puas', kebersihan: 'Kebersihan' } as const;

export function OperasionalPage() {
  const { rides, query, filters: f } = useAnalytics();
  const { scenario, day } = useStore();
  const ids = new Set(rides.map((r) => r.id));
  const zones = (Object.keys(ZONES) as ZoneId[]).filter((z) => f.zone === 'all' || f.zone === z);
  const load = day.slots.map((s) => ({
    t: slotLabel(s.slot),
    ...Object.fromEntries(zones.map((z) => [z, Math.round(s.rides.filter((r) => ids.has(r.id) && RIDES.find((x) => x.id === r.id)!.zone === z).reduce((n, r) => n + r.queue, 0))])),
  }));
  const cur = day.current;
  const cap = cur.rides.filter((r) => ids.has(r.id)).map((r) => ({ name: RIDES.find((x) => x.id === r.id)!.name.split(' ')[0], capacity: Math.round(r.capacity), queue: Math.round(r.queue) }));
  const totalCap = cap.reduce((n, r) => n + r.capacity, 0);
  const totalQ = cap.reduce((n, r) => n + r.queue, 0);
  const stars = ([5, 4, 3, 2, 1] as const).map((s) => ({ s: `${s}★`, n: PUBLIC_RATING.stars[s] }));
  const fb = scenario.feedback.filter((x) => x.at <= scenario.slot);
  const vouchers = scenario.vouchers.filter((v) => v.at <= scenario.slot);
  const recovered = fb.filter((x) => x.code).length;
  const negative = fb.filter((x) => x.topic !== 'puas').length;
  const upTo = day.slots.slice(0, scenario.slot + 1);
  const ftRev = upTo.reduce((n, s) => n + s.fastTrackRevenue, 0);
  const vCost = upTo.reduce((n, s) => n + s.voucherCost, 0);
  const rows = ledger(scenario);

  return (
    <main className="page">
      <PageHead page="operasional" />
      <Block kind="obs" title="Ulasan publik" hint="Agregat TripAdvisor (snapshot). Dipisah sepenuhnya dari feedback portal simulasi di bawah.">
        <Kpi ind="C1" label="Rating publik" value={`${n1(PUBLIC_RATING.rating)} / 5`} sub={`n=${PUBLIC_RATING.reviews} ulasan`} cls="Observasi" prov={PROV.rating} testId="kpi-c1" />
        <Panel title="Distribusi bintang" ind={['C2']} prov={PROV.rating} uses={[]}>
          <ChartBox height={170} label="Distribusi bintang ulasan TripAdvisor">
            <BarChart data={stars} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="s" {...AXIS} width={34} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v} ulasan (${pct1(Number(v) / PUBLIC_RATING.reviews)})`, 'Observasi']} />
              <Bar dataKey="n" fill={CLASS_COLOR.Observasi} radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 11, fill: '#5b645c' }} />
            </BarChart>
          </ChartBox>
        </Panel>
        <SynthOr id="C3" span={1}>
          <SynthRating />
        </SynthOr>
        <SynthOr id="C4" span={1}>
          <SynthSentiment />
        </SynthOr>
        <ReviewAspectsPanel />
      </Block>

      <Block kind="sim" title={`Operasional tersimulasi · ${dateLabel(scenario.date)}, s.d. ${slotLabel(scenario.slot)}`} hint="Dari Simulator Operasional untuk tanggal simulasi terpilih. Ubah tanggal, cuaca, dan aksi di halaman simulator.">
        <div className="kpis span-4">
          <Kpi ind="O4" label="Kapasitas vs antrean" value={totalCap ? pct1(totalQ / totalCap) : '–'} sub={`${n0(totalQ)} antre · kapasitas ${n0(totalCap)}/15 mnt`} cls="Simulasi" prov={PROV.load} testId="kpi-o4" />
          <Kpi ind="C5" label="Feedback portal" value={n0(fb.length)} sub={`${negative} keluhan · simulasi`} cls="Simulasi" prov={PROV.feedback} testId="kpi-c5" />
          <Kpi ind="C7" label="Pemulihan terkirim" value={n0(recovered)} sub="e-voucher pemulihan" cls="Simulasi" prov={PROV.sim} />
          <Kpi ind="M1" label="Biaya voucher" value={rpM(vCost)} sub={`${vouchers.length} voucher terklaim`} cls="Simulasi" prov={PROV.marketing} />
          <Kpi ind="M2" label="Revenue Fast-Track" value={rpM(ftRev)} sub="tersimulasi" cls="Simulasi" prov={PROV.marketing} />
        </div>
        <Panel title="Beban antrean per zona" ind={['O3']} prov={PROV.load} uses={['zone', 'ride', 'kind']} span={2} note="Orang dalam antrean per 15 menit, dijumlah per zona usulan.">
          <ChartBox height={230} label="Garis beban antrean per zona sepanjang hari simulasi">
            <LineChart data={load} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="t" {...AXIS} minTickGap={24} />
              <YAxis {...AXIS} width={40} />
              <Tooltip {...tooltipStyle} formatter={(v, n) => [`${n0(Number(v))} orang`, ZONES[n as ZoneId]?.short ?? String(n)]} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} formatter={(v) => ZONES[v as ZoneId]?.short ?? v} />
              {zones.map((z) => (
                <Line key={z} dataKey={z} stroke={ZONE_COLOR[z]} strokeWidth={2} dot={false} isAnimationActive={false} />
              ))}
            </LineChart>
          </ChartBox>
        </Panel>
        <Panel title={`Kapasitas vs antrean · ${slotLabel(scenario.slot)}`} ind={['O4']} prov={PROV.load} uses={['zone', 'ride', 'kind']} span={2}>
          <ChartBox height={230} label="Kapasitas dan antrean per wahana pada jam terpilih">
            <BarChart data={cap} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10 }} angle={-35} textAnchor="end" height={48} />
              <YAxis {...AXIS} width={40} />
              <Tooltip {...tooltipStyle} formatter={(v, n) => [n0(Number(v)), String(n)]} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="capacity" name="Kapasitas/15 mnt (asumsi)" fill="#3a3a40" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="queue" name="Orang antre (simulasi)" fill={CLASS_COLOR.Simulasi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartBox>
        </Panel>
        <Panel title="Feedback & pemulihan portal (simulasi)" ind={['C5', 'C6', 'C7']} prov={PROV.feedback} uses={[]} span={2}>
          {fb.length === 0 ? (
            <Empty>
              Belum ada feedback. Kirim dari <a href={href('portal', query)}>Portal Pengunjung</a>.
            </Empty>
          ) : (
            <DataTable
              name="feedback-portal"
              title="Feedback portal simulasi"
              prov={PROV.feedback}
              rows={fb}
              rowKey={(x) => `${x.at}-${x.ticket}-${x.topic}`}
              searchable={false}
              columns={[
                { key: 'at', label: 'Jam', value: (x) => slotLabel(x.at) },
                { key: 'ticket', label: 'Tiket', value: (x) => x.ticket },
                { key: 'topic', label: 'Topik', value: (x) => TOPIC[x.topic] },
                { key: 'code', label: 'Pemulihan', value: (x) => x.code ?? '–' },
              ]}
            />
          )}
        </Panel>
        <Panel title="Buku aksi tersimulasi" ind={['R8', 'O6']} prov={PROV.sim} uses={[]} span={2}>
          {rows.length === 0 ? (
            <Empty>
              Belum ada aksi. Jalankan rekomendasi di <a href={href('simulator', query)}>Simulator Operasional</a>.
            </Empty>
          ) : (
            <DataTable
              name="buku-aksi"
              title="Buku aksi simulator"
              prov={PROV.sim}
              rows={rows}
              rowKey={(r) => r.id}
              searchable={false}
              columns={[
                { key: 'time', label: 'Jam', value: (r) => r.time },
                { key: 'label', label: 'Aksi / kejadian', value: (r) => r.label },
                { key: 'status', label: 'Status', value: (r) => r.status },
                { key: 'amount', label: 'Dampak Rp (S)', num: true, value: (r) => r.amountRp, render: (r) => (r.amountRp ? rpM(r.amountRp) : '–') },
              ]}
            />
          )}
        </Panel>
      </Block>
    </main>
  );
}
