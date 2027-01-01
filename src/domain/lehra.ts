import { z } from 'zod';
import mapping from '../../assets/harmonium-v1/harmonium-mapping.json';
import { customTaal, MAX_MATRAS, MIN_MATRAS, TAALS, type Taal, type TaalId } from './taals';

export type Lehra = { id: string; name: string; taalIds: TaalId[]; matras: number; draft: boolean; notation: string };
/** Times are in matras. Swara and octave are named as in harmonium-mapping.json. */
export type LehraNote = { start: number; duration: number; swara: string; octave: number };

export const HOLD = '-';
/** From Sa upward, a semitone apart. M' is tivra, as Ma' is in the mapping. */
export const LETTERS = ['S', 'r', 'R', 'g', 'G', 'M', "M'", 'P', 'd', 'D', 'n', 'N'];
const SWARAS = ['Sa', 're', 'Re', 'ga', 'Ga', 'Ma', "Ma'", 'Pa', 'dha', 'Dha', 'ni', 'Ni'];
const MIDDLE_OCTAVE = 1;
/** Semitones above the lowest Sa. Up to the upper komal ga, every note has a recording in every Sa. */
export const HIGHEST = 27;

/** Writes the note that many semitones above the lowest Sa: ,N is the lower octave and S' the upper. */
export function noteWord(semitone: number): string {
  const letter = LETTERS[semitone % 12];
  return semitone < 12 ? `,${letter}` : semitone < 24 ? letter : `${letter}'`;
}
export const swaraAt = (semitone: number) => ({ swara: SWARAS[semitone % 12], octave: Math.floor(semitone / 12) });

/** Also reads the earlier spelling, M# for tivra and N. for the lower octave. */
function semitoneOf(word: string): number {
  const m = /^(,?)(M#|[SrRgGMPdDnN])(['.]?)$/.exec(word);
  if (!m || (m[1] && m[3] && word !== ",M'")) throw new Error(`Unknown note "${word}"`);
  const tivra = m[2] === 'M#' || (m[2] === 'M' && m[3] === "'");
  const lower = m[1] === ',' || m[3] === '.';
  const upper = m[3] === "'" && m[2] !== 'M';
  const semitone = LETTERS.indexOf(tivra ? "M'" : m[2]) + 12 * (MIDDLE_OCTAVE + (upper ? 1 : lower ? -1 : 0));
  if (semitone > HIGHEST) throw new Error(`"${word}" is too high. The highest note is g'`);
  return semitone;
}

/** The notes and holds in each matra. Throws with the reason when the text cannot be read. */
export function lehraCells(notation: string): string[][] {
  const cells: string[][] = [];
  let open: string[] | null = null;
  for (const token of notation.match(/[[\]|]|[^\s[\]|]+/g) ?? []) {
    if (token === '[') {
      if (open) throw new Error('Brackets cannot be nested');
      open = [];
    } else if (token === ']') {
      if (!open) throw new Error('Bracket was not opened');
      if (open.length === 0) throw new Error('Bracket is empty');
      cells.push(open);
      open = null;
    } else if (token === '|') {
      if (open) throw new Error('A bar cannot be inside a bracket');
    } else {
      const word = token === HOLD ? HOLD : noteWord(semitoneOf(token));
      if (word === HOLD && cells.length === 0 && !open?.length) throw new Error('A lehra cannot begin with a hold');
      if (open) open.push(word);
      else cells.push([word]);
    }
  }
  if (open) throw new Error('Bracket is not closed');
  return cells;
}

export function parseLehra(notation: string): LehraNote[] {
  const notes: LehraNote[] = [];
  lehraCells(notation).forEach((words, matra) => {
    const duration = 1 / words.length;
    words.forEach((word, i) => {
      if (word === HOLD) notes.at(-1)!.duration += duration;
      else notes.push({ start: matra + i * duration, duration, ...swaraAt(semitoneOf(word)) });
    });
  });
  return notes;
}

/** Writes matras as text, with a bar between vibhags. */
export function formatLehra(cells: string[][], taal: Taal): string {
  const groups: string[] = [];
  let from = 0;
  for (let v = 0; from < cells.length; v++) {
    const size = taal.vibhags[v % taal.vibhags.length];
    groups.push(cells.slice(from, from + size).map((c) => (c.length === 1 ? c[0] : `[${c.join(' ')}]`)).join(' '));
    from += size;
  }
  return groups.join(' | ');
}

/** Fills the matras that are still empty with holds. Nothing can be held before the first note. */
export const fillCycle = (cells: string[][], matras: number): string[][] =>
  cells.length === 0 ? [] : [...cells, ...Array.from({ length: Math.max(0, matras - cells.length) }, () => [HOLD])];

/** The shortest way to write equal parts of a matra, so [S - R -] becomes [S R]. */
export function shorten(slots: string[]): string[] {
  let out = slots;
  while (out.length % 2 === 0 && out.every((w, i) => i % 2 === 0 || w === HOLD)) out = out.filter((_, i) => i % 2 === 0);
  return out.every((w) => w === HOLD) ? [HOLD] : out;
}

/** The same matra in `parts` equal parts, or null when it does not divide that way. */
export const spread = (cell: string[], parts: number): string[] | null =>
  parts % cell.length ? null : cell.flatMap((w) => [w, ...Array<string>(parts / cell.length - 1).fill(HOLD)]);

const KEYS = new Map(Object.entries(mapping).map(([key, k]) => [`${k.swara} ${k.octave}`, Number(key.slice(1))]));

/** The recorded key for a swara, moved up by saOffset semitones from the mapping's Sa (C). */
export function harmoniumKey(swara: string, octave: number, saOffset: number): string {
  return `h${KEYS.get(`${swara} ${octave}`)! + saOffset}`;
}

export function lehrasFor(lehras: Lehra[], taal: Taal): Lehra[] {
  return lehras.filter((l) => (taal.id === 'custom' ? l.matras === taal.matras : l.taalIds.includes(taal.id)));
}

/** Every taal a lehra written for this one also fits. None for a custom taal, which is matched by length. */
export const taalsLike = (taal: Taal): TaalId[] =>
  taal.id === 'custom' ? [] : (Object.keys(TAALS) as TaalId[]).filter((id) => TAALS[id].matras === taal.matras);

export const taalOfLehra = (l: Lehra): Taal => (l.taalIds.length ? TAALS[l.taalIds[0]] : customTaal(l.matras));

const lehraSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().max(200).refine((n) => n.trim() !== '', 'name cannot be empty'),
    taalIds: z.array(z.enum(Object.keys(TAALS) as [TaalId, ...TaalId[]])),
    matras: z.number().int().min(MIN_MATRAS).max(MAX_MATRAS),
    draft: z.boolean(),
    notation: z.string().max(5000),
  })
  .superRefine((l, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    for (const id of l.taalIds) if (TAALS[id].matras !== l.matras) fail('taalIds', `${TAALS[id].name} has ${TAALS[id].matras} matras, not ${l.matras}`);
    try {
      const { length } = lehraCells(l.notation);
      if (length !== l.matras) fail('notation', `it has ${length} matras, needs ${l.matras}`);
    } catch (cause) {
      fail('notation', (cause as Error).message);
    }
  });

export function readLehra(json: unknown): { ok: true; value: Lehra } | { ok: false; errors: string[] } {
  const result = lehraSchema.safeParse(json);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, errors: result.error.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message)) };
}
