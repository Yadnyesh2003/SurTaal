export type TaalId = 'teentaal' | 'tilwada' | 'ektaal' | 'chautaal' | 'jhaptal' | 'keherwa' | 'rupak' | 'dadra';
/** Sam, khali, or the number of a tali. */
export type Mark = 'X' | '0' | number;
export type Taal = { id: TaalId | 'custom'; name: string; matras: number; vibhags: number[]; marks: Mark[] };
export type Accent = 'sam' | 'taali' | 'khali' | 'normal';

const taal = (id: TaalId, name: string, vibhags: number[], marks: Mark[]): Taal => ({
  id, name, vibhags, marks, matras: vibhags.reduce((a, b) => a + b, 0),
});

export const TAALS: Record<TaalId, Taal> = {
  teentaal: taal('teentaal', 'Teentaal', [4, 4, 4, 4], ['X', 2, '0', 3]),
  tilwada: taal('tilwada', 'Tilwada', [4, 4, 4, 4], ['X', 2, '0', 3]),
  ektaal: taal('ektaal', 'Ektaal', [2, 2, 2, 2, 2, 2], ['X', '0', 2, '0', 3, 4]),
  chautaal: taal('chautaal', 'Chautaal', [2, 2, 2, 2, 2, 2], ['X', '0', 2, '0', 3, 4]),
  jhaptal: taal('jhaptal', 'Jhaptal', [2, 3, 2, 3], ['X', 2, '0', 3]),
  keherwa: taal('keherwa', 'Keherwa', [4, 4], ['X', '0']),
  rupak: taal('rupak', 'Rupak', [3, 2, 2], ['0', 1, 2]),
  dadra: taal('dadra', 'Dadra', [3, 3], ['X', '0']),
};

export const MIN_MATRAS = 3;
export const MAX_MATRAS = 32;

export function customTaal(requested: number): Taal {
  const wanted = Number.isFinite(requested) ? Math.round(requested) : 16;
  const matras = Math.min(MAX_MATRAS, Math.max(MIN_MATRAS, wanted));
  const vibhags: number[] = [];
  for (let left = matras; left > 0; left -= 4) vibhags.push(Math.min(4, left));
  return { id: 'custom', name: `Custom (${matras})`, matras, vibhags, marks: vibhags.map((_, i) => (i === 0 ? 'X' : i + 1)) };
}

export function accentAt(t: Taal, matraIndex: number): Accent {
  let start = 0;
  const m = matraIndex % t.matras;
  for (let v = 0; v < t.vibhags.length; v++) {
    if (m === start) return t.marks[v] === 'X' ? 'sam' : t.marks[v] === '0' ? 'khali' : 'taali';
    start += t.vibhags[v];
  }
  return 'normal';
}
