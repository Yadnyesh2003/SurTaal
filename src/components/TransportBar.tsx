import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_BPM, MIN_BPM, type LayMode } from '../domain/composition';
import { usePlayhead } from '../hooks/usePlayhead';
import { usePlayer } from '../store/player';
import type { Playhead } from '../audio/engine';
import styles from './TransportBar.module.css';

const TEMPOS = [['Vilambit', 40], ['Madhya', 80], ['Drut', 160], ['Ati drut', 240]] as const;
const LAYS: [LayMode, string][] = [
  ['1', 'Thah (1x)'],
  ['2', 'Dugun (2x)'],
  ['4', 'Chaugun (4x)'],
  ['auto-1-2', '1x, then 2x'],
  ['auto-1-2-4', '1x, 2x, then 4x'],
];
const CONTROLS = 'input, textarea, select, button, a, [contenteditable], [role=dialog]';

/** A number field that applies its value on Enter or when left, so typing is never interrupted. */
export function NumberField({ label, value, min, max, onCommit, className = '' }: {
  label: string; value: number; min: number; max: number; onCommit(n: number): void; className?: string;
}) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null && text.trim() !== '') onCommit(Number(text));
    setText(null);
  };
  return (
    <input
      type="number" aria-label={label} className={`field ${styles.number} ${className}`} min={min} max={max}
      value={text ?? value}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  );
}

export function TransportBar({ taalControl }: { taalControl?: ReactNode }) {
  const { settings: s, status, tablaOn, lehraOn, error, update, play, toggleVoice, stop } = usePlayer();
  const [head, setHead] = useState<Playhead | null>(null);
  const [more, setMore] = useState(false);
  usePlayhead(setHead);

  const lastMode = useRef<'tabla' | 'lehra' | 'both'>('tabla');
  useEffect(() => {
    if (status === 'playing') lastMode.current = tablaOn && lehraOn ? 'both' : lehraOn ? 'lehra' : 'tabla';
  }, [status, tablaOn, lehraOn]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.defaultPrevented || (e.target as Element).closest?.(CONTROLS)) return;
      e.preventDefault();
      const { status: now, stop: stopNow, play: playNow } = usePlayer.getState();
      if (now === 'stopped') void playNow(lastMode.current);
      else stopNow();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const loading = status === 'loading';
  return (
    <section aria-label="Playback" className={styles.bar}>
      <div className={styles.main}>
        <div className={styles.group} aria-busy={loading}>
          <button type="button" className="btn" aria-pressed={tablaOn} aria-busy={loading} onClick={() => void toggleVoice('tabla')}>Tabla</button>
          <button type="button" className="btn" aria-pressed={lehraOn} aria-busy={loading} disabled>Lehra</button>
          <button type="button" className="btn" aria-pressed={tablaOn && lehraOn} aria-busy={loading} disabled onClick={() => void play('both')}>Both</button>
          <button type="button" className="btn" disabled={status === 'stopped'} onClick={stop}>Stop</button>
        </div>
        <dl className={styles.readout}>
          <div><dt>Avartan</dt><dd>{head?.avartan ?? '–'}</dd></div>
          <div><dt>Matra</dt><dd>{head?.matra ?? '–'}</dd></div>
          <div><dt>Lay</dt><dd>{head ? `${head.lay}x` : '–'}</dd></div>
        </dl>
        <div className={styles.tempo}>
          <span aria-hidden="true">BPM</span>
          <input type="range" aria-label="BPM" min={MIN_BPM} max={MAX_BPM} value={s.bpm} onChange={(e) => update({ bpm: Number(e.target.value) })} />
          <NumberField label="BPM value" min={MIN_BPM} max={MAX_BPM} value={s.bpm} onCommit={(bpm) => update({ bpm })} />
        </div>
        <button type="button" className={`btn ${styles.more}`} aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? 'Less' : 'More'}
        </button>
      </div>
      {error && <p role="alert" className="error-text">{error}</p>}
      <div className={`${styles.extra} ${more ? styles.open : ''}`}>
        <div className={styles.group} role="group" aria-label="Tempo presets">
          {TEMPOS.map(([name, bpm]) => (
            <button key={name} type="button" className="btn" aria-pressed={s.bpm === bpm} onClick={() => update({ bpm })}>{name}</button>
          ))}
        </div>
        {taalControl}
        <label>Lay
          <select className="field" value={s.layMode} onChange={(e) => update({ layMode: e.target.value as LayMode })}>
            {LAYS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <label>Avartans per lay
          <NumberField label="Avartans per lay" min={1} max={64} value={s.avartansPerLay} onCommit={(n) => update({ avartansPerLay: Math.round(n) })} />
        </label>
        <label>Sur
          <input type="range" min={-600} max={600} step={25} value={s.surCents} aria-valuetext={`${s.surCents} cents`} onChange={(e) => update({ surCents: Number(e.target.value) })} />
          <output>{s.surCents > 0 ? '+' : ''}{s.surCents}</output>
        </label>
        <label>Tabla volume
          <input type="range" min={0} max={1} step={0.05} value={s.tablaVol} onChange={(e) => update({ tablaVol: Number(e.target.value) })} />
        </label>
      </div>
    </section>
  );
}
