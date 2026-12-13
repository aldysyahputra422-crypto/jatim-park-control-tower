import { useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, XAxis, YAxis } from 'recharts';
import { toPng } from 'html-to-image';
import { useActuals } from '../../analytics/actualStore';
import { compareToSim } from '../../analytics/actuals';
import { CATEGORY_LABEL } from '../../analytics/calendar';
import { CLASS_INFO, type DataClass } from '../../analytics/classes';
import { byMonth, DAY_TAG_LABEL, MONTHS, type Filters } from '../../analytics/filters';
import { INDICATORS } from '../../analytics/indicators';
import { ANNUAL_VISITORS } from '../../analytics/observed';
import { SOURCES } from '../../analytics/sources';
import { RIDES, ZONES } from '../../data/park';
import { n0, n1, pct1, pctSigned, rpM } from '../dash/format';
import { Icon } from '../dash/icons';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';
import { AccessGrid } from '../dash/viz';

/** Class colours tuned for a white sheet (print and PNG). */
const INK: Record<DataClass, string> = {
  Observasi: '#111114',
  'Konteks termodelkan': '#2f8f86',
  Prakiraan: '#2f7fb8',
  Proksi: '#7d5fc7',
  Asumsi: '#9a7a35',
  Simulasi: '#5562d6',
  Pending: '#9a9aa2',
};
const AX = { tick: { fontSize: 10, fill: '#6b6b73' }, axisLine: false, tickLine: false } as const;

function describe(f: Filters): string {
  const parts = [`Tahun ${f.yearFrom}–${f.yearTo}`];
  if (f.dateFrom !== '2023-01-01' || f.dateTo !== '2023-12-31') parts.push(`harian ${f.dateFrom} s.d. ${f.dateTo}`);
  if (f.month) parts.push(`bulan ${MONTHS[f.month - 1]}`);
  if (f.tags.length) parts.push(f.tags.map((t) => DAY_TAG_LABEL[t]).join(', '));
  if (f.zone !== 'all') parts.push(ZONES[f.zone]?.name ?? `Zona ${f.zone}`);
  if (f.ride !== 'all') parts.push(RIDES.find((r) => r.id === f.ride)?.name ?? f.ride);
  if (f.kind !== 'all') parts.push(f.kind);
  if (!f.showSim) parts.push('simulasi disembunyikan');
  return parts.join(' · ');
}

function Tag({ cls, text }: { cls: DataClass; text?: string }) {
  return (
    <span className="b-tag">
      <i style={{ background: INK[cls] }} />
      {text ?? CLASS_INFO[cls].label}
    </span>
  );
}

