import type { ReactNode } from 'react';
import type { Composition } from '../domain/composition';
import { useLibrary } from '../store/library';
import { PRESETS } from '../store/presets';
import styles from './LibraryBar.module.css';

export function LibraryBar({ current, ownLabel, emptyHint, readOnly, onSelect, actions }: {
  current: Composition; ownLabel: string; emptyHint: string; readOnly?: boolean; onSelect(c: Composition): void; actions?: ReactNode;
}) {
  const { items, error } = useLibrary();
  const all = [...PRESETS, ...items];
  const known = all.some((c) => c.id === current.id);
  const options = (list: Composition[]) => list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>);
  return (
    <section aria-label="Library" className={`card ${styles.bar}`}>
      <div className={styles.pick}>
        <label>
          <span>Composition</span>
          <select className="field" value={current.id} onChange={(e) => onSelect(all.find((c) => c.id === e.target.value)!)}>
            {!known && <option value={current.id}>{current.name}</option>}
            <optgroup label="Defaults">{options(PRESETS)}</optgroup>
            {items.length > 0 && <optgroup label={ownLabel}>{options(items)}</optgroup>}
          </select>
        </label>
        {readOnly && <span className="tag">Read-only default</span>}
      </div>
      {actions && <div role="group" aria-label="Item actions" className={styles.actions}>{actions}</div>}
      {items.length === 0 && !error && <p className="muted">{emptyHint}</p>}
      {error && <p role="alert" className="error-text">{error}</p>}
    </section>
  );
}
