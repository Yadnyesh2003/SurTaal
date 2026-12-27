import { useState } from 'react';

/** A number field that applies its value on Enter or when left, so typing is never interrupted. */
export function NumberField({ label, value, min, max, onCommit }: {
  label: string; value: number; min: number; max: number; onCommit(n: number): void;
}) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null && text.trim() !== '') onCommit(Number(text));
    setText(null);
  };
  return (
    <input
      type="number" aria-label={label} className="field" style={{ width: '5em' }} min={min} max={max}
      value={text ?? value}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  );
}
