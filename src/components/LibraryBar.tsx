import type { ReactNode } from 'react';
import type { Composition } from '../domain/composition';
import { useLibrary } from '../store/library';
import { PRESETS } from '../store/presets';
import styles from './LibraryBar.module.css';

export function LibraryBar({ current, ownLabel, onSelect, actions }: {
  current: Composition; ownLabel: string; onSelect(c: Composition): void; actions?: ReactNode;
}) {
  const { items, error } = useLibrary();
  const all = [...PRESETS, ...items];
  const known = all.some((c) => c.id === current.id);
  const options = (list: Composition[]) => list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>);
  return (
    <div className={styles.bar}>
      <label className={styles.pick}>
        <span>Composition</span>
        <select className="field" value={current.id} onChange={(e) => onSelect(all.find((c) => c.id === e.target.value)!)}>
          {!known && <option value={current.id}>{current.name}</option>}
          <optgroup label="Defaults">{options(PRESETS)}</optgroup>
          {items.length > 0 && <optgroup label={ownLabel}>{options(items)}</optgroup>}
        </select>
      </label>
      {actions}
      {error && <p role="alert" className="error-text">{error}</p>}
    </div>
  );
}
