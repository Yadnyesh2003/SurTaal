/**
 * Prepares samples so that [start, end) can repeat without a click: the last
 * `fade` samples before `end` blend into those just before `start`.
 */
export function makeLoopable(data: Float32Array, start: number, end: number, fade: number): Float32Array {
  const out = data.slice();
  const [s, e, f] = [Math.round(start), Math.round(end), Math.round(fade)];
  for (let i = 0; i < f; i++) {
    const t = (i + 1) / f;
    out[e - f + i] = data[e - f + i] * (1 - t) + data[s - f + i] * t;
  }
  return out;
}
