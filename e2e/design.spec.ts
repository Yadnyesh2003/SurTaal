import { expect, test } from '@playwright/test';

test('every control on each page shows its keyboard focus', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Tab skips links and buttons in WebKit by default');
  for (const path of ['', 'student', 'instructor', 'instructor/lehra']) {
    await page.goto(`/#/${path}`);
    await expect(page.getByRole('link', { name: 'SurTaal' })).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const seen = new Set<string>();
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const now = await page.evaluate(() => {
        const el = document.activeElement!;
        if (el === document.body) return null;
        const shown = el.matches('input[type=file]') ? el.parentElement! : el;
        const { outlineStyle, outlineWidth } = getComputedStyle(shown);
        return { name: el.outerHTML.slice(0, 90), ok: outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2 };
      });
      if (!now) break;
      expect(now.ok, now.name).toBe(true);
      seen.add(now.name);
    }
    expect(seen.size, path).toBeGreaterThan(4);
  }
});

test('a dialog keeps focus inside and gives it back', async ({ page }) => {
  await page.goto('/#/instructor');
  const opener = page.getByRole('button', { name: 'New', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'New composition' });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest('dialog'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('the current workspace is marked, and the theme only changes colors', async ({ page }) => {
  await page.goto('/#/student');
  const nav = page.getByRole('navigation', { name: 'Workspaces' });
  await expect(nav.getByRole('link', { name: 'Student' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Instructor' })).not.toHaveAttribute('aria-current');
  const boxes = () => page.evaluate(() => [...document.querySelectorAll('main *')].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }));
  const before = await boxes();
  await page.getByRole('button', { name: /(Dark|Light) mode/ }).click();
  expect(await boxes()).toEqual(before);
});

test('images reserve their space and are described', async ({ page }) => {
  await page.goto('/#/');
  const image = page.getByRole('img', { name: /tabla/i });
  await expect(image).toBeVisible();
  expect(await image.evaluate((el: HTMLImageElement) => el.decode().then(() => [el.hasAttribute('width') && el.hasAttribute('height'), el.naturalWidth > 0]))).toEqual([true, true]);
  for (const path of ['student', 'instructor']) {
    await page.goto(`/#/${path}`);
    await expect(page.getByLabel('Composition')).toBeVisible();
    await expect(page.locator('img')).toHaveCount(0);
  }
});

test('on a phone each vibhag has its own row and the mixer closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/student');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Theka' });
  const tops = await page.locator('[data-row]').first().locator('[data-vibhag]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(4);
  const more = page.getByRole('button', { name: 'Mixer' });
  await more.click();
  await page.getByLabel('Lehra volume').focus();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Lehra volume')).toBeHidden();
  await expect(more).toBeFocused();
});
