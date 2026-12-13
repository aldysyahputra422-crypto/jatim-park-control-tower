import { expect, test, type Page } from '@playwright/test';

const BMKG = /bmkg\.go\.id\/publik\/cuaca/;
const OM = /api\.open-meteo\.com\/v1\/forecast/;
const AIR = /air-quality-api\.open-meteo\.com/;

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|arcgisonline|WebGL/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

/** Hash navigation keeps the SPA's in-memory live store, so mocked-network tests reload a clean document. */
async function fresh(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('grouped navigation reaches all 12 modules, legacy aliases still resolve', async ({ page }) => {
  await page.goto('/#/ringkasan');
  const titles: Record<string, string> = {
    revenue: 'Revenue Intelligence',
    keuangan: 'Financial Analytics',
    pengunjung: 'Attendance & Visitor Analytics',
    musim: 'Seasonality & Marketing',
    wahana: 'Attraction Performance',
    antrean: 'Queue & Capacity Intelligence',
    operasional: 'Operational Performance',
    cuaca: 'Weather & External Conditions',
    simulator: 'Scenario Simulator',
    metodologi: 'Data Provenance & Monitoring',
    ringkasan: 'Executive Overview',
  };
  for (const [p, t] of Object.entries(titles)) {
    await page.getByTestId(`nav-${p}`).click();
    await expect(page).toHaveURL(new RegExp(`#/${p}`));
    if (p !== 'simulator') await expect(page.locator('h1')).toHaveText(t);
  }
  await page.goto('/#/finance');
  await expect(page.locator('h1')).toHaveText('Financial Analytics');
  await page.goto('/#/weather');
  await expect(page.locator('h1')).toHaveText('Weather & External Conditions');
});

test('live feeds: BMKG primary, Open-Meteo forecast and AQI labelled as forecast', async ({ page }) => {
  await page.route(BMKG, (r) =>
    r.fulfill({
      json: { data: [{ cuaca: [[{ utc_datetime: '2026-12-13 09:00:00', local_datetime: '2026-12-13 16:00:00', t: 21, hu: 90, ws: 4, weather: 3, weather_desc: 'Berawan' }]] }] },
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  const errors = trackErrors(page);
  await fresh(page, '/#/cuaca');
  await expect(page.getByTestId('wx-body').first()).toHaveAttribute('data-provider', 'BMKG');
  await expect(page.getByTestId('kpi-wx-temp')).toContainText('21°C');
  await expect(page.getByTestId('kpi-wx-temp')).toContainText('Prakiraan');
  await expect(page.getByTestId('kpi-aqi')).toContainText('Prakiraan');
  await expect(page.getByTestId('panel-holidays')).toContainText('hari');
  await expect(page.getByTestId('health-bmkg')).toContainText('Live');
  expect(errors).toEqual([]);
});

test('API failure: BMKG down falls back to Open-Meteo (Partial); both down shows no weather numbers', async ({ page }) => {
  const errors = trackErrors(page);
  await page.route(BMKG, (r) => r.fulfill({ status: 503, body: 'down' }));
  await fresh(page, '/#/cuaca');
  await expect(page.getByTestId('wx-status')).toContainText('Sebagian', { timeout: 20_000 });
  await expect(page.getByTestId('wx-body').first()).toHaveAttribute('data-provider', 'Open-Meteo');
  await expect(page.getByTestId('health-bmkg')).toContainText(/Tidak tersedia/);

  await page.route(OM, (r) => r.abort());
  await page.route(AIR, (r) => r.abort());
  await fresh(page, '/#/cuaca');
  await expect(page.getByTestId('wx-empty').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('kpi-wx-temp')).toContainText('–');
  await page.goto('/#/simulator');
  await expect(page.getByTestId('weather-status')).toContainText('Simulasi');
  await expect(page.getByTestId('sim-weather')).toContainText('Skenario simulasi');
  expect(errors).toEqual([]);
});

test('queue heatmap cross-filters by ride; finance responds to price index', async ({ page }) => {
  await page.goto('/#/antrean');
  await page.getByTestId('queue-heatmap').getByRole('button', { name: 'Waterboom' }).click();
  await expect(page).toHaveURL(/r=waterboom/);
  await expect(page.getByTestId('queue-rank').locator('.rank-row')).toHaveCount(1);

  await page.goto('/#/keuangan');
  const before = await page.getByTestId('kpi-fin-total').innerText();
  await page.goto('/#/metodologi');
  const price = page.getByTestId('param-input-priceIndex');
  await price.fill('1.2');
  await price.press('Enter');
  await page.getByTestId('nav-keuangan').click();
  await expect(page.getByTestId('kpi-fin-total')).not.toHaveText(before);
  await expect(page.getByTestId('kpi-fin-actual')).toContainText('Belum tersedia');
  await expect(page.getByTestId('fin-tornado').locator('.tor-row')).toHaveCount(7);
});

test('monitoring tab lists every live source with status and policy', async ({ page }) => {
  await page.goto('/#/metodologi/monitoring');
  for (const id of ['bmkg', 'om-forecast', 'om-air']) await expect(page.getByTestId(`health-${id}`)).toBeVisible();
  await expect(page.getByTestId('fetch-policy')).toContainText('BMKG');
  await expect(page.getByTestId('status-legend')).toContainText('Simulasi');
  await page.getByTestId('live-summary').click();
  await expect(page).toHaveURL(/metodologi\/monitoring/);
});
