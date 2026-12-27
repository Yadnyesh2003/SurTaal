import { beforeEach, expect, it, vi } from 'vitest';
import { createComposition } from '../domain/structure';
import { TAALS } from '../domain/taals';
import { exportFile, STORAGE_KEY, useLibrary } from './library';
import { PRESETS } from './presets';

const lib = () => useLibrary.getState();
const make = (name = 'My kayda') => createComposition('kayda', TAALS.teentaal, name);
beforeEach(() => lib().reload());

it('keeps saved items after a reload', () => {
  const c = make();
  expect(lib().save(c)).toBe(true);
  lib().reload();
  expect(lib().items).toEqual([c]);
  expect(lib().save({ ...c, name: 'Changed' })).toBe(true);
  expect(lib().items.map((i) => i.name)).toEqual(['Changed']);
});
it('renames and removes own items', () => {
  const c = make();
  lib().save(c);
  expect(lib().rename(c.id, '  New name ')).toBe(true);
  expect(lib().items[0].name).toBe('New name');
  expect(lib().rename(c.id, ' ')).toBe(false);
  expect(lib().remove(c.id)).toBe(true);
  lib().reload();
  expect(lib().items).toEqual([]);
});
it('never changes a default preset', () => {
  const p = PRESETS[0];
  expect(lib().save({ ...p, name: 'Hacked' })).toBe(false);
  expect(lib().rename(p.id, 'Hacked')).toBe(false);
  expect(lib().remove(p.id)).toBe(false);
  expect(lib().items).toEqual([]);
});
it('duplicates with a new id', () => {
  const copy = lib().duplicate(PRESETS[0]);
  expect(copy.id).not.toBe(PRESETS[0].id);
  expect(copy.name).toBe(`${PRESETS[0].name} copy`);
  expect(copy.sections).toEqual(PRESETS[0].sections);
});

it('imports what it exported', () => {
  const c = make();
  const { json } = exportFile(c);
  expect(lib().importJson(json)).toEqual({ ok: true, item: c });
  const again = lib().importJson(json);
  expect(again.ok && again.item.id).not.toBe(c.id);
  expect(lib().items).toHaveLength(2);
  const preset = lib().importJson(exportFile(PRESETS[0]).json);
  expect(preset.ok && preset.item.id).not.toBe(PRESETS[0].id);
});
it('refuses a bad import and keeps the library', () => {
  lib().save(make());
  for (const text of ['{', '{"name":"x"}', 'null']) {
    const r = lib().importJson(text);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.length).toBeGreaterThan(0);
  }
  expect(lib().items).toHaveLength(1);
});
it('names export files after the item', () => {
  expect(exportFile(make('Teentaal Tirakita Kayda')).filename).toBe('teentaal_tirakita_kayda.json');
  expect(exportFile(make('कायदा')).filename).toBe('composition.json');
});

it('reports a failed write and keeps the old list', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
  expect(lib().save(make())).toBe(false);
  expect(lib().error).toMatch(/could not save/i);
  expect(lib().items).toEqual([]);
});
it('backs up unreadable storage', () => {
  localStorage.setItem(STORAGE_KEY, '{oops');
  lib().reload();
  expect(lib().items).toEqual([]);
  expect(lib().error).toMatch(/could not be read/i);
  expect(localStorage.getItem(`${STORAGE_KEY}.backup`)).toBe('{oops');
});
it('keeps the good items when one is damaged', () => {
  const c = make();
  const raw = JSON.stringify([c, { id: 'broken' }]);
  localStorage.setItem(STORAGE_KEY, raw);
  lib().reload();
  expect(lib().items).toEqual([c]);
  expect(localStorage.getItem(`${STORAGE_KEY}.backup`)).toBe(raw);
});
