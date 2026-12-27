type Layer = { key: string; gain: number; detune?: number };

/** Which tabla samples sound together for each bol. */
export const BOL_RECIPES: Record<string, Layer[]> = {
  dha: [{ key: 'na', gain: 0.9 }, { key: 'opnge', gain: 0.95 }],
  dhin: [{ key: 'din', gain: 0.95 }, { key: 'opnge', gain: 0.9 }],
  ge: [{ key: 'opnge', gain: 1 }],
  ghe: [{ key: 'opnge', gain: 1.05, detune: -40 }],
  tu: [{ key: 'tu', gain: 1 }],
  tin: [{ key: 'tin', gain: 1 }],
  din: [{ key: 'din', gain: 0.95 }],
  ta: [{ key: 'na', gain: 1 }],
  na: [{ key: 'na', gain: 1 }],
  ti: [{ key: 'ti', gain: 0.95 }],
  te: [{ key: 'te', gain: 0.95 }],
  re: [{ key: 're', gain: 0.95 }],
  ra: [{ key: 'ra', gain: 0.95 }],
  ke: [{ key: 'ke', gain: 0.95 }],
  fngke: [{ key: 'fngke', gain: 0.95 }],
  de: [{ key: 'de', gain: 0.95 }],
  kre: [{ key: 'kre', gain: 1 }],
};

export const COMPOUNDS: Record<string, string[]> = {
  tirakita: ['ti', 'ra', 'ke', 'te'],
  tira: ['ti', 'ra'],
  kita: ['ke', 'te'],
  dhati: ['dha', 'ti'],
  kitatake: ['ke', 'te', 'ti', 'ke'],
  kitetaka: ['ke', 'te', 'ti', 'ke'],
  dhumakit: ['dhin', 'ke', 'te'],
  dhage: ['dha', 'ge'],
};

const ALIASES: Record<string, string> = { ka: 'ke', kat: 'ke', ki: 'ke', ga: 'ge', tun: 'tu' };

export function resolveBol(word: string): string[] | null {
  const w = word.toLowerCase();
  if (Object.hasOwn(COMPOUNDS, w)) return [...COMPOUNDS[w]];
  const bol = Object.hasOwn(ALIASES, w) ? ALIASES[w] : w;
  return Object.hasOwn(BOL_RECIPES, bol) ? [bol] : null;
}
