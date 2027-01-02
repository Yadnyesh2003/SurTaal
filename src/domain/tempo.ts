export const MIN_BPM = 30;
export const MAX_BPM = 450;

/** Each tempo runs from `from` up to the next one. `start` is the BPM its button sets. */
export const TEMPOS = [
  { name: 'Vilambit', from: MIN_BPM, start: 45 },
  { name: 'Madhya', from: 60, start: 100 },
  { name: 'Drut', from: 160, start: 200 },
  { name: 'Ati drut', from: 320, start: 360 },
] as const;

/** Madhya. */
export const DEFAULT_BPM = TEMPOS[1].start;

export const tempoAt = (bpm: number) => TEMPOS.findLast((t) => bpm >= t.from) ?? TEMPOS[0];
