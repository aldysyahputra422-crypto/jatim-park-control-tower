import { daysUntil, localISO, upcomingHolidays, isLongWeekend } from '../../analytics/holidays';
import { SOURCE_BY_ID } from '../../analytics/sources';
import { ageLabel, combineStatus, type FreshStatus } from '../../live/freshness';
import { BMKG, OM_AIR, OM_FORECAST } from '../../live/registry';
import { useLive, useLiveRegistry, type LiveState } from '../../live/useLive';
import { aqiBand, type NowCast } from '../../live/weather';
import { Icon } from '../dash/icons';
import { StatusPill } from '../dash/viz';
import type { ProvInfo } from '../dash/state';

/** Share of opening hours (08–16) with ≥ this rain probability that we flag; analyst assumption, documented in DATA-FRESHNESS.md. */
export const RAIN_RISK_POP = 60;

export const PROV_WX: ProvInfo = {
  title: 'Prakiraan cuaca live (BMKG + Open-Meteo)',
  cls: 'Prakiraan',
  sources: ['S13', 'S19'],
  indicators: ['O5'],
  note: 'Prakiraan ke depan, bukan kondisi terukur di JTP1. Ambang risiko hujan 60% adalah asumsi analis.',
};
export const PROV_AIR: ProvInfo = { title: 'Kualitas udara termodelkan (CAMS)', cls: 'Prakiraan', sources: ['S20'], note: 'Model grid ±40 km, bukan sensor di lokasi.' };
export const PROV_HOL: ProvInfo = { title: 'Kalender libur resmi 2026–2027', cls: 'Observasi', grade: 'A', sources: ['S17', 'S18'], note: 'Tanggal dari SKB 3 Menteri. Efek libur terhadap kunjungan JTP1 tidak diukur.' };

/** Cached payloads past their stale TTL are kept for diagnostics but never shown as current data. */
const usable = (s: FreshStatus) => s === 'Live' || s === 'Delayed' || s === 'Stale';
function current<T>(l: LiveState<T>): LiveState<T> {
  return usable(l.status) ? l : { ...l, data: null };
}

export function useWeather() {
  const bmkg = current(useLive(BMKG));
  const om = current(useLive(OM_FORECAST));
  const air = current(useLive(OM_AIR));
  const status: FreshStatus = combineStatus(bmkg.status, om.status);
  const now: (NowCast & { provider: string }) | null = bmkg.data ? { ...bmkg.data.now, provider: 'BMKG' } : om.data ? { ...om.data.now, provider: 'Open-Meteo' } : null;
  const hours = bmkg.data?.slots.length ? bmkg.data.slots : (om.data?.hours ?? []);
  const today = localISO(new Date());
  const todayPop = om.data?.openPop.find((d) => d.date === today)?.pop ?? null;
  const riskDays = (om.data?.openPop ?? []).filter((d) => d.pop >= RAIN_RISK_POP);
  return { bmkg, om, air, status, now, hours, todayPop, riskDays, today };
}

const DOW = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const dayName = (iso: string, today: string) => (iso === today ? 'Hari ini' : DOW[new Date(`${iso}T00:00:00`).getDay()]);

