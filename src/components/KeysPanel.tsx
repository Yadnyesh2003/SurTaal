import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Playhead } from '../audio/engine';
import { formatLehra } from '../domain/lehra';
import type { Taal } from '../domain/taals';
import type { LehraKeyHandlers } from '../hooks/useLehraKeys';
import { usePlayhead } from '../hooks/usePlayhead';
import type { useRecording } from '../hooks/useRecording';
import { useLehraEditor, type Parts } from '../store/lehraEditor';
import { usePlayer } from '../store/player';
import { Harmonium } from './Harmonium';
import { Icon } from './Icon';
import { KeyModes } from './KeyModes';
import { LehraNotation } from './LehraNotation';
import { SwaraKeyboard } from './SwaraKeyboard';
import { Toast } from './Toast';
import { CONTROLS, togglePlay } from './TransportBar';
import styles from './KeysPanel.module.css';

const LENGTHS: [Parts, string, string][] = [[1, '1', '1 matra'], [2, '½', 'Half a matra'], [4, '¼', 'Quarter of a matra']];
const PHASES = { starting: 'Getting ready…', 'count-in': 'Count-in', recording: 'Recording' };

/** The harmonium or its plain buttons, with what is needed to write. In full screen it covers the page. */
export function KeysPanel({ taal, written, keys, onUndo, recording, loading, full, onEnter, onExit }: {
  taal: Taal;
  /** Matras that have notes. */
  written: number;
  keys: LehraKeyHandlers;
  onUndo(): void;
  recording: ReturnType<typeof useRecording>;
  loading: boolean;
  full: boolean;
  onEnter(): void;
  onExit(): void;
}) {
  const { readOnly, at, parts, mode, past } = useLehraEditor();
  const { status, paused, error, loading: loadingVoice } = usePlayer();
  const [asButtons, setAsButtons] = useState(false);
  const [head, setHead] = useState<Playhead | null>(null);
  usePlayhead(setHead);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const { phase } = recording;

  // Keys typed on a laptop reach the harmonium from here, not from a menu or a field.
  const toKeys = () => panel.current?.focus({ preventScroll: true });
  const wasFull = useRef(false);
  useEffect(() => {
    if (full) toKeys();
    else if (wasFull.current) opener.current?.focus();
    wasFull.current = full;
  }, [full]);

  const canPlay = !phase && written > 0;
  const onSpace = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== 'Space' || (e.target as Element).closest?.(CONTROLS)) return;
    e.preventDefault(); // the transport bar behind would play in its own way
    if (canPlay && !e.repeat) togglePlay('both');
  });
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => onSpace(e);
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [full]);

  const button = (name: string, icon: Parameters<typeof Icon>[0]['name'], onClick: () => void, more: React.ComponentProps<'button'> = {}) => (
    <button type="button" title={name} onClick={onClick} {...more} className={`btn ${more.className ?? ''}`}>
      <Icon name={icon} size={full ? 18 : 16} /><span className={full ? styles.wide : undefined}>{name}</span>
    </button>
  );
  const record = button(phase ? 'Cancel recording' : 'Record', phase ? 'stop' : 'record', () => (phase ? recording.cancel() : void recording.start()), {
    className: phase ? 'btn-danger-solid' : 'btn-primary',
  });
  const kinds = (
    <div role="group" aria-label="Kind of keys" className={styles.kinds}>
      {button('Harmonium', 'piano', () => setAsButtons(false), { 'aria-pressed': !asButtons })}
      {button('Keyboard', 'grid', () => setAsButtons(true), { 'aria-pressed': asButtons })}
    </div>
  );
  const lengths = (
    <div role="group" aria-label="Note length" className={styles.lengths}>
      <span aria-hidden="true" className={full ? styles.wide : undefined}>Note length</span>
      {LENGTHS.map(([value, short, name]) => (
        <button key={value} type="button" className="btn" aria-label={name} title={name} aria-pressed={parts === value} disabled={!!phase} onClick={() => useLehraEditor.setState({ parts: value })}>{short}</button>
      ))}
    </div>
  );
  const modes = <KeyModes compact={full} mode={mode} onChange={(next) => { useLehraEditor.setState({ mode: next }); if (full) toKeys(); }} />;
  const edits = (
    <div className={styles.edits}>
      {!asButtons && <button type="button" className="btn" disabled={!!phase} onClick={keys.onHold}>Hold</button>}
      {button('Delete last', 'backspace', keys.onDelete, { disabled: !!phase || at === 0 })}
      {button('Undo', 'undo', onUndo, { disabled: !!phase || past.length === 0 })}
    </div>
  );
  const sounding = status === 'playing' && !paused;

  const top = full ? (
    <div className={styles.top}>
      <div className={styles.row}>
        {button('Exit full screen', 'collapse', onExit)}
        {readOnly ? <p role="status" className={styles.hint}>{loading && 'Loading harmonium samples…'}</p> : (
          <>
            {kinds}
            {button(status === 'loading' ? 'Cancel loading' : sounding ? 'Pause' : 'Play', status === 'loading' || sounding ? 'pause' : 'play', () => togglePlay('both'), { disabled: !canPlay })}
            {record}
            {lengths}
            {modes}
            {edits}
          </>
        )}
      </div>
      {!readOnly && (
        <LehraNotation compact recorded={phase && formatLehra(recording.cells, taal)} onLoaded={toKeys}>
          <p className={styles.status} data-recording={phase === 'recording' || undefined}>
            <span role="status">{phase ? PHASES[phase] : error ?? (loading || loadingVoice ? 'Loading…' : head ? 'Matra' : `${written}/${taal.matras} matras`)}</span>
            {head && !error && phase !== 'starting' && <span aria-hidden="true"> {head.matra}/{taal.matras}</span>}
          </p>
        </LehraNotation>
      )}
    </div>
  ) : (
    <div>
      <div className={styles.head}>
        {kinds}
        <p role="status" className={styles.hint} data-recording={phase === 'recording' || undefined}>
          {loading ? 'Loading harmonium samples…'
            : phase === 'count-in' ? 'Count-in: listen for one avartan. Recording starts on the next sam.'
            : phase === 'recording' ? 'Recording. Each note holds until the next.'
            : phase ? PHASES[phase]
            : readOnly ? 'You can play the keys. To write, press Duplicate to edit or New.'
            : written < taal.matras ? `${written} of ${taal.matras} matras written. Empty ones hold the last note.`
            : 'The cycle is complete.'}
        </p>
        <button ref={opener} type="button" className={`btn ${styles.open}`} onClick={onEnter}><Icon name="expand" />Full screen</button>
      </div>
      {!readOnly && <div className={styles.tools}>{record}{lengths}{modes}{edits}</div>}
    </div>
  );

  return (
    <section ref={panel} tabIndex={-1} aria-label="Keys" className={full ? styles.full : 'card'}>
      <h2 className="sr-only">Keys</h2>
      {top}
      <div className={full ? styles.keys : undefined}>
        {asButtons ? <SwaraKeyboard {...keys} fill={full} canWrite={!readOnly && !phase} /> : <Harmonium {...keys} fill={full} />}
      </div>
      {full && <Toast className={styles.toast} />}
    </section>
  );
}
