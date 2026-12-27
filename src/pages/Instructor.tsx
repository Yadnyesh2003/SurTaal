import { useState } from 'react';
import { LibraryBar } from '../components/LibraryBar';
import { PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';

export function Instructor() {
  const [current, setCurrent] = useState(PRESETS[0]);
  return (
    <PracticeView
      page="Instructor" composition={current}
      toolbar={<LibraryBar current={current} ownLabel="My saved" onSelect={setCurrent} />}
    />
  );
}
