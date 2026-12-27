import { memo, useMemo } from 'react';
import type { Section } from '../domain/composition';
import type { Cell } from '../domain/notation';
import type { Mark, Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import styles from './BolGrid.module.css';

type Props = { section: Section; taal: Taal; onCellClick?: (index: number) => void; selectedIndex?: number | null };

const markName = (mark: Mark) => (mark === 'X' ? 'sam' : mark === '0' ? 'khali' : `tali ${mark}`);

export const BolGrid = memo(function BolGrid({ section, taal, onCellClick, selectedIndex }: Props) {
  const phrase = useMemo(() => parseSection(section, taal).cells, [section, taal]);
  if (phrase.length === 0) return <p className="muted">No bols yet</p>;

  const repeat = section.repeat ?? 1;
  const cells = Array.from({ length: repeat }, () => phrase).flat();
  const rows = Array.from({ length: Math.ceil(cells.length / taal.matras) }, (_, r) => r * taal.matras);

  const box = (cell: Cell, index: number) => {
    const isRest = cell.strokes.every((s) => s === null);
    const props = {
      'data-cell': `${section.id}:${index}`,
      'data-selected': selectedIndex === index || undefined,
      className: `${styles.cell} ${isRest ? styles.rest : ''}`,
    };
    const content = (
      <>
        <span className={styles.matra}><span className="sr-only">Matra </span>{(index % taal.matras) + 1}<span className="sr-only">, </span></span>
        <span className={styles.bols} data-strokes={cell.strokes.length}>{cell.strokes.map((s) => s ?? 'S').join(' ')}</span>
      </>
    );
    return onCellClick && index < phrase.length
      ? <button key={index} type="button" aria-label={`Matra ${(index % taal.matras) + 1}, ${cell.strokes.map((x) => x ?? 'S').join(' ')}`} {...props} onClick={() => onCellClick(index)}>{content}</button>
      : <div key={index} {...props}>{content}</div>;
  };

  return (
    <div className={styles.grid}>
      {rows.map((from) => {
        let start = from;
        const shown = Math.min(taal.matras, cells.length - from);
        return (
          <div key={from} data-row className={styles.row}>
            {taal.vibhags.map((size, v) => {
              const first = start;
              const part = cells.slice(first, first + size);
              start += size;
              if (part.length === 0) return null;
              const marks = part.flatMap((_, i) => {
                const n = (first + i) / phrase.length;
                return repeat > 1 && Number.isInteger(n) ? [n + 1] : [];
              });
              return (
                <div
                  key={v} role="group" aria-label={`Vibhag ${v + 1}, ${markName(taal.marks[v])}`} data-vibhag data-wide={size > 2 || undefined}
                  className={styles.vibhag} style={{ '--beats': part.length } as React.CSSProperties}
                >
                  <div className={styles.head}>
                    <span className={styles.mark} aria-hidden="true">{taal.marks[v]}</span>
                    {marks.map((n) => <span key={n} className={styles.repeat}>{`Repeat ${n}`}</span>)}
                  </div>
                  <div className={styles.cells}>{part.map((cell, i) => box(cell, first + i))}</div>
                </div>
              );
            })}
            {shown < taal.matras && <div className={styles.spacer} style={{ flexGrow: taal.matras - shown }} />}
          </div>
        );
      })}
    </div>
  );
});
