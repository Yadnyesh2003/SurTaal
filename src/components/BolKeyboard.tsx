import { useEffect, useRef } from 'react';
import { KEYMAP, type BolKey } from '../domain/keymap';
import { useEditor } from '../store/editor';
import { useKeyboard, type KeyMode } from '../store/keyboard';
import { pressBolKey, pressDelete } from './NotationInput';
import styles from './BolKeyboard.module.css';

const MODES: [KeyMode, string][] = [['write-play', 'Write and play'], ['write', 'Write only'], ['play', 'Play only']];
const GROUPS: [BolKey['group'], string][] = [
  ['open', 'Open bols'], ['finger', 'Finger bols'], ['symbol', 'Joining bols'], ['compound', 'Suggestions'],
];

/** Docked at the bottom of the instructor page while switched on. */
export function BolKeyboard() {
  const { on, mode, field } = useKeyboard();
  const panel = useRef<HTMLElement>(null);
  const handled = useRef(false);

  // Lets the page scroll far enough to show what is behind the panel.
  useEffect(() => {
    const root = document.documentElement.style;
    const measure = () => root.setProperty('--keyboard-height', `${panel.current?.offsetHeight ?? 0}px`);
    measure();
    if (!panel.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(panel.current);
    return () => {
      observer.disconnect();
      root.removeProperty('--keyboard-height');
    };
  }, [on]);

  if (!on) return null;
  const line = field?.isConnected ? field : null;
  // A mouse acts on press, so the sound is immediate. A finger acts when lifted, so
  // that a swipe only scrolls. Keyboards and screen readers send a click alone.
  const press = (action: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      handled.current = e.pointerType !== 'touch' && e.button === 0;
      if (handled.current) action();
    },
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(), // keeps the caret in the line
    onClick: (e: React.MouseEvent) => {
      if (!handled.current || e.detail === 0) action();
      handled.current = false;
    },
  });
  return (
    <section ref={panel} aria-label="Bol keyboard panel" className={styles.panel}>
      <div className={styles.top}>
        <fieldset className={styles.modes}>
          <legend className="sr-only">What the keys do</legend>
          {MODES.map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="key-mode" checked={mode === value} onChange={() => useKeyboard.setState({ mode: value })} />
              {label}
            </label>
          ))}
        </fieldset>
        <span className="muted">{line ? `Writing in ${line.getAttribute('aria-label')!.replace(/ bols$/, '')}` : 'Choose a line to write in'}</span>
        <button type="button" className="btn" disabled={!line} {...press(pressDelete)}>Delete last</button>
        <button type="button" className="btn" disabled={!line} onClick={() => useEditor.getState().load(line!.dataset.section!)}>Load</button>
        <button type="button" className="btn" onClick={() => useKeyboard.setState({ on: false })}>Close</button>
      </div>
      <div className={styles.groups}>
        {GROUPS.map(([group, title]) => (
          <div key={group} role="group" aria-label={title} className={styles.group}>
            <h3>{title}</h3>
            <div className={styles.keys}>
              {KEYMAP.filter((k) => k.group === group).map((k) => (
                <button key={k.key} type="button" className={styles.key} {...press(() => pressBolKey(k))}>
                  <span className="sr-only">{`${k.label}, key ${k.key.toUpperCase()}`}</span>
                  <span aria-hidden="true">{k.label}</span>
                  <kbd aria-hidden="true">{k.key.toUpperCase()}</kbd>
                  {group === 'compound' && <span className={styles.strokes}>{k.insert}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
