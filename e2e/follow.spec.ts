import { expect, test } from '@playwright/test';

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('the playing box stays in view and the bars stay put', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.setViewportSize({ width: 1000, height: 560 });
  await page.goto('/#/student');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Tite Kayda' });
  await page.getByLabel('BPM value').fill('300');
  await page.getByLabel('BPM value').press('Enter');
  await page.getByRole('button', { name: 'Play Tabla', exact: true }).click();

  for (const part of ['Mukh', 'Dohra', 'Palta 1']) {
    const active = page.getByRole('region', { name: part }).locator('[data-active]');
    await active.waitFor({ timeout: 12_000 });
    await expect.poll(() => page.evaluate(() => {
      const box = document.querySelector('[data-active]')?.getBoundingClientRect();
      const bars = document.querySelector('[data-testid=bars]')!.getBoundingClientRect();
      return bars.top === 0 && !!box && box.top >= bars.bottom && box.bottom <= innerHeight;
    }), { timeout: 3000 }).toBe(true);
  }
  await page.mouse.move(500, 450);
  await page.mouse.wheel(0, -200);
  await page.getByRole('button', { name: 'Follow' }).click();
  await expect(page.getByRole('button', { name: 'Follow' })).toBeHidden();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.locator('[data-active]')).toHaveCount(0);
  expect(problems).toEqual([]);
});
