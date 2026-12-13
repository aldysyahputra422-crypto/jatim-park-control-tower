/** Normalised forecast model from BMKG (adm4 Kel. Sisir) and Open-Meteo, plus weather-code vocabulary. */

export interface NowCast {
  at: string;
  temp: number;
  humidity: number | null;
  wind: number | null;
  desc: string;
  icon: string;
}
export interface HourCast {
  at: string;
  label: string;
  temp: number;
  pop: number | null;
  icon: string;
}
export interface DayCast {
  date: string;
  min: number;
  max: number;
  pop: number;
  rainMm: number;
  uv: number | null;
  icon: string;
  desc: string;
}
export interface BmkgCast {
  now: NowCast;
  slots: HourCast[];
  analysisDate: string | null;
}
export interface OmCast {
  now: NowCast;
  hours: HourCast[];
  days: DayCast[];
  /** Max hourly precipitation probability within opening hours (08–16 local) per day. */
  openPop: { date: string; pop: number }[];
}
export interface AirCast {
  aqi: number;
  pm25: number;
  at: string;
}

/** WMO weather interpretation codes (Open-Meteo). */
export function wmo(code: number): { desc: string; icon: string } {
  if (code === 0) return { desc: 'Cerah', icon: 'sun' };
  if (code <= 2) return { desc: 'Cerah berawan', icon: 'cloud-sun' };
  if (code === 3) return { desc: 'Berawan', icon: 'cloud' };
  if (code === 45 || code === 48) return { desc: 'Berkabut', icon: 'fog' };
  if (code >= 51 && code <= 57) return { desc: 'Gerimis', icon: 'drizzle' };
  if (code >= 61 && code <= 67) return { desc: 'Hujan', icon: 'rain' };
  if (code >= 80 && code <= 82) return { desc: 'Hujan lokal', icon: 'rain' };
  if (code >= 95) return { desc: 'Hujan petir', icon: 'storm' };
  return { desc: 'Berawan', icon: 'cloud' };
}

/** BMKG weather codes as published in the public forecast JSON. */
export function bmkgIcon(code: number): string {
  if (code === 0) return 'sun';
  if (code <= 2) return 'cloud-sun';
  if (code <= 4) return 'cloud';
  if (code === 5 || code === 10 || code === 45) return 'fog';
  if (code === 80) return 'drizzle';
  if (code >= 95) return 'storm';
  if (code >= 60) return 'rain';
  return 'cloud';
}

const hh = (s: string) => s.slice(11, 16);

type BmkgRow = { local_datetime?: string; utc_datetime?: string; t?: number; hu?: number; ws?: number; weather?: number; weather_desc?: string; analysis_date?: string };

export function parseBmkg(json: unknown, now = Date.now()): BmkgCast | null {
  const rows = ((json as { data?: { cuaca?: BmkgRow[][] }[] })?.data?.[0]?.cuaca ?? []).flat().filter((r) => r && r.local_datetime && typeof r.t === 'number');
  if (!rows.length) return null;
  const t = (r: BmkgRow) => Date.parse(String(r.utc_datetime).replace(' ', 'T') + 'Z');
  const nearest = rows.reduce((a, b) => (Math.abs(t(b) - now) < Math.abs(t(a) - now) ? b : a));
  const n = nearest;
  return {
    now: { at: String(n.local_datetime), temp: Number(n.t), humidity: n.hu ?? null, wind: n.ws ?? null, desc: String(n.weather_desc ?? '–'), icon: bmkgIcon(Number(n.weather)) },
    slots: rows
      .filter((r) => t(r) >= t(nearest))
      .slice(0, 6)
      .map((r) => ({ at: String(r.local_datetime), label: hh(String(r.local_datetime)), temp: Number(r.t), pop: null, icon: bmkgIcon(Number(r.weather)) })),
    analysisDate: n.analysis_date ?? null,
  };
}

type OmJson = {
  current?: { time: string; temperature_2m: number; relative_humidity_2m?: number; wind_speed_10m?: number; weather_code: number };
  hourly?: { time: string[]; temperature_2m: number[]; precipitation_probability: (number | null)[]; weather_code: number[] };
  daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[]; precipitation_sum: number[]; uv_index_max?: (number | null)[] };
};

export function parseOpenMeteo(json: unknown): OmCast | null {
  const j = json as OmJson;
  if (!j?.current || !j.hourly || !j.daily) return null;
  const c = j.current;
  const w = wmo(c.weather_code);
  const start = j.hourly.time.findIndex((x) => x >= c.time.slice(0, 13));
  const hours = j.hourly.time.slice(Math.max(0, start), Math.max(0, start) + 6).map((at, k) => {
    const i = Math.max(0, start) + k;
    return { at, label: hh(at), temp: j.hourly!.temperature_2m[i], pop: j.hourly!.precipitation_probability[i] ?? null, icon: wmo(j.hourly!.weather_code[i]).icon };
  });
  const openPop = j.daily.time.map((date) => {
    let pop = 0;
    j.hourly!.time.forEach((at, i) => {
      const h = Number(at.slice(11, 13));
      if (at.startsWith(date) && h >= 8 && h <= 16) pop = Math.max(pop, j.hourly!.precipitation_probability[i] ?? 0);
    });
    return { date, pop };
  });
  return {
    now: { at: c.time.replace('T', ' '), temp: c.temperature_2m, humidity: c.relative_humidity_2m ?? null, wind: c.wind_speed_10m ?? null, desc: w.desc, icon: w.icon },
    hours,
    days: j.daily.time.map((date, i) => {
      const d = wmo(j.daily!.weather_code[i]);
      return {
        date,
        min: j.daily!.temperature_2m_min[i],
        max: j.daily!.temperature_2m_max[i],
        pop: j.daily!.precipitation_probability_max[i] ?? 0,
        rainMm: j.daily!.precipitation_sum[i] ?? 0,
        uv: j.daily!.uv_index_max?.[i] ?? null,
        icon: d.icon,
        desc: d.desc,
      };
    }),
    openPop,
  };
}

export function parseAir(json: unknown): AirCast | null {
  const c = (json as { current?: { time: string; us_aqi: number; pm2_5: number } })?.current;
  return c && typeof c.us_aqi === 'number' ? { aqi: c.us_aqi, pm25: c.pm2_5, at: c.time.replace('T', ' ') } : null;
}

/** US AQI bands (EPA). */
export function aqiBand(aqi: number): { label: string; tone: 'good' | 'mid' | 'bad' } {
  if (aqi <= 50) return { label: 'Baik', tone: 'good' };
  if (aqi <= 100) return { label: 'Sedang', tone: 'mid' };
  if (aqi <= 150) return { label: 'Tidak sehat (sensitif)', tone: 'bad' };
  return { label: 'Tidak sehat', tone: 'bad' };
}
