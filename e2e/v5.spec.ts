import { expect, test } from '@playwright/test';

/** Synthetic fixture (not real JTP1 data): January 2023 at a flat 1.500/day plus two broken rows. */
function fixture() {
  const rows = ['date,visitors'];
  for (let d = 1; d <= 31; d++) rows.push(`2023-01-${String(d).padStart(2, '0')},1500`);
  rows.push('2023-02-30,10', '2023-02-01,abc');
  return Buffer.from(rows.join('\n'));
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('actual-data upload validates rows, scores accuracy, and feeds visitor panels', async ({ page }) => {
  await page.goto('/#/metodologi/aktual');
  await expect(page.getByTestId('actual-accuracy')).toContainText('Belum ada data aktual');
  await page.getByTestId('actual-file').setInputFiles({ name: 'jan-2023.csv', mimeType: 'text/csv', buffer: fixture() });
  await expect(page.getByTestId('actual-meta')).toContainText('31');
  const issues = page.getByTestId('actual-issues');
  await expect(issues).toContainText('Baris 33');
  await expect(issues).toContainText('Baris 34');
  await expect(page.getByTestId('acc-mape')).toContainText('%');
  await expect(page.getByTestId('forecast-lock')).toContainText('1/36');
  await expect(page.getByTestId('actual-monthly')).toBeVisible();

  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('actual-upload').locator('..').getByTestId('export-csv').first().click()]);
  const csv = await (await dl.createReadStream()).toArray();
  expect(Buffer.concat(csv).toString()).toContain('Observasi (unggahan) vs Simulasi');

  await page.goto('/#/pengunjung?m=1');
  await expect(page.getByTestId('visitors-daily')).toContainText('Pengunjung aktual vs simulasi');
  await page.goto('/#/pengunjung?m=1&sim=0');
  await expect(page.getByTestId('visitors-actual-only').locator('.recharts-line')).toHaveCount(1);
  await page.goto('/#/ringkasan?sim=0');
  await expect(page.getByTestId('kpi-actual')).not.toContainText('WAPE');
  await page.goto('/#/pengunjung?m=2');
  await expect(page.getByTestId('visitors-daily')).toContainText('Pengunjung tersimulasi');

  await page.goto('/#/ringkasan');
  await expect(page.getByTestId('kpi-actual')).toContainText('46.500');
  await page.reload();
  await expect(page.getByTestId('kpi-actual')).toBeVisible();

  await page.goto('/#/metodologi/aktual');
  const lone = ['date,visitors', '2023-01-02,800', '2023-01-09,820', '2023-01-16,840'].join('\n');
  await page.getByTestId('actual-file').setInputFiles({ name: 'lone.csv', mimeType: 'text/csv', buffer: Buffer.from(lone) });
  await page.goto('/#/pengunjung?m=1&sim=0');
  await page.getByTestId('visitors-actual-only').getByTestId('gran').getByText('Harian').click();
  await expect(page.getByTestId('visitors-actual-only').locator('svg.recharts-surface circle')).toHaveCount(3);
  await page.goto('/#/metodologi/aktual');
  const partial = ['date,visitors', ...Array.from({ length: 10 }, (_, i) => `2023-01-${String(i + 1).padStart(2, '0')},900`)].join('\n');
  await page.getByTestId('actual-file').setInputFiles({ name: 'partial.csv', mimeType: 'text/csv', buffer: Buffer.from(partial) });
  await expect(page.getByTestId('actual-meta')).toContainText('10');
  await page.goto('/#/pengunjung?m=1&sim=0');
  const only = page.getByTestId('visitors-actual-only');
  await expect(only).toContainText('Pilih granularitas Harian');
  await only.getByTestId('gran').getByText('Harian').click();
  await expect(only.locator('.recharts-line')).toHaveCount(1);

  await page.goto('/#/metodologi/aktual');
  await page.getByTestId('actual-clear').click();
  await page.goto('/#/ringkasan');
  await expect(page.getByTestId('kpi-actual')).toHaveCount(0);
});

test('executive brief follows filters, exports PNG and prints to one A4 page', async ({ page, browserName }) => {
  await page.goto('/#/ringkasan?z=B');
  await page.getByTestId('open-brief').click();
  await expect(page).toHaveURL(/#\/brief\?z=B/);
  const sheet = page.getByTestId('brief-sheet');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('brief-filters')).toContainText('Zona');
  await expect(sheet).toContainText('Revenue tersimulasi');
  await expect(sheet).toContainText('bukan antrean aktual');

  const [png] = await Promise.all([page.waitForEvent('download'), page.getByTestId('brief-png').click()]);
  expect(png.suggestedFilename()).toBe('jtp1-executive-brief.png');
  const buf = Buffer.concat(await (await png.createReadStream()).toArray());
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  expect(buf.length).toBeGreaterThan(50_000);

  if (browserName === 'chromium') {
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBe(1);
    await page.emulateMedia({ media: 'screen' });
  }

  await page.goto('/#/brief?sim=0');
  await expect(page.getByTestId('brief-sim-visitors')).toHaveText('–');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/brief');
  await expect(sheet).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
});

test('external proxies sit beside locked panels without unlocking them', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/pengunjung?sim=0');
  for (const id of ['V7', 'V8', 'V9']) await expect(page.getByTestId(`pending-${id}`)).toBeVisible();
  await page.goto('/#/pengunjung');
  await expect(page.getByTestId('proxy-V7')).toContainText('Survei 2016 (n=105)');
  await expect(page.getByTestId('proxy-V7').locator('[data-cls], .prov-chip, button').first()).toBeVisible();
  await expect(page.getByTestId('proxy-V9-ring')).toContainText('90,0%');
  await page.goto('/#/revenue');
  await expect(page.getByTestId('synth-R10')).toContainText('Data sintetis');
  await expect(page.getByTestId('proxy-ancol')).toContainText('Ancol 2023');
  await expect(page.getByTestId('proxy-ancol')).toContainText('Simulasi · basis harga 2026');
  await page.goto('/#/revenue?sim=0');
  await expect(page.getByTestId('proxy-ancol')).not.toContainText('Simulasi · basis harga 2026');
  await page.goto('/#/operasional');
  await expect(page.getByTestId('synth-C4')).toContainText('Data sintetis');
  await expect(page.getByTestId('proxy-C5-bars')).toContainText('Atraksi');
  expect(errors).toEqual([]);
});
