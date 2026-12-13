import { MONTHS } from '../../analytics/filters';
import { daysUntil, upcomingHolidays } from '../../analytics/holidays';
import { useStore } from '../../state/store';
import { aqiBand } from '../../live/weather';
import { n0, n1 } from '../dash/format';
import { Block, Kpi, Panel } from '../dash/kit';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { PageHead } from '../dash/Shell';
import { useAnalytics } from '../dash/state';
import { Alerts, StatusPill, type Alert } from '../dash/viz';
import { AirChip, HolidayList, PROV_AIR, PROV_HOL, PROV_WX, RAIN_RISK_POP, SourceHealth, WeatherNow, useWeather } from '../live/weatherWidgets';

const DOW = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Decision cues from live forecasts and the official calendar; effects on JTP1 demand are not claimed. */
export function useExternalAlerts(): Alert[] {
  const w = useWeather();
  const { query } = useAnalytics();
  const out: Alert[] = [];
  const next = upcomingHolidays(w.today, 3).find((h) => daysUntil(w.today, h.date) <= 21);
  if (w.om.data) {
    if (w.riskDays.length) {
      const first = w.riskDays[0];
      out.push({
        sev: 'high',
        icon: 'rain',
        title: `${w.riskDays.length} dari 7 hari berpeluang hujan ≥${RAIN_RISK_POP}% di jam buka`,
        detail: `Terdekat ${first.date === w.today ? 'hari ini' : DOW[new Date(`${first.date}T00:00:00`).getDay()] + ' ' + first.date.slice(8)} (${first.pop}%). Aturan simulator menutup wahana outdoor saat hujan; siapkan pengalihan indoor.`,
        tag: 'Prakiraan',
        href: href('simulator', query),
      });
    } else out.push({ sev: 'low', icon: 'sun', title: `Tidak ada hari dengan peluang hujan ≥${RAIN_RISK_POP}% di jam buka`, detail: 'Prakiraan Open-Meteo 7 hari, jam 08–16 WIB.', tag: 'Prakiraan' });
  }
  if (next) {
    const left = daysUntil(w.today, next.date);
    out.push({
      sev: 'mid',
      icon: 'calendar',
      title: `${next.name} dalam ${left} hari`,
      detail: 'Tanggal resmi SKB. Kenaikan kunjungan saat libur hanya asumsi skenario, bukan pengukuran JTP1.',
      tag: 'Kalender',
      href: href('musim', query),
    });
  }
  if (w.air.data && w.air.data.aqi > 100) out.push({ sev: 'mid', icon: 'wind', title: `Kualitas udara (model) AQI ${w.air.data.aqi} (${aqiBand(w.air.data.aqi).label})`, detail: 'Model CAMS grid ±40 km, bukan sensor di taman. Perhatikan pengunjung sensitif di wahana outdoor.', tag: 'Prakiraan' });
  if (!w.now && w.status !== 'Loading') out.push({ sev: 'info', icon: 'alert', title: 'Prakiraan live tidak tersedia', detail: 'Simulator tetap memakai skenario cuaca berlabel Simulasi.', tag: 'Monitoring', href: href('metodologi', query, 'monitoring') });
  return out;
}

