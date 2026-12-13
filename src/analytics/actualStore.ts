import { useSyncExternalStore } from 'react';
import type { ActualRow } from './actuals';

export interface ActualDataset {
  fileName: string;
  loadedAt: string;
  rows: ActualRow[];
}

const KEY = 'jtp_actual_v1';
let current: ActualDataset | null = read();
const subs = new Set<() => void>();

function read(): ActualDataset | null {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as ActualDataset) : null;
    return v && Array.isArray(v.rows) ? v : null;
  } catch {
    return null;
  }
}

function emit() {
  subs.forEach((f) => f());
}

export function setActuals(d: ActualDataset | null) {
  current = d;
  try {
    if (d) localStorage.setItem(KEY, JSON.stringify(d));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage full or blocked: keep in memory only */
  }
  emit();
}

/** Uploaded actuals live only in this browser (localStorage); nothing is uploaded to a server. */
export function useActuals(): ActualDataset | null {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => current,
    () => null,
  );
}
