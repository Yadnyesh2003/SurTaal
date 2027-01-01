import { expect, test } from '@playwright/test';

test('menus open as a small list with its own scroll bar', async ({ page }) => {
  await page.goto('/#/student');
  test.skip(!(await page.evaluate(() => CSS.supports('appearance', 'base-select'))), 'This browser shows its own list');
  for (const [path, name] of [['student', 'Composition'], ['student', 'Lehra'], ['instructor/lehra', 'Lehra'], ['instructor', 'Composition']]) {
    await page.goto(`/#/${path}`);
    if (path === 'student' && name === 'Lehra') await page.getByRole('button', { name: 'Mixer' }).click();
    const menu = page.getByRole('region', { name: path === 'student' && name === 'Lehra' ? 'Playback' : 'Library' }).getByRole('combobox', { name });
    await menu.click();
    const first = await menu.inputValue();
    const box = await menu.evaluate((el) => {
      const s = getComputedStyle(el, '::picker(select)');
      return { height: parseFloat(s.height), width: parseFloat(s.width), scroll: s.overflowY };
    });
    expect(box.height).toBeGreaterThan(60);
    expect(box.height).toBeLessThanOrEqual(264);
    expect(box.width).toBeLessThanOrEqual(280);
    expect(box.scroll).toBe('auto');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).not.toHaveValue(first);
  }
});
