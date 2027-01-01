import { expect, test } from '@playwright/test';

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('a student plays what the instructor saved in another tab', async ({ page, context }) => {
  const student = await context.newPage();
  await student.goto('/#/student');
  await page.goto('/#/instructor');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Tite Kayda' });
  await page.getByRole('button', { name: 'Duplicate to edit' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved in this browser')).toBeVisible();

  await student.bringToFront();
  await student.getByLabel('Composition').selectOption({ label: 'Teentaal Tite Kayda copy' });
  await student.getByRole('button', { name: 'Both' }).click();
  await student.getByRole('button', { name: 'Play', exact: true }).click();
  const active = student.locator('[data-active]');
  await expect(active).toHaveAttribute('data-cell', 'mukh:0');
  await expect(active).toHaveAttribute('data-cell', 'mukh:2');
  await expect(student.getByRole('alert')).toHaveCount(0);
});
