import { LANDMARKS, OFFICIAL_MAP, OFF_MAP, RIDE_PINS } from '../../data/officialMap';

export type Tone = 'ok' | 'warn' | 'bad' | 'off' | 'neutral';

export interface MapItem {
  id: string;
  name: string;
  value: string;
  tone: Tone;
  /** 0..1, scales the pin for share-type metrics. */
  weight?: number;
}

export function toneFor(v: number, warn: number, bad: number): Tone {
  return v >= bad ? 'bad' : v >= warn ? 'warn' : 'ok';
}

export function OfficialMap({
  items,
  selected = 'all',
  onPick,
  legend,
  testId = 'official-map',
}: {
  items: MapItem[];
  selected?: string;
  onPick?: (id: string) => void;
  legend?: { tone: Tone; label: string }[];
  testId?: string;
}) {
  const pinned = items.filter((i) => RIDE_PINS[i.id]);
  const off = items.filter((i) => !RIDE_PINS[i.id]);
  return (
    <div className="omap" data-testid={testId}>
      <div className="omap-stage" style={{ aspectRatio: `${OFFICIAL_MAP.w} / ${OFFICIAL_MAP.h}` }}>
        <img src={OFFICIAL_MAP.src} alt="Peta resmi Jatim Park 1" loading="lazy" decoding="async" />
        {LANDMARKS.map((l) => (
          <span key={l.id} className="omap-lm" style={{ left: `${l.x}%`, top: `${l.y}%` }}>
            {l.label}
          </span>
        ))}
        {pinned.map((i) => {
          const p = RIDE_PINS[i.id];
          const on = selected === i.id;
          const dim = selected !== 'all' && !on;
          return (
            <button
              key={i.id}
              type="button"
              className={`omap-pin t-${i.tone}${on ? ' on' : ''}${dim ? ' dim' : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, ['--s' as string]: String(0.85 + (i.weight ?? 0.3) * 1.4) }}
              onClick={() => onPick?.(i.id)}
              aria-pressed={on}
              aria-label={`${i.name}: ${i.value}`}
              data-testid={`omap-pin-${i.id}`}
            >
              <i />
              <b className="num">{i.value}</b>
              <span>{i.name}</span>
            </button>
          );
        })}
        <small className="omap-credit">{OFFICIAL_MAP.credit} · posisi ilustratif</small>
      </div>
      {(off.length > 0 || legend) && (
        <div className="omap-foot">
          {legend?.map((l) => (
            <span key={l.tone} className={`omap-key t-${l.tone}`}>
              <i />
              {l.label}
            </span>
          ))}
          {off.map((i) => (
            <button key={i.id} type="button" className={`omap-off t-${i.tone}${selected === i.id ? ' on' : ''}`} onClick={() => onPick?.(i.id)} title={OFF_MAP[i.id]}>
              <i />
              {i.name} <b className="num">{i.value}</b>
              <small>{OFF_MAP[i.id] ?? 'di luar peta'}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
