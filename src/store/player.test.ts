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
  expect(p().settings.bpm).toBe(450);
  p().update({ bpm: 1, avartansPerLay: 0, surCents: 5000 });
  expect(p().settings).toMatchObject({ bpm: 30, avartansPerLay: 1, surCents: 600 });
  p().update({ bpm: NaN });
  expect(p().settings.bpm).toBe(30);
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
  expect(p()).toMatchObject({ status: 'stopped', error: expect.stringMatching(/tabla could not be loaded/i) });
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

const taalPiece = (taalId: 'teentaal' | 'custom'): Composition => ({
  ...piece(), id: crypto.randomUUID(), taalId, ...(taalId === 'custom' ? { customTaal: { matras: 11, vibhags: [4, 4, 3], marks: ['X', 2, 3] } } : {}),
});
it('chooses a lehra for the taal and plays both together', async () => {
  p().setComposition(taalPiece('teentaal'));
  expect(p().settings.lehraId).toBe('lehra-16');
  await p().play('both');
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
  expect(audio.started.some((s) => /h6\d/.test(s.url))).toBe(true);
});
it('plays the lehra even when no bols are written', async () => {
  p().setComposition(piece(''));
  await p().play('lehra');
  expect(p()).toMatchObject({ status: 'playing', tablaOn: false, lehraOn: true });
});
it('has no lehra for a length that none fits', async () => {
  p().setComposition(taalPiece('custom'));
  expect(p().settings.lehraId).toBeNull();
  await p().play('lehra');
  expect(p()).toMatchObject({ status: 'stopped', error: 'There is no lehra for this taal yet.' });
});
it('keeps the tabla playing when the harmonium cannot load', async () => {
  audio.failing.add('h57');
  p().setComposition(piece());
  await p().play('tabla');
  await p().toggleVoice('lehra');
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: false, error: expect.stringMatching(/Lehra could not be loaded/) });
  audio.failing.clear();
  await p().toggleVoice('lehra');
  expect(p()).toMatchObject({ lehraOn: true, error: null });
});
it('turns only the lehra off when it is set to none', async () => {
  p().setComposition(piece());
  await p().play('both');
  p().update({ lehraId: null });
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: false });
});
it('uses the saved lehra when it fits the taal', () => {
  p().setComposition(piece(MUKH, { lehraId: 'lehra-16' }));
  expect(p().settings.lehraId).toBe('lehra-16');
  p().setComposition(piece(MUKH, { lehraId: 'lehra-7' }));
  expect(p().settings.lehraId).toBe('lehra-16');
});

const reeds = () => new Set(audio.started.flatMap((s) => s.url.match(/h\d\d/) ?? []));
const settle = () => new Promise((r) => setTimeout(r, 30));
it('loads only the harmonium keys that the lehra needs', async () => {
  p().setComposition(piece());
  await p().play('lehra');
  expect(audio.fetches.filter((u) => /h\d\d/.test(u))).toHaveLength(8);
});
it('changes Sa while playing, once its sounds are there', async () => {
  p().setComposition(piece());
  await p().play('lehra');
  expect(reeds()).toEqual(new Set(['h61']));
  p().update({ saOffset: 3 });
  p().update({ saOffset: 4 });
  await settle();
  expect([...reeds()].at(-1)).toBe('h64');
  expect(reeds().has('h63')).toBe(false);
  expect(p()).toMatchObject({ status: 'playing', busy: false });
});
it('uses the newest Sa when it changes during loading', async () => {
  p().setComposition(piece());
  const playing = p().play('lehra');
  p().update({ saOffset: 5 });
  await playing;
  expect(reeds()).toEqual(new Set(['h65']));
});
it('switches the lehra off when a new Sa cannot be loaded', async () => {
  p().setComposition(piece());
  await p().play('both');
  audio.failing.add('h65');
  p().update({ saOffset: 5 });
  await settle();
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: false, error: expect.stringMatching(/Lehra could not be loaded/) });
});

it('plays both when lehra is added while the tabla is still loading', async () => {
  p().setComposition(piece());
  const first = p().toggleVoice('tabla');
  await Promise.all([first, p().toggleVoice('lehra')]);
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
});
it('leaves the lehra on when the tabla is switched off while the lehra loads', async () => {
  p().setComposition(piece());
  await p().play('tabla');
  const lehra = p().toggleVoice('lehra');
  await Promise.all([lehra, p().toggleVoice('tabla')]);
  expect(p()).toMatchObject({ status: 'playing', tablaOn: false, lehraOn: true });
});
it('does not claim to play when the only voice is removed while loading', async () => {
  p().setComposition(piece());
  const playing = p().play('lehra');
  p().update({ lehraId: null });
  await playing;
  expect(p().status).toBe('stopped');
});

