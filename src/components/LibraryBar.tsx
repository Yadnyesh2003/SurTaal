import type { ReactNode } from 'react';
import styles from './LibraryBar.module.css';

type Item = { id: string; name: string };

export function LibraryBar({ label = 'Composition', current, groups, hint, error, readOnly, onSelect, actions }: {
  label?: string;
  current: Item;
  /** Empty groups are left out. */
  groups: { label: string; items: Item[] }[];
  hint?: string | false;
  error: string | null;
  readOnly?: boolean;
  onSelect(id: string): void;
  actions?: ReactNode;
}) {
  const known = groups.some((g) => g.items.some((i) => i.id === current.id));
  return (
    <section aria-label="Library" className={`card ${styles.bar}`}>
      <div className={styles.pick}>
        <label>
          <span>{label}</span>
          <select className="field" value={current.id} onChange={(e) => onSelect(e.target.value)}>
            {!known && <option value={current.id}>{current.name}</option>}
            {groups.map((g) => g.items.length > 0 && (
              <optgroup key={g.label} label={g.label}>{g.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
            ))}
          </select>
        </label>
        {readOnly && <span className="tag">Read-only default</span>}
      </div>
      {actions && <div role="group" aria-label="Item actions" className={styles.actions}>{actions}</div>}
      {hint && !error && <p className="muted">{hint}</p>}
      {error && <p role="alert" className="error-text">{error}</p>}
    </section>
  );
}
