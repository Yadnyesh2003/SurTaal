import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Transport, type Voice } from './transport';

let now = 0;
type Hit = { matra: number; when: number; cancelledAt?: number };

/** One event per whole matra. Records what would be heard. */
function beat() {
  const hits: Hit[] = [];
  const voice = {
    eventsBetween(from: number, to: number) {
      const out = [];
      for (let m = Math.ceil(from - 1e-9) + 0; m < to - 1e-9; m++)
        out.push({
          matra: m,
          fire(when: number) {
            const hit: Hit = { matra: m, when };
            hits.push(hit);
            return () => { hit.cancelledAt = now; };
          },
        });
      return out;
    },
    join: vi.fn(),
    silence: vi.fn(),
  } satisfies Voice;
  const heard = () => hits.filter((h) => h.cancelledAt === undefined || h.cancelledAt >= h.when);
  return { voice, heard };
}
const run = (t: Transport, seconds: number, each?: () => void) => {
  for (let i = 0; i < Math.round(seconds / 0.025); i++) {
    now += 0.025;
    each?.();
    t.tick();
  }
};
beforeEach(() => { now = 5; });

describe('Transport', () => {
  it('carries on from where it was paused, without losing or repeating a stroke', () => {
    const t = new Transport(() => now);
    const b = beat();
    t.addVoice('a', b.voice);
    t.setEnabled('a', true);
    t.start(97);
    run(t, 3.3);
    t.pause();
    const at = t.position()!;
    run(t, 10);
    expect(t.position()).toBe(at);
    expect(b.heard().at(-1)!.matra).toBeLessThanOrEqual(at);
    t.resume(120);
    const from = now + 0.05;
    run(t, 5);
    const heard = b.heard();
    expect(heard.map((h) => h.matra)).toEqual(heard.map((_, i) => i));
    heard.filter((h) => h.matra > at).forEach((h) => expect(h.when).toBeCloseTo(from + ((h.matra - at) * 60) / 120, 6));
    t.pause();
    t.stop();
    expect(t.position()).toBeNull();
  });

  it('sounds every matra once and on time', () => {
    const t = new Transport(() => now);
    const b = beat();
    t.addVoice('a', b.voice);
    t.setEnabled('a', true);
    t.start(97);
    run(t, 60);
    const heard = b.heard();
    expect(heard.map((h) => h.matra)).toEqual(heard.map((_, i) => i));
    expect(heard.length).toBeGreaterThan(95);
    heard.forEach((h) => expect(h.when).toBeCloseTo(5.05 + (h.matra * 60) / 97, 6));
  });

  it('never doubles or drops a stroke while the tempo is dragged', () => {
    const t = new Transport(() => now);
    const b = beat();
    t.addVoice('a', b.voice);
    t.setEnabled('a', true);
    t.start(80);
    let seed = 7;
    run(t, 40, () => {
      seed = (seed * 16807) % 2147483647;
      t.setBpm(20 + (seed % 281));
    });
    const heard = b.heard().filter((h) => h.when <= now);
    expect(heard.length).toBeGreaterThan(50);
    expect(heard.map((h) => h.matra)).toEqual(heard.map((_, i) => i));
    heard.slice(1).forEach((h, i) => expect(h.when).toBeGreaterThan(heard[i].when));
  });

  it('lets a voice join and leave in time', () => {
    const t = new Transport(() => now);
    const a = beat();
    const b = beat();
    t.addVoice('a', a.voice);
    t.addVoice('b', b.voice);
    t.setEnabled('a', true);
    t.start(60);
    run(t, 5.35);
    t.setEnabled('b', true);
    expect(b.voice.join).toHaveBeenCalledTimes(1);
    expect(b.voice.join.mock.calls[0][0]).toBeCloseTo(5.3, 1);
    run(t, 3);
    expect(b.heard()[0].matra).toBe(6);
    expect(b.heard()[0].when).toBeCloseTo(a.heard()[6].when, 9);
    const before = b.heard().filter((h) => h.when <= now).length;
    t.setEnabled('b', false);
    expect(b.voice.silence).toHaveBeenCalled();
    run(t, 3);
    expect(b.heard()).toHaveLength(before);
    expect(a.heard().length).toBeGreaterThan(10);
  });

  it('cancels what is pending when stopped', () => {
    const t = new Transport(() => now);
    const a = beat();
    t.addVoice('a', a.voice);
    t.setEnabled('a', true);
    expect(t.position()).toBeNull();
    t.start(300);
    run(t, 1);
    expect(t.position()).toBeCloseTo(4.75, 1);
    t.stop();
    expect(t.position()).toBeNull();
    expect(a.heard().every((h) => h.when <= now)).toBe(true);
    expect(a.voice.silence).toHaveBeenCalled();
    const count = a.heard().length;
    run(t, 1);
    expect(a.heard()).toHaveLength(count);
  });

  it('reschedules one voice on refresh without repeating', () => {
    const t = new Transport(() => now);
    const a = beat();
    t.addVoice('a', a.voice);
    t.setEnabled('a', true);
    t.start(240);
    run(t, 10, () => t.refresh('a'));
    const heard = a.heard().filter((h) => h.when <= now);
    expect(heard.map((h) => h.matra)).toEqual(heard.map((_, i) => i));
  });
});

it('skips what was missed during a freeze instead of sounding it all at once', () => {
  const t = new Transport(() => now);
  const a = beat();
  t.addVoice('a', a.voice);
  t.setEnabled('a', true);
  t.start(240);
  run(t, 1);
  now += 4.1;
  t.tick();
  run(t, 1);
  const times = a.heard().map((h) => h.when);
  expect(new Set(times).size).toBe(times.length);
  const afterFreeze = a.heard().filter((h) => h.when > 9);
  expect(afterFreeze[0].matra).toBe(21);
  expect(a.voice.join).toHaveBeenCalledTimes(1);
});
