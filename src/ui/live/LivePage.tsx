import { RIDES, ZONES } from '../../data/park';
import { slotLabel, LAST_SLOT } from '../../engine/clock';
import { busesToday, type Weather } from '../../engine/events';
import type { Recommendation } from '../../engine/actions';
import type { RideState } from '../../engine/sim';
import { num, rp, rpShort } from '../../lib/format';
import { useStore } from '../../state/store';
import { Card, SourceTag, Stat, StatusPill } from '../kit/kit';
import { ParkMap } from './ParkMap';
import { WeatherCard } from './WeatherCard';

const WEATHERS: Weather[] = ['cerah', 'kabut', 'hujan'];
const WEATHER_TEXT: Record<Weather, string> = { cerah: 'Cerah', kabut: 'Berkabut', hujan: 'Hujan Deras' };

function useExecute() {
  const { dispatch } = useStore();
  return (r: Recommendation) => dispatch({ type: 'action_executed', action: r.action, target: r.target });
}

export function ActionCard() {
  const { recs } = useStore();
  const execute = useExecute();
  const [top, ...rest] = recs;
  return (
    <Card className="glass action" title="Aksi Taktis" aside={<span className="tag">Rule engine</span>} testId="action-card">
      {!top && <p className="muted">Semua wahana lancar. Tidak ada aksi.</p>}
      {top && (
        <>
          <div className="action-top">
            <div>
              <b data-testid="top-action-title">{top.title}</b>
              <small>{top.why}</small>
            </div>
            <div className="right">
              <span className="num gain">+{rpShort(top.savedRp)}</span>
              <small>estimasi diselamatkan</small>
            </div>
          </div>
          <button className="btn btn-lime" data-testid="execute-top" onClick={() => execute(top)}>
            Eksekusi
          </button>
          <small className="ref">{top.ref}</small>
          {rest.slice(0, 2).map((r) => (
            <div className="action-row" key={r.key}>
              <span>{r.title}</span>
              <span className="num gain">+{rpShort(r.savedRp)}</span>
              <button className="btn btn-ghost" onClick={() => execute(r)} aria-label={`Eksekusi ${r.title}`}>
                Jalankan
              </button>
            </div>
          ))}
        </>
      )}
    </Card>
  );
}

export function Kpis() {
  const { day } = useStore();
  const c = day.current;
  const perCapita = c.cumVisitors > 0 ? c.cumRevenue / c.cumVisitors : 0;
  return (
    <Card className="glass kpis" title="Live KPI" aside={<SourceTag source="Simulasi" />} testId="kpis">
      <div className="kpi-grid">
        <Stat label="Pengunjung aktif" value={num(c.inPark)} hint="Di dalam taman sekarang" testId="kpi-active" />
        <Stat label="Revenue hari ini" value={rpShort(c.cumRevenue)} hint="Tiket + F&B + merch, net" testId="kpi-revenue" />
        <Stat label="Per-capita spend" value={rp(perCapita)} hint="Tiket + F&B + merch / orang" testId="kpi-percapita" />
        <Stat label="Rata-rata antrean" value={`${Math.round(c.avgWait)} mnt`} hint="Wahana yang buka" testId="kpi-wait" />
        <Stat label="Skor kepuasan" value={`${c.satisfaction}/100`} hint="Turun saat antrean > 15 mnt" testId="kpi-satisfaction" />
        <Stat label="Revenue at Risk" value={rpShort(c.revenueAtRisk)} hint="Wahana merah + tutup" tone="risk" testId="kpi-risk" />
      </div>
    </Card>
  );
}

function RideRow({ st, rec, focus }: { st: RideState; rec?: Recommendation; focus?: boolean }) {
  const ride = RIDES.find((r) => r.id === st.id)!;
  const execute = useExecute();
  const hot = st.status === 'red' || st.status === 'black';
  return (
    <li className={`ride ride-${st.status} ${focus ? 'ride-focus' : ''}`} data-testid={`ride-${st.id}`} data-status={st.status} aria-current={focus || undefined}>
      <span className="ride-name">
        {ride.name}
        <small>
          {ZONES[ride.zone].short} · {ride.kind}
        </small>
      </span>
      {hot ? <span className="ride-risk num">{rpShort(st.risk)}</span> : <span />}
      <StatusPill status={st.status} wait={st.wait} reason={st.reason} />
      {hot &&
        (rec ? (
          <button className="btn btn-mini" onClick={() => execute(rec)} aria-label={rec.title}>
            {rec.action === 'fast_track' ? 'Fast-Track' : rec.action === 'redirect_indoor' ? 'Alihkan' : rec.action === 'flash_voucher' ? 'Voucher' : 'Shuttle'}
          </button>
        ) : (
          <span className="ride-done">Aktif</span>
        ))}
    </li>
  );
}

