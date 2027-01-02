import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { findLehraKey, type LehraKey } from '../domain/lehraKeys';

const FIELDS = 'input:not([type=radio], [type=range]), textarea, select, [role=dialog], dialog';
const TAP = 400; // ms a note sounds when there is no moment of letting go

export type LehraKeyHandlers = {
  /** Sounds or writes a key, and returns what to do when it is let go. */
  onPress(key: LehraKey): () => void;
  onHold(): void;
  onDelete(): void;
};

/**
 * Plays the lehra keys from the screen and the laptop, for as long as each is held.
 * With `scrolls`, a finger acts when lifted, so that a swipe over the keys only scrolls.
 */
export function useLehraKeys({ onPress, onHold, onDelete }: LehraKeyHandlers, scrolls = false) {
  const [down, setDown] = useState<ReadonlySet<number>>(new Set());
  const held = useRef(new Map<string, { semitone: number; release(): void }>()); // by pointer or laptop key
  const pressed = useRef(false); // the pointer has done what the click that follows would do

  const show = () => setDown(new Set([...held.current.values()].map((h) => h.semitone)));
  const press = (id: string, key: LehraKey) => {
    letGo(id);
    held.current.set(id, { semitone: key.semitone, release: onPress(key) });
    show();
  };
  const letGo = (id: string) => {
    held.current.get(id)?.release();
    if (held.current.delete(id)) show();
  };

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.(FIELDS)) return;
    if (e.key === '-') onHold();
    else if (e.key === 'Backspace') onDelete();
    else {
      const key = findLehraKey(e.key, e.shiftKey);
      if (!key) return;
      if (!e.repeat) press(e.code, key);
    }
    e.preventDefault();
  });
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => letGo(e.code));
  const letAllGo = useEffectEvent(() => [...held.current.keys()].forEach(letGo));
  useEffect(() => {
    const keyDown = (e: KeyboardEvent) => onKeyDown(e);
    const keyUp = (e: KeyboardEvent) => onKeyUp(e);
    const blur = () => letAllGo(); // the release may happen in another window
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      for (const h of held.current.values()) h.release();
      held.current.clear();
    };
  }, []);

  const release = (e: React.PointerEvent) => letGo(`pointer ${e.pointerId}`);
  /** For the button of a key. */
  const buttonProps = (key: LehraKey) => ({
    'data-down': down.has(key.semitone) || undefined,
    onPointerDown(e: React.PointerEvent) {
      pressed.current = e.button === 0 && !(scrolls && e.pointerType === 'touch');
      if (!pressed.current) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      press(`pointer ${e.pointerId}`, key);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick(e: React.MouseEvent) {
      if (pressed.current && e.detail !== 0) return;
      press('click', key); // a lifted finger, Enter or a screen reader
      setTimeout(() => letGo('click'), TAP);
    },
  });
  return buttonProps;
}

export const keyLabel = (k: LehraKey) => `${k.name}, key ${k.shift ? 'Shift ' : ''}${k.key.toUpperCase()}`;
