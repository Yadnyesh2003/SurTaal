import { COMPOUNDS } from './bols';

export type BolKey = {
  /** Laptop key, compared with KeyboardEvent.key in lower case. */
  key: string;
  insert: string;
  label: string;
  group: 'open' | 'finger' | 'symbol' | 'compound';
  /** What to sound. Absent for symbols. */
  bol?: string;
};

const bol = (key: string, name: string, label: string, group: 'open' | 'finger'): BolKey => ({ key, insert: name, label, group, bol: name });
const compound = (key: string, name: string, label: string): BolKey => ({
  key, insert: `[${COMPOUNDS[name].join(' ')}]`, label, group: 'compound', bol: name,
});

export const KEYMAP: BolKey[] = [
  bol('q', 'dha', 'Dha', 'open'),
  bol('w', 'dhin', 'Dhin', 'open'),
  bol('e', 'ge', 'Ge', 'open'),
  bol('r', 'ghe', 'Ghe', 'open'),
  bol('t', 'tu', 'Tu', 'open'),
  bol('y', 'tin', 'Tin', 'open'),
  bol('u', 'ta', 'Ta', 'open'),
  bol('i', 'na', 'Na', 'open'),
  bol('a', 'ti', 'Ti', 'finger'),
  bol('l', 'te', 'Te', 'finger'),
  bol('d', 're', 'Re', 'finger'),
  bol('f', 'ra', 'Ra', 'finger'),
  bol('g', 'ke', 'Ke', 'finger'),
  bol('h', 'fngke', 'FngKe', 'finger'),
  bol('j', 'de', 'De', 'finger'),
  bol('k', 'kre', 'Kre', 'finger'),
  { key: '[', insert: '[', label: '[ open beat', group: 'symbol' },
  { key: ']', insert: ']', label: '] close beat', group: 'symbol' },
  { key: '|', insert: '|', label: '| vibhag', group: 'symbol' },
  { key: 's', insert: 'S', label: 'S pause', group: 'symbol' },
  compound('1', 'tirakita', 'Tirakita'),
  compound('2', 'tira', 'Tira'),
  compound('3', 'kita', 'Kita'),
  compound('4', 'dhati', 'Dhati'),
  compound('5', 'kitetaka', 'KiTeTaKa'),
  compound('6', 'dhumakit', 'Dhumakit'),
];

const BY_KEY = new Map(KEYMAP.map((k) => [k.key, k]));
/** The backslash key also gives a bar, so Shift is not needed. */
export const findKey = (key: string): BolKey | undefined => BY_KEY.get(key === '\\' ? '|' : key.toLowerCase());

type Edit = { text: string; caret: number };

/** Adds a token at the caret with the spaces it needs. */
export function insertToken(text: string, caret: number, token: string): Edit {
  let before = text.slice(0, caret);
  let after = text.slice(caret);
  const inBracket = before.lastIndexOf('[') > before.lastIndexOf(']');
  if (inBracket && token.length > 1) token = token.replace(/[[\]]/g, '');
  if (token === ']') before = before.replace(/ +$/, '');
  else if (before && !/[\s[]$/.test(before)) before += ' ';
  const added = token === '[' ? '[' : `${token} `;
  if (added.endsWith(' ')) after = after.replace(/^ /, '');
  return { text: before + added + after, caret: before.length + added.length };
}

/** Removes the whole bol or symbol before the caret. */
export function deleteToken(text: string, caret: number): Edit {
  let before = text.slice(0, caret).replace(/([[\]|]|[^\s[\]|]+)?\s*$/, '');
  if (text.slice(0, caret).trimEnd().endsWith(']')) before += ' ';
  return { text: before + text.slice(caret), caret: before.length };
}
