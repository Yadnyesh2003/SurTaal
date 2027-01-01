import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('an instructor writes, hears, saves, exports and imports a lehra, and a student plays it', async ({ page, context }) => {
  const student = await context.newPage();
  await student.goto('/#/student');
  await page.goto('/#/instructor');
  await page.getByRole('link', { name: 'Lehras' }).click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('My dadra');
  await page.getByRole('combobox', { name: 'Taal' }).selectOption('Dadra');
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('button', { name: 'Upper sa, key K' }).click();
  await page.keyboard.type('jhgf');
  const line = page.getByRole('textbox', { name: 'Notation' });
  await expect(line).toHaveValue("S' N D | P M");

  await page.getByRole('button', { name: 'Both', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-cell="lehra:2"]')).toHaveAttribute('data-active', '');
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);

  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved in this browser', { exact: true })).toBeVisible();
  await expect(line).toHaveValue("S' N D | P M -");
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export' }).click()]);
  expect(file.suggestedFilename()).toBe('my_dadra.json');
  const path = await file.path();
  expect(JSON.parse(readFileSync(path, 'utf8'))).toMatchObject({ name: 'My dadra', taalIds: ['dadra'], matras: 6 });
  await page.reload();
  await page.getByRole('region', { name: 'Library' }).getByRole('combobox').selectOption({ label: 'My dadra · Dadra' });
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await page.getByLabel('Import').setInputFiles(path);
  await expect(page.getByRole('heading', { name: 'My dadra', level: 1 })).toBeVisible();

  await student.bringToFront();
  await student.getByLabel('Composition').selectOption({ label: 'Teentaal Theka' });
  await student.getByRole('button', { name: 'Mixer' }).click();
  const menu = student.getByRole('combobox', { name: 'Lehra' });
  await expect(menu.getByRole('option', { name: 'My dadra' })).toHaveCount(0); // another taal
  await expect(menu.getByRole('option')).toHaveCount(18); // 17 and None
  await student.getByLabel('Composition').selectOption({ label: 'Dadra Theka' });
  await menu.selectOption({ label: 'My dadra' });
  await student.getByRole('button', { name: 'Both', exact: true }).click();
  await student.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(student.locator('[data-active]')).toHaveCount(1);
  await expect(student.getByRole('alert')).toHaveCount(0);
  await expect(student.getByRole('link', { name: 'Lehras' })).toHaveCount(0);
  await expect(student.getByRole('button', { name: /record|save|new|sa, key/i })).toHaveCount(0);
});

test('a lehra is recorded in time with the tabla', async ({ page }) => {
  await page.goto('/#/instructor/lehra');
  await page.getByRole('button', { name: 'Duplicate to edit' }).click(); // Dadra
  await page.getByLabel('BPM value').fill('150');
  await page.getByLabel('BPM value').press('Enter');
  await page.getByRole('button', { name: 'Record' }).click();
  await expect(page.getByText(/^Count-in/)).toBeVisible();
  // Pressed inside the page, as soon as the matra is shown: Playwright looks too seldom to keep time.
  await page.evaluate(() => new Promise<void>((done) => {
    const keys: Record<string, string> = { 1: 'k', 3: 'h', 5: 'g' };
    const shown = (name: string) => [...document.querySelectorAll('dl div')].find((d) => d.querySelector('dt')?.textContent === name)?.querySelector('dd')?.textContent ?? '';
    const look = () => {
      const key = shown('Avartan').startsWith('2') && keys[shown('Matra')];
      if (key) {
        delete keys[shown('Matra')];
        for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, { key, code: key, bubbles: true }));
      }
      if (Object.keys(keys).length) requestAnimationFrame(look);
      else done();
    };
    look();
  }));
  await expect(page.getByText(/^Recorded\./)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Notation' })).toHaveValue("S' - D | - P -");
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('textbox', { name: 'Notation' })).toHaveValue("S' N d | P [M P] [d N]");
});
