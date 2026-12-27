import { beforeEach, expect, it, vi } from 'vitest';
import { installFakeAudio } from '../audio/fakeAudio';
import type { Composition } from '../domain/composition';
import { createComposition } from '../domain/structure';
import { TAALS } from '../domain/taals';
import { MUKH } from '../domain/fixtures';

let audio: ReturnType<typeof installFakeAudio>;
let player: typeof import('./player').usePlayer;
let engine: typeof import('../audio/engine').engine;
const p = () => player.getState();
const piece = (notation = MUKH, defaults = {}): Composition => {
  const c = createComposition('theka', TAALS.teentaal, 'T');
  return { ...c, defaults: { ...c.defaults, ...defaults }, sections: [{ ...c.sections[0], notation }] };
};

beforeEach(async () => {
  vi.resetModules();
  audio = installFakeAudio();
  player = (await import('./player')).usePlayer;
  engine = (await import('../audio/engine')).engine;
  return () => p().stop();
});

it('applies the defaults of a new item', () => {
  p().setComposition(piece(MUKH, { bpm: 160, lay: '2', avartansPerLay: 4 }));
  expect(p().settings).toMatchObject({ bpm: 160, layMode: '2', avartansPerLay: 4 });
});
it('keeps settings within limits', () => {
  p().update({ bpm: 900 });
  expect(p().settings.bpm).toBe(300);
  p().update({ bpm: 1, avartansPerLay: 0, surCents: 5000 });
  expect(p().settings).toMatchObject({ bpm: 20, avartansPerLay: 1, surCents: 600 });
  p().update({ bpm: NaN });
  expect(p().settings.bpm).toBe(20);
});
it('plays the tabla', async () => {
  p().setComposition(piece());
  await p().play('tabla');
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: false, error: null });
  expect(audio.started.map((s) => s.url)).toEqual([expect.stringContaining('na'), expect.stringContaining('opnge')]);
});
it('explains an empty item instead of playing silence', async () => {
  p().setComposition(piece(''));
  await p().play('tabla');
  expect(p()).toMatchObject({ status: 'stopped', error: 'This item has no bols yet.' });
  p().setComposition(piece());
  expect(p().error).toBeNull();
});
it('stops when the last voice is turned off', async () => {
  p().setComposition(piece());
  await p().play('tabla');
  await p().toggleVoice('tabla');
  expect(p().status).toBe('stopped');
});
it('stops for another item but not for an edit', async () => {
  const c = piece();
  p().setComposition(c);
  await p().play('tabla');
  p().setComposition({ ...c, name: 'Edited' });
  expect(p().status).toBe('playing');
  p().setComposition({ ...c, taalId: 'jhaptal' });
  expect(p().status).toBe('stopped');
  await p().play('tabla');
  p().setComposition(piece());
  expect(p().status).toBe('stopped');
});
it('stops when an edit removes every bol', async () => {
  const c = piece();
  p().setComposition(c);
  await p().play('tabla');
  p().setComposition({ ...c, sections: [{ ...c.sections[0], notation: '' }] });
  expect(p().status).toBe('stopped');
});
it('stays stopped if stop is pressed while loading', async () => {
  p().setComposition(piece());
  const playing = p().play('tabla');
  expect(p().status).toBe('loading');
  p().stop();
  await playing;
  expect(p().status).toBe('stopped');
  expect(audio.started).toEqual([]);
});
it('reports missing samples and can try again', async () => {
  audio.failing.add('kre');
  p().setComposition(piece());
  await p().play('tabla');
  expect(p()).toMatchObject({ status: 'stopped', error: expect.stringMatching(/could not load the tabla/i) });
  audio.failing.clear();
  await p().play('tabla');
  expect(p().status).toBe('playing');
});
it('loops one section', () => {
  const c = createComposition('kayda', TAALS.teentaal, 'K');
  c.sections[0].notation = MUKH;
  c.sections[2].notation = 'tin tin';
  p().setComposition(c);
  p().setLoop(c.sections[2].id);
  expect(p().loopSectionId).toBe(c.sections[2].id);
  p().setComposition({ ...c, sections: c.sections.slice(0, 2) });
  expect(p().loopSectionId).toBeNull();
});
it('sounds a single bol on request', async () => {
  await engine.playBol('tirakita');
  expect(audio.started.map((s) => s.url.match(/(\w+?)(-[\w-]+)?\.mp3/)?.[1])).toEqual(['ti', 'ra', 'ke', 'te']);
});
