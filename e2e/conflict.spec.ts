import { expect, test } from '@playwright/test';

test('two instructor tabs do not overwrite each other', async ({ page, context }) => {
  await page.goto('/#/instructor');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Tite Kayda' });
  await page.getByRole('button', { name: 'Duplicate to edit' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved in this browser')).toBeVisible();

  const other = await context.newPage();
  await other.goto('/#/instructor');
  await other.getByLabel('Composition').selectOption({ label: 'Teentaal Tite Kayda copy' });

  const line = (p: typeof page) => p.getByRole('region', { name: 'Mukh' }).getByRole('textbox').first();
  await line(page).fill('dha dha ti te');
  await line(other).fill('dhin dhin na na');
  await other.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(other.getByText('Saved in this browser')).toBeVisible();

  await page.bringToFront();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('This item was changed in another tab')).toBeVisible();
  await page.getByRole('button', { name: 'Save as a copy' }).click();
  await expect(page.getByLabel('Composition').getByRole('option', { name: /Teentaal Tite Kayda copy/ })).toHaveCount(2);
});
