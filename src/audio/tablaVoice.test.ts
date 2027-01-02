import { beforeEach, expect, it } from 'vitest';
import { createComposition } from '../domain/structure';
import type { Composition, Section } from '../domain/composition';
import { customTaal, TAALS } from '../domain/taals';
import { buildTimeline } from '../domain/timeline';
import { TablaVoice } from './tablaVoice';
import { Transport } from './transport';

type Hit = { key: string; when: number; gain: number; detune: number };
let now = 0;
let hits: Hit[] = [];
let voice: TablaVoice;
let transport: Transport;

const comp = (taal = TAALS.teentaal, ...parts: [Section['kind'], string][]): Composition => ({
  ...createComposition('custom', taal, 'T'),
  sections: parts.map(([kind, notation], i) => ({ id: `s${i}`, kind, title: kind, notation })),
});
const beats = (n: number, w = 'ti') => Array(n).fill(w).join(' ');
const run = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds / 0.025); i++) { now += 0.025; transport.tick(); }
};
const begin = (c: Composition, taal = TAALS.teentaal, bpm = 60) => {
  voice.setAccents(taal);
  voice.setTimeline(buildTimeline(c), true);
  transport.start(bpm);
};
/** Seconds after matra 0 */
const times = (key?: string) => hits.filter((h) => !key || h.key === key).map((h) => +(h.when - 0.05).toFixed(6));

beforeEach(() => {
  now = 0;
  hits = [];
  voice = new TablaVoice((key, when, gain, detune) => {
    const hit = { key, when, gain, detune };
    hits.push(hit);
    return () => { hits.splice(hits.indexOf(hit), 1); };
  }, () => transport.position());
  transport = new Transport(() => now, () => (transport.isEnabled('tabla') ? voice.end() : null));
  transport.addVoice('tabla', voice);
  transport.setEnabled('tabla', true);
});

it('spreads the strokes of a box over the beat', () => {
  begin(comp(TAALS.teentaal, ['part', '[ti ra ke te] S dha']));
  run(3);
  expect(times()).toEqual([0, 0.25, 0.5, 0.75, 2, 2]);
  expect(hits.map((h) => h.key)).toEqual(['ti', 'ra', 'ke', 'te', 'na', 'opnge']);
});

it('stresses sam and softens khali', () => {
  begin(comp(TAALS.teentaal, ['part', '[tin tin] ' + beats(15, 'tin')]));
  run(13);
  const gain = (t: number) => hits[times().indexOf(t)].gain;
  expect(gain(0)).toBeCloseTo(1.18);
  expect(gain(0.5)).toBeCloseTo(0.88);
  expect(gain(1)).toBeCloseTo(0.88);
  expect(gain(4)).toBeCloseTo(1);
  expect(gain(8)).toBeCloseTo(0.65);
});

it('plays two boxes per matra in dugun', () => {
  voice.setLay('2', 1);
  begin(comp(TAALS.teentaal, ['part', 'tin ' + beats(15)]));
  run(17);
  expect(times('tin')).toEqual([0, 8, 16]);
});

it('changes lay on the next sam and carries on from the same place', () => {
  begin(comp(TAALS.teentaal, ['part', beats(16)], ['part', 'tin ' + beats(15)]));
  run(5);
  voice.setLay('2', 1);
  transport.refresh('tabla');
  expect(voice.cellAt(15.5)!.lay).toBe(1);
  expect(voice.cellAt(16)).toMatchObject({ lay: 2, cell: { ref: { sectionId: 's1', index: 0 } } });
  run(20);
  expect(times('tin')).toEqual([16]);
  expect(voice.cellAt(24)!.cell.ref).toEqual({ sectionId: 's0', index: 0 });
});

it('sounds a landing only after the piece has been played', () => {
  begin(comp(TAALS.dadra, ['tihai', beats(6) + ' tin']), TAALS.dadra);
  run(13);
  expect(times('tin')).toEqual([6, 12]);
  expect(voice.cellAt(0)!.landed).toBe(false);
  expect(voice.cellAt(6)!.landed).toBe(true);
});

