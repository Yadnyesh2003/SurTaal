import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { Section } from '../domain/composition';
import { MUKH, VARIATION } from '../domain/fixtures';
import { TAALS } from '../domain/taals';
import { BolGrid } from './BolGrid';

const section = (notation: string, extra: Partial<Section> = {}): Section => ({ id: 's', kind: 'mukh', title: 'Mukh', notation, ...extra });
const draw = (s: Section, props = {}) => render(<BolGrid section={s} taal={TAALS.teentaal} {...props} />).container;

it('shows one avartan with its vibhags', () => {
  const c = draw(section(MUKH));
  expect(c.querySelectorAll('[data-row]')).toHaveLength(1);
  expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(
    ['Vibhag 1, sam', 'Vibhag 2, taali 2', 'Vibhag 3, khali', 'Vibhag 4, taali 3']);
  expect(within(screen.getAllByRole('group')[2]).getAllByText('ta')).toHaveLength(2);
  expect(c.querySelectorAll('[data-cell]')).toHaveLength(16);
  expect(c.querySelector('[data-cell="s:2"] .sr-only')!.textContent).toBe('Matra 3, ti');
});
it('starts a new row for each avartan', () => {
  const c = draw(section(VARIATION));
  expect(c.querySelectorAll('[data-row]')).toHaveLength(2);
  expect(c.querySelector('[data-cell="s:16"]')!.textContent).toContain('Matra 1');
});
it('names rests', () => expect(draw(section('[S dha]')).querySelector('[data-cell="s:0"] .sr-only')!.textContent).toBe('Matra 1, S dha'));
it('says when there is nothing yet', () => {
  draw(section(''));
  expect(screen.getByText('No bols yet')).toBeTruthy();
});
it('shows every repeat of a chakradhar and edits only the first', async () => {
  const onCellClick = vi.fn();
  const c = draw(section(Array(11).fill('dha').join(' '), { kind: 'chakradhar', repeat: 3 }), { onCellClick });
  expect(c.querySelectorAll('[data-cell]')).toHaveLength(33);
  expect(screen.getAllByText(/^Repeat \d$/).map((e) => e.textContent)).toEqual(['Repeat 1', 'Repeat 2', 'Repeat 3']);
  expect(screen.getAllByRole('button')).toHaveLength(11);
  await userEvent.click(screen.getAllByRole('button')[4]);
  expect(onCellClick).toHaveBeenCalledWith(4);
});
