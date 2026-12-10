import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { recommend, type Recommendation } from '../engine/actions';
import { toScenario, type NewEvent, type ParkEvent, type Scenario } from '../engine/events';
import { simulate, type DayResult } from '../engine/sim';

const KEY = 'jtp1.events.v1';
const CHANNEL = 'jtp1';

interface Store {
  events: ParkEvent[];
  scenario: Scenario;
  day: DayResult;
  recs: Recommendation[];
  dispatch: (e: NewEvent) => void;
}

const Ctx = createContext<Store | null>(null);

function load(): ParkEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ParkEvent[]) : [];
  } catch {
    return [];
  }
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<ParkEvent[]>(load);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (msg: MessageEvent<ParkEvent>) => {
      setEvents((prev) => (prev.some((e) => e.id === msg.data.id) ? prev : [...prev, msg.data]));
    };
    channel.current = ch;
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setEvents(load());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ch.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(events));
  }, [events]);

  const scenario = useMemo(() => toScenario(events), [events]);
  const day = useMemo(() => simulate(scenario), [scenario]);
  const recs = useMemo(() => recommend(scenario, day), [scenario, day]);

  const dispatch = useCallback(
    (e: NewEvent) => {
      const full = { ...e, id: newId(), at: scenario.slot, ts: Date.now() } as ParkEvent;
      setEvents((prev) => [...prev, full]);
      channel.current?.postMessage(full);
    },
    [scenario.slot],
  );

  const value = useMemo(() => ({ events, scenario, day, recs, dispatch }), [events, scenario, day, recs, dispatch]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
