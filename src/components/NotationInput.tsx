import { useId, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { engine } from '../audio/engine';
import { STRUCTURES, type CompositionType, type Section } from '../domain/composition';
import { deleteToken, findKey, insertToken, type BolKey } from '../domain/keymap';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { useEditor } from '../store/editor';
import { useKeyboard } from '../store/keyboard';
import styles from './NotationInput.module.css';

const HINTS: Record<number, string> = {
  1: 'One bol per box, for example | dha dha ti te |',
  2: 'Two bols per box, for example | [dha dha] [ti te] |',
  4: 'Four bols per box, for example | [dha ti ra ke] |',
};

/** Rewrites the text of a line and keeps its caret in place. */
function edit(field: HTMLTextAreaElement, change: (text: string, caret: number) => { text: string; caret: number }) {
  const { value, selectionStart, selectionEnd } = field;
  const next = change(value.slice(0, selectionStart) + value.slice(selectionEnd), selectionStart);
  flushSync(() => useEditor.getState().setText(field.dataset.section!, next.text));
  field.setSelectionRange(next.caret, next.caret);
}

const currentField = () => {
  const { field } = useKeyboard.getState();
  return field?.isConnected ? field : null;
};

/** Does what a bol key does in the current mode, from the screen or the laptop. */
export function pressBolKey(key: BolKey): void {
  const { mode } = useKeyboard.getState();
  const field = currentField();
  if (mode !== 'write' && key.bol) void engine.playBol(key.bol).catch(() => {});
  if (mode !== 'play' && field) edit(field, (text, caret) => insertToken(text, caret, key.insert));
}

export function pressDelete(): void {
  const field = currentField();
  if (!field) return;
  const selected = field.selectionStart !== field.selectionEnd;
  edit(field, (text, caret) => (selected ? { text, caret } : deleteToken(text, caret)));
}

export function NotationInput({ section, taal, type }: { section: Section; taal: Taal; type: CompositionType }) {
  const typed = useEditor((s) => s.texts[section.id]);
  const errors = useEditor((s) => s.errors[section.id]);
  const { setText, load } = useEditor.getState();
  const on = useKeyboard((s) => s.on);
  const id = useId();
  const issues = errors ?? (typed === undefined ? parseSection(section, taal).issues : []);
  const text = typed ?? section.notation;
  const density = STRUCTURES[type].find((p) => p.kind === section.kind)!.density;

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && (on || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      load(section.id);
      return;
    }
    if (!on) return;
    // On some layouts brackets need AltGr, which browsers report as Ctrl+Alt.
    const altGr = e.ctrlKey && e.altKey;
    if ((e.ctrlKey || e.metaKey || e.altKey) && !altGr) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      pressDelete();
    } else if (e.key.length === 1 && e.key !== ' ') {
      e.preventDefault();
      const key = findKey(e.key);
      if (key && !e.repeat) pressBolKey(key);
    }
  };

  return (
    <div className={styles.wrap}>
      <label htmlFor={id}>{section.title} bols</label>
      <p id={`${id}-hint`} className={styles.hint}>{HINTS[density]}</p>
      <textarea
        className={`field ${styles.text}`} rows={Math.min(6, Math.max(2, text.split('\n').length))}
        id={id} aria-invalid={!!errors} aria-describedby={`${id}-hint ${id}-issues`}
        data-section={section.id} data-title={section.title} value={text}
        inputMode={on ? 'none' : 'text'} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={(e) => setText(section.id, e.target.value)}
        onFocus={(e) => useKeyboard.setState({ field: e.currentTarget })}
        onKeyDown={onKeyDown}
      />
      <div className={styles.row}>
        <button type="button" className="btn btn-primary" disabled={typed === undefined} onClick={() => load(section.id)}>Load bols into grid</button>
        <button
          type="button" role="switch" aria-checked={on} className={`btn ${styles.switch}`} aria-label="Bol keyboard"
          onClick={(e) => {
            const field = e.currentTarget.closest(`.${styles.wrap}`)!.querySelector('textarea')!;
            useKeyboard.setState({ on: !on, field });
            // Focus again after the change, so that phones hide or show their own keyboard.
            field.blur();
            requestAnimationFrame(() => field.focus());
          }}
        >
          Bol keyboard: {on ? 'on' : 'off'}
        </button>
      </div>
      <ul id={`${id}-issues`} className={styles.issues} aria-live="polite">
        {issues.map((issue, i) => (
          <li key={i} className={issue.severity === 'error' ? 'error-text' : styles.warning}>{issue.message}</li>
        ))}
      </ul>
    </div>
  );
}
