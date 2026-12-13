import { useEffect, useState } from 'react';
import { DEFAULT_PARAMS, PARAM_META_BY_KEY, type ParamKey } from '../../analytics/params';
import { useStore } from '../../state/store';
import { fmtParam } from './format';
import { Icon } from './icons';

const scale = (k: ParamKey) => (PARAM_META_BY_KEY[k].unit === 'pct' ? 100 : 1);

/** Slider + number input bound to one analytics parameter; every change is a logged event. */
export function ParamControl({ k, compact }: { k: ParamKey; compact?: boolean }) {
  const { scenario, dispatch } = useStore();
  const m = PARAM_META_BY_KEY[k];
  const v = scenario.params[k];
  const s = scale(k);
  const [draft, setDraft] = useState(String(Math.round(v * s * 1000) / 1000));
  useEffect(() => setDraft(String(Math.round(v * s * 1000) / 1000)), [v, s]);
  const commit = (raw: string) => {
    const n = Number(raw.replace(',', '.'));
    if (Number.isFinite(n) && Math.abs(n / s - v) > 1e-12) dispatch({ type: 'param_set', key: k, value: n / s });
    else setDraft(String(Math.round(v * s * 1000) / 1000));
  };
  const changed = Math.abs(v - DEFAULT_PARAMS[k]) > 1e-12;
  return (
    <div className={`pctl ${compact ? 'compact' : ''} ${changed ? 'changed' : ''}`} data-testid={`param-${k}`}>
      <label>
        <span>{m.label}</span>
        <small>{m.appliesTo}</small>
      </label>
      <input
        type="range"
        min={m.min * s}
        max={m.max * s}
        step={m.step * s}
        value={v * s}
        onChange={(e) => dispatch({ type: 'param_set', key: k, value: Number(e.target.value) / s })}
        aria-label={`${m.label} (slider)`}
      />
      <span className="pctl-num">
        <input type="number" value={draft} step={m.step * s} min={m.min * s} max={m.max * s} onChange={(e) => setDraft(e.target.value)} onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commit((e.target as HTMLInputElement).value)} aria-label={m.label} data-testid={`param-input-${k}`} />
        <em>{m.unit === 'pct' ? '%' : m.unit === 'mm' ? 'mm' : '×'}</em>
      </span>
      <button type="button" className="btn-icon sm" disabled={!changed} onClick={() => dispatch({ type: 'param_reset', key: k })} title={`Reset ke default ${fmtParam(m, DEFAULT_PARAMS[k])}`} aria-label={`Reset ${m.label}`} data-testid={`param-reset-${k}`}>
        <Icon name="reset" size={13} />
      </button>
    </div>
  );
}
