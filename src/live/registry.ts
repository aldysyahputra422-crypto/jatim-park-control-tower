import type { DataClass } from '../analytics/classes';
import { HOUR, MIN, type Ttl } from './freshness';
import { parseAir, parseBmkg, parseOpenMeteo } from './weather';

export const LAT = -7.8847;
export const LON = 112.5241;

export interface LiveSource<T> {
  id: string;
  sourceId: string;
  name: string;
  provider: string;
  url: string;
  cls: DataClass;
  frequency: string;
  coverage: string;
  license: string;
  attribution: string;
  ttl: Ttl;
  timeoutMs: number;
  parse: (json: unknown) => T | null;
}

export const BMKG = {
  id: 'bmkg',
  sourceId: 'S13',
  name: 'Prakiraan cuaca BMKG · Kel. Sisir',
  provider: 'BMKG',
  url: 'https://www.bmkg.go.id/publik/cuaca/35.79.01.1004',
  cls: 'Prakiraan',
  frequency: '2× sehari, slot 3 jam, 3 hari ke depan',
  coverage: 'Kelurahan Sisir, Kota Batu (adm4 35.79.01.1004)',
  license: 'Data terbuka BMKG, wajib mencantumkan BMKG',
  attribution: 'Sumber: BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)',
  ttl: { fresh: 30 * MIN, delayed: 3 * HOUR, stale: 12 * HOUR },
  timeoutMs: 8000,
  parse: (j) => parseBmkg(j),
} satisfies LiveSource<ReturnType<typeof parseBmkg>>;

export const OM_FORECAST = {
  id: 'om-forecast',
  sourceId: 'S19',
  name: 'Prakiraan 7 hari Open-Meteo',
  provider: 'Open-Meteo',
  url:
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&elevation=958` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code' +
    '&hourly=temperature_2m,precipitation_probability,weather_code' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max' +
    '&timezone=Asia%2FJakarta&forecast_days=7',
  cls: 'Prakiraan',
  frequency: 'Kondisi kini tiap 15 mnt; model 1–6 jam',
  coverage: 'Grid model ±1–11 km di sekitar JTP1, elevasi 958 m',
  license: 'CC BY 4.0, tier gratis non-komersial',
  attribution: 'Weather data by Open-Meteo.com (CC BY 4.0)',
  ttl: { fresh: 15 * MIN, delayed: 2 * HOUR, stale: 12 * HOUR },
  timeoutMs: 6000,
  parse: (j) => parseOpenMeteo(j),
} satisfies LiveSource<ReturnType<typeof parseOpenMeteo>>;

export const OM_AIR = {
  id: 'om-air',
  sourceId: 'S20',
  name: 'Kualitas udara (CAMS) Open-Meteo',
  provider: 'Open-Meteo · Copernicus CAMS',
  url: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}&current=us_aqi,pm2_5&timezone=Asia%2FJakarta`,
  cls: 'Prakiraan',
  frequency: 'Nilai per jam; model CAMS tiap 12 jam',
  coverage: 'Grid model CAMS ±40 km; bukan sensor di lokasi',
  license: 'CC BY 4.0, tier gratis non-komersial',
  attribution: 'Air quality by Open-Meteo.com, Copernicus Atmosphere Monitoring Service',
  ttl: { fresh: 60 * MIN, delayed: 4 * HOUR, stale: 24 * HOUR },
  timeoutMs: 6000,
  parse: (j) => parseAir(j),
} satisfies LiveSource<ReturnType<typeof parseAir>>;

export const LIVE_SOURCES = [BMKG, OM_FORECAST, OM_AIR] as const;
