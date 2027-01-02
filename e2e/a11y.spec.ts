import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const path of ['', 'student', 'instructor', 'instructor/lehra'])
  for (const colorScheme of ['light', 'dark'] as const)
    for (const width of [1280, 375])
      test(`${path || 'landing'} is accessible, ${colorScheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.setViewportSize({ width, height: 812 });
        await page.goto(`/#/${path}`);
        await expect(page.getByRole('link', { name: 'SurTaal' })).toBeVisible();
        if (path === 'instructor/lehra') await page.getByRole('button', { name: 'Duplicate to edit' }).click();
        if (path === 'instructor/lehra' && width === 1280) await page.getByRole('button', { name: 'Keyboard', exact: true }).click();
        if (path === 'instructor') {
          await page.getByRole('button', { name: 'Duplicate to edit' }).click();
          await page.getByRole('switch', { name: 'Bol keyboard' }).first().click();
        }
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
      });

test('fits a small phone', async ({ page }) => {
  for (const path of ['', 'student', 'instructor', 'instructor/lehra']) {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/#/${path}`);
    await expect(page.getByRole('link', { name: 'SurTaal' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  expect((await page.getByTestId('bars').boundingBox())!.height).toBeLessThanOrEqual(812 * 0.25);
  await expect(page.getByLabel('Lehra volume')).toBeHidden();
  await page.getByRole('button', { name: 'Mixer' }).click();
  await expect(page.getByLabel('Lehra volume')).toBeVisible();
});
