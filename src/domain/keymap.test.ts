import { expect, it } from 'vitest';
import { deleteToken, insertToken, KEYMAP } from './keymap';
import { parseNotation } from './notation';
import { TAALS } from './taals';

const at = (marked: string) => ({ text: marked.replace('‸', ''), caret: marked.indexOf('‸') });
const show = ({ text, caret }: { text: string; caret: number }) => `${text.slice(0, caret)}‸${text.slice(caret)}`;
const insert = (marked: string, token: string) => show(insertToken(at(marked).text, at(marked).caret, token));
const del = (marked: string) => show(deleteToken(at(marked).text, at(marked).caret));

it.each([
  ['‸', 'dha', 'dha ‸'],
  ['ti‸', 'dha', 'ti dha ‸'],
  ['[‸', 'dha', '[dha ‸'],
  ['[dha ti ‸', ']', '[dha ti] ‸'],
  ['dha ‸', '|', 'dha | ‸'],
  ['dha ‸', '[', 'dha [‸'],
  ['dha‸ ti', 'te', 'dha te ‸ti'],
  ['dha\n‸', 'ti', 'dha\nti ‸'],
])('inserts into %s the token %s', (from, token, to) => expect(insert(from, token)).toBe(to));

it.each([
  ['dha dhin ‸', 'dha ‸'],
  ['[ti te] ‸', '[ti te ‸'],
  ['dha | ‸', 'dha ‸'],
  ['dha [‸', 'dha ‸'],
  ['‸dha', '‸dha'],
])('deletes the last token of %s', (from, to) => expect(del(from)).toBe(to));

it('maps every documented key once', () => {
  const keys = Object.fromEntries(KEYMAP.map((k) => [k.key, k.insert]));
  expect(Object.keys(keys)).toHaveLength(KEYMAP.length);
  expect(keys).toEqual({
    q: 'dha', w: 'dhin', e: 'ge', r: 'ghe', t: 'tu', y: 'tin', u: 'ta', i: 'na',
    a: 'ti', l: 'te', d: 're', f: 'ra', g: 'ke', h: 'fngke', j: 'de', k: 'kre',
    s: 'S', '[': '[', ']': ']', '|': '|',
    1: '[ti ra ke te]', 2: '[ti ra]', 3: '[ke te]', 4: '[dha ti]', 5: '[ke te ti ke]', 6: '[dhin ke te]',
  });
  for (const k of KEYMAP.filter((x) => x.group !== 'symbol'))
    expect(parseNotation(k.insert, TAALS.teentaal, { checkVibhags: false }).issues).toEqual([]);
});
it('adds the bols of a suggestion to a bracket that is already open', () => {
  expect(insert('[dha ‸', '[ti ra ke te]')).toBe('[dha ti ra ke te ‸');
  expect(insert('[dha] ‸', '[ti ra]')).toBe('[dha] [ti ra] ‸');
});
