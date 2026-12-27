import { useEffect, useEffectEvent } from 'react';
import { engine, type Playhead } from '../audio/engine';
import { usePlayer } from '../store/player';

/** Calls back whenever the box or matra being heard changes, and with null when playback stops. */
export function usePlayhead(onChange: (playhead: Playhead | null) => void): void {
  const playing = usePlayer((s) => s.status === 'playing');
  const notify = useEffectEvent(onChange);
  useEffect(() => {
    if (!playing) return;
    let last = '';
    let frame = 0;
    const update = () => {
      const p = engine.playhead();
      const key = p ? [p.ref?.sectionId, p.ref?.index, p.avartan, p.matra, p.lay].join() : '';
      if (key !== last) {
        last = key;
        notify(p);
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => {
      cancelAnimationFrame(frame);
      notify(null);
    };
  }, [playing]);
}
