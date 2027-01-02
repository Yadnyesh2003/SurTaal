import { useEffect, useRef } from 'react';
import { LEHRA_KEYS } from '../domain/lehraKeys';
import { keyLabel, useLehraKeys, type LehraKeyHandlers } from '../hooks/useLehraKeys';
import styles from './Harmonium.module.css';

const OCTAVES = [['Lower', 0], ['Middle', 12], ['Upper', 24]] as const;
const whitesBefore = (semitone: number) => LEHRA_KEYS.filter((k) => !k.black && k.semitone < semitone).length;

/** The lehra keys as on a harmonium. */
export function Harmonium({ fill, ...handlers }: LehraKeyHandlers & { fill?: boolean }) {
  const buttonProps = useLehraKeys(handlers);
  const keys = useRef<HTMLDivElement>(null);
  const scrollTo = (semitone: number) => {
    const box = keys.current!;
    box.scrollTo?.({ left: (box.scrollWidth * whitesBefore(semitone)) / whitesBefore(99) });
  };
  useEffect(() => scrollTo(12), [fill]);

  return (
    <div className={fill ? styles.fill : undefined}>
      <div className={styles.octaves} role="group" aria-label="Show octave">
        {OCTAVES.map(([name, from]) => <button key={name} type="button" className="btn" onClick={() => scrollTo(from)}>{name}</button>)}
      </div>
      <div ref={keys} className={styles.scroller}>
        <div className={styles.keys} role="group" aria-label="Harmonium keys" style={{ '--whites': whitesBefore(99) } as React.CSSProperties}>
          {LEHRA_KEYS.map((k) => (
            <button
              key={k.semitone} type="button" className={`${styles.key} ${k.black ? styles.black : ''}`}
              style={{ '--at': whitesBefore(k.semitone) } as React.CSSProperties} {...buttonProps(k)}
            >
              <span className="sr-only">{keyLabel(k)}</span>
              <span aria-hidden="true">{k.word}</span>
              <kbd aria-hidden="true">{k.shift && '⇧'}{k.key.toUpperCase()}</kbd>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
