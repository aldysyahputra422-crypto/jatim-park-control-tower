import { describe, expect, it } from 'vitest';
import { RIDES, SLOTS } from '../data/park';
import { recommend, withAction } from './actions';
import { busesToday, emptyScenario, toScenario, weatherAt, type Scenario } from './events';
import { simulate } from './sim';
import { statusOf } from './status';

const rainy = (sc: Scenario): Scenario => ({ ...sc, weather: [{ at: sc.slot, weather: 'hujan' }] });

describe('status thresholds', () => {
  it('maps waits to RAG at 15 and 35 minutes', () => {
    expect(statusOf(14, false)).toBe('green');
    expect(statusOf(15, false)).toBe('yellow');
    expect(statusOf(35, false)).toBe('yellow');
    expect(statusOf(36, false)).toBe('red');
    expect(statusOf(0, true)).toBe('black');
  });
});

describe('simulate', () => {
  it('is deterministic', () => {
    expect(simulate(emptyScenario())).toEqual(simulate(emptyScenario()));
  });

  it('admits the configured daily visitors on a dry day', () => {
    const sc = emptyScenario();
    const day = simulate({ ...sc, slot: 31 });
    expect(day.current.cumVisitors).toBeCloseTo(sc.settings.visitorsWeekday, 0);
  });

  it('closes every outdoor ride in heavy rain', () => {
    const day = simulate(rainy(emptyScenario()));
    for (const r of RIDES.filter((x) => x.kind === 'outdoor')) {
      const st = day.current.rides.find((x) => x.id === r.id)!;
      expect(st.status).toBe('black');
      expect(st.reason).toBe('cuaca');
    }
  });

  it('pushes demand indoors in rain and raises Revenue at Risk', () => {
    const dry = simulate(emptyScenario());
    const wet = simulate(rainy(emptyScenario()));
    const indoor = (d: typeof dry) =>
      d.current.rides.filter((r) => RIDES.find((x) => x.id === r.id)!.kind === 'indoor' && r.status !== 'black').reduce((n, r) => n + r.wait, 0);
    expect(indoor(wet)).toBeGreaterThan(indoor(dry));
    expect(wet.current.revenueAtRisk).toBeGreaterThan(dry.current.revenueAtRisk);
  });

  it('keeps visitors conserved: in-park equals admitted minus exits', () => {
    const day = simulate({ ...rainy(emptyScenario()), slot: 31 });
    const admitted = day.slots.reduce((n, s) => n + s.arrivals + s.busArrivals, 0);
    const left = day.slots.reduce((n, s) => n + s.exits, 0);
    expect(admitted - left).toBeCloseTo(day.slots[31].inPark, 6);
  });

  it('adds bus passengers over two slots', () => {
    const sc = emptyScenario();
    const base = simulate(sc);
    const bus = simulate({ ...sc, buses: [{ at: sc.slot, count: 2 }] });
    expect(bus.current.inPark - base.current.inPark).toBeGreaterThan(40);
    expect(bus.slots[sc.slot + 1].busArrivals).toBe(50);
  });
});

describe('event timeline', () => {
  it('weather set after rewinding the clock does not override a later change', () => {
    const sc: Scenario = { ...emptyScenario(), slot: 24, weather: [{ at: 20, weather: 'hujan' }, { at: 12, weather: 'kabut' }] };
    expect(weatherAt(sc, 15)).toBe('kabut');
    expect(weatherAt(sc, 22)).toBe('hujan');
  });

  it('removing a bus undoes the latest arrived bus', () => {
    const sc = toScenario([
      { id: '1', ts: 0, at: 10, type: 'bus_added', count: 1 },
      { id: '2', ts: 0, at: 20, type: 'clock_set', slot: 20 },
      { id: '3', ts: 0, at: 20, type: 'bus_added', count: -1 },
    ]);
    expect(busesToday(sc)).toBe(0);
    expect(simulate(sc).slots[10].busArrivals).toBe(0);
    const rewound = { ...sc, slot: 15 };
    expect(busesToday(rewound)).toBe(1);
    expect(simulate(rewound).slots[10].busArrivals).toBe(sc.settings.busSize / 2);
    const recancelled = toScenario([
      { id: '1', ts: 0, at: 10, type: 'bus_added', count: 1 },
      { id: '2', ts: 0, at: 20, type: 'bus_added', count: -1 },
      { id: '3', ts: 0, at: 15, type: 'bus_added', count: -1 },
    ]);
    expect(busesToday({ ...recancelled, slot: 15 })).toBe(0);
  });

  it('a ticket keeps one voucher after the clock is rewound and it claims again', () => {
    const sc = toScenario([
      { id: '1', ts: 0, at: 14, type: 'voucher_claimed', ticket: 'T1', code: 'FV-A', zone: 'C' },
      { id: '2', ts: 0, at: 12, type: 'voucher_claimed', ticket: 'T1', code: 'FV-B', zone: 'C' },
    ]);
    expect(sc.vouchers).toEqual([{ at: 12, ticket: 'T1', code: 'FV-B', zone: 'C' }]);
  });

  it('a bus at the last slot brings all its passengers in that slot', () => {
    const sc: Scenario = { ...emptyScenario(), slot: SLOTS - 1, buses: [{ at: SLOTS - 1, count: 1 }] };
    expect(simulate(sc).slots[SLOTS - 1].busArrivals).toBe(sc.settings.busSize);
  });
});

describe('rule engine', () => {
  it('recommends redirecting indoors when it rains and the action lowers risk', () => {
    const sc = rainy(emptyScenario());
    const day = simulate(sc);
    const recs = recommend(sc, day);
    const redirect = recs.find((r) => r.action === 'redirect_indoor');
    expect(redirect).toBeDefined();
    expect(redirect!.savedRp).toBeGreaterThan(0);
    const after = simulate(withAction(sc, 'redirect_indoor', 'indoor'));
    expect(after.current.revenueAtRisk).toBeLessThan(day.current.revenueAtRisk);
  });

  it('fast-track lowers the wait of an overloaded ride', () => {
    const sc: Scenario = { ...emptyScenario(), day: 'weekend' };
    const day = simulate(sc);
    const red = day.current.rides.find((r) => r.status === 'red');
    expect(red).toBeDefined();
    const after = simulate(withAction(sc, 'fast_track', red!.id));
    expect(after.current.rides.find((r) => r.id === red!.id)!.wait).toBeLessThan(red!.wait);
  });
});