export function CuacaPage() {
  const w = useWeather();
  const alerts = useExternalAlerts();
  const { year } = useAnalytics();
  const { scenario } = useStore();
  const next = upcomingHolidays(w.today, 1)[0];
  const rainyByMonth = MONTHS.map((_, m) => year.filter((d) => Number(d.date.slice(5, 7)) === m + 1));
  return (
    <main className="page">
      <PageHead page="cuaca" />
      <Block kind="live" title="Kondisi eksternal hari ini" hint="Prakiraan BMKG (Kel. Sisir) dan Open-Meteo dimuat langsung di browser, dengan cache, retry, dan status kesegaran. Bukan pengukuran di JTP1.">
        <div className="kpis span-4">
          <Kpi ind="O5" icon="thermo" label="Suhu prakiraan kini" value={w.now ? `${Math.round(w.now.temp)}°C` : '–'} sub={w.now ? `${w.now.provider} · ${w.now.desc}` : 'tidak tersedia'} cls="Prakiraan" prov={PROV_WX} testId="kpi-wx-temp" />
          <Kpi
            ind="O5"
            icon="rain"
            label="Peluang hujan jam buka"
            value={w.todayPop != null ? `${w.todayPop}%` : '–'}
            sub="maks. per jam 08–16 · hari ini"
            delta={w.todayPop != null ? { text: w.todayPop >= RAIN_RISK_POP ? 'risiko' : 'aman', good: w.todayPop < RAIN_RISK_POP } : undefined}
            cls="Prakiraan"
            prov={PROV_WX}
            testId="kpi-wx-pop"
          />
          <Kpi ind="O5" icon="alert" label="Hari berisiko hujan" value={w.om.data ? `${w.riskDays.length} / 7` : '–'} sub={`peluang ≥${RAIN_RISK_POP}% di jam buka`} cls="Prakiraan" prov={PROV_WX} testId="kpi-wx-risk" />
          <Kpi ind="O5" icon="wind" label="Kualitas udara" value={w.air.data ? n0(w.air.data.aqi) : '–'} sub={w.air.data ? `US AQI · ${aqiBand(w.air.data.aqi).label}` : 'tidak tersedia'} cls="Prakiraan" prov={PROV_AIR} testId="kpi-aqi" />
          <Kpi ind="T3" icon="calendar" label="Libur resmi berikutnya" value={next ? `${daysUntil(w.today, next.date)} hari` : '–'} sub={next ? next.name : 'di luar 2027'} cls="Observasi" prov={PROV_HOL} testId="kpi-next-holiday" />
        </div>
        <Panel title="Prakiraan Kota Batu" ind={['O5']} prov={PROV_WX} uses={[]} span={2} className="wx" testId="panel-wx" actions={<StatusPill status={w.status} testId="wx-status" />} note={<span>Sumber: BMKG dan Open-Meteo.com (CC BY 4.0). Persentase = peluang hujan maksimum per jam pukul 08–16.</span>}>
          <WeatherNow />
        </Panel>
        <Panel title="Implikasi operasional" ind={['O5', 'T3']} prov={[PROV_WX, PROV_HOL]} uses={[]} span={2} testId="panel-ext-alerts" note={`Ambang ${RAIN_RISK_POP}% dan pengalihan indoor adalah aturan analis/simulator, bukan SOP JTP1.`}>
          <Alerts items={alerts} testId="ext-alerts" />
          <div className="aqi-row">
            <AirChip />
          </div>
        </Panel>
        <Panel title="Libur nasional & cuti bersama mendatang" ind={['T3']} prov={PROV_HOL} uses={[]} span={2} testId="panel-holidays">
          <HolidayList n={6} />
        </Panel>
        <Panel title="Kesegaran sumber cuaca" ind={['O7']} prov={{ title: 'Monitoring sumber live', cls: 'Prakiraan', sources: ['S13', 'S19', 'S20'] }} uses={[]} span={2} testId="panel-wx-health">
          <SourceHealth />
        </Panel>
      </Block>
      <Block kind="obs" title="Konteks hujan 2023 (model cuaca)" hint="Reanalysis ERA5 lewat Open-Meteo, kelas Konteks termodelkan. Dipakai untuk membentuk distribusi simulasi 2023.">
        <Panel title="Pita hari hujan 2023 per bulan" ind={['T5']} prov={PROV.rain} uses={[]} span={4} testId="rain-tape" note={`Kotak terisi = hari hujan menurut ambang ≥${n1(scenario.params.rainThresholdMm)} mm pukul 08–16 (parameter D5).`}>
          <div className="tape" role="img" aria-label="Pita hari hujan 2023 per bulan">
            {rainyByMonth.map((days, m) => (
              <div className="tape-row" key={m}>
                <span>{MONTHS[m]}</span>
                <div className="tape-cells">
                  {days.map((d) => (
                    <i key={d.date} className={d.rainy ? 'on' : d.weekend ? 'we' : ''} title={`${d.date}${d.rainy ? ' · hujan' : ''}`} />
                  ))}
                </div>
                <b className="num">{days.filter((d) => d.rainy).length}</b>
              </div>
            ))}
          </div>
        </Panel>
      </Block>
    </main>
  );
}
