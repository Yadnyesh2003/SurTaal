import { useState } from 'react';
import { LibraryBar } from '../components/LibraryBar';
import { useLibrary } from '../store/library';
import { isPreset, PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';

/** View and play only. */
export function Student() {
  const items = useLibrary((s) => s.items);
  const [chosen, setChosen] = useState(PRESETS[0]);
  const latest = items.find((i) => i.id === chosen.id);
  const removed = !latest && !isPreset(chosen.id);
  const current = latest ?? chosen;
  return (
    <PracticeView
      page="Student"
      composition={current}
      toolbar={
        <>
          <LibraryBar current={current} ownLabel="From your instructor" onSelect={setChosen} />
          {removed && <p role="status">This item was removed by the instructor.</p>}
        </>
      }
    />
  );
}
