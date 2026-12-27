import { expect, it } from 'vitest';
import { BOL_RECIPES, COMPOUNDS, resolveBol } from './bols';

it('resolves bols, aliases and compounds', () => {
  expect(resolveBol('DHA')).toEqual(['dha']);
  expect(resolveBol('kat')).toEqual(['ke']);
  expect(resolveBol('ga')).toEqual(['ge']);
  expect(resolveBol('dhage')).toEqual(['dha', 'ge']);
  expect(resolveBol('kitetaka')).toEqual(['ke', 'te', 'ti', 'ke']);
  expect(resolveBol('foo')).toBeNull();
  expect(resolveBol('constructor')).toBeNull();
});

it('can sound every stroke of every compound', () => {
  for (const strokes of Object.values(COMPOUNDS)) for (const s of strokes) expect(BOL_RECIPES[s]).toBeDefined();
});
