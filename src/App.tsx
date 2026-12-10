import { useHash } from './lib/useHash';
import { TopNav } from './ui/shell/TopNav';
import { LivePage } from './ui/live/LivePage';
import { RevenuePage } from './ui/revenue/RevenuePage';
import { SettingsPage } from './ui/settings/SettingsPage';
import { VisitorPage } from './ui/visitor/VisitorPage';

export function App() {
  const hash = useHash();
  const visitor = hash.match(/^#\/v\/([A-Za-z0-9-]{3,24})/);
  const page = visitor ? 'visitor' : hash.startsWith('#/revenue') ? 'revenue' : hash.startsWith('#/settings') ? 'settings' : 'live';
  const tone = page === 'live' ? 'dark' : 'light';
  return (
    <div className={`app app-${tone} page-${page}`}>
      <TopNav hash={visitor ? '#/v' : hash} tone={tone} />
      {page === 'live' && <LivePage />}
      {page === 'revenue' && <RevenuePage />}
      {page === 'settings' && <SettingsPage />}
      {page === 'visitor' && <VisitorPage ticket={visitor![1]} />}
    </div>
  );
}
