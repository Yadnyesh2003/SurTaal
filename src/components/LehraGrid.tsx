import { useState } from 'react';
import { HOLD } from '../domain/lehra';
import type { Taal } from '../domain/taals';
import { usePlayhead } from '../hooks/usePlayhead';
import { Pad, TaalGrid } from './TaalGrid';

const EMPTY = '·';
const isQuiet = (word: string) => word === HOLD || word === EMPTY;
const spoken = (word: string) => (word === HOLD ? 'hold' : word === EMPTY ? 'empty' : word);

/** One cycle of a lehra. The matra being heard is marked. */
export function LehraGrid({ cells, taal, selected, onSelect }: {
  cells: string[][]; taal: Taal; selected?: number; onSelect?(matra: number): void;
}) {
  const [heard, setHeard] = useState<number | null>(null);
  usePlayhead((head) => setHeard(head ? head.matra - 1 : null));
  return (
    <TaalGrid
      taal={taal} count={taal.matras}
      pad={(i) => {
        const parts = cells[i] ?? [EMPTY];
        return (
          <Pad
            key={i} id={`lehra:${i}`} matra={i + 1} parts={parts} quiet={isQuiet} spoken={parts.map(spoken).join(' ')}
            selected={selected === i} active={heard === i} onClick={onSelect && (() => onSelect(i))}
          />
        );
      }}
    />
  );
}
