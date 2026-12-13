import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from 'recharts';
import { ANCOL_2023, ancolRevenuePerRideVisit, ancolRideVisits, REVIEW_ASPECTS_GROUP, share, SURVEY_2016, SURVEY_2018 } from '../../analytics/externalProxies';
import { ChartBox, Legend2, tooltipStyle } from '../dash/charts';
import { n0, pct1, rpM } from '../dash/format';
import { Panel, DAILY_DIMS } from '../dash/kit';
import { AXIS, CLASS_COLOR, GRID, UI } from '../dash/palette';
import { PROV } from '../dash/prov';
import { Ring, ShareBar } from '../dash/viz';

const C16 = CLASS_COLOR.Proksi;
const C18 = '#d3c4f7';

export function SurveyProfilePanel() {
  const age = SURVEY_2016.age.map((a, i) => ({ label: a.label, s16: share(a.n, SURVEY_2016.n), s18: share(SURVEY_2018.age[i].n, SURVEY_2018.n) }));
  const female = (s: typeof SURVEY_2016) => share(s.gender.find((g) => g.label === 'Perempuan')!.n, s.n);
  return (
    <Panel
      title="Profil pengunjung dari survei akademik"
      ind={['V7']}
      prov={PROV.survey}
      span={2}
      testId="proxy-V7"
      note="Dua survei kecil dan tidak acak. Hasilnya bertolak belakang, jadi dipakai sebagai gambaran kasar, bukan demografi pengunjung JTP1. Demografi POS/CRM tetap terkunci."
    >
      <div className="survey-gender">
        {[SURVEY_2016, SURVEY_2018].map((s) => (
          <div key={s.year}>
            <small className="muted">
              {s.year} · n={s.n} · {s.method}
            </small>
            <ShareBar
              parts={[
                { label: 'Perempuan', value: female(s), color: s.year === 2016 ? C16 : C18, display: pct1(female(s)) },
                { label: 'Laki-laki', value: 1 - female(s), color: UI.muted, display: pct1(1 - female(s)) },
              ]}
            />
          </div>
        ))}
      </div>
      <ChartBox height={170} label="Sebaran usia responden survei 2016 dan 2018">
        <BarChart data={age} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} />
          <YAxis {...AXIS} width={40} tickFormatter={(v) => `${Math.round(Number(v) * 100)}%`} />
          <Tooltip {...tooltipStyle} formatter={(v, k) => [pct1(Number(v)), k === 's16' ? 'Survei 2016' : 'Survei 2018']} />
          <Bar dataKey="s16" fill={C16} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="s18" fill={C18} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ChartBox>
      <Legend2 items={[{ color: C16, label: 'Survei 2016 (n=105)' }, { color: C18, label: 'Survei 2018 (n=100)' }]} />
    </Panel>
  );
}

export function RevisitPanel() {
  const v = SURVEY_2018.visit!;
  return (
    <Panel title="Pengunjung baru vs ulang (survei 2018)" ind={['V9']} prov={PROV.survey} testId="proxy-V9" note="Satu survei Google Form, n=100, responden ≥ 20 tahun. Porsi aktual butuh ID pelanggan dari CRM.">
      <Ring
        testId="proxy-V9-ring"
        center={pct1(share(v[1].n, SURVEY_2018.n))}
        sub="kunjungan ulang"
        slices={[
          { label: v[1].label, value: v[1].n, color: C16, display: pct1(share(v[1].n, SURVEY_2018.n)) },
          { label: v[0].label, value: v[0].n, color: UI.muted, display: pct1(share(v[0].n, SURVEY_2018.n)) },
        ]}
      />
    </Panel>
  );
}

export function AncolBenchmarkPanel({ simTicketPerCapita }: { simTicketPerCapita: number | null }) {
  const perVisit = ancolRevenuePerRideVisit();
  const rows = [{ name: 'Ancol 2023', v: perVisit, color: CLASS_COLOR.Proksi }];
  if (simTicketPerCapita !== null) rows.push({ name: 'JTP1 (simulasi)', v: simTicketPerCapita, color: CLASS_COLOR.Simulasi });
  return (
    <Panel
      title="Pembanding industri: revenue tiket per kunjungan"
      ind={['R10', 'R5']}
      prov={simTicketPerCapita !== null ? [PROV.ancol, PROV.revenue] : PROV.ancol}
      span={2}
      testId="proxy-ancol"
      uses={simTicketPerCapita !== null ? [...DAILY_DIMS, 'ticket'] : []}
      note={`Ancol: pendapatan tiket wahana ${rpM(ANCOL_2023.ticketRevenueRides)} ÷ ${n0(ancolRideVisits())} kunjungan Dufan, Samudra, Sea World, dan Atlantis (Laporan Tahunan PJAA 2023). Taman berbeda di kota berbeda; revenue aktual JTP1 tetap terkunci.`}
    >
      <ChartBox height={130} label="Batang revenue tiket per kunjungan Ancol dan JTP1 tersimulasi">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 96, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" {...AXIS} width={110} />
          <Tooltip {...tooltipStyle} formatter={(v) => [rpM(Number(v)), 'per kunjungan']} />
          <Bar dataKey="v" radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 11, fill: '#c9c9cf', formatter: (v: unknown) => rpM(Number(v)) }}>
            {rows.map((r) => (
              <Cell key={r.name} fill={r.color} />
            ))}
          </Bar>
        </BarChart>
      </ChartBox>
      <Legend2
        items={[
          { color: CLASS_COLOR.Proksi, label: 'Proksi eksternal · Ancol 2023' },
          ...(simTicketPerCapita !== null ? [{ color: CLASS_COLOR.Simulasi, label: 'Simulasi · basis harga 2026' }] : []),
        ]}
      />
    </Panel>
  );
}

export function ReviewAspectsPanel() {
  const r = REVIEW_ASPECTS_GROUP;
  return (
    <Panel
      title="Yang paling sering dibahas di ulasan publik"
      ind={['C5']}
      prov={PROV.reviewAspects}
      span={2}
      testId="proxy-C5"
      note={`${n0(r.reviews)} ulasan Google Maps dan TripAdvisor 2020–2025 untuk seluruh Jatim Park Group (${n0(r.rawJtp1)} ulasan mentah dari JTP1). Batang = jumlah ulasan yang menilai aspek itu positif atau negatif; label dibuat model bahasa (cocok 82% dengan pakar). Satu ulasan bisa membahas lebih dari satu aspek, jadi totalnya lebih dari 100%.`}
    >
      <div className="aspect-bars" data-testid="proxy-C5-bars">
        {r.aspects.map((a) => (
          <div key={a.label} className="aspect-row">
            <span>{a.label}</span>
            <div className="bar2">
              <i style={{ width: `${share(a.n, r.reviews) * 100}%`, background: CLASS_COLOR.Proksi }} />
            </div>
            <b className="num">{pct1(share(a.n, r.reviews))}</b>
          </div>
        ))}
      </div>
    </Panel>
  );
}
