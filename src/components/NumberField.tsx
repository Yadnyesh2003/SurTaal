import { useEffect, useId, useState } from 'react';
import styles from './NumberField.module.css';

/** A number field that applies its value on Enter or when left, so typing is never interrupted. */
export function NumberField({ label, value, min, max, onCommit }: {
  label: string; value: number; min: number; max: number; onCommit(n: number): void;
}) {
  const [text, setText] = useState<string | null>(null);
  const [corrected, setCorrected] = useState(false);
  const noteId = useId();
  useEffect(() => {
    if (!corrected) return;
    const timer = setTimeout(() => setCorrected(false), 6000);
    return () => clearTimeout(timer);
  }, [corrected]);
  const commit = () => {
    if (text !== null && text.trim() !== '') {
      const n = Number(text);
      setCorrected(n < min || n > max);
      onCommit(n);
    }
    setText(null);
  };
  return (
    <span className={styles.wrap}>
      <input
        type="number" aria-label={label} aria-describedby={noteId} className="field" min={min} max={max}
        value={text ?? value}
        onChange={(e) => { setText(e.target.value); setCorrected(false); }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      <span id={noteId} role="status" className={styles.note}>{corrected && `Use ${min} to ${max}`}</span>
    </span>
  );
}
