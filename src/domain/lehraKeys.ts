import { HIGHEST, LETTERS, noteWord, swaraAt } from './lehra';

export type LehraKey = {
  semitone: number;
  word: string;
  /** What a screen reader says, for example "Lower komal re". */
  name: string;
  /** Laptop key. Those of the lower octave are pressed with Shift. */
  key: string;
  shift: boolean;
  black: boolean;
};

const MIDDLE = 'awsedftgyhuj'; // laid out like the keys of a piano
const UPPER = 'kolp';
const BLACK = [1, 3, 6, 8, 10];
const KIND: Record<string, string> = { r: 'komal ', g: 'komal ', d: 'komal ', n: 'komal ', "M'": 'tivra ' };

export const LEHRA_KEYS: LehraKey[] = Array.from({ length: HIGHEST + 1 }, (_, semitone) => {
  const degree = semitone % 12;
  const octave = Math.floor(semitone / 12);
  const swara = swaraAt(semitone).swara.replace("'", '');
  const name = `${['lower ', '', 'upper '][octave]}${KIND[LETTERS[degree]] ?? ''}${swara.toLowerCase()}`;
  return {
    semitone, word: noteWord(semitone), name: name[0].toUpperCase() + name.slice(1),
    key: octave === 2 ? UPPER[degree] : MIDDLE[degree], shift: octave === 0, black: BLACK.includes(degree),
  };
});

/** `key` is KeyboardEvent.key. Shift has no meaning for the upper octave, which has keys of its own. */
export const findLehraKey = (key: string, shift: boolean): LehraKey | undefined =>
  LEHRA_KEYS.find((k) => k.key === key.toLowerCase() && k.shift === shift);
