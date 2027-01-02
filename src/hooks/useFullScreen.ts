import { useEffect, useEffectEvent, useRef, useState } from 'react';

type Lockable = ScreenOrientation & { lock?(to: 'landscape'): Promise<void> };
const MENUS = 'select, [role=dialog], dialog';

/** Gives back what was asked of the browser. */
function release(): void {
  try {
    screen.orientation?.unlock?.();
  } catch { /* never locked */ }
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}

/**
 * Full screen for a part of the page, which the caller lays over the rest while `full`.
 * The browser is asked to hide its own bars, and a phone to turn to landscape. Where it
 * refuses, as on iPhones, the part still fills the window.
 */
export function useFullScreen() {
  const [full, setFull] = useState(false);
  const wanted = useRef(false);

  const exit = () => {
    wanted.current = false;
    setFull(false);
    release();
  };
  const enter = async () => {
    wanted.current = true;
    setFull(true);
    try {
      // The whole page, so that menus and messages stay visible.
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (wanted.current && window.matchMedia('(pointer: coarse)').matches) await (screen.orientation as Lockable).lock?.('landscape');
    } catch { /* not allowed here */ }
    if (!wanted.current) release(); // left again before the browser was ready
  };

  const onChange = useEffectEvent(() => { if (!document.fullscreenElement) exit(); }); // Escape, or Back on a phone
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !(e.target as Element).closest?.(MENUS)) exit();
  });
  useEffect(() => {
    if (!full) return;
    const change = () => onChange();
    const key = (e: KeyboardEvent) => onKey(e);
    const root = document.documentElement.style;
    root.overflow = 'hidden';
    document.addEventListener('fullscreenchange', change);
    window.addEventListener('keydown', key);
    return () => {
      root.overflow = '';
      document.removeEventListener('fullscreenchange', change);
      window.removeEventListener('keydown', key);
    };
  }, [full]);
  useEffect(() => () => {
    if (!wanted.current) return;
    wanted.current = false;
    release();
  }, []);

  return { full, enter: () => void enter(), exit };
}
