import type { Weather } from '../../engine/events';
import { ProvChip } from '../dash/kit';
import { StatusPill } from '../dash/viz';
import { Card } from '../kit/kit';
import { PROV_WX, WeatherNow, useWeather } from './weatherWidgets';

const SIM_LABEL: Record<Weather, string> = { cerah: 'Cerah', kabut: 'Berkabut', hujan: 'Hujan Deras' };

/** Live forecast for Kota Batu next to the simulator's own weather scenario; the two are never merged. */
export function WeatherCard({ weather }: { weather: Weather }) {
  const w = useWeather();
  const live = w.now !== null;
  return (
    <Card
      className="glass weather"
      title="Cuaca Kota Batu"
      aside={
        <span className="card-aside">
          <StatusPill status={live ? w.status : 'Simulated'} testId="weather-status" />
          <ProvChip info={live ? PROV_WX : { ...PROV_WX, title: 'Cuaca simulasi', cls: 'Simulasi' }} />
        </span>
      }
      testId="weather-card"
    >
      <WeatherNow days={false} />
      <div className={`sim-weather sim-${weather}`} data-testid="sim-weather">
        <small>Skenario simulasi (bukan prakiraan)</small>
        <b>{SIM_LABEL[weather]}</b>
      </div>
    </Card>
  );
}
