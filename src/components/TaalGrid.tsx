import { Fragment, type ReactNode } from 'react';
import type { Mark, Taal } from '../domain/taals';
import styles from './TaalGrid.module.css';

const markName = (mark: Mark) => (mark === 'X' ? 'sam' : mark === '0' ? 'khali' : `taali ${mark}`);
const markLabel = (mark: Mark) => (mark === 'X' ? 'Sam' : mark === '0' ? 'Khali' : 'Taali');

/** Lays out pads by avartan and vibhag. `noteAt` may add a word to the heading above a pad. */
export function TaalGrid({ taal, count, pad, noteAt }: {
  taal: Taal; count: number; pad(index: number): ReactNode; noteAt?(index: number): string | null;
}) {
  const rows = Array.from({ length: Math.ceil(count / taal.matras) }, (_, r) => r * taal.matras);
  return (
    <div className={styles.grid}>
      {rows.map((from) => {
        let start = from;
        const shown = Math.min(taal.matras, count - from);
        return (
          <div key={from} data-row className={styles.row}>
            {taal.vibhags.map((size, v) => {
              const first = start;
              start += size;
              const indexes = Array.from({ length: Math.max(0, Math.min(size, count - first)) }, (_, i) => first + i);
              if (indexes.length === 0) return null;
              const notes = indexes.flatMap((i) => noteAt?.(i) ?? []);
              return (
                <div
                  key={v} role="group" aria-label={`Vibhag ${v + 1}, ${markName(taal.marks[v])}`} data-vibhag data-mark={taal.marks[v]} data-wide={size > 2 || undefined}
                  className={styles.vibhag} style={{ '--beats': indexes.length } as React.CSSProperties}
                >
                  <div className={styles.head}>
                    <span className={styles.mark} aria-hidden="true">{taal.marks[v]}</span>
                    <span aria-hidden="true">{markLabel(taal.marks[v])}</span>
                    {notes.map((n) => <span key={n} className={styles.repeat}>{n}</span>)}
                  </div>
                  <div className={styles.cells}>{indexes.map(pad)}</div>
                </div>
              );
            })}
            {shown < taal.matras && <div className={styles.spacer} style={{ flexGrow: taal.matras - shown }} />}
          </div>
        );
      })}
    </div>
  );
}

/** One matra. `parts` are shown as pills when there are several; `quiet` ones are rests or holds. */
export function Pad({ id, matra, parts, quiet, spoken, selected, active, onClick }: {
  id: string; matra: number; parts: string[]; quiet(part: string): boolean; spoken: string;
  selected?: boolean; active?: boolean; onClick?(): void;
}) {
  const props = {
    'data-cell': id,
    'data-selected': selected || undefined,
    ...(active && { 'data-active': '', 'aria-current': true as const }),
    className: `${styles.cell} ${parts.every(quiet) ? styles.rest : ''}`,
  };
  const content = (
    <>
      <span className="sr-only">{`Matra ${matra}, ${spoken}`}</span>
      <span className={styles.matra} aria-hidden="true">{matra}</span>
      <span className={styles.bols} aria-hidden="true" data-strokes={parts.length}>
        {parts.length === 1 ? parts[0] : parts.map((p, i) => (
          <Fragment key={i}>{i > 0 && ' '}<span className={styles.sub} data-rest={quiet(p) || undefined}>{p}</span></Fragment>
        ))}
      </span>
    </>
  );
  return onClick ? <button type="button" {...props} onClick={onClick}>{content}</button> : <div {...props}>{content}</div>;
}
