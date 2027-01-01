import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const block = (selector: string) => {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error(`missing ${selector}`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
};
const luminance = (hex: string) => {
  const [r, g, b] = hex.match(/\w\w/g)!.map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([['light', ':root'], ['dark', "[data-theme='dark']"]])('%s theme', (_name, selector) => {
  const colors = block(selector);
  it.each(['page', 'card'])('text is readable on %s', (surface) => {
    for (const role of ['text', 'text-muted', 'accent-text', 'error', 'success', 'warning'])
      expect(ratio(colors[role], colors[surface]), role).toBeGreaterThanOrEqual(4.5);
    for (const role of ['control-border', 'focus', 'accent', 'sam', 'khali'])
      expect(ratio(colors[role], colors[surface]), role).toBeGreaterThanOrEqual(3);
  });
  it('text on accent is readable', () => {
    expect(ratio(colors['on-accent'], colors.accent)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colors['on-error'], colors.error)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colors['on-sam'], colors.sam)).toBeGreaterThanOrEqual(4.5);
  });
  it('grid cells are readable, and the active one stands out', () => {
    expect(ratio(colors['text-muted'], colors['muted-cell'])).toBeGreaterThanOrEqual(4.5);
    for (const surface of ['pad', 'active-cell']) expect(ratio(colors.text, colors[surface])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colors['text-muted'], colors.pad)).toBeGreaterThanOrEqual(4.5);
    for (const surface of ['page', 'card', 'active-cell'])
      expect(ratio(colors['active-cell-outline'], colors[surface]), surface).toBeGreaterThanOrEqual(3);
  });
});

it('colors and text sizes come from tokens only', () => {
  const files = globSync('src/**/*.{css,tsx}').filter((f) => !/tokens\.css|\.test\./.test(f));
  expect(files.length).toBeGreaterThan(20);
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    expect(text.match(/#[0-9a-f]{3,8}\b(?!\w)|rgba?\(|hsla?\(/gi), file).toBeNull();
    expect(text.match(/font-size:\s*[\d.]/g), file).toBeNull();
  }
});
