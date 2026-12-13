import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { heatmap, HOURS } from '../../analytics/proxy';
import { RIDES, ZONES, type ZoneId } from '../../data/park';
import { slotLabel } from '../../engine/clock';
import { GREEN_MAX, YELLOW_MAX } from '../../engine/status';
import { useStore } from '../../state/store';
import { ChartBox, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, n1, pct1 } from '../dash/format';
import { Block, DataTable, Empty, Kpi, Panel } from '../dash/kit';
import { OfficialMap } from '../dash/OfficialMap';
import { OFF_MAP, RIDE_PHOTOS, RIDE_PINS } from '../../data/officialMap';
import { AXIS, CLASS_COLOR, GRID, SIM_DIM, ZONE_COLOR } from '../dash/palette';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { SynthOr, SynthPreference, useSynthOn } from './SynthPanels';
import { useAnalytics } from '../dash/state';

const RIDE_USES = ['zone', 'ride', 'kind'] as const;

function heatColor(v: number) {
  if (v <= GREEN_MAX) return `rgba(47,191,113,${0.18 + (v / GREEN_MAX) * 0.35})`;
  if (v <= YELLOW_MAX) return `rgba(242,182,50,${0.35 + ((v - GREEN_MAX) / (YELLOW_MAX - GREEN_MAX)) * 0.4})`;
  return `rgba(239,75,75,${Math.min(0.95, 0.5 + (v - YELLOW_MAX) / 120)})`;
}

/** Closed slots break the line instead of reading as a zero-minute wait. */
const waitOrClosed = (r?: { status: string; wait: number }) => (r && r.status !== 'black' ? r.wait : null);

