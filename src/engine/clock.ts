import { OPEN_MIN, SLOT_MIN, SLOTS } from '../data/park';

export function slotLabel(slot: number): string {
  const m = OPEN_MIN + slot * SLOT_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
}

export function hourOf(slot: number): number {
  return Math.floor((OPEN_MIN + slot * SLOT_MIN) / 60);
}

export const LAST_SLOT = SLOTS - 1;
