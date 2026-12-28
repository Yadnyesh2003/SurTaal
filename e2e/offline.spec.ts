import { expect, test } from '@playwright/test';

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('keeps playing after the connection is lost', async ({ page, context }) => {
  await page.goto('/#/student');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Theka' });
  const tabla = page.getByRole('button', { name: 'Play Tabla', exact: true });
  await tabla.click();
  await expect(page.locator('[data-active]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Stop' }).click();
  await context.setOffline(true);
  await page.evaluate(() => {
    const w = window as unknown as { strokes: number };
    w.strokes = 0;
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...args) { w.strokes++; start.apply(this, args); };
  });
  await tabla.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { strokes: number }).strokes)).toBeGreaterThan(6);
});
