import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions';
import type { DayType } from '../data/park';

export type Weather = 'cerah' | 'kabut' | 'hujan';
export type ActionKind = 'fast_track' | 'flash_voucher' | 'redirect_indoor' | 'shuttle_museum';
export type FeedbackTopic = 'antrean' | 'puas' | 'kebersihan';

interface EventBase {
  id: string;
  /** Simulation slot the event happened in. */
  at: number;
  ts: number;
}

export type ParkEvent = EventBase &
  (
    | { type: 'clock_set'; slot: number }
    | { type: 'day_set'; day: DayType }
    | { type: 'weather_set'; weather: Weather }
    | { type: 'bus_added'; count: number }
    | { type: 'action_executed'; action: ActionKind; target: string }
    | { type: 'voucher_claimed'; ticket: string; code: string; zone: string }
    | { type: 'feedback_submitted'; ticket: string; topic: FeedbackTopic; code?: string }
    | { type: 'settings_set'; settings: Partial<Assumptions> }
    | { type: 'reset' }
  );

export type NewEvent = ParkEvent extends infer E ? (E extends ParkEvent ? Omit<E, 'id' | 'at' | 'ts'> : never) : never;

export interface ExecutedAction {
  id: string;
  at: number;
  action: ActionKind;
  target: string;
}

export interface Scenario {
  slot: number;
  day: DayType;
  settings: Assumptions;
  weather: { at: number; weather: Weather }[];
  buses: { at: number; count: number; cancelledAt?: number }[];
  actions: ExecutedAction[];
  vouchers: { at: number; ticket: string; code: string; zone: string }[];
  feedback: { at: number; ticket: string; topic: FeedbackTopic; code?: string }[];
}

export const DEFAULT_SLOT = 12;

export function emptyScenario(): Scenario {
  return {
    slot: DEFAULT_SLOT,
    day: 'weekday',
    settings: { ...DEFAULT_ASSUMPTIONS },
    weather: [],
    buses: [],
    actions: [],
    vouchers: [],
    feedback: [],
  };
}

export function toScenario(events: readonly ParkEvent[]): Scenario {
  let sc = emptyScenario();
  for (const e of events) {
    switch (e.type) {
      case 'reset':
        sc = emptyScenario();
        break;
      case 'clock_set':
        sc.slot = e.slot;
        break;
      case 'day_set':
        sc.day = e.day;
        break;
      case 'weather_set':
        sc.weather.push({ at: e.at, weather: e.weather });
        break;
      case 'bus_added':
        if (e.count > 0) {
          sc.buses.push({ at: e.at, count: e.count });
        } else {
          // "−" cancels the latest bus added by this slot; the cancellation only applies from e.at on.
          for (let i = sc.buses.length - 1; i >= 0; i--) {
            const b = sc.buses[i];
            if (b.at <= e.at && (b.cancelledAt === undefined || b.cancelledAt > e.at)) {
              b.cancelledAt = e.at;
              break;
            }
          }
        }
        break;
      case 'action_executed':
        sc.actions.push({ id: e.id, at: e.at, action: e.action, target: e.target });
        break;
      case 'voucher_claimed':
        sc.vouchers = sc.vouchers.filter((v) => v.ticket !== e.ticket);
        sc.vouchers.push({ at: e.at, ticket: e.ticket, code: e.code, zone: e.zone });
        break;
      case 'feedback_submitted':
        sc.feedback = sc.feedback.filter((f) => f.ticket !== e.ticket);
        sc.feedback.push({ at: e.at, ticket: e.ticket, topic: e.topic, code: e.code });
        break;
      case 'settings_set':
        sc.settings = { ...sc.settings, ...e.settings };
        break;
    }
  }
  return sc;
}

/** Events that happened after the current clock have not happened yet. */
export function visibleAt<T extends { at: number }>(items: readonly T[], slot: number): T[] {
  return items.filter((i) => i.at <= slot);
}

export function weatherAt(sc: Scenario, slot: number): Weather {
  let w: Weather = 'cerah';
  let at = -1;
  for (const item of sc.weather) {
    if (item.at <= slot && item.at <= sc.slot && item.at >= at) {
      w = item.weather;
      at = item.at;
    }
  }
  return w;
}

/** Buses added by the current clock and not cancelled by it. */
export function activeBuses(sc: Scenario) {
  return visibleAt(sc.buses, sc.slot).filter((b) => b.cancelledAt === undefined || b.cancelledAt > sc.slot);
}

export function busesToday(sc: Scenario): number {
  return activeBuses(sc).reduce((n, b) => n + b.count, 0);
}

/** A Flash Voucher promo lasts 30 minutes; other actions stay on for the rest of the day. */
export const FLASH_VOUCHER_SLOTS = 2;

export function isActive(sc: Scenario, action: ActionKind, target: string, slot: number): boolean {
  return sc.actions.some(
    (a) =>
      a.action === action &&
      a.target === target &&
      a.at <= slot &&
      a.at <= sc.slot &&
      (action !== 'flash_voucher' || slot < a.at + FLASH_VOUCHER_SLOTS),
  );
}
