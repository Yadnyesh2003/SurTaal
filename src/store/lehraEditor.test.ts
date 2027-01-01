import { beforeEach, expect, it } from 'vitest';
import { TAALS } from '../domain/taals';
import { useLehraEditor } from './lehraEditor';
import { LEHRA_STORAGE_KEY, useLehraLibrary } from './lehraLibrary';
import { LEHRAS } from './lehras';

const ed = () => useLehraEditor.getState();
const notation = () => ed().draft.notation;
const keys = (...words: string[]) => words.forEach((w) => ed().press(w));
beforeEach(() => {
  useLehraLibrary.getState().reload();
  useLehraEditor.setState({ parts: 1 });
  ed().create(TAALS.dadra, 'Mine');
});

it('writes key by key, in the chosen length', () => {
  keys("S'", 'N');
  useLehraEditor.setState({ parts: 2 });
  keys('d', 'P');
  useLehraEditor.setState({ parts: 4 });
  keys('M', 'g', '-', 'R');
  expect(notation()).toBe("S' N [d P] | [M g - R]");
  ed().press('S');
  expect(notation()).toBe("S' N [d P] | [M g - R] S");
});
it('does not begin with a hold or run past the cycle', () => {
  keys('-');
  expect(notation()).toBe('');
  expect(ed().error).toMatch(/Begin with a note/);
  keys('S', 'R', 'G', 'P', 'D', "S'", 'N');
  expect(notation()).toBe("S R G | P D S'");
  expect(ed().error).toMatch(/full/);
});
it('writes over a chosen matra, deletes and undoes', () => {
  keys('S', 'R', 'G');
  ed().select(1);
  keys('M');
  expect(notation()).toBe('S M G');
  ed().deleteLast();
  expect(notation()).toBe('S - G');
  ed().undo();
  ed().undo();
  expect(notation()).toBe('S R G');
  ed().deleteLast();
  expect(notation()).toBe('S R');
  ed().select(5);
  expect(ed().at).toBe(2);
});
it('deletes all the way back to nothing', () => {
  useLehraEditor.setState({ parts: 2 });
  keys('S', 'R', 'G');
  for (let i = 0; i < 4; i++) ed().deleteLast();
  expect(notation()).toBe('');
});
it('takes typed text, or says what is wrong with it', () => {
  ed().setText('S X');
  expect(ed().loadText()).toBe(false);
  expect(ed().error).toMatch(/Unknown note "X"/);
  expect(ed().save()).toBe(false);
  ed().setText('S R G M P D N');
  expect(ed().loadText()).toBe(false);
  expect(ed().error).toMatch(/7 matras/);
  ed().setText('S R [G M] P');
  expect(ed().loadText()).toBe(true);
  expect(notation()).toBe('S R [G M] | P');
});
it('fills the cycle when saving, for every taal of that length', () => {
  expect(ed().save()).toBe(false);
  ed().create(TAALS.teentaal, 'Long');
  keys('S', 'R');
  expect(ed().save()).toBe(true);
  useLehraLibrary.getState().reload();
  expect(useLehraLibrary.getState().items).toEqual([expect.objectContaining({
    name: 'Long', taalIds: ['teentaal', 'tilwada'], matras: 16, draft: false, notation: 'S R - - | - - - - | - - - - | - - - -',
  })]);
  expect(ed()).toMatchObject({ dirty: false, conflict: false });
});
it('never changes a built-in lehra', () => {
  ed().open(LEHRAS[0]);
  keys('S');
  ed().setText('S');
  ed().replace([['S']]);
  expect(ed().draft).toBe(LEHRAS[0]);
  expect(ed().save()).toBe(false);
});
it('asks before replacing what another tab saved', () => {
  keys('S');
  ed().save();
  const { draft } = ed();
  keys('R');
  localStorage.setItem(LEHRA_STORAGE_KEY, JSON.stringify([{ ...draft, name: 'Theirs' }]));
  expect(ed().save()).toBe(false);
  expect(ed().conflict).toBe(true);
  expect(ed().save('copy')).toBe(true);
  expect(useLehraLibrary.getState().items.map((i) => i.name)).toEqual(['Theirs', 'Mine copy']);
});
it('imports a list as a whole or not at all', () => {
  const lib = useLehraLibrary.getState();
  const bad = lib.importJson(JSON.stringify([LEHRAS[0], { ...LEHRAS[1], notation: 'S' }]));
  expect(bad).toEqual({ ok: false, errors: [expect.stringMatching(/^Item 2: notation/)] });
  expect(useLehraLibrary.getState().items).toEqual([]);
  expect(lib.importJson(JSON.stringify(LEHRAS)).ok).toBe(true);
  const { items } = useLehraLibrary.getState();
  expect(items.map((i) => i.notation)).toEqual(LEHRAS.map((l) => l.notation));
  expect(items.some((i) => LEHRAS.some((l) => l.id === i.id))).toBe(false);
});
