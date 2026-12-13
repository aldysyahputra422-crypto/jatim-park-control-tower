import { PRESET_LABEL } from '../../analytics/params';
import { ESRI_ATTRIBUTION } from '../../analytics/sources';
import { useStore } from '../../state/store';
import { dateLabel, n0 } from '../dash/format';
import { IndChips, ProvChip } from '../dash/kit';
import { PROV } from '../dash/prov';
import { href } from '../dash/route';
import { useAnalytics } from '../dash/state';
import { ActionCard, Dock, Kpis, RideMatrix } from '../live/LivePage';
import { SatMap } from '../live/SatMap';
import { WeatherCard } from '../live/WeatherCard';

export function SimulatorPage() {
  const { day, scenario, dispatch } = useStore();
  const { preset, query, year, filters } = useAnalytics();
  const d = year.find((x) => x.date === scenario.date);
  return (
    <main className="live sim-light" data-testid="simulator">
      <div className="stage">
        <SatMap rides={day.current.rides} />
      </div>
      <div className="live-left">
        <div className="hero-title glass">
          <div className="chips">
            <span className="chip chip-sim">SIMULASI</span>
            <ProvChip info={PROV.sim} />
          </div>
          <h1>Simulator Operasional</h1>
          <p className="muted">Bukan data live JTP1 · buka 08.30–16.30 WIB</p>
          <label className="sim-date">
            <small>Tanggal simulasi 2023</small>
            <input type="date" min="2023-01-01" max="2023-12-31" value={scenario.date} onChange={(e) => e.target.value && dispatch({ type: 'sim_date_set', date: e.target.value })} data-testid="sim-date-live" />
          </label>
          <p className="small muted" data-testid="sim-day-visitors">
            {dateLabel(scenario.date)} · <b className="num">{n0(scenario.dayVisitors)}</b> pengunjung tersimulasi · preset {preset ? PRESET_LABEL[preset] : 'kustom'}
            {d ? ` · ${d.calendar.length > 1 || d.category !== 'biasa' ? d.calendar.join(' + ') : 'hari biasa'}` : ''}
          </p>
          <IndChips ids={['V11', 'O1', 'O2', 'O5', 'O6', 'R8', 'C7']} />
        </div>
        <WeatherCard weather={day.current.weather} />
        <ActionCard />
      </div>
      <div className="live-right">
        <Kpis />
        <RideMatrix focus={filters.ride === 'all' ? undefined : filters.ride} />
        <a className="link small" href={href('metodologi', query)}>
          Ubah parameter & preset di Methodology Center
        </a>
      </div>
      <Dock />
      <p className="map-caption">Posisi wahana ilustratif, tidak disurvei · * tidak ada di peta resmi 2022 · Citra: {ESRI_ATTRIBUTION}</p>
    </main>
  );
}
