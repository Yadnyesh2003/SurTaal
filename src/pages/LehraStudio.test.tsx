import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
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
