import { RIDES, ZONES, type ZoneId } from '../data/park';
import { slotLabel } from './clock';
import { isActive, type ActionKind, type Scenario } from './events';
import { projectedToClose, simulate, type DayResult } from './sim';

export interface Recommendation {
  key: string;
  action: ActionKind;
  target: string;
  title: string;
  why: string;
  /** Estimated net Rp saved: Revenue at Risk drop now + extra net revenue to closing. */
  savedRp: number;
  ref: string;
}

export const ACTION_REF: Record<ActionKind, string> = {
  fast_track: 'Li & Li 2023 · Heliyon',
  flash_voucher: 'Malasevska dkk. 2020 · JTTM',
  redirect_indoor: 'Coles dkk. 2026 · CIT',
  shuttle_museum: 'Asumsi operasional',
};

export function actionTitle(action: ActionKind, target: string): string {
  const ride = RIDES.find((r) => r.id === target);
  switch (action) {
    case 'fast_track':
      return `Buka Fast-Track ${ride?.name ?? target}`;
    case 'flash_voucher':
      return `Flash Voucher F&B ${ZONES[target as ZoneId]?.name ?? target}`;
    case 'redirect_indoor':
      return 'Alihkan ke Science Center & Museum';
    case 'shuttle_museum':
      return 'Tambah shuttle ke Museum Tubuh';
  }
}

export function withAction(sc: Scenario, action: ActionKind, target: string, id = 'preview'): Scenario {
  return { ...sc, actions: [...sc.actions, { id, at: sc.slot, action, target }] };
}

export function estimateSaved(sc: Scenario, day: DayResult, action: ActionKind, target: string): number {
  const next = simulate(withAction(sc, action, target));
  const riskDrop = day.current.revenueAtRisk - next.current.revenueAtRisk;
  const revenueGain = projectedToClose(next, sc.slot) - projectedToClose(day, sc.slot);
  return riskDrop + revenueGain;
}

export function recommend(sc: Scenario, day: DayResult): Recommendation[] {
  const cur = day.current;
  const out: Omit<Recommendation, 'savedRp' | 'ref' | 'title' | 'key'>[] = [];
  const reds = cur.rides.filter((r) => r.status === 'red');
  for (const r of reds) {
    if (!isActive(sc, 'fast_track', r.id, sc.slot)) out.push({ action: 'fast_track', target: r.id, why: `Antrean ${r.wait} mnt` });
  }
  const zones = new Set(reds.map((r) => RIDES.find((x) => x.id === r.id)!.zone));
  for (const z of zones) {
    if (!isActive(sc, 'flash_voucher', z, sc.slot)) out.push({ action: 'flash_voucher', target: z, why: `Zona ${z} overload` });
  }
  if (cur.weather !== 'cerah' && !isActive(sc, 'redirect_indoor', 'indoor', sc.slot)) {
    out.push({ action: 'redirect_indoor', target: 'indoor', why: cur.weather === 'hujan' ? 'Outdoor tutup karena hujan' : 'Kapasitas outdoor turun' });
  }
  const museum = cur.rides.find((r) => r.id === 'museumtubuh');
  if (museum && museum.status !== 'green' && museum.status !== 'black' && !isActive(sc, 'shuttle_museum', 'museumtubuh', sc.slot)) {
    out.push({ action: 'shuttle_museum', target: 'museumtubuh', why: `Museum Tubuh ${museum.wait} mnt` });
  }
  return out
    .map((c) => ({
      ...c,
      key: `${c.action}:${c.target}`,
      title: actionTitle(c.action, c.target),
      ref: ACTION_REF[c.action],
      savedRp: estimateSaved(sc, day, c.action, c.target),
    }))
    .filter((c) => c.savedRp > 0)
    .sort((x, y) => y.savedRp - x.savedRp);
}

export interface LedgerRow {
  id: string;
  at: number;
  time: string;
  kind: 'aksi' | 'voucher' | 'pemulihan' | 'cuaca' | 'bus';
  label: string;
  status: 'Dieksekusi' | 'Diklaim' | 'Terkirim' | 'Tercatat';
  amountRp: number;
}

const WEATHER_LABEL = { cerah: 'Cerah', kabut: 'Berkabut', hujan: 'Hujan Deras' } as const;

export function ledger(sc: Scenario): LedgerRow[] {
  const rows: LedgerRow[] = [];
  sc.actions.forEach((act, i) => {
    if (act.at > sc.slot) return;
    const before: Scenario = { ...sc, slot: act.at, actions: sc.actions.slice(0, i) };
    const day = simulate(before);
    rows.push({
      id: act.id,
      at: act.at,
      time: slotLabel(act.at),
      kind: 'aksi',
      label: actionTitle(act.action, act.target),
      status: 'Dieksekusi',
      amountRp: estimateSaved(before, day, act.action, act.target),
    });
  });
  for (const v of sc.vouchers) {
    if (v.at > sc.slot) continue;
    rows.push({ id: v.code, at: v.at, time: slotLabel(v.at), kind: 'voucher', label: `Flash Voucher ${v.code} · ${v.ticket}`, status: 'Diklaim', amountRp: -sc.settings.flashVoucherCost });
  }
  for (const f of sc.feedback) {
    if (f.at > sc.slot || f.topic !== 'antrean' || !f.code) continue;
    rows.push({ id: f.code, at: f.at, time: slotLabel(f.at), kind: 'pemulihan', label: `E-voucher pemulihan ${f.code} · ${f.ticket}`, status: 'Terkirim', amountRp: -sc.settings.recoveryVoucher });
  }
  for (const w of sc.weather) {
    if (w.at > sc.slot) continue;
    rows.push({ id: `w${w.at}${w.weather}`, at: w.at, time: slotLabel(w.at), kind: 'cuaca', label: `Cuaca: ${WEATHER_LABEL[w.weather]}`, status: 'Tercatat', amountRp: 0 });
  }
  for (const b of sc.buses) {
    if (b.at > sc.slot) continue;
    rows.push({ id: `b${b.at}${rows.length}`, at: b.at, time: slotLabel(b.at), kind: 'bus', label: 'Rombongan bus masuk', status: 'Tercatat', amountRp: 0 });
    if (b.cancelledAt !== undefined && b.cancelledAt <= sc.slot) {
      rows.push({ id: `bx${b.cancelledAt}${rows.length}`, at: b.cancelledAt, time: slotLabel(b.cancelledAt), kind: 'bus', label: 'Bus dibatalkan', status: 'Tercatat', amountRp: 0 });
    }
  }
  return rows.sort((x, y) => y.at - x.at);
}
