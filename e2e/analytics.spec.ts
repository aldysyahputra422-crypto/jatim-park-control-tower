import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const PAGES = ['ringkasan', 'pengunjung', 'wahana', 'revenue', 'keuangan', 'antrean', 'cuaca', 'operasional', 'musim', 'simulator', 'v/JTP1-0412', 'metodologi', 'metodologi/monitoring', 'metodologi/validasi', 'metodologi/sumber', 'metodologi/indikator', 'metodologi/batasan'];

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|arcgisonline|WebGL/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

const num = (s: string) => Number(s.replace(/[^\d]/g, ''));
const hashQuery = (page: Page) => new URL(page.url()).hash.split('?')[1] ?? '';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('global filters propagate to every dependent visual and to the URL hash', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/#/ringkasan');
  await expect(page.getByTestId('kpi-sim-visitors')).toContainText('737.650');
  const fullRev = await page.getByTestId('kpi-sim-revenue').locator('.kpi-value').innerText();

  await page.getByTestId('f-tags').locator('summary').click();
  await page.getByTestId('f-tags-weekend').click();
  await expect.poll(() => hashQuery(page)).toContain('t=weekend');
  await expect.poll(async () => num(await page.getByTestId('kpi-sim-visitors').locator('.kpi-value').innerText())).toBeLessThan(737_650);
  expect(await page.getByTestId('kpi-sim-revenue').locator('.kpi-value').innerText()).not.toBe(fullRev);
  await expect(page.getByTestId('f-scope')).toContainText('105 hari');

  // Same filter state carries to other pages through the hash.
  await page.getByTestId('nav-pengunjung').click();
  await expect(page.getByTestId('table-harian').locator('.dtable-count')).toContainText('105 baris');

  // Ticket filter changes revenue, not visitors; panels that ignore it say so.
  await page.getByTestId('nav-revenue').click();
  const before = await page.getByTestId('kpi-r2').locator('.kpi-value').innerText();
  await page.getByTestId('f-tickets').locator('summary').click();
  await page.getByTestId('f-tickets-terusan3').click();
  await expect.poll(() => page.getByTestId('kpi-r2').locator('.kpi-value').innerText()).not.toBe(before);
  await expect(page.getByTestId('panel-R1-R6').getByTestId('filter-ignored')).toBeVisible();

  // Years without 2023: daily simulation disappears, annual observations stay.
  await page.getByTestId('nav-ringkasan').click();
  await page.getByTestId('f-year-to').selectOption('2021');
  await expect(page.getByTestId('kpi-v1')).toContainText('170.339');
  await expect(page.getByTestId('f-date-from')).toBeDisabled();
  await expect(page.getByTestId('kpi-sim-visitors')).toHaveCount(0);

  await page.getByTestId('f-reset').click();
  await expect.poll(() => hashQuery(page)).toBe('');
  await expect(page.getByTestId('kpi-sim-visitors')).toContainText('737.650');
  expect(errors).toEqual([]);
});

test('URL hash restores filters; calendar basis switches between original and model categories', async ({ page }) => {
  await page.goto('/#/pengunjung?t=nasional&d=2023-04-01_2023-04-30');
  await expect(page.getByTestId('f-date-from')).toHaveValue('2023-04-01');
  // Original calendar: 22-23 Apr are national holidays (also Lebaran).
  await expect(page.getByTestId('table-harian').locator('.dtable-count')).toContainText('3 baris');
  await page.getByTestId('f-basis').selectOption('model');
  await expect.poll(() => hashQuery(page)).toContain('b=model');
  // Model category: Lebaran wins, leaving only 7 Apr (Wafat Isa Almasih).
  await expect(page.getByTestId('table-harian').locator('.dtable-count')).toContainText('1 baris');
  await expect(page.getByTestId('table-harian')).toContainText('2023-04-07');
});

