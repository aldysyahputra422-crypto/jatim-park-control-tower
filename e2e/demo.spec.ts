import { test, type Locator, type Page } from '@playwright/test';

test.use({
  viewport: { width: 1920, height: 1080 },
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
          'position:fixed;left:24px;bottom:24px;z-index:9999;padding:10px 18px;border-radius:999px;background:rgba(10,14,11,.86);color:#fff;font:600 17px Inter Variable,system-ui;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;transition:opacity .3s';
        document.body.appendChild(el);
      }
      el.innerHTML = `<span style="color:#c6f432;margin-right:10px">${s}</span>${t}`;
    },
    [step, text],
  );
}

async function installCursor(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div');
      c.style.cssText =
        'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(198,244,50,.55);border:2px solid #fff;z-index:10000;pointer-events:none;transition:transform .12s';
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

test('demo', async ({ page }) => {
  await installCursor(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/live');
  await page.mouse.move(960, 540);
  await page.waitForTimeout(BEAT);

  await caption(page, '1', 'Metrik harian · hari kerja 11.30');
  await glide(page, page.getByTestId('kpi-revenue'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('kpi-percapita'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('ride-matrix'));
  await page.waitForTimeout(BEAT);

  await caption(page, '2', 'Simulasi cuaca Kota Batu');
  const weather = page.getByTestId('weather-slider');
  await glide(page, weather);
  await slide(page, weather, 1, 2);
  await page.waitForTimeout(BEAT * 1.5);
  await slide(page, weather, 2, 2);
  await caption(page, '2', 'Hujan deras · wahana outdoor tutup');
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('pin-waterboom'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('kpi-risk'));
  await page.waitForTimeout(BEAT * 1.5);

  await caption(page, '3', 'Eksekusi aksi: alihkan pengunjung ke indoor');
  await glide(page, page.getByTestId('top-action-title'));
  await page.waitForTimeout(BEAT);
  await tap(page, page.getByTestId('execute-top'));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('kpi-risk'));
  await page.waitForTimeout(BEAT);

  const flash = page.getByRole('button', { name: /Flash Voucher F&B/ }).first();
  if (await flash.count()) {
    await caption(page, '3', 'Aktifkan Flash Voucher F&B');
    await tap(page, flash);
    await page.waitForTimeout(BEAT);
  }

  await caption(page, '4', 'Rombongan bus wisata datang');
  const add = page.getByTestId('bus-add');
  for (let i = 0; i < 3; i++) {
    await tap(page, add);
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(BEAT);

  await caption(page, '5', 'Portal pengunjung · scan QR tiket');
  await tap(page, page.getByRole('tab', { name: 'Pengunjung' }));
  await page.waitForTimeout(BEAT);
  await caption(page, '5', 'Portal pengunjung · rute tersepi');
  await glide(page, page.getByTestId('itinerary'));
  await page.waitForTimeout(BEAT);
  const claim = page.getByTestId('claim-voucher');
  if (await claim.count()) {
    await caption(page, '5', 'Klaim Flash Voucher F&B');
    await tap(page, claim);
    await page.waitForTimeout(BEAT);
  }
  await caption(page, '6', 'Keluhan antrean → e-voucher pemulihan');
  await tap(page, page.getByTestId('feedback-queue'));
  await page.waitForTimeout(BEAT * 1.5);
  await glide(page, page.getByTestId('recovery-voucher'));
  await page.waitForTimeout(BEAT);

  await caption(page, '7', 'Revenue & Buku Aksi');
  await tap(page, page.getByRole('tab', { name: 'Revenue' }));
  await page.waitForTimeout(BEAT);
  await glide(page, page.getByTestId('velocity'));
  await page.waitForTimeout(BEAT);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(600);
  await glide(page, page.getByTestId('ledger'));
  await page.waitForTimeout(BEAT * 2);

  await caption(page, '8', 'Kembali ke Live');
  await tap(page, page.getByRole('tab', { name: 'Live' }));
  await page.waitForTimeout(BEAT * 2);
});
