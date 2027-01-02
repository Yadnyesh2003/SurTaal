import { expect, it } from 'vitest';
import { LEHRA_KEYS, findLehraKey } from './lehraKeys';
import { snap } from './lehraRecorder';

const played = (...presses: [number, string][]) => presses.map(([at, word]) => ({ at, word }));

it('snaps to the nearest part and holds until the next note', () => {
  expect(snap(played([0.06, 'S'], [1.9, 'R'], [2.55, 'G']), 4, 2)).toEqual([['S'], ['-'], ['R', 'G'], ['-']]);
  expect(snap(played([0, 'S'], [1.3, 'R'], [1.74, 'G']), 3, 4)).toEqual([['S'], ['-', 'R', '-', 'G'], ['-']]);
  expect(snap(played([0, 'S'], [1.3, 'R']), 3, 1)).toEqual([['S'], ['R'], ['-']]);
});
it('puts a first note that is early or late on sam', () => {
  expect(snap(played([-0.3, 'S'], [1, 'R']), 2, 2)).toEqual([['S'], ['R']]);
  expect(snap(played([0.6, 'S'], [1, 'R']), 2, 2)).toEqual([['S'], ['R']]);
});
it('leaves out the count-in and the sam after the end', () => {
  expect(snap(played([-3, 'N'], [0, 'S'], [1.9, 'P']), 2, 2)).toEqual([['S'], ['-']]);
  expect(snap(played([-3, 'N']), 2, 2)).toEqual([]);
});
it('keeps the later of two presses in one place', () => {
  expect(snap(played([0, 'S'], [0.95, 'R'], [1.05, 'G']), 2, 2)).toEqual([['S'], ['G']]);
});
it('has a laptop key of its own for each of the 28 notes', () => {
  expect(LEHRA_KEYS.map((k) => k.word).join(' ')).toBe(",S ,r ,R ,g ,G ,M ,M' ,P ,d ,D ,n ,N S r R g G M M' P d D n N S' r' R' g'");
  for (const k of LEHRA_KEYS) expect(findLehraKey(k.shift ? k.key.toUpperCase() : k.key, k.shift)).toBe(k);
  expect(LEHRA_KEYS[18]).toMatchObject({ name: 'Tivra ma', key: 't', black: true });
  expect(findLehraKey('q', false)).toBeUndefined();
});
