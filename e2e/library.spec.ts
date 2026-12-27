import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const MUKH = '| dha dha ti te | dha dha tin na | ta ta ti te | dha dha dhin na |';

test('a kayda survives reload, rename, export, delete and import', async ({ page }) => {
  await page.goto('/#/instructor');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Test kayda');
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Mukh bols').fill(MUKH);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  await page.reload();
  await page.getByLabel('Composition').selectOption({ label: 'Test kayda' });
  const cells = page.getByRole('region', { name: 'Mukh' }).locator('[data-cell]');
  await expect(cells).toHaveCount(16);

  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Second kayda');
  await page.getByRole('dialog').getByRole('button', { name: 'Rename' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export' }).click()]);
  expect(file.suggestedFilename()).toBe('second_kayda.json');
  const path = await file.path();
  expect(JSON.parse(readFileSync(path, 'utf8')).sections[0].notation).toBe(MUKH);

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Second kayda' })).toBeHidden();
  await page.getByLabel('Import').setInputFiles(path);
  await expect(page.getByRole('heading', { name: 'Second kayda' })).toBeVisible();
  await expect(cells).toHaveCount(16);
});

test('the mukh can be written with laptop keys, or by touch on a phone', async ({ page }) => {
  await page.goto('/#/instructor');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('region', { name: 'Mukh' }).getByRole('switch', { name: 'Bol keyboard' }).click();
  await expect(page.getByLabel('Mukh bols')).toBeFocused();
  await page.keyboard.type('\\qqal|qqyi|uual|qqwi|');
  await expect(page.getByLabel('Mukh bols')).toHaveValue(MUKH + ' ');
  await page.keyboard.press('Enter');
  const cells = page.getByRole('region', { name: 'Mukh' }).locator('[data-cell]');
  await expect(cells).toHaveCount(16);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel('Dohra bols').focus();
  for (const key of ['[ open beat, key [', 'Dha, key Q', 'S pause, key S', '] close beat, key ]', 'Tirakita, key 1'])
    await page.getByRole('button', { name: key, exact: true }).click();
  await expect(page.getByLabel('Dohra bols')).toHaveValue('[dha S] [ti ra ke te] ');
  await expect(page.getByLabel('Dohra bols')).toBeInViewport();
});
