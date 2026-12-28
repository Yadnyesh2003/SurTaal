import { expect, it } from 'vitest';
import { DEFAULT_BPM, TEMPOS, tempoAt } from './tempo';

it.each([
  [30, 'Vilambit'], [59, 'Vilambit'], [60, 'Madhya'], [159, 'Madhya'],
  [160, 'Drut'], [319, 'Drut'], [320, 'Ati drut'], [450, 'Ati drut'],
])('%i BPM is %s', (bpm, name) => expect(tempoAt(bpm).name).toBe(name));

it('starts each tempo inside its own range, with madhya as the default', () => {
  expect(TEMPOS.map((t) => t.start)).toEqual([45, 100, 200, 360]);
  for (const t of TEMPOS) expect(tempoAt(t.start)).toBe(t);
  expect(tempoAt(DEFAULT_BPM).name).toBe('Madhya');
});
