import type { Taal } from '../domain/taals';
import styles from './BeatStrip.module.css';

/** One dot for each matra of the cycle, grouped by vibhag. The matra readout says the same in text. */
export function BeatStrip({ taal, matra }: { taal: Taal; matra: number | null }) {
  let count = 0;
  return (
    <div className={styles.strip} aria-hidden="true" data-testid="beats">
      {taal.vibhags.map((size, v) => (
        <div key={v} className={styles.vibhag} data-mark={taal.marks[v]} style={{ flexGrow: size }}>
          {Array.from({ length: size }, (_, i) => {
            const n = ++count;
            return (
              <span
                key={n} className={styles.beat} data-first={i === 0 || undefined}
                data-past={(matra !== null && n < matra) || undefined} data-now={n === matra || undefined}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
