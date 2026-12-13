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
  contentStyle: { borderRadius: 10, border: '1px solid #e4e7e1', boxShadow: '0 8px 24px rgba(16,24,16,.08)', fontSize: 12 },
  labelStyle: { fontWeight: 650, color: '#131613' },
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
