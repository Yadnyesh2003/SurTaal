import { beforeEach, expect, it } from 'vitest';
import { LEHRAS } from '../store/lehras';
import { LehraVoice } from './lehraVoice';
import { makeLoopable } from './loopBuffer';
import { Transport } from './transport';

type Note = { swara: string; on: number; off: number | null };
let now = 0;
let notes: Note[] = [];
let voice: LehraVoice;
let transport: Transport;
const lehra = { ...LEHRAS[0], matras: 8, notation: "S' - N d | P [M P] d N" };
const run = (seconds: number, each?: () => void) => {
  for (let i = 0; i < Math.round(seconds / 0.025); i++) { now += 0.025; each?.(); transport.tick(); }
};
const heard = () => notes.filter((n) => n.off === null || n.off > n.on);
const seconds = (n: Note) => +(n.on - 0.05).toFixed(6);

beforeEach(() => {
  now = 0;
  notes = [];
  voice = new LehraVoice((note, when) => {
    const entry: Note = { swara: note.swara, on: when, off: null };
    notes.push(entry);
    return {
      release: (at) => { entry.off = at; },
      hold: () => { entry.off = null; },
      cancel: () => { notes.splice(notes.indexOf(entry), 1); },
    };
  });
  voice.setLehra(lehra);
  transport = new Transport(() => now);
  transport.addVoice('lehra', voice);
});

it('plays the cycle again and again', () => {
  transport.setEnabled('lehra', true);
  transport.start(60);
  run(17);
  expect(heard().map(seconds).slice(0, 10)).toEqual([0, 2, 3, 4, 5, 5.5, 6, 7, 8, 10]);
  expect(heard()[8].swara).toBe('Sa');
});
it('joins with the note that is due', () => {
  transport.start(60);
  run(5.35);
  transport.setEnabled('lehra', true);
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatchObject({ swara: 'Ma', on: now });
  run(1);
  expect(heard().map((n) => n.swara)).toEqual(['Ma', 'Pa', 'dha']);
  expect(seconds(heard()[1])).toBe(5.5);
  expect(heard()[0].off).toBeCloseTo(heard()[1].on);
});
it('ends each note when the next begins, whatever the tempo does', () => {
  transport.setEnabled('lehra', true);
  transport.start(60);
  let i = 0;
  run(20, () => { if (i++ % 7 === 0) transport.setBpm(40 + ((i * 37) % 200)); });
  const past = heard().filter((n) => n.on <= now);
  expect(past.length).toBeGreaterThan(20);
  past.slice(1).forEach((n, k) => expect(past[k].off).toBeCloseTo(n.on, 6));
});
it('goes quiet when switched off or stopped', () => {
  transport.setEnabled('lehra', true);
  transport.start(60);
  run(1);
  transport.setEnabled('lehra', false);
  expect(notes.every((n) => n.off !== null && n.off <= now)).toBe(true);
  transport.setEnabled('lehra', true);
  run(0.5);
  transport.stop();
  expect(notes.every((n) => n.off !== null && n.off <= now)).toBe(true);
});
it('loops a held sample without a click', () => {
  const rate = 1000;
  const wave = Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i * 0.0717));
  const looped = makeLoopable(wave, 1 * rate, 3.7 * rate, 0.25 * rate);
  const steps = (from: number, to: number) => Math.max(...Array.from({ length: to - from }, (_, i) => Math.abs(looped[from + i + 1] - looped[from + i])));
  expect(Math.abs(looped[1000] - looped[3699])).toBeLessThanOrEqual(steps(1000, 3698) * 1.01);
  expect(looped.slice(0, 3400)).toEqual(wave.slice(0, 3400));
});
it('keeps an even level where a held sample repeats', () => {
  let seed = 1;
  const noise = Float32Array.from({ length: 40_000 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1);
  const looped = makeLoopable(noise, 10_000, 37_000, 2500);
  const rms = (from: number, to: number) => Math.sqrt(looped.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from));
  expect(20 * Math.log10(rms(35_250, 36_250) / rms(12_000, 30_000))).toBeGreaterThan(-1);
});
