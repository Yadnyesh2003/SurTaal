import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { engine } from '../audio/engine';
import { installFakeAudio } from '../audio/fakeAudio';
import { MUKH } from '../domain/fixtures';
import { createComposition } from '../domain/structure';
import { TAALS } from '../domain/taals';
import { useEditor } from '../store/editor';
import { useKeyboard } from '../store/keyboard';
import { useLibrary } from '../store/library';
import { usePlayer } from '../store/player';
import { PRESETS } from '../store/presets';
import { Instructor } from './Instructor';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const card = (name: string) => screen.getByRole('region', { name });
const line = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name: `${name} bols` });
const dialog = () => screen.findByRole('dialog');
let user: ReturnType<typeof userEvent.setup>;

const open = (own = true) => {
  useEditor.getState().open(own ? createComposition('kayda', TAALS.teentaal, 'Mine') : PRESETS[0]);
  render(<MemoryRouter><Instructor /></MemoryRouter>);
};
beforeEach(() => {
  installFakeAudio();
  user = userEvent.setup();
  useLibrary.getState().reload();
  useKeyboard.setState({ on: false, mode: 'write-play', field: null });
});

describe('editing', () => {
  it('shows an error beside the line and loads the corrected text', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: 'dha foo' } });
    await user.click(within(card('Mukh')).getByRole('button', { name: 'Load bols into grid' }));
    expect(within(card('Mukh')).getByText('Unknown bol "foo"')).toBeTruthy();
    expect(line('Mukh').getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    await user.click(within(card('Mukh')).getByRole('button', { name: 'Load bols into grid' }));
    expect(card('Mukh').querySelectorAll('[data-cell]')).toHaveLength(16);
  });
  it('edits a box', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    await user.click(within(card('Mukh')).getByRole('button', { name: 'Load bols into grid' }));
    await user.click(within(card('Mukh')).getByRole('button', { name: 'Matra 3, ti' }));
    const box = screen.getByRole('textbox', { name: 'Matra 3' });
    await user.clear(box);
    await user.type(box, '[[ti ra{Enter}');
    expect(screen.getByText('Bracket is not closed')).toBeTruthy();
    await user.type(box, ']{Enter}');
    expect(line('Mukh').value).toContain('[ti ra] te');
    await user.click(within(card('Mukh')).getByRole('button', { name: 'Matra 4, te' }));
    await user.type(screen.getByRole('textbox', { name: 'Matra 4' }), 'x{Escape}');
    expect(screen.queryByRole('textbox', { name: 'Matra 4' })).toBeNull();
    expect(line('Mukh').value).toContain('[ti ra] te');
  });
  it('protects presets and offers a copy', async () => {
    open(false);
    expect(screen.queryByRole('textbox')).toBeNull();
    for (const name of ['Save', 'Rename', 'Delete']) expect(screen.queryByRole('button', { name })).toBeNull();
    await user.click(button('Duplicate to edit'));
    expect(useEditor.getState().draft.name).toBe(`${PRESETS[0].name} copy`);
    expect(line('Theka')).toBeTruthy();
  });
  it('adds paltas and deletes only what may go', async () => {
    open();
    expect(screen.queryByRole('button', { name: /^Delete (Mukh|Dohra|Palta|Tihai)/ })).toBeNull();
    await user.click(button('Add palta'));
    expect(card('Palta 2')).toBeTruthy();
    fireEvent.change(line('Palta 1'), { target: { value: 'dha' } });
    await user.click(button('Delete Palta 1'));
    await user.click(within(await dialog()).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Palta 2' })).toBeNull());
  });
  it('drafts the dohra and asks before replacing it', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    await user.click(button('Draft from mukh'));
    expect(line('Dohra').value).toContain('[dha dha] [ti te]');
    act(() => useEditor.getState().setText(useEditor.getState().draft.sections[1].id, 'dha'));
    await user.click(button('Draft from mukh'));
    await user.click(within(await dialog()).getByRole('button', { name: 'Cancel' }));
    expect(line('Dohra').value).toBe('dha');
  });
  it('creates an item in a custom taal', async () => {
    open(false);
    await user.click(button('New'));
    const d = within(await dialog());
    await user.selectOptions(d.getByLabelText('Type'), 'Rela');
    await user.selectOptions(d.getByLabelText('Taal'), 'Custom');
    await user.clear(d.getByLabelText('Matras'));
    await user.type(d.getByLabelText('Matras'), '11');
    await user.type(d.getByLabelText('Name'), 'My rela');
    await user.click(d.getByRole('button', { name: 'Create' }));
    expect(useEditor.getState().draft).toMatchObject({ name: 'My rela', type: 'rela', customTaal: { matras: 11 } });
  });
  it('changes the taal of an own item', async () => {
    open();
    await user.selectOptions(screen.getByLabelText('Taal'), 'Jhaptal');
    expect(useEditor.getState().draft.taalId).toBe('jhaptal');
  });
});

