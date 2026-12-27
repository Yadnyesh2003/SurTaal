import { useCallback, useEffect, useRef, useState } from 'react';

const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'];

/** Keeps the playing row in view until the user scrolls by hand. */
export function useFollow(active: boolean) {
  const [following, setFollowing] = useState(true);
  const target = useRef<Element | null>(null);
  const on = useRef(true);

  const change = useCallback((next: boolean) => {
    on.current = next;
    setFollowing(next);
  }, []);
  const scroll = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (!active) return;
    change(true);
    const pause = () => change(false);
    const onKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.includes(e.key) && !(e.target as Element).closest?.('input, textarea, select, [role=dialog]')) pause();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.clientX >= document.documentElement.clientWidth && document.documentElement.clientWidth > 0) pause(); // the scroll bar
    };
    const onInput = (e: Event) => {
      if (e.target instanceof HTMLTextAreaElement) pause();
    };
    window.addEventListener('input', onInput);
    window.addEventListener('wheel', pause, { passive: true });
    window.addEventListener('touchmove', pause, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('input', onInput);
      window.removeEventListener('wheel', pause);
      window.removeEventListener('touchmove', pause);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [active, change]);

  const followTo = useCallback((el: Element) => {
    if (target.current === el) return;
    target.current = el;
    if (on.current) scroll();
  }, []);
  const resume = useCallback(() => {
    change(true);
    scroll();
  }, [change]);
  return { following, followTo, resume };
}
