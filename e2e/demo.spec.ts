import { test, type Locator, type Page } from '@playwright/test';

test.use({
  viewport: { width: 1920, height: 1080 },
  launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  video: { mode: 'on', size: { width: 1920, height: 1080 } },
});

const BEAT = 1400;

async function caption(page: Page, step: string, text: string) {
  await page.evaluate(
    ([s, t]) => {
      let el = document.getElementById('demo-caption');
      if (!el) {
        el = document.createElement('div');
        el.id = 'demo-caption';
        el.style.cssText =
          'position:fixed;left:24px;bottom:24px;z-index:9999;padding:10px 18px;border-radius:999px;background:rgba(21,21,24,.92);border:1px solid rgba(255,255,255,.12);color:#fff;font:600 17px Inter Variable,system-ui;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;transition:opacity .3s';
        document.body.appendChild(el);
      }
      el.innerHTML = `<span style="color:#ff8a45;margin-right:10px">${s}</span>${t}`;
    },
    [step, text],
  );
}

async function installCursor(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div');
      c.style.cssText =
        'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,107,26,.55);border:2px solid #fff;z-index:10000;pointer-events:none;transition:transform .12s';
      document.body.appendChild(c);
      window.addEventListener('mousemove', (e) => (c.style.left = `${e.clientX}px`, c.style.top = `${e.clientY}px`));
      window.addEventListener('mousedown', () => (c.style.transform = 'scale(.7)'));
      window.addEventListener('mouseup', () => (c.style.transform = 'scale(1)'));
    });
  });
}

async function glide(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('target not visible');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 28 });
  await page.waitForTimeout(250);
}

async function tap(page: Page, target: Locator) {
  await glide(page, target);
  await target.click();
}

async function slide(page: Page, slider: Locator, value: number, max: number) {
  const box = (await slider.boundingBox())!;
  const x = box.x + 8 + ((box.width - 16) * value) / max;
  await page.mouse.move(x, box.y + box.height / 2, { steps: 20 });
  await slider.fill(String(value));
}

async function scrollTo(page: Page, target: Locator) {
  await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  await page.waitForTimeout(700);
}

