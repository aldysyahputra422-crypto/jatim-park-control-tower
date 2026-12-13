import { expect, test, type Page } from '@playwright/test';

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // BMKG may be unreachable from CI; the app falls back to simulation by design.
    if (m.type() === 'error' && !/bmkg/i.test(m.text()) && !/Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('live: rain closes outdoor rides and the top action lowers Revenue at Risk', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/#/live');
  await expect(page.getByTestId('kpi-active')).toBeVisible();
  await expect(page.getByTestId('ride-superman')).toHaveAttribute('data-status', /green|yellow|red/);

  await page.getByTestId('weather-slider').fill('2');
  for (const id of ['superman', 'gatotkaca', 'himalaya', 'waterboom', 'skyride']) {
    await expect(page.getByTestId(`ride-${id}`)).toHaveAttribute('data-status', 'black');
  }
  await expect(page.getByTestId('ride-science')).not.toHaveAttribute('data-status', 'black');

  const riskText = async () => (await page.getByTestId('kpi-risk').locator('.stat-value').innerText()).trim();
  const before = await riskText();
  await expect(page.getByTestId('top-action-title')).toContainText('Alihkan');
  await page.getByTestId('execute-top').click();
  await expect.poll(riskText).not.toBe(before);

  await page.goto('/#/operasional');
  await expect(page.getByTestId('table-buku-aksi')).toContainText('Alihkan');
  expect(errors).toEqual([]);
});

test('visitor: queue complaint issues a recovery e-voucher; tabs stay in sync', async ({ page, context }) => {
  const errors = trackErrors(page);
  await page.goto('/#/live');
  const visitor = await context.newPage();
  await visitor.goto('/#/v/JTP1-0412');
  await expect(visitor.getByTestId('route-0')).toBeVisible();

  await page.getByTestId('time-slider').fill('20');
  await expect(visitor.getByTestId('clock')).toContainText('13.30');

  await visitor.getByTestId('feedback-queue').click();
  await expect(visitor.getByTestId('recovery-voucher')).toContainText('SR-');
  await page.goto('/#/operasional');
  await expect(page.getByTestId('table-feedback-portal')).toContainText('SR-');
  await expect(page.getByTestId('kpi-c5')).toContainText('1');
  expect(errors).toEqual([]);
});

test('mobile: no horizontal overflow on any screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const hash of ['#/live', '#/revenue', '#/v/JTP1-0412', '#/settings', '#/ringkasan']) {
    await page.goto(`/${hash}`);
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, hash).toBeLessThanOrEqual(0);
  }
});
