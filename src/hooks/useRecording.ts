import { useEffect, useRef, useState } from 'react';
import { engine } from '../audio/engine';
import { snap, type Press } from '../domain/lehraRecorder';
import { usePlayer } from '../store/player';
import { usePlayhead } from './usePlayhead';

type Phase = 'starting' | 'count-in' | 'recording';

/** Records one avartan of harmonium keys over the tabla, after one avartan of count-in. */
export function useRecording({ matras, parts, onDone }: { matras: number; parts: number; onDone(cells: string[][]): void }) {
  const [phase, setPhase] = useState<Phase | null>(null);
  const [cells, setCells] = useState<string[][]>([]);
  const take = useRef<{ presses: Press[]; heard: boolean } | null>(null);

  const end = () => {
    take.current = null;
    setPhase(null);
  };
  const cancel = () => {
    if (!take.current) return;
    end();
    usePlayer.getState().stop();
  };
  useEffect(() => () => { take.current = null; }, []);

  usePlayhead((head) => {
    const now = take.current;
    if (!now) return;
    if (!head) {
      if (now.heard) end(); // stopped by hand. Before that, it is the end of what played earlier.
    } else {
      now.heard = true;
      if (head.avartan <= 2) return setPhase(head.avartan === 1 ? 'count-in' : 'recording');
      end();
      usePlayer.getState().stop();
      onDone(snap(now.presses, matras, parts));
    }
  });

  return {
    phase,
    /** What has been recorded so far. */
    cells,
    cancel,
    async start() {
      const { stop, play } = usePlayer.getState();
      stop();
      const mine = (take.current = { presses: [], heard: false });
      setCells([]);
      setPhase('starting');
      await play('tabla');
      if (take.current === mine && usePlayer.getState().status !== 'playing') end();
    },
    /** True if the key belongs to a recording, and so must not be written anywhere else. */
    press(word: string): boolean {
      if (!take.current) return false;
      const matra = engine.matraNow();
      if (matra !== null) {
        take.current.presses.push({ at: matra - matras, word });
        setCells(snap(take.current.presses, matras, parts));
      }
      return true;
    },
  };
}
