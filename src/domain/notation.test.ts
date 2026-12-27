import { expect, it } from 'vitest';
import { DOHRA, MUKH, PALTA, VARIATION } from './fixtures';
import { formatCell, formatCells, parseNotation } from './notation';
import { TAALS } from './taals';

const tt = TAALS.teentaal;
const p = (s: string, o = {}) => parseNotation(s, tt, o);

it('reads a mukh as one bol per beat', () => {
  const r = p(MUKH);
  expect(r.cells).toHaveLength(16);
  expect(r.issues).toEqual([]);
  expect(r.cells[6].strokes).toEqual(['tin']);
});
it('does not double a dohra', () => {
  const r = p(DOHRA);
  expect(r.cells).toHaveLength(16);
  expect(r.issues).toEqual([]);
  expect(r.cells.every((c) => c.strokes.length === 2)).toBe(true);
});
it('reads a variation of two avartans', () => {
  const r = p(VARIATION);
  expect(r.cells).toHaveLength(32);
  expect(r.issues).toEqual([]);
});
it('reads a rest inside a bracket', () => expect(p(PALTA).cells[1].strokes).toEqual([null, 'dha']));
it('puts a compound word in one box', () => expect(p('tirakita').cells).toEqual([{ strokes: ['ti', 'ra', 'ke', 'te'] }]));
it('accepts untidy spacing', () =>
  expect(p('[dha dha][ti te]\n  S|DHA').cells.map(formatCell)).toEqual(['[dha dha]', '[ti te]', 'S', 'dha']));
it('reads nothing from empty text', () => expect(p('  \n ')).toEqual({ cells: [], issues: [] }));

it.each([
  ['dha foo', 'Unknown bol "foo"'],
  ['dha [ti', 'Bracket is not closed'],
  ['[dha [ti]]', 'Brackets cannot be nested'],
  ['dha ]', 'Bracket was not opened'],
  ['[]', 'Bracket is empty'],
  ['s', 'Unknown bol "s"'],
  ['[dha | ti]', 'A bar cannot be inside a bracket'],
])('reports %s', (text, message) => {
  const errors = p(text).issues.filter((i) => i.severity === 'error');
  expect(errors.map((e) => e.message)).toEqual([message]);
});
it('points at the unknown word and keeps its box', () => {
  const r = p('dha foo ti');
  expect(r.issues[0]).toMatchObject({ start: 4, end: 7 });
  expect(r.cells).toHaveLength(3);
});

it('warns about the length of a vibhag', () => {
  expect(p('| dha dha ti te | dha dha tin |').issues).toEqual([
    expect.objectContaining({ severity: 'warning', message: 'Vibhag 2 has 3 beats, needs 4' }),
    expect.objectContaining({ severity: 'warning', message: '7 beats, needs a multiple of 16' }),
  ]);
});
it('warns about the total when there are no bars', () =>
  expect(p(Array(14).fill('dha').join(' ')).issues.map((i) => i.message)).toEqual(['14 beats, needs a multiple of 16']));
it('allows one landing beat after full avartans', () => {
  expect(p(MUKH + ' dha', { allowLanding: true }).issues).toEqual([]);
  expect(p(MUKH + ' dha').issues).not.toEqual([]);
});
it('can skip length checks', () => expect(p('dha | dha', { checkVibhags: false }).issues).toEqual([]));

it('writes text that reads back the same', () => {
  for (const text of [MUKH, DOHRA, PALTA, VARIATION])
    expect(p(formatCells(p(text).cells, tt)).cells).toEqual(p(text).cells);
  expect(formatCells(p(VARIATION).cells, tt)).toBe(VARIATION);
});