describe('bol keyboard', () => {
  const turnOn = async () => {
    open();
    await user.click(within(card('Mukh')).getByRole('switch', { name: 'Bol keyboard' }));
    await user.click(line('Mukh'));
  };
  it('types letters when off', async () => {
    open();
    await user.type(line('Mukh'), 'q');
    expect(line('Mukh').value).toBe('q');
  });
  it('writes bols from laptop keys when on', async () => {
    await turnOn();
    await user.keyboard('qlsz1');
    expect(line('Mukh').value).toBe('dha te S [ti ra ke te] ');
    await user.keyboard('{Backspace}{Backspace}');
    expect(line('Mukh').value).toBe('dha te S [ti ra ke ');
    await user.keyboard('u]\\{Enter}');
    expect(line('Mukh').value).toBe('dha te S [ti ra ke ta] | ');
    expect(card('Mukh').querySelectorAll('[data-cell]')).toHaveLength(4);
    expect(line('Mukh').getAttribute('inputmode')).toBe('none');
  });
  it('leaves shortcuts alone', async () => {
    await turnOn();
    expect(fireEvent.keyDown(line('Mukh'), { key: 'c', ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(line('Mukh'), { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(line('Mukh'), { key: 'ArrowLeft' })).toBe(true);
    expect(line('Mukh').value).toBe('');
  });
  it('writes, plays, or both', async () => {
    const play = vi.spyOn(engine, 'playBol').mockResolvedValue();
    await turnOn();
    const key = screen.getByRole('button', { name: 'Dha, key Q' });
    fireEvent.pointerDown(key);
    expect([line('Mukh').value, play.mock.calls.length]).toEqual(['dha ', 1]);
    await user.click(screen.getByRole('radio', { name: 'Write only' }));
    fireEvent.pointerDown(key);
    expect([line('Mukh').value, play.mock.calls.length]).toEqual(['dha dha ', 1]);
    await user.click(screen.getByRole('radio', { name: 'Play only' }));
    fireEvent.pointerDown(key);
    expect([line('Mukh').value, play.mock.calls.length]).toEqual(['dha dha ', 2]);
  });
  it('types on a tap but not on a swipe', async () => {
    vi.spyOn(engine, 'playBol').mockResolvedValue();
    await turnOn();
    const key = screen.getByRole('button', { name: 'Dha, key Q' });
    fireEvent.pointerDown(key, { pointerType: 'touch' });
    fireEvent.pointerCancel(key, { pointerType: 'touch' });
    expect(line('Mukh').value).toBe('');
    fireEvent.pointerDown(key, { pointerType: 'touch' });
    fireEvent.click(key, { detail: 1 });
    expect(line('Mukh').value).toBe('dha ');
    await user.pointer({ keys: '[MouseLeft]', target: key });
    expect(line('Mukh').value).toBe('dha dha ');
    key.focus();
    await user.keyboard('{Enter}');
    expect(line('Mukh').value).toBe('dha dha dha ');
  });
  it('does not write to a line that is gone', async () => {
    vi.spyOn(engine, 'playBol').mockResolvedValue();
    await turnOn();
    act(() => useEditor.getState().open(createComposition('kayda', TAALS.teentaal, 'Next')));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Dha, key Q' }));
    expect(useEditor.getState().dirty).toBe(false);
  });
  it('asks for a line first', async () => {
    open();
    await user.click(within(card('Mukh')).getByRole('switch', { name: 'Bol keyboard' }));
    act(() => useKeyboard.setState({ field: null }));
    expect(screen.getByText('Choose a line to write in')).toBeTruthy();
  });
});

describe('library', () => {
  it('saves, renames and deletes', async () => {
    open();
    await user.click(button('Save'));
    expect(useLibrary.getState().items).toHaveLength(1);
    await user.click(button('Rename'));
    const d = within(await dialog());
    await user.clear(d.getByLabelText('Name'));
    await user.type(d.getByLabelText('Name'), 'Renamed{Enter}');
    expect(useLibrary.getState().items[0].name).toBe('Renamed');
    await user.click(button('Delete'));
    const confirm = await dialog();
    expect(confirm.textContent).toContain('Renamed');
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(useLibrary.getState().items).toEqual([]));
    expect(useEditor.getState().draft).toBe(PRESETS[0]);
  });
  it('asks about unsaved edits before opening something else', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    const choose = () => user.selectOptions(screen.getByLabelText('Composition'), PRESETS[1].name);
    await choose();
    await user.click(within(await dialog()).getByRole('button', { name: 'Cancel' }));
    expect(line('Mukh').value).toBe(MUKH);
    await choose();
    await user.click(within(await dialog()).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(useEditor.getState().draft).toBe(PRESETS[1]));
    expect(useLibrary.getState().items[0].sections[0].notation).toBe(MUKH);
  });
  it('can discard unsaved edits', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    await user.selectOptions(screen.getByLabelText('Composition'), PRESETS[1].name);
    await user.click(within(await dialog()).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(useEditor.getState().draft).toBe(PRESETS[1]));
    expect(useLibrary.getState().items).toEqual([]);
  });
  it('keeps the draft when saving fails', async () => {
    open();
    fireEvent.change(line('Mukh'), { target: { value: MUKH } });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(button('Save'));
    expect(screen.getByText(/could not save/i)).toBeTruthy();
    expect(useEditor.getState().dirty).toBe(true);
  });
  it('lists what is wrong with an import', async () => {
    open(false);
    await user.upload(screen.getByLabelText('Import'), new File(['{"name":"x"}'], 'x.json', { type: 'application/json' }));
    expect((await dialog()).textContent).toMatch(/sections/);
    usePlayer.getState().stop();
  });
});