test('demo', async ({ page }) => {
  test.setTimeout(300_000);
  await installCursor(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/ringkasan');
  await page.mouse.move(960, 540);
  await page.waitForTimeout(BEAT);

  await caption(page, '0', 'Executive Overview · kondisi hari ini dari prakiraan BMKG/Open-Meteo dan kalender SKB');
  await glide(page, page.getByTestId('today-weather'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('today-alerts'));
  await page.waitForTimeout(BEAT);
  await scrollTo(page, page.getByTestId('kpi-v1'));
  await caption(page, '1', 'Observasi tahunan JTP1 terpisah dari analisis simulasi');
  await glide(page, page.getByTestId('kpi-v1'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('panel-V1-V4'));
  await page.waitForTimeout(BEAT);
  await caption(page, '1', 'Setiap angka membawa kelas data · klik untuk sumber dan metodologi');
  await tap(page, page.getByTestId('kpi-v1').getByTestId('prov-chip'));
  await page.waitForTimeout(BEAT * 2);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  await caption(page, '2', 'Cross-filter: klik bulan Juli');
  const bars = page.getByTestId('panel-V3').locator('.recharts-bar-rectangle');
  await scrollTo(page, page.getByTestId('panel-V3'));
  await tap(page, bars.nth(6));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('kpi-sim-visitors'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('xfilter-month'));
  await page.waitForTimeout(600);

  await caption(page, '3', 'Filter global: weekend · tersimpan di URL');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(500);
  await tap(page, page.getByTestId('f-tags').locator('summary'));
  await tap(page, page.getByTestId('f-tags-weekend'));
  await page.keyboard.press('Escape');
  await page.mouse.click(1500, 400);
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('nav-pengunjung'));
  await page.waitForTimeout(BEAT);
  await scrollTo(page, page.getByTestId('table-harian'));
  await caption(page, '3', 'Drill-through: buka tanggal di Simulator Operasional');
  await tap(page, page.getByTestId('table-harian').locator('tbody tr').nth(2));
  await page.waitForTimeout(BEAT * 1.5);

  await caption(page, '4', 'Simulator Operasional · citra satelit Esri · posisi ilustratif');
  await page.waitForTimeout(BEAT * 1.5);
  const weather = page.getByTestId('weather-slider');
  await glide(page, weather);
  await slide(page, weather, 2, 2);
  await caption(page, '4', 'Skenario hujan deras · wahana outdoor tutup');
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('kpi-risk'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('execute-top'));
  await page.waitForTimeout(BEAT * 1.5);

  await caption(page, '5', 'Wahana · pola dari proksi eksternal, bukan pengukuran JTP1');
  await tap(page, page.getByTestId('nav-wahana'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('table-wahana').getByText('Waterboom'));
  await page.waitForTimeout(BEAT * 1.5);
  await scrollTo(page, page.getByTestId('panel-A4'));
  await page.waitForTimeout(BEAT);

  await caption(page, '6', 'Revenue tersimulasi · basis harga 2026');
  await tap(page, page.getByTestId('nav-revenue'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('revenue-banner'));
  await page.waitForTimeout(BEAT);
  await scrollTo(page, page.getByTestId('dyn-delta'));
  await caption(page, '6', 'Harga dinamis: benchmark literatur 0,5–7,5%, uplift = asumsi');
  await glide(page, page.getByTestId('dyn-delta'));
  await page.waitForTimeout(BEAT * 1.5);

  await caption(page, '6', 'Financial Analytics · sensitivitas revenue tersimulasi');
  await tap(page, page.getByTestId('nav-keuangan'));
  await page.waitForTimeout(BEAT);
  await scrollTo(page, page.getByTestId('fin-tornado'));
  await glide(page, page.getByTestId('fin-tornado'));
  await page.waitForTimeout(BEAT * 1.5);

  await caption(page, '6', 'Queue & Capacity · heatmap pola proksi, klik untuk cross-filter');
  await tap(page, page.getByTestId('nav-antrean'));
  await page.waitForTimeout(BEAT);
  await scrollTo(page, page.getByTestId('queue-heatmap'));
  const heatRide = (name: string) => page.getByTestId('queue-heatmap').getByRole('button', { name });
  if ((await page.getByTestId('queue-heatmap').locator('.heat-name').count()) === 1) await tap(page, page.getByTestId('queue-heatmap').locator('.heat-name').first());
  await page.waitForTimeout(BEAT);
  await tap(page, heatRide('Gatot Kaca Coaster'));
  await page.waitForTimeout(BEAT);
  await tap(page, heatRide('Gatot Kaca Coaster'));
  await page.waitForTimeout(500);

  await caption(page, '7', 'Weather & External · prakiraan live, AQI termodelkan, libur resmi');
  await tap(page, page.getByTestId('nav-cuaca'));
  await page.waitForTimeout(BEAT * 1.5);
  await scrollTo(page, page.getByTestId('panel-holidays'));
  await page.waitForTimeout(BEAT);

  await caption(page, '7', 'Kalender 2023: kategori asli vs kategori model');
  await tap(page, page.getByTestId('nav-musim'));
  await page.waitForTimeout(BEAT * 2);

  await caption(page, '8', 'Methodology Center · preset dan riwayat parameter');
  await tap(page, page.getByTestId('nav-metodologi'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('preset-tajam'));
  await page.waitForTimeout(BEAT);
  const price = page.getByTestId('param-input-priceIndex');
  await glide(page, price);
  await price.fill('1.1');
  await price.press('Enter');
  await page.waitForTimeout(600);
  await scrollTo(page, page.getByTestId('param-history'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('reset-all'));
  await page.waitForTimeout(BEAT);

  await caption(page, '9', 'Monitoring sumber live: status, kesegaran, kebijakan retry dan cache');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await tap(page, page.getByTestId('mtab-monitoring'));
  await page.waitForTimeout(BEAT * 2);
  await caption(page, '9', 'Validasi: total 737.650 tiap preset · 365 hari · provenance');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await tap(page, page.getByTestId('mtab-validasi'));
  await page.waitForTimeout(BEAT * 2);
  await caption(page, '9', 'Status akses sumber dan lisensi citra Esri');
  await tap(page, page.getByTestId('mtab-sumber'));
  await page.waitForTimeout(BEAT * 2);
  await tap(page, page.getByTestId('mtab-indikator'));
  await caption(page, '9', '54 indikator: 18 ada · 27 baru · 9 pending tanpa angka karangan');
  await page.waitForTimeout(BEAT * 2);
});
