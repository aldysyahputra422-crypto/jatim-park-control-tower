import { useMemo, useState } from 'react';
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_LABEL } from '../../analytics/calendar';
import type { SimDay } from '../../analytics/distribution';
import { DOW, MONTHS } from '../../analytics/filters';
import { FORECAST_REQUIREMENTS, yoy } from '../../analytics/projection';
import { TICKETS } from '../../data/park';
import { slotLabel } from '../../engine/clock';
import { useStore } from '../../state/store';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, n1, pctSigned } from '../dash/format';
import { Icon } from '../dash/icons';
import { Block, DAILY_DIMS, DataTable, Empty, Panel, Seg } from '../dash/kit';
import { AXIS, BAND, CLASS_COLOR, GRID, SERIES } from '../dash/palette';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';
import { useActuals } from '../../analytics/actualStore';
import { RevisitPanel, SurveyProfilePanel } from './ProxyPanels';
import { SynthDemographics, SynthOr, SynthOrigin, SynthRevisit, useSynthOn } from './SynthPanels';

type Gran = 'harian' | 'mingguan' | 'bulanan';

function weekOf(date: string) {
  return Math.floor((Date.parse(date) - Date.parse('2023-01-01')) / 86_400_000 / 7) + 1;
}

/** Aggregates the active-parameter series and the Datar–Tajam band over the same filtered dates. */
function series(days: SimDay[], presetYears: Record<'datar' | 'moderat' | 'tajam', SimDay[]>, gran: Gran, actual: Map<string, number>) {
  const keyOf = (d: SimDay) => (gran === 'harian' ? d.date : gran === 'mingguan' ? `M${String(weekOf(d.date)).padStart(2, '0')}` : MONTHS[d.month - 1]);
  const idx = new Map(presetYears.datar.map((d, i) => [d.date, i]));
  const rows = new Map<string, { key: string; v: number; datar: number; tajam: number; moderat: number; act: number; actDays: number; days: number }>();
  for (const d of days) {
    const k = keyOf(d);
    const i = idx.get(d.date)!;
    const r = rows.get(k) ?? { key: k, v: 0, datar: 0, tajam: 0, moderat: 0, act: 0, actDays: 0, days: 0 };
    r.v += d.visitors;
    r.days++;
    const a = actual.get(d.date);
    if (a !== undefined) (r.act += a), r.actDays++;
    r.datar += presetYears.datar[i].visitors;
    r.moderat += presetYears.moderat[i].visitors;
    r.tajam += presetYears.tajam[i].visitors;
    rows.set(k, r);
  }
  // Actuals are drawn only for buckets the upload covers completely, so partial months are never under-counted.
  return [...rows.values()].map((r) => ({
    ...r,
    a: r.actDays === r.days && r.days > 0 ? r.act : undefined,
    band: [Math.min(r.datar, r.tajam, r.moderat), Math.max(r.datar, r.tajam, r.moderat)] as [number, number],
  }));
}

