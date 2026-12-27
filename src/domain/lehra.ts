import { z } from 'zod';
import mapping from '../../assets/harmonium-v1/harmonium-mapping.json';
import { TAALS, type Taal, type TaalId } from './taals';

export type Lehra = { id: string; name: string; taalIds: TaalId[]; matras: number; draft: boolean; notation: string };
/** Times are in matras. Swara and octave are named as in harmonium-mapping.json. */
export type LehraNote = { start: number; duration: number; swara: string; octave: number };

const SWARAS: Record<string, string> = {
  S: 'Sa', r: 're', R: 'Re', g: 'ga', G: 'Ga', M: 'Ma', 'M#': "Ma'", P: 'Pa', d: 'dha', D: 'Dha', n: 'ni', N: 'Ni',
};
const MIDDLE_OCTAVE = 1;

export function parseLehra(notation: string): LehraNote[] {
  const notes: LehraNote[] = [];
  let matra = 0;
  for (const group of notation.replaceAll('|', ' ').match(/\[[^\]]*\]|\S+/g) ?? []) {
    const words = group.replace(/[[\]]/g, ' ').trim().split(/\s+/);
    words.forEach((word, i) => {
      const duration = 1 / words.length;
      if (word === '-') {
        const held = notes.at(-1);
        if (!held) throw new Error('A lehra cannot begin with a hold');
        held.duration += duration;
        return;
      }
      const m = /^([SrRgGMPdDnN]#?)(['.]?)$/.exec(word);
      const swara = m && SWARAS[m[1]];
      if (!swara) throw new Error(`Unknown note "${word}"`);
      const octave = MIDDLE_OCTAVE + (m[2] === "'" ? 1 : m[2] === '.' ? -1 : 0);
      notes.push({ start: matra + i * duration, duration, swara, octave });
    });
    matra++;
  }
  return notes;
}

const KEYS = new Map(Object.entries(mapping).map(([key, k]) => [`${k.swara} ${k.octave}`, Number(key.slice(1))]));

/** The recorded key for a swara, moved up by saOffset semitones from the mapping's Sa (C). */
export function harmoniumKey(swara: string, octave: number, saOffset: number): string {
  return `h${KEYS.get(`${swara} ${octave}`)! + saOffset}`;
}

export function lehrasFor(lehras: Lehra[], taal: Taal): Lehra[] {
  return lehras.filter((l) => (taal.id === 'custom' ? l.matras === taal.matras : l.taalIds.includes(taal.id)));
}

const lehraSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  taalIds: z.array(z.enum(Object.keys(TAALS) as [TaalId, ...TaalId[]])),
  matras: z.number().int().positive(),
  draft: z.boolean(),
  notation: z.string(),
});

/** Checks a lehra file. Throws with the reason when it cannot be used. */
export function readLehra(json: unknown): Lehra {
  const lehra = lehraSchema.parse(json);
  const length = parseLehra(lehra.notation).reduce((sum, n) => sum + n.duration, 0);
  if (Math.abs(length - lehra.matras) > 1e-6) throw new Error(`It has ${length} matras, needs ${lehra.matras}`);
  return lehra;
}
