import { HOLD, shorten } from './lehra';

/** `at` is in matras from the sam where recording begins. Slightly before it is negative. */
export type Press = { at: number; word: string };

/** Presses this early still count as the first beat. */
export const EARLY = 0.5;

/**
 * Snaps what was played to `parts` equal parts of a matra. Each note holds until
 * the next. The first always starts on sam, because nothing can be held before it.
 */
export function snap(presses: Press[], matras: number, parts: number): string[][] {
  const slots = Array<string>(matras * parts).fill(HOLD);
  let first = true;
  for (const { at, word } of presses) {
    if (at < -EARLY) continue;
    const slot = first ? 0 : Math.max(0, Math.round(at * parts));
    if (Math.round(at * parts) >= slots.length) continue; // belongs to the next sam
    slots[slot] = word; // the later of two presses counts
    first = false;
  }
  if (first) return [];
  return Array.from({ length: matras }, (_, m) => shorten(slots.slice(m * parts, (m + 1) * parts)));
}
