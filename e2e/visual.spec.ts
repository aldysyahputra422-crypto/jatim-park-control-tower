import { test } from '@playwright/test';

// Captures every route at the four QA widths. VR_LABEL picks the output folder (before / after).
const LABEL = process.env.VR_LABEL ?? 'after';
const ROUTES = (process.env.VR_ROUTES ?? 'ringkasan,revenue,keuangan,pengunjung,musim,wahana,antrean,operasional,cuaca,simulator,portal,metodologi').split(',');
const WIDTHS: [number, number][] = [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
];

for (const [w, h] of WIDTHS) {
  test(`visual ${LABEL} @${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const r of ROUTES) {
      await page.goto(`/#/${r}`);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `docs/visual-regression/${LABEL}/${r}-${w}.jpg`, type: 'jpeg', quality: 72 });
    }
  });
}
