import type { KeyMode } from '../store/keyboard';
import styles from './KeyModes.module.css';

const MODES: [KeyMode, string][] = [['write-play', 'Write and play'], ['write', 'Write only'], ['play', 'Play only']];

export const KeyModes = ({ mode, onChange }: { mode: KeyMode; onChange(mode: KeyMode): void }) => (
  <fieldset className={styles.modes}>
    <legend className="sr-only">What the keys do</legend>
    {MODES.map(([value, label]) => (
      <label key={value}>
        <input type="radio" name="key-mode" checked={mode === value} onChange={() => onChange(value)} />
        {label}
      </label>
    ))}
  </fieldset>
);
