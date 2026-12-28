import { expect, test } from '@playwright/test';

type Sound = { when: number; at: number; loop: boolean; cancelled: boolean };

test.skip(({ browserName }) => browserName === 'webkit' && process.platform === 'win32', 'This WebKit build has no Web Audio');

test('lehra joins the tabla in time and stays with it through tempo changes', async ({ page }) => {
  await page.addInitScript(() => {
    const sounds: Sound[] = ((window as unknown as { sounds: Sound[] }).sounds = []);
    const { start, stop } = AudioBufferSourceNode.prototype;
    const known = new WeakMap<AudioBufferSourceNode, Sound>();
    AudioBufferSourceNode.prototype.start = function (when = 0) {
      const sound = { when, at: this.context.currentTime, loop: this.loop, cancelled: false };
      sounds.push(sound);
      known.set(this, sound);
      start.call(this, when);
    };
    AudioBufferSourceNode.prototype.stop = function (when = 0) {
      const sound = known.get(this)!;
      if (when <= sound.when && this.context.currentTime < sound.when) sound.cancelled = true;
      stop.call(this, when);
    };
  });
  await page.goto('/#/student');
  await page.getByLabel('Composition').selectOption({ label: 'Teentaal Theka' });
  await page.getByRole('button', { name: 'Ati drut' }).click();
  await page.getByRole('button', { name: 'Loop Theka' }).click(); // or it would end by itself
  await page.getByRole('button', { name: 'Play Tabla', exact: true }).click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Play Lehra', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play Both' })).toHaveAttribute('aria-pressed', 'true');
  const slider = page.getByRole('slider', { name: 'BPM' });
  for (const bpm of [180, 90, 450, 40, 240]) {
    await slider.fill(String(bpm));
    await page.waitForTimeout(900);
  }
  await page.getByRole('button', { name: 'Stop' }).click();

  const sounds = (await page.evaluate(() => (window as unknown as { sounds: Sound[] }).sounds)).filter((s) => !s.cancelled);
  const tabla = [...new Set(sounds.filter((s) => !s.loop).map((s) => s.when))].sort((a, b) => a - b);
  const [joined, ...lehra] = sounds.filter((s) => s.loop).map((s) => s.when);
  expect(joined).toBeGreaterThan(tabla[0]);
  expect(lehra.length).toBeGreaterThan(5);
  // The lehra never drifts: most notes fall exactly on a tabla beat, the split matras between two.
  for (const when of lehra) {
    const next = tabla.findIndex((t) => t >= when - 1e-6);
    if (next < 1 || Math.abs(tabla[next] - when) < 1e-6) continue;
    const before = tabla[next - 1];
    const share = (when - before) / (tabla[next] - before);
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
  }
  const onBeat = lehra.filter((when) => tabla.some((t) => Math.abs(t - when) < 1e-6));
  expect(onBeat.length / lehra.length).toBeGreaterThan(0.5);
  const late = sounds.map((s) => s.at - s.when).filter((x) => x > 0.005);
  expect(late).toEqual([]);
});
