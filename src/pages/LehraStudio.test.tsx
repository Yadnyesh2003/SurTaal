import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { installFakeAudio } from '../audio/fakeAudio';
import { TAALS } from '../domain/taals';
import { useLehraEditor } from '../store/lehraEditor';
import { useLehraLibrary } from '../store/lehraLibrary';
import { LEHRAS } from '../store/lehras';
import { usePlayer } from '../store/player';
import { LehraStudio } from './LehraStudio';

const button = (name: string) => screen.getByRole('button', { name });
const notation = () => useLehraEditor.getState().draft.notation;
const audio = installFakeAudio(); // once, because the engine keeps the first audio context it gets
beforeEach(() => {
  audio.time = 0;
  audio.started.length = 0;
  useLehraLibrary.getState().reload();
  useLehraEditor.getState().open(LEHRAS[0]);
  useLehraEditor.setState({ parts: 1, mode: 'write-play' });
  render(<MemoryRouter><LehraStudio /></MemoryRouter>);
});

it('shows a built-in lehra without changing it', async () => {
  fireEvent.keyDown(document.body, { key: 'a', code: 'KeyA' });
  expect(notation()).toBe(LEHRAS[0].notation);
  expect(screen.queryByRole('button', { name: 'Record' })).toBeNull();
  await userEvent.click(button('Duplicate to edit'));
  expect(button('Record')).toBeTruthy();
});
it('writes with the screen and the laptop keys, and saves', async () => {
  const user = userEvent.setup();
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  await user.click(button('Sa, key A'));
  fireEvent.keyDown(document.body, { key: 'T', code: 'KeyT', shiftKey: true });
  fireEvent.keyUp(document.body, { key: 'T', code: 'KeyT', shiftKey: true });
  await user.click(button('Half a matra'));
  fireEvent.keyDown(document.body, { key: 'k', code: 'KeyK' });
  fireEvent.keyDown(document.body, { key: '-', code: 'Minus' });
  expect(notation()).toBe("S ,M' S'");
  await user.click(screen.getByRole('textbox', { name: 'Notation' }));
  await user.keyboard(' R');
  await user.click(button('Load into grid'));
  expect(notation()).toBe("S ,M' S' | R");
  await user.click(button('Save'));
  expect(useLehraLibrary.getState().items[0].notation).toBe("S ,M' S' | R - -");
  expect(within(screen.getByLabelText('Lehra', { selector: '[aria-label=Library] select' })).getByRole('group', { name: 'My saved' }).textContent).toBe('Mine · Dadra');
});
it('writes with plain buttons too, and the laptop keys still work', async () => {
  const user = userEvent.setup();
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  await user.click(button('Keyboard'));
  await user.click(button('Lower ni, key Shift J'));
  await user.click(button('Hold'));
  fireEvent.keyDown(document.body, { key: 't', code: 'KeyT' });
  fireEvent.keyUp(document.body, { key: 't', code: 'KeyT' });
  // A finger acts once, when lifted. A swipe sends no click, and so writes nothing.
  fireEvent.pointerDown(button('Pa, key G'), { pointerType: 'touch', button: 0 });
  expect(notation()).toBe(",N - M'");
  fireEvent.click(button('Pa, key G'), { detail: 1 });
  expect(notation()).toBe(",N - M' | P");
  await user.click(button('Delete last'));
  expect(notation()).toBe(",N - M'");
});
it('only sounds, or only writes, as chosen', async () => {
  const user = userEvent.setup();
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  await user.click(screen.getByRole('radio', { name: 'Write only' }));
  await user.click(button('Sa, key A'));
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(audio.started).toHaveLength(0);
  expect(notation()).toBe('S');
  await user.click(screen.getByRole('radio', { name: 'Play only' }));
  await user.click(button('Sa, key A'));
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(audio.started.length).toBeGreaterThan(0);
  expect(notation()).toBe('S');
});
it('records one avartan after the count-in', async () => {
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  const frame = () => act(() => new Promise((r) => setTimeout(r, 40)));
  const to = async (matra: number) => { audio.time = 0.05 + (matra * 60) / usePlayer.getState().settings.bpm; await frame(); };
  const tap = (key: string) => { fireEvent.keyDown(document.body, { key, code: key }); fireEvent.keyUp(document.body, { key, code: key }); };
  await userEvent.click(button('Record'));
  await to(2);
  expect(screen.getByText(/^Count-in/)).toBeTruthy();
  tap('p'); // practising during the count-in is not recorded
  await to(6.1);
  tap('k');
  expect(screen.getByText(/^Recording\./)).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Notation' }).value).toBe("S' - - | - - -"); // as it is played
  await to(8.05);
  tap('j');
  await to(11);
  tap('h');
  await to(12.1);
  expect(usePlayer.getState().status).toBe('stopped');
  expect(notation()).toBe("S' - N | - - D");
  await userEvent.click(button('Undo'));
  expect(notation()).toBe('');
});
it('keeps what was written when a recording is cancelled', async () => {
  act(() => { useLehraEditor.getState().create(TAALS.dadra, 'Mine'); useLehraEditor.getState().press('S'); });
  await userEvent.click(button('Record'));
  await userEvent.click(button('Cancel recording'));
  expect(usePlayer.getState().status).toBe('stopped');
  expect(notation()).toBe('S');
});

