import { expect, it } from 'vitest';
import { LEHRAS } from '../store/lehras';
import { harmoniumKey, lehrasFor, parseLehra } from './lehra';
import { customTaal, TAALS } from './taals';

it('reads holds, split matras and octaves', () => {
  expect(parseLehra("S' - [N S'] | M# g.")).toEqual([
    { start: 0, duration: 2, swara: 'Sa', octave: 2 },
    { start: 2, duration: 0.5, swara: 'Ni', octave: 1 },
    { start: 2.5, duration: 0.5, swara: 'Sa', octave: 2 },
    { start: 3, duration: 1, swara: "Ma'", octave: 1 },
    { start: 4, duration: 1, swara: 'ga', octave: 0 },
  ]);
  expect(() => parseLehra('S X')).toThrow(/X/);
  expect(() => parseLehra('- S')).toThrow(/hold/i);
});
it('finds the harmonium key for a swara', () => {
  expect(harmoniumKey('Sa', 1, 0)).toBe('h48');
  expect(harmoniumKey('Sa', 1, 1)).toBe('h49');
  expect(harmoniumKey('Pa', 0, 0)).toBe('h43');
});
it.each(LEHRAS.map((l) => [l.name, l] as const))('%s fills its cycle and can be played in every Sa', (_n, lehra) => {
  const notes = parseLehra(lehra.notation);
  expect(notes.reduce((sum, n) => sum + n.duration, 0)).toBeCloseTo(lehra.matras);
  for (const id of lehra.taalIds) expect(TAALS[id].matras).toBe(lehra.matras);
  for (const n of notes) for (let sa = 0; sa < 12; sa++) {
    const key = Number(harmoniumKey(n.swara, n.octave, sa).slice(1));
    expect(key).toBeGreaterThanOrEqual(36);
    expect(key).toBeLessThanOrEqual(74);
  }
});
it('offers a lehra for every taal, and by length for a custom taal', () => {
  for (const t of Object.values(TAALS)) expect(lehrasFor(LEHRAS, t).length, t.name).toBeGreaterThan(0);
  expect(lehrasFor(LEHRAS, customTaal(10)).map((l) => l.matras)).toEqual([10]);
  expect(lehrasFor(LEHRAS, customTaal(11))).toEqual([]);
});