export function RideMatrix({ focus }: { focus?: string }) {
  const { day, recs } = useStore();
  const recFor = (st: RideState) => {
    const ride = RIDES.find((r) => r.id === st.id)!;
    if (st.status === 'black') return recs.find((r) => r.action === 'redirect_indoor');
    return (
      recs.find((r) => r.action === 'fast_track' && r.target === st.id) ??
      recs.find((r) => r.action === 'flash_voucher' && r.target === ride.zone) ??
      recs.find((r) => r.action === 'shuttle_museum' && r.target === st.id)
    );
  };
  return (
    <Card className="glass matrix" title="Status wahana" aside={<span className="legend">Rp berisiko · antrean</span>} testId="ride-matrix">
      <ul className="rides">
        {day.current.rides.map((st) => (
          <RideRow key={st.id} st={st} rec={recFor(st)} focus={st.id === focus} />
        ))}
      </ul>
    </Card>
  );
}

export function Dock() {
  const { scenario, day, dispatch } = useStore();
  const weather = day.current.weather;
  const buses = busesToday(scenario);
  return (
    <div className="dock glass" data-testid="dock">
      <label className="dock-item">
        <small>Cuaca · {WEATHER_TEXT[weather]}</small>
        <input
          type="range"
          min={0}
          max={2}
          step={1}
          value={WEATHERS.indexOf(weather)}
          aria-label="Simulasi cuaca"
          data-testid="weather-slider"
          onChange={(e) => dispatch({ type: 'weather_set', weather: WEATHERS[Number(e.target.value)] })}
        />
        <span className="ticks">
          <span>Cerah</span>
          <span>Kabut</span>
          <span>Hujan</span>
        </span>
      </label>
      <div className="dock-item">
        <small>Rombongan bus</small>
        <div className="stepper">
          <button className="round" aria-label="Kurangi bus" disabled={buses === 0} onClick={() => dispatch({ type: 'bus_added', count: -1 })}>
            −
          </button>
          <span className="num" data-testid="bus-count">
            {buses}
          </span>
          <button className="round" aria-label="Tambah bus" data-testid="bus-add" onClick={() => dispatch({ type: 'bus_added', count: 1 })}>
            +
          </button>
        </div>
        <small className="muted">{scenario.settings.busSize} orang / bus</small>
      </div>
      <label className="dock-item dock-time">
        <small>
          Jam simulasi · <b className="num">{slotLabel(scenario.slot)}</b>
        </small>
        <input
          type="range"
          min={0}
          max={LAST_SLOT}
          value={scenario.slot}
          aria-label="Jam simulasi"
          data-testid="time-slider"
          onChange={(e) => dispatch({ type: 'clock_set', slot: Number(e.target.value) })}
        />
        <span className="ticks">
          <span>08.30</span>
          <span>12.30</span>
          <span>16.15</span>
        </span>
      </label>
      <div className="dock-item">
        <small>Hari</small>
        <div className="seg">
          {(['weekday', 'weekend'] as const).map((d) => (
            <button key={d} className={scenario.day === d ? 'on' : ''} onClick={() => dispatch({ type: 'day_set', day: d })}>
              {d === 'weekday' ? 'Kerja' : 'Weekend'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LivePage() {
  const { day } = useStore();
  return (
    <main className="live">
      <div className="stage" aria-hidden={false}>
        <ParkMap rides={day.current.rides} />
        <p className="map-caption">Skema, bukan peta resmi · acuan peta zona jtp.id 2022 · * posisi perkiraan</p>
      </div>
      <div className="live-left">
        <div className="hero-title">
          <div className="chips">
            <span className="chip chip-lime">Jatim Park 1</span>
            <span className="chip chip-live">
              <i className="dot" /> LIVE SIM
            </span>
          </div>
          <h1>Ops & Revenue</h1>
          <p className="muted">Kota Batu · buka 08.30–16.30 WIB</p>
        </div>
        <WeatherCard weather={day.current.weather} />
        <ActionCard />
      </div>
      <div className="live-right">
        <Kpis />
        <RideMatrix />
      </div>
      <Dock />
    </main>
  );
}
