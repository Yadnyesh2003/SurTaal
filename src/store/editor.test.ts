import { beforeEach, describe, expect, it } from 'vitest';
import { MUKH } from '../domain/fixtures';
import { createComposition } from '../domain/structure';
import { TAALS } from '../domain/taals';
import { useEditor } from './editor';
import { STORAGE_KEY, useLibrary } from './library';
import { usePlayer } from './player';
import { PRESETS } from './presets';

const ed = () => useEditor.getState();
const id = (kind: string) => ed().draft.sections.find((s) => s.kind === kind)!.id;
const text = (kind: string) => ed().draft.sections.find((s) => s.kind === kind)!.notation;
beforeEach(() => {
  useLibrary.getState().reload();
  ed().open(createComposition('kayda', TAALS.teentaal, 'Mine'));
});

it('loads typed text and keeps the old bols when there is an error', () => {
  ed().setText(id('mukh'), MUKH);
  expect(ed().dirty).toBe(true);
  expect(text('mukh')).toBe('');
  expect(ed().load(id('mukh'))).toBe(true);
  expect(text('mukh')).toBe(MUKH);
  ed().setText(id('mukh'), 'dha foo');
  expect(ed().load(id('mukh'))).toBe(false);
  expect(text('mukh')).toBe(MUKH);
  expect(ed().errors[id('mukh')][0].message).toBe('Unknown bol "foo"');
  ed().setText(id('mukh'), 'dha');
  expect(ed().errors[id('mukh')]).toBeUndefined();
});
it('loads text that only has a wrong length', () => {
  ed().setText(id('mukh'), 'dha dha');
  expect(ed().load(id('mukh'))).toBe(true);
});
it('edits one box and rewrites the text', () => {
  ed().setText(id('mukh'), MUKH);
  ed().load(id('mukh'));
  expect(ed().setCell(id('mukh'), 2, '[ti te]')).toBeNull();
  expect(text('mukh')).toBe(MUKH.replace('ti te', '[ti te] te'));
  expect(ed().setCell(id('mukh'), 2, 'dha dha')).toMatch(/one box/i);
  expect(ed().setCell(id('mukh'), 2, 'foo')).toBe('Unknown bol "foo"');
  expect(ed().setCell(id('mukh'), 2, ' ')).toMatch(/one box/i);
});
it('does not change a default preset', () => {
  ed().open(PRESETS[0]);
  expect(ed().readOnly).toBe(true);
  ed().setText(PRESETS[0].sections[0].id, 'dha');
  ed().add('variation');
  ed().setTaal(TAALS.dadra);
  expect(ed().draft).toBe(PRESETS[0]);
  expect(ed().dirty).toBe(false);
});
it('adds and removes parts, and changes taal without losing bols', () => {
  ed().setText(id('mukh'), MUKH);
  ed().load(id('mukh'));
  const added = ed().add('palta');
  expect(ed().draft.sections.at(3)!.id).toBe(added);
  ed().remove(added!);
  expect(ed().draft.sections).toHaveLength(4);
  ed().setTaal(TAALS.jhaptal);
  expect(ed().draft.taalId).toBe('jhaptal');
  expect(text('mukh')).toBe(MUKH);
});
it('drafts the dohra from the mukh, including text not yet loaded', () => {
  ed().setText(id('mukh'), MUKH);
  expect(ed().draftDohra()).toBe(true);
  expect(text('dohra')).toMatch(/^\| \[dha dha\] \[ti te\]/);
});
it('saves typed text and the current playback settings', () => {
  usePlayer.getState().setComposition(ed().draft);
  usePlayer.getState().update({ bpm: 144, layMode: '2', avartansPerLay: 3 });
  ed().setText(id('mukh'), MUKH);
  expect(ed().save()).toBe(true);
  expect(ed().dirty).toBe(false);
  expect(useLibrary.getState().items).toEqual([ed().draft]);
  expect(ed().draft.defaults).toEqual({ bpm: 144, lay: '2', avartansPerLay: 3, lehraId: 'lehra-16' });
  expect(text('mukh')).toBe(MUKH);
});
it('does not save while a line has an error', () => {
  ed().setText(id('mukh'), 'foo');
  expect(ed().save()).toBe(false);
  expect(ed().dirty).toBe(true);
  expect(ed().errors[id('mukh')]).toHaveLength(1);
  expect(useLibrary.getState().items).toEqual([]);
});
it('renames the draft and its saved copy', () => {
  ed().save();
  ed().rename(' Better ');
  expect(ed().draft.name).toBe('Better');
  expect(useLibrary.getState().items[0].name).toBe('Better');
  expect(ed().dirty).toBe(false);
});

it('does not drop typed text when a box is updated', () => {
  ed().setText(id('mukh'), MUKH);
  ed().load(id('mukh'));
  ed().setText(id('mukh'), 'dha dhin');
  expect(ed().setCell(id('mukh'), 0, 'tin')).toMatch(/load the bols you typed/i);
  expect(ed().texts[id('mukh')]).toBe('dha dhin');
  expect(text('mukh')).toBe(MUKH);
});
it('warns before the page closes for as long as there are unsaved edits', () => {
  const leaving = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  expect(leaving()).toBe(false);
  ed().setText(id('mukh'), 'dha');
  expect(leaving()).toBe(true);
  ed().save();
  expect(leaving()).toBe(false);
});

describe('the same item in two tabs', () => {
  const otherTab = (name: string) => {
    const changed = { ...ed().draft, name };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([changed]));
    useLibrary.getState().reload();
  };
  beforeEach(() => { ed().save(); });
  it('takes over the newer version when nothing was edited here', () => {
    otherTab('Newer');
    expect(ed().draft.name).toBe('Newer');
    expect(ed().dirty).toBe(false);
  });
  it('does not overwrite the newer version without asking', () => {
    ed().setText(id('mukh'), MUKH);
    otherTab('Newer');
    expect(ed().save()).toBe(false);
    expect(ed().conflict).toBe(true);
    expect(useLibrary.getState().items[0].name).toBe('Newer');
    expect(ed().save('replace')).toBe(true);
    expect(useLibrary.getState().items.map((i) => i.name)).toEqual(['Mine']);
  });
  it('can keep both', () => {
    ed().setText(id('mukh'), MUKH);
    otherTab('Newer');
    ed().save();
    expect(ed().save('copy')).toBe(true);
    expect(useLibrary.getState().items.map((i) => i.name)).toEqual(['Newer', 'Mine copy']);
    expect(ed().draft.name).toBe('Mine copy');
  });
});
it('exports what is on screen, with the current settings', () => {
  usePlayer.getState().setComposition(ed().draft);
  usePlayer.getState().update({ bpm: 111 });
  ed().setText(id('mukh'), MUKH);
  expect(ed().snapshot()).toMatchObject({ defaults: { bpm: 111 }, sections: [{ notation: MUKH }, {}, {}, {}] });
  ed().setText(id('mukh'), 'foo');
  expect(ed().snapshot()).toBeNull();
  ed().open(PRESETS[0]);
  expect(ed().snapshot()).toBe(PRESETS[0]);
});
