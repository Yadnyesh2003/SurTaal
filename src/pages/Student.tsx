import { useState } from 'react';
import { LibraryBar } from '../components/LibraryBar';
import { PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';

export function Student() {
  const [current, setCurrent] = useState(PRESETS[0]);
  return (
    <PracticeView
      page="Student" composition={current}
      toolbar={<LibraryBar current={current} ownLabel="From your instructor" onSelect={setCurrent} />}
    />
  );
}
