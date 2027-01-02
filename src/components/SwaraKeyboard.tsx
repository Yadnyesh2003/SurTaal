import { LEHRA_KEYS } from '../domain/lehraKeys';
import { keyLabel, useLehraKeys, type LehraKeyHandlers } from '../hooks/useLehraKeys';
import styles from './SwaraKeyboard.module.css';

const OCTAVES = ['Lower octave', 'Middle octave', 'Upper octave'];

/** The lehra keys as plain buttons, like the bol keyboard. */
export function SwaraKeyboard({ canWrite, fill, ...handlers }: LehraKeyHandlers & { canWrite: boolean; fill?: boolean }) {
  const buttonProps = useLehraKeys(handlers, !fill);
  return (
    <div className={`${styles.groups} ${fill ? styles.fill : ''}`}>
      {OCTAVES.map((title, octave) => (
        <div key={title} role="group" aria-label={title} className={styles.group}>
          <h3>{title}</h3>
          <div className={styles.keys}>
            {LEHRA_KEYS.filter((k) => Math.floor(k.semitone / 12) === octave).map((k) => (
              <button key={k.semitone} type="button" className={styles.key} {...buttonProps(k)}>
                <span className="sr-only">{keyLabel(k)}</span>
                <span aria-hidden="true">{k.word}</span>
                <kbd aria-hidden="true">{k.shift && '⇧'}{k.key.toUpperCase()}</kbd>
              </button>
            ))}
            {octave === 2 && (
              <button type="button" className={`${styles.key} ${styles.hold}`} disabled={!canWrite} onClick={handlers.onHold}>
                <span>Hold</span><kbd aria-hidden="true">-</kbd>
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