export function BriefPage() {
  const { filters: f, days, revSum, stats, dailyOk, query } = useAnalytics();
  const actuals = useActuals();
  const sheet = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<'idle' | 'png' | 'error'>('idle');
  const showSim = f.showSim && dailyOk;
  // Accuracy scores compare against the simulation, so they follow the simulation toggle.
  const acc = actuals && showSim ? compareToSim(actuals.rows, days) : null;

  const y23 = ANNUAL_VISITORS.find((o) => o.year === 2023)!;
  const y22 = ANNUAL_VISITORS.find((o) => o.year === 2022)!;
  const y19 = ANNUAL_VISITORS.find((o) => o.year === 2019)!;
  const total = days.reduce((n, d) => n + d.visitors, 0);
  const months = byMonth(days).filter((m) => m.days > 0);
  const actualByMonth = new Map((acc?.byMonth ?? []).map((m) => [m.month, m]));
  // Actual monthly totals are drawn only where the upload covers every filtered day of that month.
  const monthData = months.map((m) => {
    const am = actualByMonth.get(m.month);
    return { label: MONTHS[m.month - 1], v: m.visitors, a: am && am.days === m.days ? am.actual : undefined };
  });
  const peak = [...months].sort((a, b) => b.visitors - a.visitors)[0];
  const avg = (xs: typeof days) => (xs.length ? xs.reduce((n, d) => n + d.visitors, 0) / xs.length : 0);
  const ordinary = avg(days.filter((d) => d.category === 'biasa' && !d.weekend));
  const best = (['lebaran', 'nataru', 'sekolah', 'nasional'] as const).map((c) => ({ c, v: avg(days.filter((d) => d.category === c)) })).sort((a, b) => b.v - a.v)[0];
  const ratioOk = ordinary > 0 && best.v > 0;
  const rainy = days.filter((d) => d.rainy);
  const dry = days.filter((d) => !d.rainy);
  const top5 = [...stats].sort((a, b) => b.p90Wait - a.p90Wait).slice(0, 5).map((s) => ({ name: s.ride.name, p90: Math.round(s.p90Wait) }));
  const counts = { ada: 0, baru: 0, pending: 0 };
  INDICATORS.forEach((i) => counts[i.status]++);
  const srcIds = [...new Set([PROV.annual, PROV.daily, PROV.revenue, PROV.proxy].flatMap((p) => p.sources ?? []))].sort();
  const now = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const savePng = async () => {
    if (!sheet.current) return;
    setBusy('png');
    try {
      const url = await toPng(sheet.current, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true });
      const a = document.createElement('a');
      a.href = url;
      a.download = 'jtp1-executive-brief.png';
      a.click();
      setBusy('idle');
    } catch {
      setBusy('error');
    }
  };

  return (
    <main className="page page-brief">
      <PageHead
        page="brief"
        right={
          <div className="brief-toolbar">
            <a className="btn-icon" href={href('ringkasan', query)}>
              Kembali
            </a>
            <button type="button" className="btn-icon" onClick={() => window.print()} data-testid="brief-print">
              <Icon name="print" size={15} /> Cetak / PDF
            </button>
            <button type="button" className="btn-icon primary" onClick={savePng} disabled={busy === 'png'} data-testid="brief-png">
              <Icon name="image" size={15} /> {busy === 'png' ? 'Menyiapkan…' : 'Unduh PNG'}
            </button>
          </div>
        }
      />
      {busy === 'error' && <p className="brief-error">PNG gagal dibuat di browser ini. Gunakan Cetak / PDF.</p>}
      <div className="brief-wrap">
        <div className="brief-sheet" ref={sheet} data-testid="brief-sheet">
          <header className="b-head">
            <div className="b-brand">
              <img src="/brand/jtp-mark.webp" alt="" width="64" height="28" />
              <div>
                <h1>Jatim Park 1 · Executive Brief</h1>
                <p>Kunjungan, revenue tersimulasi, dan tekanan wahana dalam satu halaman</p>
              </div>
            </div>
            <div className="b-meta">
              <span data-testid="brief-filters">{describe(f)}</span>
              <span>Dibuat {now} WIB</span>
            </div>
          </header>

          <section className="b-kpis">
            <div>
              <span className="b-label">Pengunjung 2023</span>
              <b className="num">{n0(y23.visitors)}</b>
              <span className="b-sub">
                {pctSigned(y23.visitors / y22.visitors - 1)} vs 2022 · {pct1(y23.visitors / y19.visitors)} dari 2019
              </span>
              <Tag cls="Observasi" text="Observasi · B" />
            </div>
            <div>
              <span className="b-label">Pengunjung tersimulasi (filter)</span>
              <b className="num" data-testid="brief-sim-visitors">{showSim ? n0(total) : '–'}</b>
              <span className="b-sub">{showSim ? `${days.length} hari · rata-rata ${n0(days.length ? total / days.length : 0)}/hari` : 'simulasi tidak ditampilkan'}</span>
              <Tag cls="Simulasi" />
            </div>
            <div>
              <span className="b-label">Revenue tersimulasi</span>
              <b className="num">{showSim ? rpM(revSum.total) : '–'}</b>
              <span className="b-sub">basis harga 2026 · bukan laporan historis</span>
              <Tag cls="Simulasi" />
            </div>
            <div>
              <span className="b-label">{acc ? 'Akurasi vs data aktual' : 'Wahana paling macet'}</span>
              <b className="num" data-testid="brief-kpi4">{acc ? (acc.mape === null ? '–' : `meleset ${pct1(acc.mape)}/hari`) : top5[0] ? `${top5[0].p90} mnt` : '–'}</b>
              <span className="b-sub">{acc ? `${acc.n} hari data unggahan${acc.wape === null ? '' : ` · ${pct1(acc.wape)} dari total`}` : top5[0] ? `${top5[0].name} · antrean jam padat · proksi` : 'tidak ada wahana di filter'}</span>
              {acc ? <Tag cls="Observasi" text="Observasi (unggahan) vs Simulasi" /> : <Tag cls="Proksi" text="Proksi eksternal" />}
            </div>
          </section>

          <section className="b-charts">
            <figure>
              <figcaption>Pengunjung tahunan 2018–2023</figcaption>
              <LineChart width={318} height={196} data={ANNUAL_VISITORS} margin={{ top: 8, right: 10, bottom: 0, left: -8 }}>
                <CartesianGrid stroke="#ececef" vertical={false} />
                <XAxis dataKey="year" {...AX} />
                <YAxis {...AX} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}rb`} />
                <Line
                  dataKey="visitors"
                  stroke={INK.Observasi}
                  strokeWidth={2}
                  isAnimationActive={false}
                  dot={(p: { cx?: number; cy?: number; payload?: { year: number; reconstructed?: boolean } }) => (
                    <circle key={p.payload?.year} cx={p.cx} cy={p.cy} r={3.5} fill={p.payload?.reconstructed ? '#fff' : INK.Observasi} stroke={INK.Observasi} strokeWidth={1.5} />
                  )}
                />
              </LineChart>
              <Tag cls="Observasi" text="Observasi · titik berongga 2018 terekonstruksi" />
            </figure>
            <figure>
              <figcaption>{acc ? 'Per bulan: aktual vs simulasi' : 'Pengunjung tersimulasi per bulan'}</figcaption>
              {showSim ? (
                <ComposedChart width={318} height={196} data={monthData} margin={{ top: 8, right: 6, bottom: 0, left: -8 }}>
                  <CartesianGrid stroke="#ececef" vertical={false} />
                  <XAxis dataKey="label" {...AX} interval={0} />
                  <YAxis {...AX} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}rb`} />
                  <Bar dataKey="v" isAnimationActive={false} radius={[3, 3, 0, 0]} maxBarSize={48}>
                    {monthData.map((m) => (
                      <Cell key={m.label} fill={peak && MONTHS[peak.month - 1] === m.label ? INK.Simulasi : '#c3c8f2'} />
                    ))}
                  </Bar>
                  {acc && <Line dataKey="a" stroke={INK.Observasi} strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />}
                </ComposedChart>
              ) : (
                <p className="b-empty">Simulasi harian tidak ditampilkan untuk filter ini.</p>
              )}
              <Tag cls="Simulasi" text={acc ? 'Batang Simulasi · garis Observasi (unggahan)' : 'Simulasi · total 2023 dikunci 737.650'} />
            </figure>
            <figure>
              <figcaption>Antrean jam padat tertinggi (menit)</figcaption>
              {top5.length ? (
                <BarChart width={318} height={196} data={top5} layout="vertical" margin={{ top: 4, right: 26, bottom: 0, left: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" {...AX} width={112} />
                  <Bar dataKey="p90" fill={INK.Proksi} radius={[0, 3, 3, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 10, fill: '#333' }} />
                </BarChart>
              ) : (
                <p className="b-empty">Tidak ada wahana di filter ini.</p>
              )}
              <Tag cls="Proksi" text="Proksi PortAventura/Tivoli · bukan antrean aktual" />
            </figure>
          </section>

          <section className="b-bottom">
            <div>
              <h2>Temuan</h2>
              <ol>
                <li>
                  2023 mencapai <b>{pct1(y23.visitors / y19.visitors)}</b> dari level 2019; {y23.visitors >= y19.visitors ? 'kunjungan sudah melampaui level pra-pandemi' : 'kunjungan belum kembali ke level pra-pandemi'}.
                </li>
                {showSim && peak && (
                  <li>
                    Puncak tersimulasi di <b>{MONTHS[peak.month - 1]}</b> ({n0(peak.visitors)})
                    {ratioOk ? (
                      <>
                        ; hari {CATEGORY_LABEL[best.c].toLowerCase()} ≈ <b>{n1(best.v / ordinary)}×</b> weekday biasa (asumsi skenario).
                      </>
                    ) : (
                      '.'
                    )}
                  </li>
                )}
                {showSim && rainy.length > 0 && dry.length > 0 && (
                  <li>
                    {rainy.length} hari hujan termodelkan: <b>{pctSigned(avg(rainy) / avg(dry) - 1)}</b> vs hari kering.
                  </li>
                )}
              </ol>
            </div>
            <div>
              <h2>Kepercayaan data</h2>
              <AccessGrid items={SOURCES.map((s) => s.access)} />
              <div className="b-ind">
                <span>54 indikator</span>
                <div>
                  <i style={{ flex: counts.ada, background: '#111114' }} />
                  <i style={{ flex: counts.baru, background: '#8b8b93' }} />
                  <i style={{ flex: counts.pending, background: '#e2e2e6' }} />
                </div>
                <small>
                  {counts.ada} ada · {counts.baru} baru · {counts.pending} pending (tanpa angka)
                </small>
              </div>
            </div>
            <div>
              <h2>Batasan</h2>
              <ul>
                <li>Antrean, keterisian wahana, dan revenue: simulasi atau proksi, bukan data operasional JTP1.</li>
                <li>Revenue = pengunjung tersimulasi 2023 × harga tiket 2026.</li>
                <li>{acc ? `Akurasi diuji terhadap ${acc.n} hari data unggahan pengguna (belum diverifikasi).` : 'Belum ada data aktual harian untuk menguji akurasi simulasi.'}</li>
              </ul>
            </div>
          </section>

          <footer className="b-foot">
            <span>
              Sumber: {srcIds.join(', ')}
              {acc ? ', data unggahan pengguna' : ''} · registri lengkap di Methodology Center
            </span>
            <span>Studi kasus portofolio independen · tidak berafiliasi dengan JTP Group · logo © Jatim Park Group</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
