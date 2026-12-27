import { act, fireEvent, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useFollow } from './useFollow';

const setup = (active = true) => {
  const el = document.createElement('div');
  el.scrollIntoView = vi.fn();
  return { el, ...renderHook(() => useFollow(active)) };
};

it('scrolls to the row until the user scrolls', () => {
  const { el, result } = setup();
  act(() => result.current.followTo(el));
  expect(el.scrollIntoView).toHaveBeenCalledTimes(1);
  fireEvent.scroll(window);
  expect(result.current.following).toBe(true);
  fireEvent.wheel(window);
  expect(result.current.following).toBe(false);
  act(() => result.current.followTo(el));
  expect(el.scrollIntoView).toHaveBeenCalledTimes(1);
  act(() => result.current.resume());
  expect(result.current.following).toBe(true);
  expect(el.scrollIntoView).toHaveBeenCalledTimes(2);
});
it.each([['touch', () => fireEvent.touchMove(window)], ['Page Down', () => fireEvent.keyDown(document.body, { key: 'PageDown' })]])(
  'pauses on %s', (_n, action) => {
    const { result } = setup();
    action();
    expect(result.current.following).toBe(false);
  });
it('ignores arrow keys inside a control', () => {
  const { result } = setup();
  const input = document.body.appendChild(document.createElement('input'));
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  expect(result.current.following).toBe(true);
  input.remove();
});
it('does not pause while nothing plays, and follows again on the next start', () => {
  const { result, rerender } = renderHook(({ on }) => useFollow(on), { initialProps: { on: false } });
  fireEvent.wheel(window);
  expect(result.current.following).toBe(true);
  rerender({ on: true });
  fireEvent.wheel(window);
  expect(result.current.following).toBe(false);
  rerender({ on: false });
  rerender({ on: true });
  expect(result.current.following).toBe(true);
});
it('pauses while the user writes', () => {
  const { result } = setup();
  const area = document.body.appendChild(document.createElement('textarea'));
  fireEvent.input(area, { target: { value: 'dha' } });
  expect(result.current.following).toBe(false);
  area.remove();
});
