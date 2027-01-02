import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const enter = async (page: Page, { edit = true, buttons = false } = {}) => {
  await page.goto('/#/instructor/lehra');
  if (edit) await page.getByRole('button', { name: 'Duplicate to edit' }).click();
  if (buttons) await page.getByRole('button', { name: 'Keyboard', exact: true }).click();
  await page.getByRole('button', { name: 'Full screen' }).click();
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
};
/** Everything to press is inside the window, large enough, and not under something else. */
const problems = (page: Page) => page.getByRole('region', { name: 'Keys' }).evaluate((panel) => {
  const out: string[] = [];
  const turned = getComputedStyle(panel).transform !== 'none';
  // Near the lower edge, where no black key lies over a white one. In the turned view that edge is on the left.
  const bottom = (e: Element) => {
    const r = e.getBoundingClientRect();
    return turned ? [r.left + Math.min(8, r.width / 2), r.top + r.height / 2] : [r.left + r.width / 2, r.bottom - Math.min(8, r.height / 2)];
  };
  for (const e of panel.querySelectorAll('button, input, select')) {
    const r = e.getBoundingClientRect();
    const name = e.textContent || e.getAttribute('aria-label') || e.tagName;
    if (!r.width || (e as HTMLButtonElement).matches('[aria-label="Show octave"] *')) continue;
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`outside: ${name}`);
    if (Math.min(r.width, r.height) < 24) out.push(`small: ${name}`);
    const [x, y] = bottom(e);
    const hit = document.elementFromPoint(x, y);
    if (!hit || !(e === hit || e.contains(hit))) out.push(`covered: ${name}`);
  }
  return out;
});
const share = async (page: Page) => {
  const key = (await page.getByRole('button', { name: 'Sa, key A', exact: true }).boundingBox())!;
  const group = (await page.getByRole('region', { name: 'Keys' }).locator('> div').nth(1).boundingBox())!;
  return { key: key.height, area: group.height / page.viewportSize()!.height };
};

for (const [width, height] of [[667, 375], [812, 375], [1280, 800]])
  for (const buttons of [false, true])
    test(`full screen gives the ${buttons ? 'buttons' : 'harmonium'} most of ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: buttons ? 'light' : 'dark' });
      await enter(page, { buttons });
      await expect(page.getByRole('button', { name: /, key / })).toHaveCount(28);
      await expect.poll(() => problems(page)).toEqual([]);
      const { key, area } = await share(page);
      expect(area).toBeGreaterThan(0.6);
      if (!buttons) expect(key / height).toBeGreaterThan(0.6);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    });

test('view mode has only the keys', async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await enter(page, { edit: false });
  await expect(page.getByRole('region', { name: 'Keys' }).getByRole('button')).toHaveCount(29);
  await expect(page.getByRole('textbox')).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
  expect((await share(page)).area).toBeGreaterThan(0.8);
});

test.describe('on a phone held upright', () => {
  test.use({ viewport: { width: 375, height: 750 }, hasTouch: true, isMobile: true });
  test.skip(({ browserName }) => browserName === 'firefox', 'Firefox does not emulate phones');
  for (const buttons of [false, true])
    test(`that refuses full screen, the ${buttons ? 'buttons' : 'harmonium'} turn on their side`, async ({ page }) => {
      await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('not allowed')); });
      await enter(page, { buttons });
      expect(await problems(page)).toEqual([]);
      const low = (await page.getByRole('button', { name: 'Sa, key A', exact: true }).boundingBox())!;
      const high = (await page.getByRole('button', { name: 'Ni, key J', exact: true }).boundingBox())!;
      expect(high.y).toBeGreaterThan(low.y + 150); // higher notes are further down the upright phone
      await page.getByRole('button', { name: 'Ga, key D', exact: true }).tap();
      await expect(page.getByRole('textbox', { name: 'Notation' })).toHaveValue("G N d | P [M P] [d N]");
      await page.setViewportSize({ width: 750, height: 375 }); // turned by hand
      expect(await problems(page)).toEqual([]);
    });
});

test('records, shows the notes and plays them in full screen', async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await enter(page);
  const field = page.getByRole('textbox', { name: 'Notation' });
  await page.getByRole('button', { name: 'Record' }).click();
  await expect(page.getByText('Count-in', { exact: true })).toBeVisible();
  await expect(field).toHaveValue('');
  await expect(page.getByText('Recording', { exact: true })).toBeVisible();
  await page.keyboard.press('k');
  await expect(field).toHaveValue("S' - - | - - -");
  await expect(page.getByText(/^Recorded\./)).toBeVisible();
  await page.getByRole('region', { name: 'Keys' }).getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Keys' }).getByText('Matra', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeFocused();
  await expect(field).toHaveValue("S' - - | - - -");
  await expect(page.locator('[data-active]')).toHaveCount(1); // still playing
});