export function WeatherNow({ days = true }: { days?: boolean }) {
  const w = useWeather();
  const lo = Math.min(...(w.om.data?.days.map((d) => d.min) ?? [0]));
  const hi = Math.max(...(w.om.data?.days.map((d) => d.max) ?? [1]));
  if (!w.now) {
    return (
      <div className="wx-empty" data-testid="wx-empty">
        <StatusPill status={w.status === 'Loading' ? 'Loading' : 'Unavailable'} />
        <p className="muted">{w.status === 'Loading' ? 'Memuat prakiraan BMKG dan Open-Meteo…' : 'Prakiraan BMKG dan Open-Meteo tidak terjangkau. Tidak ada angka cuaca yang ditampilkan.'}</p>
        {w.status !== 'Loading' && (
          <button type="button" className="btn-icon" onClick={() => (w.bmkg.retry(), w.om.retry())} data-testid="wx-retry">
            <Icon name="refresh" size={14} /> Coba lagi
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="wx-body" data-testid="wx-body" data-provider={w.now.provider}>
      <div className="wx-now">
        <div>
          <div className="wx-temp num">{Math.round(w.now.temp)}°</div>
          <small>
            {w.now.provider} · {w.now.at.slice(11, 16)} WIB
          </small>
        </div>
        <div className="wx-desc">
          <Icon name={w.now.icon} size={30} stroke={1.5} />
          <b>{w.now.desc}</b>
          <small>
            {w.now.humidity != null && `RH ${Math.round(w.now.humidity)}%`}
            {w.now.wind != null && ` · ${Math.round(w.now.wind)} km/j`}
          </small>
        </div>
      </div>
      {w.hours.length > 0 && (
        <div className="wx-hours">
          {w.hours.slice(0, 6).map((h) => (
            <div key={h.at}>
              <small>{h.label}</small>
              <Icon name={h.icon} size={18} stroke={1.6} />
              <b className="num">{Math.round(h.temp)}°</b>
            </div>
          ))}
        </div>
      )}
      {days && w.om.data && (
        <div className="wx-days" data-testid="wx-days">
          {w.om.data.days.map((d, i) => {
            const open = w.om.data!.openPop[i]?.pop ?? d.pop;
            return (
              <div className="wx-day" key={d.date}>
                <span>{dayName(d.date, w.today)}</span>
                <Icon name={d.icon} size={16} stroke={1.6} />
                <small className="num">{Math.round(d.min)}°</small>
                <span className="wx-range">
                  <i style={{ left: `${((d.min - lo) / Math.max(1, hi - lo)) * 100}%`, right: `${100 - ((d.max - lo) / Math.max(1, hi - lo)) * 100}%` }} />
                </span>
                <small className="num">{Math.round(d.max)}°</small>
                <small className={`pop num${open >= RAIN_RISK_POP ? ' risk' : ''}`} title="Peluang hujan maksimum jam 08–16">
                  {open}%
                </small>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AirChip() {
  const air = current(useLive(OM_AIR));
  if (!air.data) return <StatusPill status={air.status} />;
  const b = aqiBand(air.data.aqi);
  return (
    <span className={`aqi aqi-${b.tone}`} data-testid="aqi" title={`PM2.5 ${air.data.pm25} µg/m³ · model CAMS`}>
      AQI <b className="num">{air.data.aqi}</b> {b.label}
    </span>
  );
}

export function HolidayList({ n = 5 }: { n?: number }) {
  const today = localISO(new Date());
  const list = upcomingHolidays(today, n);
  return (
    <ul className="hol" data-testid="holidays">
      {list.map((h) => {
        const d = new Date(`${h.date}T00:00:00`);
        const left = daysUntil(today, h.date);
        return (
          <li key={h.date + h.name}>
            <span className="d">
              <b className="num">{d.getDate()}</b>
              <small>{d.toLocaleDateString('id-ID', { month: 'short' })}</small>
            </span>
            <span>
              <b>{h.name}</b>
              <small className="block muted">
                {h.kind === 'cuti' ? 'Cuti bersama' : 'Libur nasional'} · {DOW[d.getDay()]}
                {isLongWeekend(h.date) ? ' · akhir pekan panjang' : ''}
              </small>
            </span>
            <span className="in num">{left === 0 ? 'hari ini' : `${left} hari`}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function SourceHealth() {
  const reg = useLiveRegistry();
  const now = Date.now();
  return (
    <div className="health" data-testid="source-health">
      {reg.map(({ src, meta, status }) => (
        <div className="health-row" key={src.id} data-testid={`health-${src.id}`}>
          <span>
            <b>{src.name}</b>
            <small>
              {src.provider} · {src.cls} · {SOURCE_BY_ID[src.sourceId]?.id}
            </small>
          </span>
          <StatusPill status={status} testId={`status-${src.id}`} />
          <span>
            <small>Berhasil terakhir</small>
            <b className="num">{meta.lastSuccessAt ? `${new Date(meta.lastSuccessAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · ${ageLabel(now - meta.lastSuccessAt)}` : '–'}</b>
            <small>Percobaan terakhir: {meta.lastAttemptAt ? new Date(meta.lastAttemptAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '–'}{meta.lastError ? ` · gagal (${meta.lastError})` : ''}</small>
          </span>
          <span>
            <small>Frekuensi · cakupan</small>
            <b>{src.frequency}</b>
            <small>{src.coverage}</small>
          </span>
        </div>
      ))}
    </div>
  );
}
