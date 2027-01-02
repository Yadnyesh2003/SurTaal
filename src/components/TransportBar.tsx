import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import type { LayMode } from '../domain/composition';
import type { Taal } from '../domain/taals';
import { MAX_BPM, MIN_BPM, TEMPOS, tempoAt } from '../domain/tempo';
import { usePlayhead } from '../hooks/usePlayhead';
import { usePlayer, type PlayMode } from '../store/player';
import type { Playhead } from '../audio/engine';
import { isBuiltInLehra } from '../store/lehras';
import { BeatStrip } from './BeatStrip';
import { Icon } from './Icon';
import { NumberField } from './NumberField';
import styles from './TransportBar.module.css';

const LAYS: [LayMode, string][] = [
  ['1', 'Thah (1x)'],
  ['2', 'Dugun (2x)'],
  ['4', 'Chaugun (4x)'],
  ['auto-1-2', '1x, then 2x'],
  ['auto-1-2-4', '1x, 2x, then 4x'],
];
const MODES: [PlayMode, string][] = [['tabla', 'Tabla'], ['lehra', 'Lehra'], ['both', 'Both']];
const SA = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const CONTROLS = 'input, textarea, select, button, a, [contenteditable], [role=dialog]';

/** Starts, pauses or carries on. While the first sounds load, it cancels. */
export function togglePlay(mode: PlayMode): void {
  const { status, paused, play, pause, resume, stop } = usePlayer.getState();
  if (status === 'stopped') void play(mode);
  else if (status === 'loading') stop();
  else if (paused) resume();
  else pause();
}

