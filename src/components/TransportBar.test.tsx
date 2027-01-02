import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { installFakeAudio } from '../audio/fakeAudio';
import { TAALS } from '../domain/taals';
import { PRESETS } from '../store/presets';
import { usePlayer } from '../store/player';
import { TransportBar } from './TransportBar';

const p = () => usePlayer.getState();
beforeEach(() => {
  installFakeAudio();
  p().setComposition(PRESETS.find((c) => c.name === 'Teentaal Theka')!);
  render(<TransportBar taal={TAALS.teentaal} />);
  return () => act(() => p().stop());
});

it('plays, pauses, carries on and stops', async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(p()).toMatchObject({ status: 'playing', paused: false, tablaOn: true, lehraOn: false });
  await user.click(screen.getByRole('button', { name: 'Pause' }));
  expect(p()).toMatchObject({ status: 'playing', paused: true });
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(p()).toMatchObject({ status: 'playing', paused: false });
  await user.click(screen.getByRole('button', { name: 'Stop' }));
  expect(p().status).toBe('stopped');
});
it('chooses what to play, before and while playing', async () => {
  const user = userEvent.setup();
  const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');
  await user.click(screen.getByRole('button', { name: 'Both' }));
  expect(p().status).toBe('stopped');
  expect(pressed('Both')).toBe('true');
  await user.click(screen.getByRole('button', { name: 'Play' }));
  expect(p()).toMatchObject({ tablaOn: true, lehraOn: true });
  await user.click(screen.getByRole('button', { name: 'Lehra' }));
  expect(p()).toMatchObject({ status: 'playing', tablaOn: false, lehraOn: true });
  expect(pressed('Lehra')).toBe('true');
});
it('sets the tempo from the slider, the field and the presets', async () => {
  const user = userEvent.setup();
  fireEvent.change(screen.getByRole('slider', { name: 'BPM' }), { target: { value: '132' } });
  expect(p().settings.bpm).toBe(132);
  const field = screen.getByRole('spinbutton', { name: 'BPM value' });
  await user.clear(field);
  await user.type(field, '95{Enter}');
  expect(p().settings.bpm).toBe(95);
  for (const [name, bpm] of [['Vilambit', 45], ['Madhya', 100], ['Drut', 200], ['Ati drut', 360]] as const) {
    await user.click(screen.getByRole('button', { name }));
    expect(p().settings.bpm).toBe(bpm);
  }
});
it('toggles with Space, except inside a control', async () => {
  await act(async () => { fireEvent.keyDown(document.body, { code: 'Space' }); });
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  expect(p().status).toBe('playing');
  fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'BPM value' }), { code: 'Space' });
  expect(p().status).toBe('playing');
  act(() => { fireEvent.keyDown(document.body, { code: 'Space' }); });
  expect(p().paused).toBe(true);
  act(() => { fireEvent.keyDown(document.body, { code: 'Space' }); });
  expect(p()).toMatchObject({ status: 'playing', paused: false });
});
it('does not flicker while Space is held', () => {
  expect(fireEvent.keyDown(document.body, { code: 'Space', repeat: true })).toBe(false);
  expect(p().status).toBe('stopped');
});
it('explains a tempo that is out of range', async () => {
  const user = userEvent.setup();
  const field = screen.getByRole('spinbutton', { name: 'BPM value' });
  await user.clear(field);
  await user.type(field, '999{Enter}');
  expect(p().settings.bpm).toBe(450);
  expect(screen.getByText('Use 30 to 450')).toBeTruthy();
});
it('opens in madhya, and the marked tempo follows the BPM', () => {
  const marked = () => ['Vilambit', 'Madhya', 'Drut', 'Ati drut'].filter((name) => screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true');
  act(() => p().setComposition(PRESETS.find((c) => c.taalId === 'dadra')!));
  expect(p().settings.bpm).toBe(100);
  expect(marked()).toEqual(['Madhya']);
  for (const [bpm, name] of [[59, 'Vilambit'], [60, 'Madhya'], [175, 'Drut'], [320, 'Ati drut'], [159, 'Madhya']] as const) {
    fireEvent.change(screen.getByRole('slider', { name: 'BPM' }), { target: { value: String(bpm) } });
    expect(marked()).toEqual([name]);
  }
});
