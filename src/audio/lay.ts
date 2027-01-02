import type { LayMode } from '../domain/composition';

/** From startMatra on, the tabla plays `lay` boxes per matra, beginning at startCell. */
export type LaySegment = { startMatra: number; startCell: number; lay: number };
/** One round through the chosen lays, with its length in matras and in boxes. */
export type LayPlan = { segments: LaySegment[]; matras: number; cells: number };

/**
 * `passes` is how often the piece is played in each lay. It is raised where
 * needed so that every lay lasts whole avartans and the next begins on sam.
 * When starting in the middle of the piece, the first pass is only the rest
 * of it, if that also comes out on sam.
 */
export function planLay(
  mode: LayMode, passes: number, cells: number, matras: number, startMatra: number, startCell: number,
): LayPlan {
  const lays = mode === 'auto-1-2' ? [1, 2] : mode === 'auto-1-2-4' ? [1, 2, 4] : [Number(mode)];
  const segments: LaySegment[] = [];
  let [matra, cell] = [startMatra, startCell];
  for (const lay of lays) {
    segments.push({ startMatra: matra, startCell: cell, lay });
    const played = cells ? cell % cells : 0;
    const tries = Array.from({ length: lay }, (_, i) => passes + i);
    const onSam = (count: number) => count % (lay * matras) === 0;
    const count = [...tries.map((n) => n * cells - played), ...tries.map((n) => n * cells)].find((n) => n > 0 && onSam(n)) ?? passes * cells;
    matra += count / lay;
    cell += count;
  }
  return { segments, matras: matra - startMatra, cells: cell - startCell };
}

export function segmentAt(segments: LaySegment[], matra: number): LaySegment {
  return segments.findLast((s) => s.startMatra <= matra) ?? segments[0];
}
