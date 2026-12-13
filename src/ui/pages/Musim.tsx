import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_LABEL, type Category } from '../../analytics/calendar';
import { byCategory, byDow, calendarCounts, MONTHS } from '../../analytics/filters';
import { RAIN_BINS, RAIN_BINS_NOTE } from '../../analytics/proxy';
import { useStore } from '../../state/store';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { dateLabel, n0, n1 } from '../dash/format';
import { Block, DAILY_DIMS, DataTable, Empty, Panel } from '../dash/kit';
import { AXIS, CATEGORY_COLOR, CLASS_COLOR, GRID, PRESET_COLOR } from '../dash/palette';
import { PRESET_LABEL, type PresetId } from '../../analytics/params';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { SynthCampaigns, SynthChannels, SynthOr, useSynthOn } from './SynthPanels';
import { useAnalytics } from '../dash/state';

export function MusimPage() {
  const { year, days, presetYears, filters: f, setFilters, dailyOk, query } = useAnalytics();
  const synthOn = useSynthOn();
  const { scenario, dispatch } = useStore();
  const shown = new Set(days.map((d) => d.date));
  const counts = calendarCounts(year);
  const dow = useMemo(() => {
    const per = (Object.keys(presetYears) as PresetId[]).map((id) => byDow(presetYears[id].filter((d) => shown.has(d.date))));
    return per[0].map((r, i) => ({ label: r.label, datar: per[0][i].avg, moderat: per[1][i].avg, tajam: per[2][i].avg }));
  }, [presetYears, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const ordinary = (weekend: boolean, label: string) => {
    const ds = days.filter((d) => d.category === 'biasa' && d.weekend === weekend);
    const visitors = ds.reduce((n, d) => n + d.visitors, 0);
    return { category: 'biasa' as const, weekend, label, days: ds.length, visitors, avg: ds.length ? visitors / ds.length : 0 };
  };
  const cats = byCategory(days).flatMap((c) =>
    c.category === 'biasa' ? [ordinary(false, 'Hari kerja biasa'), ordinary(true, 'Weekend biasa')] : [{ ...c, weekend: false }],
  );
  const rainMonths = MONTHS.map((label, i) => {
    const ds = year.filter((d) => d.month === i + 1);
    return { label, rainy: ds.filter((d) => d.rainy).length, mm: ds.reduce((n, d) => n + d.rainMm, 0) / ds.length };
  });
  const bins = RAIN_BINS.filter((b) => b.facility === 'PortAventura World');
  const drill = (date: string) => {
    dispatch({ type: 'sim_date_set', date });
    window.location.hash = href('simulator', query).slice(1);
  };

  return (
    <main className="page">
      <PageHead page="musim" />
      <Block kind="obs" title="Kalender & cuaca 2023" hint="Tanggal libur dari SKB dan kalender pendidikan Jatim (observasi). Hujan dari reanalysis ERA5 (konteks termodelkan).">
        <Panel title="Kalender 2023 · kategori kalender asli vs kategori model" ind={['T3', 'T4']} prov={PROV.calendar} uses={DAILY_DIMS} span={3} note="Klik tanggal untuk membuka simulator. Garis bawah = hari hujan termodelkan. Hari di luar filter dibuat pudar.">
          <div className="cal" data-testid="calendar">
            {MONTHS.map((m, mi) => {
              const ds = year.filter((d) => d.month === mi + 1);
              const lead = ds[0].dow;
              return (
                <div key={m} className={`cal-m ${f.month === mi + 1 ? 'on' : ''}`}>
                  <button type="button" className="cal-title" onClick={() => setFilters({ month: f.month === mi + 1 ? null : mi + 1 })}>
                    {m}
                  </button>
                  <div className="cal-grid">
                    {['M', 'S', 'S', 'R', 'K', 'J', 'S'].map((x, i) => (
                      <span key={`h${i}`} className="cal-dow">
                        {x}
                      </span>
                    ))}
                    {Array.from({ length: lead }, (_, i) => (
                      <span key={`e${i}`} />
                    ))}
                    {ds.map((d) => (
                      <button
                        type="button"
                        key={d.date}
                        className={`cal-d ${shown.has(d.date) ? '' : 'off'} ${d.rainy ? 'rain' : ''} ${d.weekend ? 'we' : ''} ${scenario.date === d.date ? 'sel' : ''}`}
                        style={{ background: CATEGORY_COLOR[d.category] }}
                        title={`${dateLabel(d.date)} · kalender: ${d.calendar.map((c) => CATEGORY_LABEL[c]).join(' + ')} · model: ${CATEGORY_LABEL[d.category]}${d.rainy ? ` · hujan ${n1(d.rainMm)} mm (K)` : ''} · ${n0(d.visitors)} pengunjung (S)`}
                        onClick={() => drill(d.date)}
                        data-testid={`cal-${d.date}`}
                      >
                        {Number(d.date.slice(8))}
                        {d.calendar.length > 1 && <i className="cal-multi" />}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="cal-legend">
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
              <span key={c}>
                <i style={{ background: CATEGORY_COLOR[c] }} />
                {CATEGORY_LABEL[c]}
              </span>
            ))}
            <span>
              <i className="multi" /> &gt;1 kategori kalender
            </span>
          </div>
        </Panel>
        <Panel title="Jumlah hari per kategori" ind={['T4']} prov={PROV.calendar} uses={[]} testId="cat-counts">
          <div className="tscroll">
            <table className="dt compact">
              <thead>
                <tr>
                  <th>Kategori</th>
                  <th className="num">Kalender asli</th>
                  <th className="num">Dipakai model</th>
                </tr>
              </thead>
              <tbody>
                {counts.map((c) => (
                  <tr key={c.category}>
                    <td>
                      <i className="dot" style={{ background: CATEGORY_COLOR[c.category] }} /> {c.label}
                    </td>
                    <td className="num">{c.calendar}</td>
                    <td className="num" data-testid={`model-count-${c.category}`}>
                      {c.model}
                    </td>
                  </tr>
                ))}
                <tr className="total">
                  <td>Total hari model</td>
                  <td className="num">–</td>
                  <td className="num">{counts.reduce((n, c) => n + c.model, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted small">Model memakai satu kategori per hari: Lebaran → Nataru → libur nasional → cuti bersama → libur sekolah → Ramadan. Kalender asli bisa lebih dari satu.</p>
        </Panel>
        <Panel title="Peluang hujan per bulan, Batu (model cuaca)" ind={['T5']} prov={PROV.rain} uses={[]} span={2} note={`Hari hujan = ≥${n1(scenario.params.rainThresholdMm)} mm pada jam 08–16 (ambang diatur di Methodology Center).`}>
          <ChartBox height={210} label="Hari hujan per bulan dari reanalysis ERA5">
            <BarChart data={rainMonths} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="label" {...AXIS} />
              <YAxis {...AXIS} width={30} allowDecimals={false} />
              <Tooltip {...tooltipStyle} formatter={(v, n) => [n === 'rainy' ? `${v} hari` : `${n1(Number(v))} mm`, n === 'rainy' ? 'Hari hujan (K)' : 'Rata-rata mm/hari (K)']} />
              <Bar dataKey="rainy" fill={CLASS_COLOR['Konteks termodelkan']} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartBox>
        </Panel>
        <Panel title="Hujan vs kunjungan (proksi)" ind={['T6']} prov={PROV.rainProxy} uses={[]} span={2} note={RAIN_BINS_NOTE}>
          <ChartBox height={210} label="Indeks kunjungan menurut curah hujan pada dataset proksi">
            <BarChart data={bins} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="bin" {...AXIS} unit=" mm" />
              <YAxis {...AXIS} width={36} domain={[0.6, 1.1]} />
              <Tooltip {...tooltipStyle} formatter={(v) => [n1(Number(v) * 100) + '%', 'Indeks kunjungan (proksi)']} />
              <Bar dataKey="index" fill={CLASS_COLOR.Proksi} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartBox>
        </Panel>
      </Block>

      <Block kind="sim" title="Pola musiman tersimulasi" hint="Bentuk distribusi bergantung preset; total tetap 737.650.">
        {!dailyOk ? (
          <div className="span-4">
            <Empty>Pola musiman membutuhkan simulasi harian 2023.</Empty>
          </div>
        ) : (
          <>
            <Panel title="Rata-rata per hari dalam minggu, tiga preset" ind={['T1']} prov={[PROV.dow, PROV.daily]} uses={DAILY_DIMS} span={2}>
              <ChartBox height={220} label="Rata-rata pengunjung tersimulasi per hari dalam minggu untuk tiga preset">
                <BarChart data={dow} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  <YAxis {...AXIS} width={44} />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [n0(Number(v)), String(n)]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  {(Object.keys(PRESET_COLOR) as PresetId[]).map((id) => (
                    <Bar key={id} dataKey={id} name={PRESET_LABEL[id]} fill={PRESET_COLOR[id]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  ))}
                </BarChart>
              </ChartBox>
            </Panel>
            <Panel title="Rata-rata per kategori model" ind={['T2', 'T4']} prov={PROV.daily} uses={DAILY_DIMS} span={2} note="Klik batang untuk memfilter kategori (dasar: kategori model). Weekend biasa tidak punya filter sendiri; pakai filter Weekend.">
              <ChartBox height={220} label="Rata-rata pengunjung tersimulasi per kategori model">
                <BarChart
                  data={cats}
                  margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" {...AXIS} interval={0} tick={{ fontSize: 10 }} />
                  <YAxis {...AXIS} width={44} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [n0(Number(v)), 'Rata-rata/hari (S)']} />
                  <Bar dataKey="avg" radius={[4, 4, 0, 0]} isAnimationActive={false} cursor="pointer" onClick={(_, i) => {
                    const c = cats[i];
                    if (!(c.category === 'biasa' && c.weekend)) setFilters({ tags: [c.category], tagBasis: 'model' });
                  }}>
                    {cats.map((c) => (
                      <Cell key={c.label} fill={CLASS_COLOR.Simulasi} fillOpacity={c.category === 'biasa' ? 0.45 : 1} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartBox>
              <Legend2 items={[{ color: CLASS_COLOR.Simulasi, label: 'Simulasi · parameter aktif' }]} />
            </Panel>
            <Panel title="Hari hujan termodelkan dalam filter" ind={['T5', 'V3']} prov={[PROV.rain, PROV.daily]} uses={DAILY_DIMS} span={4}>
              <DataTable
                name="hari-hujan"
                title="Hari hujan termodelkan 2023"
                prov={PROV.rain}
                rows={days.filter((d) => d.rainy)}
                rowKey={(d) => d.date}
                onRow={(d) => drill(d.date)}
                pageSize={8}
                rowClass={() => 'Hujan: Konteks termodelkan · Pengunjung: Simulasi'}
                columns={[
                  { key: 'date', label: 'Tanggal', value: (d) => d.date },
                  { key: 'mm', label: 'Hujan 08–16 mm (K)', num: true, value: (d) => d.rainMm, render: (d) => n1(d.rainMm) },
                  { key: 'cal', label: 'Kategori kalender asli', value: (d) => d.calendar.map((c) => CATEGORY_LABEL[c]).join(' + ') },
                  { key: 'r', label: 'Faktor hujan R (A)', num: true, value: (d) => d.r },
                  { key: 'v', label: 'Pengunjung (S)', num: true, value: (d) => d.visitors, render: (d) => n0(d.visitors) },
                ]}
              />
            </Panel>
          </>
        )}
      </Block>

      <Block kind={synthOn ? 'synth' : 'pending'} title="Pemasaran">
        <SynthOr id="M3">
          <SynthChannels />
        </SynthOr>
        <SynthOr id="M4">
          <SynthCampaigns />
        </SynthOr>
      </Block>
    </main>
  );
}
