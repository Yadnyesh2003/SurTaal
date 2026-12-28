import { describe, expect, it } from 'vitest';
import { DOHRA, MUKH, PALTA } from './fixtures';
import { parseComposition, taalOf, type Composition } from './composition';
import { formatCell, parseNotation } from './notation';
import { addSection, canAdd, canDelete, createComposition, deleteSection, draftDohra, landingLabel } from './structure';
import { customTaal, TAALS } from './taals';

const titles = (c: Composition) => c.sections.map((s) => s.title);
const id = (c: Composition, title: string) => c.sections.find((s) => s.title === title)!.id;

describe('kayda structure', () => {
  const kayda = createComposition('kayda', TAALS.teentaal, 'Test');
  it('starts with one of each part', () => expect(titles(kayda)).toEqual(['Mukh', 'Dohra', 'Palta 1', 'Tihai 1']));
  it('protects the required parts', () => {
    for (const s of kayda.sections) expect(canDelete(kayda, s.id)).toBe(false);
    expect(deleteSection(kayda, kayda.sections[0].id)).toEqual(kayda);
    expect(canAdd(kayda, 'mukh')).toBe(false);
    expect(canAdd(kayda, 'dohra')).toBe(false);
  });
  it('adds after the last palta and renumbers on delete', () => {
    const two = addSection(kayda, 'palta');
    expect(titles(two)).toEqual(['Mukh', 'Dohra', 'Palta 1', 'Palta 2', 'Tihai 1']);
    expect(canDelete(two, id(two, 'Palta 1'))).toBe(true);
    const kept = id(two, 'Palta 2');
    const one = deleteSection(two, id(two, 'Palta 1'));
    expect(titles(one)).toEqual(['Mukh', 'Dohra', 'Palta 1', 'Tihai 1']);
    expect(id(one, 'Palta 1')).toBe(kept);
  });
});

it('keeps the only theka but lets variations go', () => {
  const c = addSection(createComposition('theka', TAALS.dadra, 'T'), 'variation');
  expect(canDelete(c, id(c, 'Theka'))).toBe(false);
  expect(canDelete(c, id(c, 'Variation 1'))).toBe(true);
});

it('adds an optional part in its proper place', () => {
  const c = createComposition('chakradhar', TAALS.teentaal, 'C');
  expect(c.sections).toEqual([expect.objectContaining({ kind: 'chakradhar', repeat: 3 })]);
  expect(titles(addSection(c, 'leadIn'))).toEqual(['Lead-in', 'Chakradhar 1']);
  const r = createComposition('rela', TAALS.teentaal, 'R');
  expect(titles(r)).toEqual(['Mukh', 'Palta 1', 'Tihai 1']);
  expect(titles(addSection(r, 'dohra'))).toEqual(['Mukh', 'Dohra', 'Palta 1', 'Tihai 1']);
});

it('drafts a dohra by pairing the mukh', () => {
  const draft = draftDohra(parseNotation(MUKH, TAALS.teentaal).cells).map(formatCell);
  expect(draft).toHaveLength(16);
  expect(draft.slice(0, 4)).toEqual(['[dha dha]', '[ti te]', '[dha dha]', '[tin na]']);
  expect(draft.slice(8)).toEqual(draft.slice(0, 8));
  expect(draftDohra(parseNotation('tin tin na dhin na dhin na', TAALS.rupak).cells)).toHaveLength(7);
});

it.each([[17, 'Lands on sam'], [33, 'Lands on sam'], [14, 'Ends on matra 14'], [16, 'Ends on matra 16'], [1, 'Ends on matra 1']])(
  'labels %i beats', (n, label) => expect(landingLabel(n, 16)).toBe(label));

describe('parseComposition', () => {
  const good = {
    schemaVersion: 1, id: 'x', name: 'Tite', type: 'kayda', taalId: 'teentaal',
    defaults: { bpm: 100, lay: '1', avartansPerLay: 2 },
    sections: [
      { id: 'm', kind: 'mukh', title: 'Mukh', notation: MUKH },
      { id: 'd', kind: 'dohra', title: 'Dohra', notation: DOHRA },
      { id: 'p', kind: 'palta', title: 'Palta 1', notation: PALTA },
      { id: 't', kind: 'tihai', title: 'Tihai 1', notation: '' },
    ],
  };
  const errors = (json: unknown) => {
    const r = parseComposition(json);
    return r.ok ? [] : r.errors.join('; ');
  };
  it('accepts the documented example', () => expect(parseComposition(good)).toEqual({ ok: true, value: good }));
  it('accepts every newly created type', () => {
    for (const t of ['theka', 'kayda', 'rela', 'chakradhar', 'custom'] as const)
      expect(parseComposition(createComposition(t, customTaal(11), 'N')).ok).toBe(true);
  });
  it('explains what is wrong', () => {
    expect(errors({ ...good, sections: undefined })).toMatch(/sections/);
    expect(errors({ ...good, sections: [good.sections[0], ...good.sections] })).toMatch(/Mukh: at most 1/);
    expect(errors({ ...good, sections: good.sections.slice(0, 3) })).toMatch(/Tihai: at least 1/);
    expect(errors({ ...good, sections: good.sections.map((s) => ({ ...s, id: 'same' })) })).toMatch(/same id/);
    expect(errors({ ...good, sections: [...good.sections, { ...good.sections[0], id: 'v', kind: 'variation' }] })).toMatch(/variation/);
    expect(errors({ ...good, defaults: { ...good.defaults, bpm: 900 } })).toMatch(/bpm/);
    expect(errors({ ...good, name: '  ' })).toMatch(/name/);
    expect(errors({ ...good, taalId: 'custom' })).toMatch(/customTaal/);
    expect(errors({ ...good, taalId: 'custom', customTaal: { matras: 9, vibhags: [4, 4], marks: ['X', 2] } })).toMatch(/add up/);
    expect(errors('nope')).not.toEqual([]);
  });
  it('gives the taal', () => {
    expect(taalOf(createComposition('theka', customTaal(11), 'N')).vibhags).toEqual([4, 4, 3]);
    expect(taalOf(createComposition('theka', TAALS.rupak, 'N'))).toBe(TAALS.rupak);
  });
});

it('still opens items saved at 20 BPM, the earlier minimum', () => {
  const c = createComposition('kayda', TAALS.teentaal, 'Slow');
  expect(parseComposition({ ...c, defaults: { ...c.defaults, bpm: 20 } }).ok).toBe(true);
});