const panel = () => within(screen.getByRole('region', { name: 'Keys' }));
const names = () => panel().getAllByRole('button').map((b) => b.textContent!);

it('shows only the keys in full screen when the lehra is read-only', async () => {
  await userEvent.click(button('Full screen'));
  const [exit, ...keys] = names();
  expect(exit).toBe('Exit full screen');
  expect(keys.filter((n) => !/, key /.test(n))).toEqual(['Lower', 'Middle', 'Upper']); // shown only where the keys do not fit
  expect(panel().queryByRole('textbox')).toBeNull();
  expect(panel().queryByRole('combobox')).toBeNull();
  await userEvent.click(button('Exit full screen'));
  expect(document.activeElement).toBe(button('Full screen'));
});
it('has the tools for writing in full screen, and keeps typed text', async () => {
  const user = userEvent.setup();
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  await user.type(screen.getByRole('textbox', { name: 'Notation' }), 'S R');
  await user.click(button('Full screen')); // the browser here has no full screen of its own
  expect(names().slice(0, 11)).toEqual(['Exit full screen', 'Harmonium', 'Keyboard', 'Play', 'Record', '1', '½', '¼', 'Hold', 'Delete last', 'Undo']);
  const field = panel().getByRole<HTMLInputElement>('textbox', { name: 'Notation' });
  expect(field.value).toBe('S R');
  await user.click(button('Load into grid'));
  await user.selectOptions(panel().getByRole('combobox', { name: 'What the keys do' }), 'Write only');
  fireEvent.keyDown(document.activeElement!, { key: 'd', code: 'KeyD' }); // the menu does not keep the laptop keys
  expect(field.value).toBe('S R G');
  await user.click(panel().getByRole('button', { name: 'Keyboard' }));
  // Nothing scrolls here, so a finger sounds and writes at once, and only once.
  fireEvent.pointerDown(button('Pa, key G'), { pointerType: 'touch', button: 0, pointerId: 1 });
  fireEvent.click(button('Pa, key G'), { detail: 1 });
  expect(field.value).toBe('S R G | P');
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(button('Full screen')).toBeTruthy();
  expect(notation()).toBe('S R G | P');
});
it('plays the lehra with the tabla from full screen, also with Space', async () => {
  act(() => { useLehraEditor.getState().create(TAALS.dadra, 'Mine'); });
  await userEvent.click(button('Full screen'));
  expect(panel().getByRole<HTMLButtonElement>('button', { name: 'Play' }).disabled).toBe(true);
  act(() => useLehraEditor.getState().press('S'));
  await userEvent.click(panel().getByRole('button', { name: 'Play' }));
  expect(usePlayer.getState()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
  panel().getByRole('button', { name: 'Pause' });
  act(() => usePlayer.getState().stop());
  act(() => screen.getByRole('region', { name: 'Keys' }).focus());
  await act(async () => { fireEvent.keyDown(document.activeElement!, { key: ' ', code: 'Space' }); });
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(usePlayer.getState()).toMatchObject({ status: 'playing', tablaOn: true, lehraOn: true });
});
it('asks for full screen and landscape, gives both back, and keeps recording', async () => {
  const root = document.documentElement as unknown as Record<string, unknown>;
  const calls: string[] = [];
  let shown: Element | null = null;
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => shown });
  root.requestFullscreen = async () => { calls.push('full'); shown = document.documentElement; };
  (document as unknown as Record<string, unknown>).exitFullscreen = async () => { calls.push('exit'); shown = null; };
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('screen', { orientation: { lock: async (to: string) => { calls.push(to); }, unlock: () => { calls.push('unlock'); } } });
  act(() => useLehraEditor.getState().create(TAALS.dadra, 'Mine'));
  await userEvent.click(button('Record'));
  await userEvent.click(button('Full screen'));
  expect(calls).toEqual(['full', 'landscape']);
  panel().getByRole('button', { name: 'Cancel recording' });
  shown = null; // Back on a phone
  act(() => { document.dispatchEvent(new Event('fullscreenchange')); });
  await userEvent.click(button('Full screen'));
  await userEvent.click(button('Exit full screen'));
  expect(calls).toEqual(['full', 'landscape', 'unlock', 'full', 'landscape', 'unlock', 'exit']);
  await userEvent.click(button('Cancel recording'));
  vi.unstubAllGlobals();
  delete root.requestFullscreen;
  delete (document as unknown as Record<string, unknown>).fullscreenElement;
});
