import { expect, it } from 'vitest';
import { MUKH, VARIATION } from './fixtures';
import type { Composition, Section } from './composition';
import { createComposition } from './structure';
import { TAALS } from './taals';
import { buildTimeline, expandSection } from './timeline';

const words = (n: number, w = 'dha') => Array(n).fill(w).join(' ');
const comp = (...parts: [Section['kind'], string][]): Composition => ({
  ...createComposition('custom', TAALS.teentaal, 'T'),
  sections: parts.map(([kind, notation], i) => ({
    id: `s${i}`, kind, title: kind, notation, ...(kind === 'chakradhar' ? { repeat: 3 } : {}),
  })),
});

it('joins sections and skips empty ones', () => {
  const t = buildTimeline(comp(['mukh', MUKH], ['dohra', ''], ['palta', VARIATION]));
  expect(t.matras).toBe(16);
  expect(t.cells).toHaveLength(48);
  expect(t.cells[16].ref).toEqual({ sectionId: 's2', index: 0 });
});
it('fills a short section with rests up to sam', () => {
  const t = buildTimeline(comp(['part', words(14)]));
  expect(t.cells).toHaveLength(16);
  expect(t.cells[15]).toEqual({ strokes: [null], ref: null });
});
it('places the landing beat on the next sam', () => {
  const t = buildTimeline(comp(['tihai', words(16) + ' tin'], ['part', words(16)]));
  expect(t.cells).toHaveLength(32);
  expect(t.cells[16].landing).toEqual({ strokes: ['tin'], ref: { sectionId: 's0', index: 16 } });
  expect(t.cells[16].strokes).toEqual(['dha']);
});
it('wraps the landing of the last section to the start', () => {
  const t = buildTimeline(comp(['part', words(16)], ['tihai', words(16) + ' tin']));
  expect(t.cells).toHaveLength(32);
  expect(t.cells[0].landing?.strokes).toEqual(['tin']);
});
it('repeats a chakradhar three times', () => {
  const c = comp(['chakradhar', words(11)]);
  expect(expandSection(c.sections[0], TAALS.teentaal)).toHaveLength(33);
  const t = buildTimeline(c);
  expect(t.cells).toHaveLength(32);
  expect(t.cells[0].landing?.ref).toEqual({ sectionId: 's0', index: 32 });
});
it('is empty when nothing is written', () =>
  expect(buildTimeline(createComposition('kayda', TAALS.teentaal, 'E')).cells).toEqual([]));
it('can loop one section', () => {
  const t = buildTimeline(comp(['mukh', MUKH], ['palta', VARIATION]), 's1');
  expect(t.cells).toHaveLength(32);
  expect(t.cells.every((c) => c.ref?.sectionId === 's1')).toBe(true);
});