test('cross-filter from chart clicks and drill-through to ride detail and simulator date', async ({ page }) => {
  await page.goto('/#/ringkasan');
  const bars = page.getByTestId('panel-V3').locator('.recharts-bar-rectangle');
  await expect(bars).toHaveCount(12);
  await bars.nth(6).click();
  await expect.poll(() => hashQuery(page)).toContain('m=7');
  await expect(page.getByTestId('f-scope')).toContainText('31 hari');
  await expect(page.getByTestId('xfilter-month')).toContainText('Jul');
  await page.getByTestId('xfilter-month').click();
  await expect(page.getByTestId('f-scope')).toContainText('365 hari');

  await page.goto('/#/wahana');
  await page.getByTestId('table-wahana').getByText('Waterboom').click();
  await expect(page.getByTestId('ride-detail')).toContainText('Waterboom');
  await expect.poll(() => hashQuery(page)).toContain('r=waterboom');
  await expect(page.getByTestId('panel-A3').locator('.recharts-bar-rectangle')).toHaveCount(2);
  await page.getByTestId('drill-close').click();
  await expect(page.getByTestId('ride-detail')).toHaveCount(0);

  await page.goto('/#/pengunjung?d=2023-04-22_2023-04-22');
  await page.getByTestId('table-harian').locator('tbody tr').first().click();
  await expect(page).toHaveURL(/#\/simulator/);
  await expect(page.getByTestId('sim-date-live')).toHaveValue('2023-04-22');
  await expect(page.getByTestId('sim-day-visitors')).toContainText('lebaran');
});

test('parameters, presets, reset and history stay consistent across pages', async ({ page }) => {
  await page.goto('/#/metodologi');
  await page.getByTestId('preset-tajam').click();
  await expect(page.getByTestId('preset-tajam')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('param-input-priceIndex').fill('1.2');
  await page.getByTestId('param-input-priceIndex').press('Enter');
  const history = page.getByTestId('param-history');
  await expect(history).toContainText('Indeks harga');
  await expect(history).toContainText('Preset');

  await page.getByTestId('mtab-validasi').click();
  for (const id of ['datar', 'moderat', 'tajam']) await expect(page.getByTestId(`val-total-${id}`)).toHaveText('737.650');

  await page.getByTestId('nav-revenue').click();
  const raised = num(await page.getByTestId('kpi-r2').locator('.kpi-value').innerText());
  await page.getByTestId('nav-pengunjung').click();
  await page.getByTestId('nav-metodologi').click();
  await page.getByTestId('param-reset-priceIndex').click();
  await page.getByTestId('nav-revenue').click();
  const reset = num(await page.getByTestId('kpi-r2').locator('.kpi-value').innerText());
  expect(reset).toBeLessThan(raised);

  await page.getByTestId('nav-metodologi').click();
  await page.getByTestId('reset-all').click();
  await expect(page.getByTestId('preset-moderat')).toHaveAttribute('aria-checked', 'true');
  await expect(history.locator('.via-reset').first()).toBeVisible();
  expect(await history.locator('.via-reset').count()).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('reset-all')).toBeDisabled();

  // Simulator date picks the simulated visitors for that day.
  await page.getByTestId('sim-date').fill('2023-03-24');
  await page.getByTestId('nav-simulator').click();
  await expect(page.getByTestId('sim-day-visitors')).toContainText('24 Mar 2023');
});

test('CSV export carries data class and provenance; drawer explains sources', async ({ page }) => {
  await page.goto('/#/pengunjung');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('table-pengunjung-tahunan').getByTestId('export-csv').click()]);
  const csv = readFileSync((await dl.path())!, 'utf8');
  expect(dl.suggestedFilename()).toBe('jtp1-pengunjung-tahunan.csv');
  expect(csv).toContain('# Kelas data: Observasi · B · terekonstruksi');
  expect(csv).toContain('kelas_data');
  expect(csv).toMatch(/2018,403960,.*Observasi · B · terekonstruksi/);
  expect(csv).toContain('S01');

  const [dl2] = await Promise.all([page.waitForEvent('download'), page.getByTestId('table-harian').getByTestId('export-csv').click()]);
  const daily = readFileSync((await dl2.path())!, 'utf8');
  expect(daily).toContain('Kelas data: Simulasi');
  expect(daily.trim().split('\n').filter((l) => !l.startsWith('#')).length).toBe(366);

  await page.goto('/#/revenue');
  await page.getByTestId('kpi-r2').getByTestId('prov-chip').click();
  const drawer = page.getByTestId('drawer');
  await expect(drawer).toContainText('Revenue tersimulasi · basis harga 2026');
  await expect(drawer).toContainText('Bukan laporan revenue historis 2023');
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);

  await page.goto('/#/simulator');
  await page.getByTestId('weather-card').getByTestId('prov-chip').click();
  await expect(page.getByTestId('drawer')).toContainText(/Prakiraan|Simulasi/);
});

test('all 54 indicators are present; 9 pending slots show synthetic data only when simulation is on', async ({ page }) => {
  await page.goto('/#/metodologi/indikator');
  await expect(page.getByTestId('indicators').locator('.dtable-count')).toContainText('54 baris');
  await page.goto('/#/ringkasan');
  await expect(page.getByTestId('cov-ada')).toHaveText('18');
  await expect(page.getByTestId('cov-baru')).toHaveText('27');
  await expect(page.getByTestId('cov-pending')).toHaveText('9');
  const pending = { pengunjung: ['V7', 'V8', 'V9'], wahana: ['A8'], revenue: ['R10'], operasional: ['C3', 'C4'], musim: ['M3', 'M4'] };
  for (const [p, ids] of Object.entries(pending)) {
    await page.goto(`/#/${p}`);
    for (const id of ids) {
      const s = page.getByTestId(`synth-${id}`);
      await expect(s).toContainText('Data sintetis');
      await expect(s.locator('.synth-body[data-cls="Simulasi"]')).toHaveCount(1);
      await expect(page.getByTestId(`pending-${id}`)).toHaveCount(0);
    }
    await page.goto(`/#/${p}?sim=0`);
    for (const id of ids) {
      await expect(page.getByTestId(`synth-${id}`)).toHaveCount(0);
      const el = page.getByTestId(`pending-${id}`);
      await expect(el).toContainText('Belum tersedia');
      await expect(el.locator('.num, .kpi-value')).toHaveCount(0);
      expect(await el.locator('.pending-body').innerText()).not.toMatch(/Rp|\d{1,3}\.\d{3}|%/);
    }
  }
  await page.goto('/#/metodologi/sumber');
  await expect(page.getByTestId('sources')).toContainText('Esri');
  await expect(page.getByTestId('sources')).toContainText('Belum terverifikasi');
});

for (const width of [1440, 1024, 768, 390]) {
  test(`no console errors or horizontal overflow at ${width}px`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width, height: 900 });
    for (const p of PAGES) {
      await page.goto(`/#/${p}`);
      await page.waitForTimeout(350);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${p} @ ${width}`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}
