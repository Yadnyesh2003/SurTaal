import { useId, type ReactNode } from 'react';
import { useLehraEditor } from '../store/lehraEditor';
import styles from './LehraNotation.module.css';

/** The lehra as text. `recorded` is shown in its place during a recording. */
export function LehraNotation({ recorded, compact, onLoaded, children }: {
  recorded: string | null;
  /** One line, for full screen. `children` come before the field. */
  compact?: boolean;
  onLoaded?(): void;
  children?: ReactNode;
}) {
  const { draft, readOnly, text, error, setText, loadText } = useLehraEditor();
  const id = useId();
  const busy = recorded !== null;
  return (
    <div className={compact ? styles.compact : undefined}>
      {!readOnly && (
        <form className={styles.text} onSubmit={(e) => { e.preventDefault(); if (loadText()) onLoaded?.(); }}>
          <label htmlFor={id} className={compact ? 'sr-only' : undefined}>Notation</label>
          <p id={`${id}-hint`} className={compact ? 'sr-only' : styles.hint}>S r R g G M M' P d D n N. Write ,N for the lower octave, S' for the upper, - to hold, and [S R] for two notes in one matra.</p>
          <div className={styles.line}>
            {children}
            <input
              id={id} className="field" value={recorded ?? text ?? draft.notation} disabled={busy} aria-invalid={!!error} aria-describedby={`${id}-hint ${id}-error`}
              autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="btn" disabled={text === null || busy}>Load into grid</button>
          </div>
        </form>
      )}
      <p id={`${id}-error`} role="alert" className={`error-text ${styles.error}`}>{error}</p>
    </div>
  );
}