export function PengunjungPage() {
  const { days, presetYears, dailyOk, filters: f, proj, rev, query } = useAnalytics();
  const { scenario, dispatch } = useStore();
  const [gran, setGran] = useState<Gran>('bulanan');
  const actuals = useActuals();
  const synthOn = useSynthOn();
  const actualMap = useMemo(() => new Map((actuals?.rows ?? []).map((r) => [r.date, r.visitors])), [actuals]);
  const data = useMemo(() => series(days, presetYears, gran, actualMap), [days, presetYears, gran, actualMap]);
  const hasActual = data.some((r) => r.a !== undefined);
  const anyActual = days.some((d) => actualMap.has(d.date));
  // Observations with no neighbour on either side form no line segment, so they are drawn as dots.
  const isolatedDot = (p: { cx?: number; cy?: number; index?: number }) => {
    const i = p.index ?? -1;
    const lone = data[i]?.a !== undefined && data[i - 1]?.a === undefined && data[i + 1]?.a === undefined;
    return lone && p.cx !== undefined && p.cy !== undefined ? <circle key={i} cx={p.cx} cy={p.cy} r={2.5} fill={CLASS_COLOR.Observasi} /> : <g key={i} />;
  };
  const granSeg = (
    <Seg<Gran>
      label="Granularitas"
      testId="gran"
      value={gran}
      onChange={setGran}
      options={[
        { v: 'harian', l: 'Harian' },
        { v: 'mingguan', l: 'Mingguan' },
        { v: 'bulanan', l: 'Bulanan' },
      ]}
    />
  );
  const segments = useMemo(
    () =>
      MONTHS.map((label, i) => {
        const rows = rev.filter((r) => Number(r.date.slice(5, 7)) === i + 1);
        return { label, ...Object.fromEntries(TICKETS.map((t) => [t.id, Math.round(rows.reduce((n, r) => n + r.counts[t.id], 0))])) };
      }).filter((_, i) => days.some((d) => d.month === i + 1)),
    [rev, days],
  );
  const openSim = (d: SimDay) => {
    dispatch({ type: 'sim_date_set', date: d.date });
    window.location.hash = href('simulator', query).slice(1);
  };
  const buses = scenario.buses;

  return (
    <main className="page">
      <PageHead page="pengunjung" />
      <Block kind="obs" title="Observasi tahunan" hint="Total tahunan JTP1 (BPS via S01). 2018 terekonstruksi.">
        <Panel title="Pengunjung & pertumbuhan YoY" ind={['V1', 'V2']} prov={PROV.annual} uses={['year']} span={2}>
          <DataTable
            name="pengunjung-tahunan"
            title="Pengunjung tahunan JTP1 (observasi)"
            prov={PROV.annual}
            rows={yoy().filter((r) => r.year >= f.yearFrom && r.year <= f.yearTo)}
            rowKey={(r) => String(r.year)}
            rowClass={(r) => (r.reconstructed ? 'Observasi · B · terekonstruksi' : 'Observasi · B')}
            searchable={false}
            columns={[
              { key: 'year', label: 'Tahun', value: (r) => r.year },
              { key: 'visitors', label: 'Pengunjung', num: true, value: (r) => r.visitors, render: (r) => n0(r.visitors) },
              {
                key: 'change',
                label: 'YoY',
                num: true,
                value: (r) => (r.change === null ? null : Math.round(r.change * 1000) / 10),
                render: (r) => (r.change === null ? '–' : pctSigned(r.change)),
              },
              {
                key: 'status',
                label: 'Status',
                value: (r) => (r.reconstructed ? 'Terekonstruksi dari "403,96"' : 'Observasi'),
                render: (r) => (r.reconstructed ? <span className="tagx warn">Terekonstruksi</span> : <span className="tagx">Observasi</span>),
              },
            ]}
          />
        </Panel>
        <Panel
          title="Proyeksi skenario 2024–2026"
          ind={['V5']}
          prov={[PROV.annual, PROV.projection]}
          uses={[]}
          span={2}
          note="Garis padat = observasi. Garis putus = skenario (parameter di Methodology Center)."
        >
          <ChartBox height={230} label="Observasi tahunan dan tiga skenario proyeksi">
            <LineChart data={proj} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="year" {...AXIS} />
              <YAxis {...AXIS} width={58} tickFormatter={(v) => `${Math.round(v / 1000)} rb`} />
              <Tooltip {...tooltipStyle} formatter={(v, name) => [n0(Number(v)), String(name)]} />
              <Line dataKey="observed" name="Observasi" stroke={CLASS_COLOR.Observasi} strokeWidth={2.5} isAnimationActive={false} dot={{ r: 3 }} connectNulls={false} />
              {f.showSim && <Line dataKey="turun" name="Skenario turun" stroke="#f06a6a" strokeDasharray="5 4" isAnimationActive={false} dot={false} />}
              {f.showSim && <Line dataKey="datar" name="Skenario datar" stroke="#8e8e96" strokeDasharray="5 4" isAnimationActive={false} dot={false} />}
              {f.showSim && <Line dataKey="naik" name="Skenario naik" stroke={CLASS_COLOR.Simulasi} strokeDasharray="5 4" isAnimationActive={false} dot={false} />}
            </LineChart>
          </ChartBox>
          <Legend2
            items={[
              { color: CLASS_COLOR.Observasi, label: 'Observasi' },
              ...(f.showSim
                ? [
                    { color: '#f06a6a', label: `Turun ${pctSigned(scenario.params.projDown)} (2024)`, dashed: true },
                    { color: '#8e8e96', label: 'Datar', dashed: true },
                    { color: CLASS_COLOR.Simulasi, label: `Naik ${pctSigned(scenario.params.projUp)}/th`, dashed: true },
                  ]
                : []),
            ]}
          />
          <div className="locked" data-testid="forecast-locked">
            <Icon name="lock" size={15} />
            <div>
              <b>Forecast statistik: terkunci</b>
              <p>Dibuka setelah syarat berikut terpenuhi. Angka akurasi dari penelitian lain tidak dipakai sebagai akurasi dashboard ini.</p>
              <ul>
                {FORECAST_REQUIREMENTS.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      </Block>

      {!f.showSim && dailyOk && anyActual && (
        <Block kind="obs" title="Data aktual unggahan" hint="Simulasi disembunyikan; hanya data harian unggahan pengguna yang ditampilkan.">
          <Panel title="Pengunjung aktual (unggahan)" ind={['V3']} prov={PROV.actual} uses={DAILY_DIMS} span={4} testId="visitors-actual-only" actions={granSeg}>
            {!hasActual ? (
              <Empty>Data unggahan tidak menutup satu periode {gran === 'bulanan' ? 'bulan' : 'minggu'} penuh. Pilih granularitas Harian.</Empty>
            ) : (
            <ChartBox height={240} label="Pengunjung aktual unggahan">
              <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="key" {...AXIS} minTickGap={24} tickFormatter={(k) => (gran === 'harian' ? String(k).slice(5) : String(k))} />
                <YAxis {...AXIS} width={52} tickFormatter={(v) => (v >= 1000 ? `${n1(v / 1000)} rb` : String(v))} />
                <Tooltip {...tooltipStyle} formatter={(v) => [n0(Number(v)), 'Aktual (unggahan)']} />
                <Line dataKey="a" name="Aktual (unggahan)" stroke={CLASS_COLOR.Observasi} strokeWidth={2.2} dot={gran !== 'harian' ? true : isolatedDot} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ChartBox>
            )}
            <Legend2 items={[{ color: CLASS_COLOR.Observasi, label: 'Observasi · data unggahan' }]} />
          </Panel>
        </Block>
      )}

      <Block
        kind="sim"
        title="Distribusi pengunjung 2023 tersimulasi"
        hint="w = B·E·R, total dikunci 737.650 dengan largest-remainder. Pita = rentang preset Datar–Tajam pada tanggal yang sama."
      >
        {!dailyOk ? (
          <div className="span-4">
            <Empty>Data harian hanya ada untuk 2023. Perluas filter tahun sampai 2023.</Empty>
          </div>
        ) : (
          <>
            <Panel
              title={hasActual ? 'Pengunjung aktual vs simulasi' : 'Pengunjung tersimulasi'}
              ind={['V3']}
              prov={hasActual ? [PROV.actual, PROV.daily] : PROV.daily}
              testId="visitors-daily"
              uses={DAILY_DIMS}
              span={4}
              actions={granSeg}
            >
              <ChartBox height={260} label="Pengunjung tersimulasi dengan pita skenario">
                <ComposedChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="key" {...AXIS} minTickGap={24} tickFormatter={(k) => (gran === 'harian' ? String(k).slice(5) : String(k))} />
                  <YAxis {...AXIS} width={52} tickFormatter={(v) => (v >= 1000 ? `${n1(v / 1000)} rb` : String(v))} />
                  <Tooltip {...tooltipStyle} formatter={(v, name) => [Array.isArray(v) ? `${n0(Number(v[0]))}–${n0(Number(v[1]))}` : n0(Number(v)), String(name)]} />
                  <Area dataKey="band" name="Rentang Datar–Tajam" fill={BAND} stroke="none" fillOpacity={0.6} isAnimationActive={false} />
                  <Line dataKey="v" name="Parameter aktif" stroke={CLASS_COLOR.Simulasi} strokeWidth={2} strokeDasharray={hasActual ? '5 4' : undefined} dot={data.length < 3} isAnimationActive={false} />
                  {hasActual && <Line dataKey="a" name="Aktual (unggahan)" stroke={CLASS_COLOR.Observasi} strokeWidth={2.2} dot={gran !== 'harian' ? true : isolatedDot} connectNulls={false} isAnimationActive={false} />}
                </ComposedChart>
              </ChartBox>
              <Legend2
                items={[
                  ...(hasActual ? [{ color: CLASS_COLOR.Observasi, label: 'Observasi · data unggahan' }] : []),
                  { color: CLASS_COLOR.Simulasi, label: 'Simulasi · parameter aktif', dashed: hasActual },
                  { color: BAND, label: 'Rentang preset Datar–Tajam', band: true },
                ]}
              />
            </Panel>
            <Panel title="Segmen tiket tersimulasi per bulan" ind={['V6']} prov={PROV.segment} uses={[...DAILY_DIMS, 'ticket']} span={2}>
              <ChartBox height={240} label="Batang bertumpuk segmen tiket per bulan">
                <BarChart data={segments} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis {...AXIS} width={58} tickFormatter={(v) => `${Math.round(v / 1000)} rb`} />
                  <Tooltip {...tooltipStyle} formatter={(v, name) => [n0(Number(v)), String(name)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  {TICKETS.map((t, i) => (
                    <Bar key={t.id} dataKey={t.id} name={t.short} stackId="s" fill={SERIES[i]} isAnimationActive={false} />
                  ))}
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel
              title="Rombongan bus di simulator"
              ind={['V10']}
              prov={PROV.bus}
              uses={[]}
              span={2}
              note={`Tanggal simulator ${dateLabel(scenario.date)} · ${n0(scenario.dayVisitors)} pengunjung tersimulasi`}
            >
              {buses.length === 0 ? (
                <Empty>
                  Belum ada bus. Tambahkan di <a href={href('simulator', query)}>Simulator Operasional</a>.
                </Empty>
              ) : (
                <div className="tscroll">
                  <table className="dt compact" data-testid="bus-table">
                    <thead>
                      <tr>
                        <th>Jam tiba</th>
                        <th className="num">Bus</th>
                        <th className="num">Orang</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buses.map((b, i) => (
                        <tr key={i}>
                          <td className="num">{slotLabel(b.at)}</td>
                          <td className="num">{b.count}</td>
                          <td className="num">{n0(b.count * scenario.settings.busSize)}</td>
                          <td>{b.cancelledAt !== undefined ? `Dibatalkan ${slotLabel(b.cancelledAt)}` : 'Tiba'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <Panel
              title="Tabel harian tersimulasi"
              ind={['V3', 'T3']}
              prov={PROV.daily}
              uses={DAILY_DIMS}
              span={4}
              note="Klik baris untuk membuka tanggal itu di Simulator Operasional."
            >
              <DataTable
                name="harian-2023"
                title="Pengunjung harian 2023 tersimulasi"
                prov={PROV.daily}
                rows={days}
                rowKey={(d) => d.date}
                onRow={openSim}
                testId="table-harian"
                columns={[
                  { key: 'date', label: 'Tanggal', value: (d) => d.date },
                  { key: 'dow', label: 'Hari', value: (d) => DOW[d.dow] },
                  { key: 'calendar', label: 'Kategori kalender asli', value: (d) => d.calendar.map((c) => CATEGORY_LABEL[c]).join(' + ') },
                  { key: 'model', label: 'Kategori model', value: (d) => CATEGORY_LABEL[d.category] },
                  { key: 'rain', label: 'Hujan 08–16 (mm, K)', num: true, value: (d) => d.rainMm, render: (d) => n1(d.rainMm) },
                  { key: 'w', label: 'B·E·R', num: true, value: (d) => Math.round(d.weight * 1000) / 1000, render: (d) => `${n1(d.b)}·${n1(d.e)}·${n1(d.r)}` },
                  { key: 'price', label: 'Tipe harga', value: (d) => (d.priceType === 'weekend' ? 'Weekend/libur' : 'Weekday') },
                  { key: 'visitors', label: 'Pengunjung (S)', num: true, value: (d) => d.visitors, render: (d) => n0(d.visitors) },
                ]}
              />
            </Panel>
          </>
        )}
      </Block>

      <Block kind={synthOn ? 'synth' : 'pending'} title="Profil pengunjung" hint={synthOn ? 'Data POS/CRM pengelola tidak publik, jadi panel diisi data sintetis berlabel Simulasi. Matikan "Tampilkan simulasi" untuk melihat slot terkunci. Survei akademik = Proksi eksternal.' : 'Data POS/CRM pengelola tidak publik, jadi panel terkunci tetap ada. Survei akademik di sampingnya hanya gambaran kasar (Proksi eksternal).'}>
        <SynthOr id="V7" span={1}>
          <SynthDemographics span={2} />
        </SynthOr>
        <SynthOr id="V8" span={1}>
          <SynthOrigin span={2} />
        </SynthOr>
        <SynthOr id="V9" span={1}>
          <SynthRevisit span={2} />
        </SynthOr>
        <SurveyProfilePanel />
        <RevisitPanel />
      </Block>
    </main>
  );
}
