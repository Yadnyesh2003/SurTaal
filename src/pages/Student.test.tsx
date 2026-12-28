import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { installFakeAudio } from '../audio/fakeAudio';
import { MUKH } from '../domain/fixtures';
import { createComposition } from '../domain/structure';
import { TAALS } from '../domain/taals';
import { STORAGE_KEY, useLibrary } from '../store/library';
import { PRESETS } from '../store/presets';
import { Student } from './Student';

const kayda = (() => {
  const c = createComposition('kayda', TAALS.teentaal, 'From teacher');
  c.sections[0].notation = MUKH;
  return c;
})();
/** What another tab does: change storage, then the browser sends an event here. */
const otherTab = (items: unknown[]) => act(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
});
const picker = () => screen.getByLabelText('Composition');

beforeEach(() => {
  installFakeAudio();
  useLibrary.getState().reload();
  useLibrary.getState().save(kayda);
  render(<MemoryRouter><Student /></MemoryRouter>);
});

it('lists defaults and the items of the instructor', () => {
  expect(within(within(picker()).getByRole('group', { name: 'Defaults' })).getAllByRole('option')).toHaveLength(PRESETS.length);
  expect(within(picker()).getByRole('group', { name: 'From your instructor' }).textContent).toBe('From teacher');
});
it('can only be viewed and played', async () => {
  await userEvent.selectOptions(picker(), 'From teacher');
  expect(screen.getByRole('region', { name: 'Mukh' }).querySelectorAll('div[data-cell]')).toHaveLength(16);
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('switch')).toBeNull();
  expect(screen.queryByLabelText('Import')).toBeNull();
  const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent);
  expect(names.filter((n) => /save|rename|delete|import|export|add|duplicate|new|matra/i.test(n!))).toEqual([]);
  expect(screen.getByRole('button', { name: 'Play Tabla' })).toBeTruthy();
});
it('does not change the stored item when the tempo changes', async () => {
  await userEvent.selectOptions(picker(), 'From teacher');
  const before = localStorage.getItem(STORAGE_KEY);
  fireEvent.change(screen.getByRole('slider', { name: 'BPM' }), { target: { value: '200' } });
  expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
});
it('follows changes made in another tab', async () => {
  await userEvent.selectOptions(picker(), 'From teacher');
  otherTab([{ ...kayda, name: 'Renamed' }]);
  expect(screen.getByRole('heading', { name: 'Renamed' })).toBeTruthy();
  otherTab([]);
  expect(screen.getByText('This item was removed by the instructor.')).toBeTruthy();
  expect(screen.getByRole('region', { name: 'Mukh' }).querySelectorAll('[data-cell]')).toHaveLength(16);
});
