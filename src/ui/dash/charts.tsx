import type { ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';

export function ChartBox({ height = 240, children, label }: { height?: number; children: ReactNode; label: string }) {
  return (
    <div className="chartbox" style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        {children as React.ReactElement}
      </ResponsiveContainer>
    </div>
  );
}

export const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid rgba(255,255,255,.12)', background: 'rgba(28,28,32,.96)', boxShadow: '0 12px 32px rgba(0,0,0,.45)', fontSize: 12, color: '#f4f4f5' },
  labelStyle: { fontWeight: 650, color: '#f4f4f5' },
  itemStyle: { color: '#d4d4d8' },
  cursor: { fill: 'rgba(255,255,255,0.04)' },
} as const;

export function Legend2({ items }: { items: { color: string; label: string; dashed?: boolean; band?: boolean; hollow?: boolean }[] }) {
  return (
    <div className="legend2">
      {items.map((i) => (
        <span key={i.label}>
          <i className={i.band ? 'band' : i.hollow ? 'hollow' : i.dashed ? 'dashed' : ''} style={{ ['--c' as string]: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
