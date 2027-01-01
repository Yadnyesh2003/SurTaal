import { memo, useMemo } from 'react';
import type { Section } from '../domain/composition';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { Pad, TaalGrid } from './TaalGrid';

type Props = { section: Section; taal: Taal; onCellClick?: (index: number) => void; selectedIndex?: number | null };

const REST = 'S';
const isRest = (word: string) => word === REST;

export const BolGrid = memo(function BolGrid({ section, taal, onCellClick, selectedIndex }: Props) {
  const phrase = useMemo(() => parseSection(section, taal).cells, [section, taal]);
  if (phrase.length === 0) return <p className="muted">No bols yet</p>;

  const repeat = section.repeat ?? 1;
  return (
    <TaalGrid
      taal={taal} count={phrase.length * repeat}
      noteAt={(index) => (repeat > 1 && index % phrase.length === 0 ? `Repeat ${index / phrase.length + 1}` : null)}
      pad={(index) => {
        const parts = phrase[index % phrase.length].strokes.map((s) => s ?? REST);
        return (
          <Pad
            key={index} id={`${section.id}:${index}`} matra={(index % taal.matras) + 1} parts={parts} quiet={isRest} spoken={parts.join(' ')}
            selected={selectedIndex === index} onClick={onCellClick && index < phrase.length ? () => onCellClick(index) : undefined}
          />
        );
      }}
    />
  );
});