it('names what is loading, and Retry brings the lehra back beside the tabla', async () => {
  p().setComposition(piece());
  await p().play('tabla');
  audio.failing.add('h57');
  const adding = p().play('both');
  expect(p().loading).toBe('tabla');
  await adding;
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: false, loading: null, retry: 'both' });
  audio.failing.clear();
  await p().play(p().retry!);
  expect(p()).toMatchObject({ lehraOn: true, error: null, retry: null });
});

const playOut = async (seconds: number) => {
  // The timer runs on real time; the fake audio clock is moved by hand.
  for (let i = 0; i < seconds * 10; i++) {
    audio.time += 0.1;
    engine.tick();
  }
};
it('stops tabla and lehra once the avartans are complete', async () => {
  p().setComposition(piece(MUKH, { bpm: 240, lay: 'auto-1-2', avartansPerLay: 2 }));
  await p().play('both');
  await playOut(11); // 32 + 16 matras at 4 a second take 12 seconds
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
  await playOut(1.5);
  expect(p()).toMatchObject({ status: 'stopped', tablaOn: false, lehraOn: false });
  expect(audio.started.filter((s) => s.loop).every((s) => s.stoppedAt !== null && s.stoppedAt < 12.5)).toBe(true);
  await p().play('tabla');
  expect(p().status).toBe('playing');
});
it('keeps going while a part is looped, and a lehra alone never ends', async () => {
  const c = piece(MUKH, { bpm: 240, avartansPerLay: 1 });
  p().setComposition(c);
  p().setLoop(c.sections[0].id);
  await p().play('both');
  await playOut(30);
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
  p().setLoop(null);
  await playOut(5);
  expect(p().status).toBe('stopped');
  await p().play('lehra');
  await playOut(30);
  expect(p().status).toBe('playing');
  await p().toggleVoice('tabla');
  expect(p()).toMatchObject({ status: 'playing', tablaOn: true });
  await playOut(5);
  expect(p().status).toBe('stopped');
});

const mine = { id: 'mine', name: 'Mine', taalIds: ['teentaal' as const], matras: 16, draft: false, notation: 'S - - - | P - - - | S - - - | P - - -' };
it('offers saved lehras, and falls back when the chosen one is deleted', async () => {
  const { useLehraLibrary } = await import('./lehraLibrary');
  p().setComposition(piece());
  useLehraLibrary.getState().save(mine);
  expect(p().lehras.at(-1)).toEqual(mine);
  expect(p().settings.lehraId).toBe('lehra-16');
  p().update({ lehraId: 'mine' });
  await p().play('lehra');
  expect(reeds()).toEqual(new Set(['h49']));
  useLehraLibrary.getState().remove('mine');
  expect(p().settings.lehraId).toBe('lehra-16');
  await settle();
  expect(p()).toMatchObject({ status: 'playing', lehraOn: true, busy: false });
});
it('plays a lehra that is still being written, and every edit at once', async () => {
  p().setComposition(piece());
  p().setDraftLehra({ ...mine, notation: '' });
  expect(p().settings.lehraId).toBe('mine');
  await p().play('lehra');
  expect(p()).toMatchObject({ status: 'stopped', error: 'This lehra has no notes yet.' });
  p().setDraftLehra(mine);
  await p().play('lehra');
  p().setDraftLehra({ ...mine, notation: mine.notation.replace('S', 'G') });
  await settle();
  expect([...reeds()]).toEqual(['h49', 'h53']);
  p().stop();
  p().setDraftLehra(null);
  expect(p().settings.lehraId).toBe('lehra-16');
  expect(p().lehras.some((l) => l.id === 'mine')).toBe(false);
});
it('sounds a harmonium key until it is let go', async () => {
  const { ready, release } = engine.pressNote(12);
  await ready;
  expect(audio.started.at(-1)).toMatchObject({ url: expect.stringContaining('h49'), loop: true, stoppedAt: null });
  release();
  expect(audio.started.at(-1)!.stoppedAt).not.toBeNull();
});