export function TransportBar({ taal, taalControl, savedLehras = 'My saved', lehraFixed }: {
  taal: Taal;
  taalControl?: ReactNode;
  /** Heading of the lehras saved in this browser. */
  savedLehras?: string;
  /** The page itself decides which lehra plays. */
  lehraFixed?: boolean;
}) {
  const { settings: s, status, paused, tablaOn, lehraOn, busy, loading, error, retry, lehras, update, play, stop } = usePlayer();
  const [head, setHead] = useState<Playhead | null>(null);
  const [mixer, setMixer] = useState(false);
  const mixerButton = useRef<HTMLButtonElement>(null);
  usePlayhead(setHead);

  const [chosen, setChosen] = useState<PlayMode>('tabla');
  const heard: PlayMode = tablaOn && lehraOn ? 'both' : lehraOn ? 'lehra' : 'tabla';
  // While new sounds load, the choice is shown at once. After that, what is really playing.
  const mode = status === 'playing' && !busy ? heard : chosen;
  useEffect(() => {
    if (status === 'playing') setChosen(heard);
  }, [status, heard]);
  const choose = (next: PlayMode) => {
    setChosen(next);
    if (status !== 'stopped') void play(next);
  };

  const onSpace = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== 'Space' || e.defaultPrevented || (e.target as Element).closest?.(CONTROLS)) return;
    e.preventDefault();
    if (!e.repeat) togglePlay(mode);
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onSpace(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sounding = status === 'playing' && !paused;
  const playLabel = status === 'loading' ? 'Cancel loading' : sounding ? 'Pause' : 'Play';

  return (
    <section aria-label="Playback" className={styles.bar}>
      <div className={styles.main}>
        <div className={styles.controls}>
          <button
            type="button" className={`btn btn-primary ${styles.play}`} data-sounding={sounding || undefined} aria-busy={busy}
            aria-label={playLabel} title={playLabel} onClick={() => togglePlay(mode)}
          >
            <Icon name={status === 'stopped' || paused ? 'play' : 'pause'} size={24} />
          </button>
          <div role="group" aria-label="What to play" className={styles.segments}>
            {MODES.map(([value, name]) => (
              <button key={value} type="button" className="btn" aria-pressed={mode === value} onClick={() => choose(value)}>{name}</button>
            ))}
          </div>
          <button type="button" className={`btn ${styles.stop}`} aria-label="Stop" title="Stop" disabled={status === 'stopped'} onClick={stop}><Icon name="stop" /><span>Stop</span></button>
        </div>
        <div className={styles.readouts}>
          <dl>
            <div><dt>Avartan</dt><dd>{head?.avartan ?? '–'}</dd></div>
            <div><dt>Matra</dt><dd>{head?.matra ?? '–'}</dd></div>
            <div><dt>Lay</dt><dd>{head ? `${head.lay}x` : '–'}</dd></div>
          </dl>
          <div className={styles.bpm}>
            <span aria-hidden="true">BPM</span>
            <NumberField label="BPM value" min={MIN_BPM} max={MAX_BPM} value={s.bpm} onCommit={(bpm) => update({ bpm })} />
          </div>
        </div>
        <input type="range" aria-label="BPM" className={styles.tempo} min={MIN_BPM} max={MAX_BPM} value={s.bpm} onChange={(e) => update({ bpm: Number(e.target.value) })} />
        <button
          ref={mixerButton} type="button" className={`btn ${styles.mixerButton}`} aria-label="Mixer and settings" title="Mixer and settings"
          aria-expanded={mixer} aria-controls="transport-song transport-mixer" onClick={() => setMixer(!mixer)}
        >
          <Icon name="sliders" size={18} /><span>Mixer</span>
        </button>
      </div>
      <BeatStrip taal={taal} matra={head?.matra ?? null} />
      <div
        className={`${styles.extra} ${mixer ? styles.open : ''}`}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !mixer) return;
          setMixer(false);
          mixerButton.current?.focus();
        }}
      >
        <div id="transport-song" className={styles.song}>
          <div className={styles.segments} role="group" aria-label="Tempo presets">
            {TEMPOS.map(({ name, start }) => (
              <button key={name} type="button" className="btn" aria-pressed={tempoAt(s.bpm).name === name} onClick={() => update({ bpm: start })}>{name}</button>
            ))}
          </div>
          {taalControl}
          <label>Lay
            <select className="field" value={s.layMode} onChange={(e) => update({ layMode: e.target.value as LayMode })}>
              {LAYS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        </div>
        <div id="transport-mixer" role="group" aria-label="Mixer" className={styles.mixer}>
          <label>Avartans per lay
            <NumberField label="Avartans per lay" min={1} max={64} value={s.avartansPerLay} onCommit={(n) => update({ avartansPerLay: Math.round(n) })} />
          </label>
          <label><span>Sur <output>{s.surCents > 0 ? '+' : ''}{s.surCents}</output></span>
            <input type="range" min={-600} max={600} step={25} value={s.surCents} aria-valuetext={`${s.surCents} cents`} onChange={(e) => update({ surCents: Number(e.target.value) })} />
          </label>
          <label>Lehra
            <select className="field" value={s.lehraId ?? ''} disabled={lehras.length === 0 || lehraFixed} onChange={(e) => update({ lehraId: e.target.value || null })}>
              <option value="">None</option>
              {[['Built in', lehras.filter((l) => isBuiltInLehra(l.id))] as const, [savedLehras, lehras.filter((l) => !isBuiltInLehra(l.id))] as const].map(([label, list]) => list.length > 0 && (
                <optgroup key={label} label={label}>
                  {list.map((l) => <option key={l.id} value={l.id}>{l.name}{l.draft && ' (draft)'}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={styles.sa}>Sa
            <select className="field" value={s.saOffset} onChange={(e) => update({ saOffset: Number(e.target.value) })}>
              {SA.map((name, i) => <option key={name} value={i}>{name}</option>)}
            </select>
          </label>
          <label>Tabla volume
            <input type="range" min={0} max={1} step={0.05} value={s.tablaVol} onChange={(e) => update({ tablaVol: Number(e.target.value) })} />
          </label>
          <label>Lehra volume
            <input type="range" min={0} max={1} step={0.05} value={s.lehraVol} onChange={(e) => update({ lehraVol: Number(e.target.value) })} />
          </label>
        </div>
      </div>
      {error && (
        <div className={styles.error}>
          <p role="alert" className="error-text">{error}</p>
          {retry && <button type="button" className="btn" onClick={() => void play(retry)}>Retry</button>}
        </div>
      )}
      <p role="status" className={styles.loading}>{loading && `Loading ${loading} samples…`}</p>
    </section>
  );
}
