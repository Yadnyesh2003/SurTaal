import { useState } from 'react';
import { LibraryBar } from '../components/LibraryBar';
import { useLibrary } from '../store/library';
import { isPreset, PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';

const FROM_INSTRUCTOR = 'From your instructor';

/** View and play only. */
export function Student() {
  const { items, error } = useLibrary();
  const [chosen, setChosen] = useState(PRESETS[0]);
  const latest = items.find((i) => i.id === chosen.id);
  const removed = !latest && !isPreset(chosen.id);
  const current = latest ?? chosen;
  return (
    <PracticeView
      composition={current} savedLehras={FROM_INSTRUCTOR}
      toolbar={
        <>
          <LibraryBar
            current={current} error={error} groups={[{ label: 'Defaults', items: PRESETS }, { label: FROM_INSTRUCTOR, items }]}
            hint={items.length === 0 && 'Items an instructor saves in this browser also appear here.'}
            onSelect={(id) => setChosen([...PRESETS, ...items].find((c) => c.id === id)!)}
          />
          {removed && <p role="status" className="card">This item was removed by the instructor.</p>}
        </>
      }
    />
  );
}
