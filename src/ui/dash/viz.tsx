import type { ReactNode } from 'react';
import type { DataClass } from '../../analytics/classes';
import { STATUS_HELP, STATUS_LABEL, type FreshStatus } from '../../live/freshness';
import { Icon } from './icons';

/** Round icon badge; the colour follows the data class or an explicit semantic tone. */
export function Badge({ icon, cls, tone }: { icon: string; cls?: DataClass; tone?: 'orange' | 'red' | 'green' }) {
  return (
    <span className={`badge${tone ? ` tone-${tone}` : ''}`} data-cls={cls} aria-hidden>
      <Icon name={icon} size={15} stroke={2} />
    </span>
  );
}

export function StatusPill({ status, testId }: { status: FreshStatus; testId?: string }) {
  return (
    <span className={`st-pill st-${status}`} title={STATUS_HELP[status]} data-testid={testId} data-status={status}>
      <i className={`sdot sd-${status.toLowerCase()}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export interface RingSlice {
  label: string;
  value: number;
  color: string;
  display?: string;
}

/** Donut with a centred headline; slices keep a 2px gap so small shares stay visible. */
export function Ring({ slices, size = 132, stroke = 14, center, sub, testId }: { slices: RingSlice[]; size?: number; stroke?: number; center: ReactNode; sub?: ReactNode; testId?: string }) {
  const total = slices.reduce((n, s) => n + s.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 2.5 : 0;
  let acc = 0;
  return (
    <div className="ring" data-testid={testId}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={slices.map((s) => `${s.label} ${s.display ?? s.value}`).join(', ')}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        {slices.map((s) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeLinecap="butt"
              strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
              strokeDashoffset={-acc}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              style={{ transition: 'stroke-dasharray 600ms cubic-bezier(.2,.7,.2,1)' }}
            />
          );
          acc += len;
          return el;
        })}
        <text x="50%" y="48%" textAnchor="middle" fill="#f4f4f5" fontSize={size * (String(center).length > 6 ? 0.13 : 0.17)} fontWeight={650} letterSpacing="-0.03em">
          {center}
        </text>
        {sub && (
          <text x="50%" y="63%" textAnchor="middle" fill="#85858d" fontSize={11}>
            {sub}
          </text>
        )}
      </svg>
      <div className="ring-legend">
        {slices.map((s) => (
          <span key={s.label} style={{ ['--c' as string]: s.color }}>
            <i />
            {s.label}
            <b>{s.display ?? s.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ShareBar({ parts }: { parts: { label: string; value: number; color: string; display: string }[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  return (
    <div>
      <div className="sharebar" role="img" aria-label={parts.map((p) => `${p.label} ${p.display}`).join(', ')}>
        {parts.map((p) => (
          <i key={p.label} style={{ flexGrow: p.value / total, ['--c' as string]: p.color }} />
        ))}
      </div>
      <div className="sharelegend">
        {parts.map((p) => (
          <span key={p.label} style={{ ['--c' as string]: p.color }}>
            {p.label}
            <b>{p.display}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export interface Alert {
  sev: 'high' | 'mid' | 'low' | 'info';
  icon: string;
  title: ReactNode;
  detail: ReactNode;
  tag: string;
  href?: string;
}

export function Alerts({ items, testId }: { items: Alert[]; testId?: string }) {
  return (
    <div className="alerts" data-testid={testId}>
      {items.map((a, i) => {
        const body = (
          <>
            <Badge icon={a.icon} tone={a.sev === 'high' ? 'red' : a.sev === 'low' ? 'green' : 'orange'} />
            <span>
              <b>{a.title}</b>
              <small>{a.detail}</small>
            </span>
            <span className={`sev sev-${a.sev}`}>{a.tag}</span>
          </>
        );
        return a.href ? (
          <a key={i} className="alert" href={a.href}>
            {body}
          </a>
        ) : (
          <div key={i} className="alert">
            {body}
          </div>
        );
      })}
    </div>
  );
}

export interface TornadoRow {
  label: string;
  hint: string;
  lo: number;
  hi: number;
  loLabel: string;
  hiLabel: string;
}

/** Sensitivity bars around a base value; width is relative to the largest swing. */
export function Tornado({ rows, base, fmt, testId }: { rows: TornadoRow[]; base: number; fmt: (v: number) => string; testId?: string }) {
  const max = Math.max(1, ...rows.flatMap((r) => [Math.abs(r.lo - base), Math.abs(r.hi - base)]));
  const sorted = [...rows].sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo));
  return (
    <div className="tornado" data-testid={testId}>
      {sorted.map((r) => {
        const lo = Math.min(r.lo, r.hi) - base;
        const hi = Math.max(r.lo, r.hi) - base;
        return (
          <div className="tor-row" key={r.label} title={`${r.loLabel} → ${fmt(r.lo)} · ${r.hiLabel} → ${fmt(r.hi)}`}>
            <span>
              {r.label}
              <small>{r.hint}</small>
            </span>
            <div className="tor-track">
              {lo < 0 && <i className="lo" style={{ left: `${50 + (lo / max) * 50}%`, width: `${(-lo / max) * 50}%` }} />}
              {hi > 0 && <i className="hi" style={{ left: '50%', width: `${(hi / max) * 50}%` }} />}
            </div>
            <b>±{fmt((hi - lo) / 2)}</b>
          </div>
        );
      })}
    </div>
  );
}
