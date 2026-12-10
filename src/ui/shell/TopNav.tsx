import { slotLabel } from '../../engine/clock';
import { useStore } from '../../state/store';

const TABS = [
  { href: '#/live', label: 'Live', match: '#/live' },
  { href: '#/revenue', label: 'Revenue', match: '#/revenue' },
  { href: '#/v/JTP1-0412', label: 'Pengunjung', match: '#/v' },
  { href: '#/settings', label: 'Pengaturan', match: '#/settings' },
];

export function TopNav({ hash, tone }: { hash: string; tone: 'dark' | 'light' }) {
  const { scenario } = useStore();
  return (
    <nav className={`topnav topnav-${tone}`} aria-label="Navigasi utama">
      <a className="brand" href="#/live">
        <i aria-hidden className="brand-mark" />
        <span>
          JTP1 <b>Control Tower</b>
        </span>
      </a>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <a key={t.href} href={t.href} role="tab" aria-selected={hash.startsWith(t.match)} className={hash.startsWith(t.match) ? 'tab on' : 'tab'}>
            {t.label}
          </a>
        ))}
      </div>
      <div className="nav-meta">
        <span className="chip chip-sim">Simulasi</span>
        <span className="chip num" data-testid="clock">
          {scenario.day === 'weekend' ? 'Akhir pekan' : 'Hari kerja'} · {slotLabel(scenario.slot)}
        </span>
      </div>
    </nav>
  );
}
