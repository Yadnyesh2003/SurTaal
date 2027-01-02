import { expect, it } from 'vitest';
import { LEHRAS } from '../store/lehras';
import { fillCycle, formatLehra, harmoniumKey, lehraCells, lehrasFor, parseLehra, readLehra, shorten, spread, taalOfLehra, taalsLike } from './lehra';
import { customTaal, TAALS, type TaalId } from './taals';

it('reads holds, split matras and octaves', () => {
  expect(parseLehra("S' - [N S'] | M' ,g")).toEqual([
    { start: 0, duration: 2, swara: 'Sa', octave: 2 },
    { start: 2, duration: 0.5, swara: 'Ni', octave: 1 },
    { start: 2.5, duration: 0.5, swara: 'Sa', octave: 2 },
    { start: 3, duration: 1, swara: "Ma'", octave: 1 },
    { start: 4, duration: 1, swara: 'ga', octave: 0 },
  ]);
  expect(parseLehra("M# g. ,M' M#.")).toEqual(parseLehra("M' ,g ,M# ,M'")); // the earlier spelling
  for (const high of ["G'", "P'", "M#'"]) expect(() => parseLehra(high)).toThrow(/too high/);
  for (const bad of ['[S R', 'S ]', '[]', '[S [R]]', '[S | R]', ",S'", 'S#']) expect(() => parseLehra(bad), bad).toThrow();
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
it('offers only the lehras of the chosen taal, and the same one first as before', () => {
  const count = { dadra: 3, rupak: 4, keherwa: 4, jhaptal: 5, ektaal: 5, chautaal: 5, teentaal: 17, tilwada: 17 };
  for (const [id, n] of Object.entries(count)) {
    const found = lehrasFor(LEHRAS, TAALS[id as TaalId]);
    expect(found.length, id).toBe(n);
    expect(found[0].id).toBe(`lehra-${found[0].matras}`);
  }
});
it('writes back what it read, with bars', () => {
  for (const l of LEHRAS) {
    const text = formatLehra(lehraCells(l.notation), taalOfLehra(l));
    expect(text, l.name).toBe(l.notation);
  }
  expect(formatLehra(fillCycle([['S'], ['R', 'G']], 6), TAALS.dadra)).toBe('S [R G] - | - - -');
});
it('shortens and spreads the parts of a matra', () => {
  expect(shorten(['S', '-', 'R', '-'])).toEqual(['S', 'R']);
  expect(shorten(['S', '-', '-', '-'])).toEqual(['S']);
  expect(shorten(['-', '-'])).toEqual(['-']);
  expect(shorten(['S', 'R', '-', '-'])).toEqual(['S', 'R', '-', '-']);
  expect(spread(['S', 'R'], 4)).toEqual(['S', '-', 'R', '-']);
  expect(spread(['S', 'R', 'G'], 4)).toBeNull();
});
it('refuses a lehra that does not fill its taal', () => {
  expect(readLehra({ ...LEHRAS[0], notation: 'S R' })).toEqual({ ok: false, errors: [expect.stringMatching(/2 matras, needs 6/)] });
  expect(readLehra({ ...LEHRAS[0], taalIds: ['teentaal'] }).ok).toBe(false);
  expect(taalsLike(TAALS.tilwada)).toEqual(['teentaal', 'tilwada']);
});
it('offers a lehra for every taal, and by length for a custom taal', () => {
  for (const t of Object.values(TAALS)) expect(lehrasFor(LEHRAS, t).length, t.name).toBeGreaterThan(0);
  expect(lehrasFor(LEHRAS, customTaal(10)).map((l) => l.matras)).toEqual([10, 10, 10, 10, 10]);
  expect(lehrasFor(LEHRAS, customTaal(11))).toEqual([]);
});
