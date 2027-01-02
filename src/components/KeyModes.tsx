import type { KeyMode } from '../store/keyboard';
import styles from './KeyModes.module.css';

const MODES: [KeyMode, string][] = [['write-play', 'Write and play'], ['write', 'Write only'], ['play', 'Play only']];

type Props = { mode: KeyMode; onChange(mode: KeyMode): void; /** As a menu. */ compact?: boolean };

export const KeyModes = ({ mode, onChange, compact }: Props) => compact ? (
  <select className="field" aria-label="What the keys do" value={mode} onChange={(e) => onChange(e.target.value as KeyMode)}>
    {MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
  </select>
) : (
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
