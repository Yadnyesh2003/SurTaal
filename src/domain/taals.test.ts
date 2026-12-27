import { expect, it } from 'vitest';
import { accentAt, customTaal, TAALS } from './taals';

it.each(Object.values(TAALS))('$name is consistent', (t) => {
  expect(t.vibhags.reduce((a, b) => a + b)).toBe(t.matras);
  expect(t.marks).toHaveLength(t.vibhags.length);
});

it('gives accents from the vibhag marks', () => {
  expect([0, 1, 4, 8, 12, 16].map((i) => accentAt(TAALS.teentaal, i))).toEqual(['sam', 'normal', 'taali', 'khali', 'taali', 'sam']);
  expect(accentAt(TAALS.rupak, 0)).toBe('khali');
  expect(TAALS.chautaal.marks).toEqual(['X', '0', 2, '0', 3, 4]);
});

it('builds a custom taal', () => {
  expect(customTaal(11)).toMatchObject({ id: 'custom', matras: 11, vibhags: [4, 4, 3], marks: ['X', 2, 3] });
  expect(customTaal(1).matras).toBe(3);
  expect(customTaal(99).matras).toBe(32);
  expect(customTaal(NaN).matras).toBe(16);
});
