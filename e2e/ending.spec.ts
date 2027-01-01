import { expect, test } from '@playwright/test';

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('playback ends after its avartans, and loops only while Loop is on', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/#/student');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Theka' });
  await page.getByLabel('BPM value').fill('450');
  await page.getByLabel('BPM value').press('Enter');
  await page.getByRole('combobox', { name: 'Lay' }).selectOption('auto-1-2');
  await page.getByRole('button', { name: 'Mixer' }).click();
  await page.getByRole('spinbutton', { name: 'Avartans per lay' }).fill('1');
  await page.getByRole('spinbutton', { name: 'Avartans per lay' }).press('Enter');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const lay = page.locator('dl div', { hasText: 'Lay' }).locator('dd');

  // The theka and its variation are 48 matras. Once at 1x and, to end on sam, twice at 2x: 12.8 seconds.
  await button('Both').click();
  await button('Play').click();
  await expect(lay).toHaveText('1x');
  await expect(lay).toHaveText('2x', { timeout: 9000 });
  await expect(button('Stop')).toBeDisabled({ timeout: 9000 });
  await expect(button('Play')).toBeVisible();
  await expect(page.locator('[data-active]')).toHaveCount(0);

  await button('Loop Theka').click();
  await button('Play').click();
  await expect(lay).toHaveText('2x', { timeout: 6000 });
  await expect(lay).toHaveText('1x', { timeout: 4000 });
  await expect(button('Pause')).toBeVisible();
  await expect(lay).toHaveText('2x', { timeout: 4000 });
  await button('Stop').click();
  await expect(button('Play')).toBeVisible();
});
