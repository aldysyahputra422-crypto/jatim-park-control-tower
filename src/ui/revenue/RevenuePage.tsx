import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PRICE_SOURCE, TICKETS } from '../../data/park';
import { hourOf, slotLabel } from '../../engine/clock';
import { ledger } from '../../engine/actions';
import type { SlotResult } from '../../engine/sim';
import { num, rp, rpShort } from '../../lib/format';
import { useStore } from '../../state/store';
import { SourceTag } from '../kit/kit';

function Spark({ data, k, color }: { data: SlotResult[]; k: (s: SlotResult) => number; color: string }) {
  const d = data.map((s) => ({ v: k(s) }));
  return (
    <ResponsiveContainer width="100%" height={44}>
      <AreaChart data={d} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`g${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.35} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#g${color.slice(1)})`} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function KpiCard({ label, value, hint, delta, children, testId }: { label: string; value: string; hint: string; delta?: string; children: React.ReactNode; testId?: string }) {
  return (
    <section className="card lcard kpi-card" data-testid={testId}>
      <div className="kpi-card-head">
        <span>{label}</span>
        {delta && <span className="delta num">{delta}</span>}
      </div>
      <div className="kpi-card-value num">{value}</div>
      <div className="stat-hint">{hint}</div>
      {children}
    </section>
  );
}

export function RevenuePage() {
  const { day, scenario, recs } = useStore();
  const upto = day.slots.slice(0, scenario.slot + 1);
  const c = day.current;
  const perCapita = c.cumVisitors ? c.cumRevenue / c.cumVisitors : 0;
  const prev = upto.length > 4 ? upto[upto.length - 5] : undefined;
  const revDelta = prev && prev.cumRevenue > 0 ? (c.cumRevenue / prev.cumRevenue - 1) * 100 : undefined;

  const hours = new Map<number, { hour: string; kedatangan: number; fnbMerch: number; tiket: number }>();
  for (const s of upto) {
    const h = hourOf(s.slot);
    const row = hours.get(h) ?? { hour: `${String(h).padStart(2, '0')}.00`, kedatangan: 0, fnbMerch: 0, tiket: 0 };
    row.kedatangan += s.arrivals + s.busArrivals;
    row.fnbMerch += s.fnbRevenue + s.merchRevenue;
    row.tiket += Object.values(s.ticketRevenue).reduce((a, b) => a + b, 0);
    hours.set(h, row);
  }
  const hourly = [...hours.values()].map((r) => ({ ...r, kedatangan: Math.round(r.kedatangan), fnbMerch: Math.round(r.fnbMerch / 1e6 * 10) / 10 }));

  const sum = (f: (s: SlotResult) => number) => upto.reduce((n, s) => n + f(s), 0);
  const tickets = TICKETS.map((t) => ({ ...t, count: sum((s) => s.ticketCounts[t.id]), revenue: sum((s) => s.ticketRevenue[t.id]) }));
  const ticketTotal = tickets.reduce((n, t) => n + t.revenue, 0);
  const parts = [
    { label: 'Tiket', value: ticketTotal, cls: 'b1' },
    { label: 'F&B', value: sum((s) => s.fnbRevenue), cls: 'b2' },
    { label: 'Merch', value: sum((s) => s.merchRevenue), cls: 'b3' },
    { label: 'Fast-Track', value: sum((s) => s.fastTrackRevenue), cls: 'b4' },
    { label: 'Voucher', value: -sum((s) => s.voucherCost), cls: 'b5' },
  ];
  const gross = parts.filter((p) => p.value > 0).reduce((n, p) => n + p.value, 0);
  const rows = ledger(scenario);
  const top = recs[0];
  const insight =
    c.revenueAtRisk > 0
      ? `${rpShort(c.revenueAtRisk)} berisiko pukul ${slotLabel(scenario.slot)}.${top ? ` Aksi teratas: ${top.title} (+${rpShort(top.savedRp)}).` : ''}`
      : `Tidak ada wahana merah atau tutup pukul ${slotLabel(scenario.slot)}.`;

  return (
    <main className="revenue">
      <header className="page-head">
        <div>
          <p className="crumb">Control Tower › Revenue</p>
          <h1>Revenue Analytics</h1>
        </div>
        <div className="chips">
          <SourceTag source="Simulasi" />
          <span className="chip-light num">s.d. {slotLabel(scenario.slot)}</span>
        </div>
      </header>

      <div className="bento">
        <KpiCard label="Revenue hari ini" value={rpShort(c.cumRevenue)} hint="Net, setelah voucher" delta={revDelta !== undefined ? `+${revDelta.toFixed(1)}% / 1 jam` : undefined} testId="rev-total">
          <Spark data={upto} k={(s) => s.cumRevenue} color="#3b82f6" />
        </KpiCard>
        <KpiCard label="Per-capita spend" value={rp(perCapita)} hint="Tiket + F&B + merch / orang">
          <Spark data={upto} k={(s) => (s.cumVisitors ? s.cumRevenue / s.cumVisitors : 0)} color="#16a34a" />
        </KpiCard>
        <KpiCard label="Pengunjung masuk" value={num(c.cumVisitors)} hint="Termasuk rombongan bus">
          <Spark data={upto} k={(s) => s.cumVisitors} color="#7c3aed" />
        </KpiCard>
        <KpiCard label="Revenue at Risk" value={rpShort(c.revenueAtRisk)} hint="Wahana merah + tutup" testId="rev-risk">
          <Spark data={upto} k={(s) => s.revenueAtRisk} color="#ef4444" />
        </KpiCard>

        <section className="card lcard span-3 chart-card" data-testid="velocity">
          <header className="card-head">
            <h2>Traffic & revenue velocity</h2>
            <span className="legend-light">Batang: kedatangan / jam · Garis: F&B + merch (Rp jt)</span>
          </header>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={hourly} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#eceee9" vertical={false} />
              <XAxis dataKey="hour" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis yAxisId="l" tickLine={false} axisLine={false} fontSize={12} width={44} />
              <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} fontSize={12} width={36} />
              <Tooltip />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="l" dataKey="kedatangan" name="Kedatangan" fill="#3b6df6" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              <Line yAxisId="r" dataKey="fnbMerch" name="F&B + merch (jt)" stroke="#f59e0b" strokeWidth={3} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </section>

        <section className="card lcard" data-testid="ticket-mix">
          <header className="card-head">
            <h2>Campuran tiket</h2>
            <SourceTag source="Terverifikasi" />
          </header>
          <ul className="bars">
            {tickets.map((t) => (
              <li key={t.id}>
                <div className="bar-head">
                  <span>{t.short}</span>
                  <span className="num">{rp(t.price[scenario.day])}</span>
                </div>
                <div className="bar">
                  <i style={{ width: `${ticketTotal ? (t.revenue / ticketTotal) * 100 : 0}%` }} />
                </div>
                <div className="bar-foot">
                  <span className="num">{num(t.count)} tiket</span>
                  <span className="num">{rpShort(t.revenue)}</span>
                </div>
              </li>
            ))}
          </ul>
          <small className="muted">
            Harga: <a href={PRICE_SOURCE.url} target="_blank" rel="noreferrer">{PRICE_SOURCE.label}</a>. Porsi tiket: Asumsi.
          </small>
        </section>

        <section className="card lcard span-2" data-testid="revenue-parts">
          <header className="card-head">
            <h2>Komposisi pendapatan</h2>
            <span className="num strong">{rpShort(c.cumRevenue)}</span>
          </header>
          <div className="stack">
            {parts
              .filter((p) => p.value > 0)
              .map((p) => (
                <i key={p.label} className={p.cls} style={{ width: `${(p.value / gross) * 100}%` }} title={p.label} />
              ))}
          </div>
          <table className="tbl compact">
            <tbody>
              {parts.map((p) => (
                <tr key={p.label}>
                  <td>
                    <i className={`sw ${p.cls}`} /> {p.label}
                  </td>
                  <td className="num">{rp(p.value)}</td>
                  <td className="num muted">{gross ? `${Math.round((Math.max(0, p.value) / gross) * 100)}%` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card lcard span-2 insight" data-testid="insight">
          <span className="tag">Insight</span>
          <p>{insight}</p>
        </section>

        <section className="card lcard span-4" data-testid="ledger">
          <header className="card-head">
            <h2>Buku Aksi</h2>
            <span className="legend-light num">{rows.length} entri</span>
          </header>
          {rows.length === 0 ? (
            <p className="muted">Belum ada aksi. Jalankan simulasi di layar Live.</p>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Jam</th>
                  <th>Kejadian</th>
                  <th>Jenis</th>
                  <th>Status</th>
                  <th className="num">Dampak Rp</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} data-testid={`ledger-${r.kind}`}>
                    <td className="num">{r.time}</td>
                    <td>{r.label}</td>
                    <td>{r.kind}</td>
                    <td>
                      <span className={`st st-${r.status}`}>{r.status}</span>
                    </td>
                    <td className="num">{r.amountRp === 0 ? '–' : r.amountRp > 0 ? `+${rp(r.amountRp)}` : rp(r.amountRp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  );
}
