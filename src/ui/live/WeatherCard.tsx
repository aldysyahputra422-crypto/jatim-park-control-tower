import { useEffect, useState } from 'react';
import { BMKG_ADM4 } from '../../data/park';
import type { Weather } from '../../engine/events';
import { ProvChip } from '../dash/kit';
import { PROV } from '../dash/prov';
import { Card } from '../kit/kit';

interface Bmkg {
  time: string;
  t: number;
  hu: number;
  desc: string;
  ws: number;
}

type State = { kind: 'loading' } | { kind: 'ok'; data: Bmkg } | { kind: 'error' };

const SIM_LABEL: Record<Weather, string> = { cerah: 'Cerah', kabut: 'Berkabut', hujan: 'Hujan Deras' };

function pickNearest(json: unknown): Bmkg | null {
  const data = (json as { data?: { cuaca?: Record<string, unknown>[][] }[] }).data?.[0]?.cuaca?.flat() ?? [];
  if (!data.length) return null;
  const now = Date.now();
  const best = data.reduce((a, b) =>
    Math.abs(Date.parse(String(b.utc_datetime).replace(' ', 'T') + 'Z') - now) < Math.abs(Date.parse(String(a.utc_datetime).replace(' ', 'T') + 'Z') - now) ? b : a,
  );
  return { time: String(best.local_datetime).slice(11, 16), t: Number(best.t), hu: Number(best.hu), desc: String(best.weather_desc), ws: Number(best.ws) };
}

export function WeatherCard({ weather }: { weather: Weather }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  useEffect(() => {
    const ctl = new AbortController();
    fetch(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${BMKG_ADM4}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => {
        const d = pickNearest(j);
        setState(d ? { kind: 'ok', data: d } : { kind: 'error' });
      })
      .catch(() => !ctl.signal.aborted && setState({ kind: 'error' }));
    return () => ctl.abort();
  }, []);

  return (
    <Card className="glass weather" title="Cuaca Kota Batu" aside={state.kind === 'ok' ? <ProvChip info={PROV.bmkg} /> : <ProvChip info={{ ...PROV.bmkg, title: 'Cuaca simulasi', cls: 'Simulasi' }} />} testId="weather-card">
      {state.kind === 'loading' && <p className="muted">Memuat prakiraan BMKG…</p>}
      {state.kind === 'error' && <p className="muted">BMKG tidak terjangkau. Simulasi tetap jalan.</p>}
      {state.kind === 'ok' && (
        <>
          <div className="weather-main">
            <span className="big num">{state.data.t}°C</span>
            <span className="weather-desc">{state.data.desc}</span>
          </div>
          <div className="mini-grid">
            <div>
              <span className="num">{state.data.hu}%</span>
              <small>Kelembapan</small>
            </div>
            <div>
              <span className="num">{state.data.ws} km/j</span>
              <small>Angin</small>
            </div>
            <div>
              <span className="num">{state.data.time}</span>
              <small>Prakiraan</small>
            </div>
          </div>
        </>
      )}
      <div className={`sim-weather sim-${weather}`} data-testid="sim-weather">
        <small>Skenario simulasi</small>
        <b>{SIM_LABEL[weather]}</b>
      </div>
    </Card>
  );
}
