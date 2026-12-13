import type { ReactNode } from 'react';
import type { Source } from '../../data/assumptions';
import { STATUS_LABEL, type Status } from '../../engine/status';

export function SourceTag({ source }: { source: Source | 'Simulasi' | 'Observasi' | 'Prakiraan BMKG' }) {
  const cls = source === 'Observasi' || source === 'Prakiraan BMKG' ? 'tag tag-ok' : source === 'Asumsi' ? 'tag tag-asm' : 'tag';
  return <span className={cls}>{source}</span>;
}

export function Stat({ label, value, hint, tone, testId }: { label: string; value: ReactNode; hint: string; tone?: 'risk' | 'accent'; testId?: string }) {
  return (
    <div className={`stat ${tone ? `stat-${tone}` : ''}`} data-testid={testId}>
      <div className="stat-label">{label}</div>
      <div className="stat-value num">{value}</div>
      <div className="stat-hint">{hint}</div>
    </div>
  );
}

export function StatusPill({ status, wait, reason }: { status: Status; wait: number; reason?: string }) {
  return (
    <span className={`pill pill-${status}`}>
      <i aria-hidden className="dot" />
      {status === 'black' ? (reason === 'maintenance' ? 'Maintenance' : 'Tutup · cuaca') : <span className="num">{wait} mnt</span>}
      <span className="sr-only">{STATUS_LABEL[status]}</span>
    </span>
  );
}

export function Card({ title, aside, children, className = '', testId }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; testId?: string }) {
  return (
    <section className={`card ${className}`} data-testid={testId}>
      {(title || aside) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
