import { expect, it } from 'vitest';
import { parseComposition, taalOf } from '../domain/composition';
import { parseSection } from '../domain/timeline';
import { TAALS } from '../domain/taals';
import { isPreset, PRESETS } from './presets';

it('includes a theka for every taal and the empty templates', () => {
  for (const id of Object.keys(TAALS)) expect(PRESETS.some((p) => p.type === 'theka' && p.taalId === id), id).toBe(true);
  expect(PRESETS.map((p) => p.name)).toEqual(expect.arrayContaining(
    ['Teentaal Tite Kayda', 'Teentaal Tirakita Kayda', 'Teentaal Rela', 'Teentaal Chakradhar']));
  expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  expect(isPreset(PRESETS[0].id)).toBe(true);
  expect(isPreset('other')).toBe(false);
});

it.each(PRESETS.map((p) => [p.name, p] as const))('%s is valid', (_n, preset) => {
  expect(parseComposition(preset).ok).toBe(true);
  for (const s of preset.sections) {
    const { cells, issues } = parseSection(s, taalOf(preset));
    expect(issues).toEqual([]);
    if (s.kind === 'theka') expect(cells).toHaveLength(taalOf(preset).matras);
  }
});
