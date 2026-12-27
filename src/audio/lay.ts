import type { LayMode } from '../domain/composition';

/** From startMatra on, the tabla plays `lay` boxes per matra, beginning at startCell. */
export type LaySegment = { startMatra: number; startCell: number; lay: number };

/**
 * `passes` is how often the piece is played in each lay. It is raised where
 * needed so that every lay lasts whole avartans and the next begins on sam.
 */
export function planLay(
  mode: LayMode, passes: number, cells: number, matras: number, startMatra: number, startCell: number,
): LaySegment[] {
  const lays = mode === 'auto-1-2' ? [1, 2] : mode === 'auto-1-2-4' ? [1, 2, 4] : [Number(mode)];
  const plan: LaySegment[] = [];
  for (const lay of lays) {
    plan.push({ startMatra, startCell, lay });
    let n = passes;
    while ((n * cells) % (lay * matras) !== 0) n++;
    startMatra += (n * cells) / lay;
    startCell += n * cells;
  }
  return plan;
}

export function segmentAt(plan: LaySegment[], matra: number): LaySegment {
  return plan.findLast((s) => s.startMatra <= matra) ?? plan[0];
}
