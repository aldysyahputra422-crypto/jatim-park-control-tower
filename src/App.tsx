import { DrawerProvider, AnalyticsProvider, useAnalytics } from './ui/dash/state';
import { Drawer, FilterBar, Rail } from './ui/dash/Shell';
import { MetodologiPage } from './ui/pages/Metodologi';
import { MusimPage } from './ui/pages/Musim';
import { OperasionalPage } from './ui/pages/Operasional';
import { PengunjungPage } from './ui/pages/Pengunjung';
import { PortalPage } from './ui/pages/Portal';
import { RevenuePage } from './ui/pages/Revenue';
import { RingkasanPage } from './ui/pages/Ringkasan';
import { SimulatorPage } from './ui/pages/Simulator';
import { WahanaPage } from './ui/pages/Wahana';
import { AntreanPage } from './ui/pages/Antrean';
import { CuacaPage } from './ui/pages/Cuaca';
import { KeuanganPage } from './ui/pages/Keuangan';
import { BriefPage } from './ui/pages/Brief';

const ANALYTIC = new Set(['ringkasan', 'brief', 'pengunjung', 'wahana', 'revenue', 'keuangan', 'antrean', 'operasional', 'musim']);

function Layout() {
  const { route } = useAnalytics();
  const p = route.page;
  return (
    <div className={`app shell page-${p}`}>
      <Rail page={p} />
      <div className="shell-main">
        {ANALYTIC.has(p) && <FilterBar />}
        {p === 'ringkasan' && <RingkasanPage />}
        {p === 'brief' && <BriefPage />}
        {p === 'pengunjung' && <PengunjungPage />}
        {p === 'wahana' && <WahanaPage />}
        {p === 'revenue' && <RevenuePage />}
        {p === 'operasional' && <OperasionalPage />}
        {p === 'musim' && <MusimPage />}
        {p === 'keuangan' && <KeuanganPage />}
        {p === 'antrean' && <AntreanPage />}
        {p === 'cuaca' && <CuacaPage />}
        {p === 'simulator' && <SimulatorPage />}
        {p === 'portal' && <PortalPage ticket={route.ticket ?? 'JTP1-0412'} />}
        {p === 'metodologi' && <MetodologiPage />}
      </div>
      <Drawer />
    </div>
  );
}

export function App() {
  return (
    <DrawerProvider>
      <AnalyticsProvider>
        <Layout />
      </AnalyticsProvider>
    </DrawerProvider>
  );
}