it('takes an edit of the same length at once, and a longer one on sam', () => {
  const taal = customTaal(4);
  begin(comp(taal, ['part', beats(4)]), taal);
  run(1.2);
  voice.setTimeline(buildTimeline(comp(taal, ['part', beats(4, 'ke')])), true);
  transport.refresh('tabla');
  run(1);
  expect(times('ke')[0]).toBe(2);
  voice.setTimeline(buildTimeline(comp(taal, ['part', 'tin ' + beats(7, 'ra')])), true);
  transport.refresh('tabla');
  run(10);
  expect(times('tin')).toEqual([4, 12]);
  expect(times('ke')).toEqual([2, 3]);
});

it('adds the tuning to every stroke', () => {
  voice.detune = 100;
  begin(comp(TAALS.teentaal, ['part', 'ghe ti']));
  run(2);
  expect(hits.map((h) => h.detune)).toEqual([60, 100]);
});

const piece4 = (notation = 'tin ti ti ti') => buildTimeline(comp(customTaal(4), ['part', notation]));
const start4 = (loop: boolean, timeline = piece4()) => {
  voice.setAccents(customTaal(4));
  voice.setTimeline(timeline, loop);
  transport.start(60);
};

it('ends after its avartans in the last lay', () => {
  voice.setLay('auto-1-2-4', 4);
  start4(false);
  expect(voice.end()).toBe(16 + 8 + 4);
  run(60);
  expect(times('tin')).toEqual([0, 4, 8, 12, 16, 18, 20, 22, 24, 25, 26, 27]);
  expect(transport.position()).toBeNull();
});
it('goes back to the first lay when looping', () => {
  voice.setLay('auto-1-2', 2);
  start4(true);
  expect(voice.end()).toBeNull();
  run(26);
  expect(times('tin')).toEqual([0, 4, 8, 10, 12, 16, 20, 22, 24]);
  expect([0, 8, 12, 20, 24].map((m) => voice.cellAt(m)!.lay)).toEqual([1, 2, 1, 2, 1]);
});
it('finishes the round when the loop is switched off, and carries on when it is switched on', () => {
  voice.setLay('1', 2);
  start4(false);
  run(3);
  voice.setTimeline(piece4(), true);
  run(10);
  expect(voice.end()).toBeNull();
  voice.setTimeline(piece4(), false);
  expect(voice.end()).toBe(16);
  run(10);
  expect(times('tin')).toEqual([0, 4, 8, 12]);
});
it('ends a tihai with its last stroke on sam', () => {
  const taal = customTaal(4);
  voice.setLay('1', 1);
  start4(false, buildTimeline(comp(taal, ['tihai', 'ti ti ti ti tin'])));
  run(12);
  expect(times()).toEqual([0, 1, 2, 3, 4]);
  expect(transport.position()).toBeNull();
});
it('sounds the landing on every round of a loop', () => {
  voice.setLay('1', 1);
  start4(true, buildTimeline(comp(customTaal(4), ['tihai', 'ti ti ti ti tin'])));
  run(9);
  expect(times('tin')).toEqual([4, 8]);
});
it('still ends at the end of the piece when the avartans change midway', () => {
  const taal = customTaal(4);
  voice.setLay('1', 1);
  start4(false, buildTimeline(comp(taal, ['part', 'tin ti ti ti ti ti ti ti ti ti ti ti'])));
  run(3);
  voice.setLay('1', 2);
  transport.refresh('tabla');
  expect(voice.end()).toBe(24);
});
it('begins the piece in the current avartan when it joins a running lehra', () => {
  voice.setLay('1', 1);
  transport.setEnabled('tabla', false);
  start4(false);
  run(41.5);
  voice.begin();
  transport.setEnabled('tabla', true);
  expect(voice.end()).toBe(44);
});
it('plays the last stroke of a tihai at the speed of the last lay', () => {
  voice.setLay('2', 2);
  start4(false, buildTimeline(comp(customTaal(4), ['tihai', 'ti ti ti ti [tin tin]'])));
  run(8);
  expect(times('tin')).toEqual([2, 2.25, 4, 4.25]);
});