export function WahanaPage() {
  const { stats, rides, filters: f, setFilters, query } = useAnalytics();
  const synthOn = useSynthOn();
  const { scenario, day, dispatch } = useStore();
  const sorted = [...stats].sort((a, b) => b.riderShare - a.riderShare);
  const heat = heatmap(scenario.params.queueScale, rides);
  const zoneRows = (Object.keys(ZONES) as ZoneId[]).map((z) => {
    const inZone = stats.filter((s) => s.ride.zone === z);
    return {
      zone: ZONES[z].short,
      indoor: inZone.filter((s) => s.ride.kind === 'indoor').reduce((n, s) => n + s.riderShare, 0) * 100,
      outdoor: inZone.filter((s) => s.ride.kind === 'outdoor').reduce((n, s) => n + s.riderShare, 0) * 100,
    };
  });
  const sel = f.ride !== 'all' ? stats.find((s) => s.ride.id === f.ride) : undefined;
  const curve = sel ? day.slots.map((s) => ({ t: slotLabel(s.slot), wait: waitOrClosed(s.rides.find((r) => r.id === sel.ride.id)) })) : [];
  const pick = (id: string) => setFilters({ ride: f.ride === id ? 'all' : id });

  return (
    <main className="page">
      <PageHead page="wahana" />
      <Block kind="obs" title="Daftar wahana" hint="Nama wahana dari peta resmi (observasi). Zona dan indoor/outdoor adalah pembagian usulan (asumsi). Klik baris untuk detail.">
        <Panel title="Master wahana" ind={['A1', 'A6']} prov={[PROV.rides, PROV.zoneAsm]} uses={[...RIDE_USES]} span={4}>
          <DataTable
            name="wahana"
            title="Daftar wahana JTP1"
            prov={PROV.rides}
            rows={rides}
            rowKey={(r) => r.id}
            onRow={(r) => pick(r.id)}
            rowClass={() => 'Observasi (nama) · Asumsi (zona, indoor/outdoor) · ilustratif (posisi)'}
            searchable={false}
            columns={[
              { key: 'name', label: 'Wahana (O)', value: (r) => r.name, render: (r) => <b>{r.name}</b> },
              { key: 'zone', label: 'Zona usulan (A)', value: (r) => ZONES[r.zone].name },
              { key: 'kind', label: 'Indoor/outdoor (A)', value: (r) => r.kind },
              { key: 'proxy', label: 'Analogi proksi (P)', value: (r) => r.proxy },
              { key: 'map', label: 'Posisi peta', value: (r) => (RIDE_PINS[r.id] ? `Ilustratif: no. ${RIDE_PINS[r.id].no} di peta resmi` : `Ilustratif: ${OFF_MAP[r.id] ?? 'tidak ada di peta resmi'}`) },
            ]}
          />
        </Panel>
      </Block>

      {sel && (
        <section className="drill" data-testid="ride-detail">
          <header>
            <div>
              <p className="crumb">Drill-through · A9</p>
              <h2>{sel.ride.name}</h2>
              <p className="muted">
                {ZONES[sel.ride.zone].name} · {sel.ride.kind} · analogi proksi {sel.ride.proxy}
              </p>
            </div>
            {RIDE_PHOTOS[sel.ride.id] && (
              <figure className="drill-photo" data-testid="drill-photo">
                <img src={RIDE_PHOTOS[sel.ride.id].src} alt={RIDE_PHOTOS[sel.ride.id].alt} loading="lazy" />
                <figcaption>
                  <a href={RIDE_PHOTOS[sel.ride.id].url} target="_blank" rel="noreferrer">
                    {RIDE_PHOTOS[sel.ride.id].credit}
                  </a>
                </figcaption>
              </figure>
            )}
            <div className="drill-actions">
              <button
                type="button"
                className="btn-icon"
                onClick={() => {
                  window.location.hash = href('simulator', query).slice(1);
                }}
              >
                Buka di simulator
              </button>
              <button type="button" className="btn-icon" onClick={() => setFilters({ ride: 'all' })} data-testid="drill-close">
                Tutup detail
              </button>
            </div>
          </header>
          {!f.showSim ? (
            <p className="block-sim-hidden" data-testid="drill-sim-hidden">
              Angka proksi dan simulasi wahana ini disembunyikan karena toggle Tampilkan simulasi nonaktif.
            </p>
          ) : (
            <>
              <div className="kpis">
                <Kpi ind="A3" label="Antrean rata-rata" value={`${n0(sel.avgWait)} mnt`} sub="pola proksi × skala" cls="Proksi" prov={PROV.proxy} testId="drill-wait" />
                <Kpi ind="A3" label="Antrean jam padat" help="Jam padat = angka P90: 9 dari 10 slot waktu antreannya lebih pendek dari angka ini." value={`${n0(sel.p90Wait)} mnt`} sub="pola proksi" cls="Proksi" prov={PROV.proxy} />
                <Kpi ind="A5" label="Keterisian kapasitas" help="Keterisian = utilisasi: penumpang dibagi kapasitas teoretis wahana." value={pct1(sel.utilization)} sub="proksi" cls="Proksi" prov={PROV.proxy} />
                <Kpi ind="A7" label="Waktu tutup" help="Waktu tutup = downtime: porsi slot jam operasional saat wahana tidak beroperasi." value={pct1(sel.downtimeShare)} sub="porsi jam operasional, proksi" cls="Proksi" prov={PROV.proxy} />
                <Kpi ind="A2" label="Porsi penumpang" help="Porsi penumpang = rider share: bagian dari seluruh penumpang wahana yang naik wahana ini." value={pct1(sel.riderShare)} sub="tersimulasi" cls="Simulasi" prov={PROV.riderShare} />
              </div>
              <Panel title={`Antrean di simulator · ${dateLabel(scenario.date)}`} ind={['A9', 'O2']} prov={PROV.sim} uses={['ride']} span={4} note="Celah pada garis = wahana tutup (mis. hujan), bukan antrean nol.">
                <ChartBox height={200} label="Antrean per 15 menit untuk wahana terpilih">
                  <LineChart data={curve} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke={GRID} vertical={false} />
                    <XAxis dataKey="t" {...AXIS} minTickGap={20} />
                    <YAxis {...AXIS} width={40} unit=" m" />
                    <ReferenceLine y={YELLOW_MAX} stroke="#f06a6a" strokeDasharray="4 4" />
                    <Tooltip {...tooltipStyle} formatter={(v) => [v == null ? 'Tutup' : `${v} mnt`, 'Antrean tersimulasi']} />
                    <Line dataKey="wait" stroke={CLASS_COLOR.Simulasi} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ChartBox>
              </Panel>
            </>
          )}
        </section>
      )}

      <Block
        kind="sim"
        title="Pola wahana dari proksi eksternal"
        hint="PortAventura World / Tivoli Gardens dipetakan ke wahana JTP1 sebagai analogi. Bukan pengukuran JTP1. Skala antrean diatur di Methodology Center."
      >
        {stats.length === 0 ? (
          <div className="span-4">
            <Empty>Tidak ada wahana untuk kombinasi filter zona, wahana, dan indoor/outdoor ini.</Empty>
          </div>
        ) : (
          <>
            <Panel title="Porsi penumpang per wahana (simulasi)" ind={['A2']} prov={PROV.riderShare} uses={[...RIDE_USES]} span={2} note="Klik batang untuk membuka detail wahana.">
              <ChartBox height={240} label="Porsi penumpang tersimulasi per wahana">
                <BarChart
                  data={sorted.map((s) => ({ id: s.ride.id, name: s.ride.name, v: s.riderShare * 100 }))}
                  layout="vertical"
                  margin={{ top: 4, right: 24, bottom: 0, left: 8 }}
                >
                  <CartesianGrid stroke={GRID} horizontal={false} />
                  <XAxis type="number" {...AXIS} unit="%" />
                  <YAxis type="category" dataKey="name" {...AXIS} width={120} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [`${n1(Number(v))}%`, 'Porsi penumpang (simulasi)']} />
                  <Bar dataKey="v" radius={[0, 4, 4, 0]} isAnimationActive={false} cursor="pointer" onClick={(_, i) => pick(sorted[i].ride.id)}>
                    {sorted.map((s) => (
                      <Cell key={s.ride.id} fill={f.ride === 'all' || f.ride === s.ride.id ? CLASS_COLOR.Simulasi : SIM_DIM} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Peta porsi penumpang" ind={['A2', 'A1']} prov={[PROV.riderShare, PROV.rides]} uses={[...RIDE_USES]} span={2} testId="rider-map" note="Ukuran titik = porsi penumpang (simulasi). Posisi dari peta resmi, ilustratif. Klik untuk drill-through.">
              <OfficialMap
                testId="rider-omap"
                items={sorted.map((s) => ({ id: s.ride.id, name: s.ride.name, value: `${n1(s.riderShare * 100)}%`, tone: 'neutral', weight: s.riderShare / Math.max(0.01, sorted[0]?.riderShare ?? 1) }))}
                selected={f.ride}
                onPick={pick}
              />
            </Panel>
            <Panel title="Antrean biasa vs jam padat" ind={['A3']} prov={PROV.proxy} uses={[...RIDE_USES]} span={2}>
              <ChartBox height={240} label="Antrean biasa dan jam padat per wahana dari proksi">
                <BarChart
                  data={stats.map((s) => ({ name: s.ride.name, avg: Math.round(s.avgWait), p90: Math.round(s.p90Wait) }))}
                  margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10 }} angle={-35} textAnchor="end" height={48} tickFormatter={(v: string) => v.split(' ')[0]} />
                  <YAxis {...AXIS} width={36} unit="m" />
                  <ReferenceLine y={YELLOW_MAX} stroke="#f06a6a" strokeDasharray="4 4" />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v} mnt`, String(n)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="avg" name="Biasa (proksi)" fill={CLASS_COLOR.Proksi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="p90" name="Jam padat (proksi)" fill="#5b3f8f" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel
              title="Heatmap pola antrean jam × wahana"
              ind={['A4']}
              prov={PROV.proxy}
              uses={[...RIDE_USES]}
              span={4}
              note={`Menit antrean, pola proksi × skala antrean ${n1(scenario.params.queueScale)}. Hijau ≤${GREEN_MAX}, kuning ≤${YELLOW_MAX}, merah >${YELLOW_MAX}.`}
            >
              <div className="heat" style={{ gridTemplateColumns: `minmax(110px, 160px) repeat(${HOURS.length}, minmax(34px, 1fr))` }} data-testid="heatmap">
                <span />
                {HOURS.map((h) => (
                  <span key={h} className="heat-h num">
                    {h}
                  </span>
                ))}
                {heat.map((row) => (
                  <div key={row.ride.id} className="heat-row" style={{ display: 'contents' }}>
                    <button type="button" className="heat-name" onClick={() => pick(row.ride.id)}>
                      {row.ride.name}
                    </button>
                    {row.cells.map((v, i) => (
                      <span key={i} className="heat-cell num" style={{ background: heatColor(v) }} title={`${row.ride.name} ${HOURS[i]}: ${Math.round(v)} mnt (proksi)`}>
                        {Math.round(v)}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title="Seberapa penuh kapasitas wahana" ind={['A5']} prov={PROV.proxy} uses={[...RIDE_USES]}>
              <ChartBox height={220} label="Keterisian kapasitas per wahana dari proksi">
                <BarChart
                  data={stats.map((s) => ({ name: s.ride.name.split(' ')[0], v: Math.round(s.utilization * 1000) / 10 }))}
                  margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10 }} angle={-35} textAnchor="end" height={48} />
                  <YAxis {...AXIS} width={34} unit="%" domain={[0, 100]} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'Keterisian (proksi)']} />
                  <Bar dataKey="v" fill={CLASS_COLOR.Proksi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Seberapa sering wahana tutup" ind={['A7']} prov={PROV.proxy} uses={[...RIDE_USES]}>
              <ChartBox height={220} label="Porsi waktu tutup per wahana dari proksi">
                <BarChart
                  data={stats.map((s) => ({ name: s.ride.name.split(' ')[0], v: Math.round(s.downtimeShare * 1000) / 10 }))}
                  margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="name" {...AXIS} interval={0} tick={{ fontSize: 10 }} angle={-35} textAnchor="end" height={48} />
                  <YAxis {...AXIS} width={34} unit="%" />
                  <Tooltip {...tooltipStyle} formatter={(v) => [`${v}%`, 'Waktu tutup (proksi)']} />
                  <Bar dataKey="v" fill="#a98bf0" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel
              title="Kategori wahana & indoor/outdoor"
              ind={['A6', 'A2']}
              prov={[PROV.zoneAsm, PROV.riderShare]}
              uses={[...RIDE_USES]}
              span={2}
              note="Porsi penumpang tersimulasi per zona usulan, dipisah indoor dan outdoor."
            >
              <ChartBox height={220} label="Porsi penumpang per zona usulan, indoor dan outdoor">
                <BarChart data={zoneRows} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="zone" {...AXIS} />
                  <YAxis {...AXIS} width={34} unit="%" />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [`${n1(Number(v))}%`, String(n)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="outdoor"
                    name="Outdoor"
                    stackId="z"
                    fill={ZONE_COLOR.A}
                    isAnimationActive={false}
                    cursor="pointer"
                    onClick={(_, i) => setFilters({ zone: (Object.keys(ZONES) as ZoneId[])[i], ride: 'all' })}
                  />
                  <Bar
                    dataKey="indoor"
                    name="Indoor"
                    stackId="z"
                    fill={ZONE_COLOR.C}
                    isAnimationActive={false}
                    cursor="pointer"
                    onClick={(_, i) => setFilters({ zone: (Object.keys(ZONES) as ZoneId[])[i], ride: 'all' })}
                  />
                </BarChart>
              </ChartBox>
            </Panel>
          </>
        )}
      </Block>

      <Block kind={synthOn ? 'synth' : 'pending'} title="Preferensi pengunjung">
        <SynthOr id="A8">
          <SynthPreference />
        </SynthOr>
        <div className="panel span-2 aside-note">
          <p>
            Semua {RIDES.length} wahana dianalisis dengan analogi proksi. Tanggal simulator saat ini {dateLabel(scenario.date)}.{' '}
            <button type="button" className="link" onClick={() => dispatch({ type: 'queue_preset', preset: 'tinggi' })}>
              Coba skala antrean Tinggi
            </button>
          </p>
        </div>
      </Block>
    </main>
  );
}
