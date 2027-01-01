import { resolveBol } from '../domain/bols';
import type { LayMode } from '../domain/composition';
import { harmoniumKey, HIGHEST, parseLehra, swaraAt, type Lehra } from '../domain/lehra';
import type { Taal } from '../domain/taals';
import type { CellRef, Timeline } from '../domain/timeline';
import { LehraVoice, type NoteHandle, type PlayNote } from './lehraVoice';
import { makeLoopable } from './loopBuffer';
import { loadSamples } from './samples';
import { TablaVoice, type PlaySample } from './tablaVoice';
import TimerWorker from './timer.worker.ts?worker&inline';
import { Transport } from './transport';

export type VoiceId = 'tabla' | 'lehra';
export type Playhead = { ref: CellRef | null; avartan: number; matra: number; lay: number };

// Seconds. Held harmonium notes repeat the steady middle of their recording.
const LOOP_START = 1;
const LOOP_TAIL = 0.3;
const LOOP_FADE = 0.25;
const ATTACK = 0.02;
const RELEASE = 0.06;
const TAP = 0.25;

const keysOf = (lehra: Lehra | null, saOffset: number) =>
  new Set(lehra ? parseLehra(lehra.notation).map((n) => harmoniumKey(n.swara, n.octave, saOffset)) : []);
const rateOf = (cents: number) => 2 ** (cents / 1200);

/** The only place that touches the browser's audio system. */
class Engine {
  private ctx: AudioContext | null = null;
  private outputs: Record<VoiceId, GainNode> | null = null;
  private volumes: Record<VoiceId, number> = { tabla: 0.9, lehra: 0.6 };
  private tablaSamples = new Map<string, AudioBuffer>();
  private harmonium = new Map<string, AudioBuffer>();
  private reeds = new Set<AudioBufferSourceNode>();
  private lehraNow: Lehra | null = null;
  private saOffset = 1;
  private matras = 16;
  private stopTimer: (() => void) | null = null;

  /** Called when the tabla has played everything and playback has stopped. */
  onEnd = () => {};

  private transport: Transport = new Transport(
    () => this.ctx?.currentTime ?? 0,
    () => (this.transport.isEnabled('tabla') ? this.tabla.end() : null),
    () => {
      this.stop();
      this.onEnd();
    },
  );
  private playTabla: PlaySample = (key, when, gain, detune) => {
    const source = this.ctx!.createBufferSource();
    source.buffer = this.tablaSamples.get(key)!;
    source.playbackRate.value = rateOf(detune);
    const level = this.ctx!.createGain();
    level.gain.value = gain;
    source.connect(level).connect(this.outputs!.tabla);
    source.start(when);
    return () => source.stop();
  };
  private tabla = new TablaVoice(this.playTabla, () => this.transport.position());

  private playNote: PlayNote = (note, when) => {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.harmonium.get(harmoniumKey(note.swara, note.octave, this.saOffset))!;
    source.playbackRate.value = rateOf(this.tabla.detune);
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = source.buffer.duration - LOOP_TAIL;
    const level = ctx.createGain();
    const { gain } = level;
    gain.setValueAtTime(0, when);
    gain.linearRampToValueAtTime(1, when + ATTACK);
    source.connect(level).connect(this.outputs!.lehra);
    source.start(when);
    this.reeds.add(source);
    source.onended = () => this.reeds.delete(source);
    let releaseAt = 0;
    return {
      release: (at) => {
        gain.cancelScheduledValues(Math.max(at, when + ATTACK));
        gain.setTargetAtTime(0, at, RELEASE / 3);
        source.stop(at + RELEASE * 2);
        releaseAt = at;
      },
      hold: () => {
        gain.cancelScheduledValues(releaseAt);
        source.stop(ctx.currentTime + 1e6); // the latest stop() is the one that counts
      },
      cancel: () => source.stop(),
    };
  };
  private lehra = new LehraVoice(this.playNote);

  constructor() {
    this.transport.addVoice('tabla', this.tabla);
    this.transport.addVoice('lehra', this.lehra);
  }

  /** Must first be called from a click or key press, or the browser keeps audio off. */
  private context(): AudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.connect(ctx.destination);
      const output = (id: VoiceId) => {
        const gain = ctx.createGain();
        gain.gain.value = this.volumes[id];
        gain.connect(compressor);
        return gain;
      };
      this.outputs = { tabla: output('tabla'), lehra: output('lehra') };
      this.ctx = ctx;
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
    return this.ctx;
  }

  async prepare(voice: VoiceId): Promise<void> {
    const ctx = this.context();
    if (voice === 'tabla') this.tablaSamples = await loadSamples(ctx, 'tabla');
    else await this.prepareLehra(this.lehraNow, this.saOffset);
  }

  /** Loads the keys this lehra needs in this Sa. */
  async prepareLehra(lehra: Lehra | null, saOffset: number): Promise<void> {
    await this.loadKeys(keysOf(lehra, saOffset));
  }

  private async loadKeys(keys: Iterable<string>): Promise<void> {
    const samples = await loadSamples(this.context(), 'harmonium', keys);
    for (const [key, buffer] of samples) {
      if (this.harmonium.has(key)) continue;
      const rate = buffer.sampleRate;
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        data.set(makeLoopable(data, LOOP_START * rate, (buffer.duration - LOOP_TAIL) * rate, LOOP_FADE * rate));
      }
      this.harmonium.set(key, buffer);
    }
  }

  /** Whether everything a lehra needs has been loaded. */
  lehraReady(lehra = this.lehraNow, saOffset = this.saOffset): boolean {
    return [...keysOf(lehra, saOffset)].every((key) => this.harmonium.has(key));
  }

  start(bpm: number, voices: Record<VoiceId, boolean>): void {
    this.stop();
    this.tabla.begin();
    this.transport.setEnabled('tabla', voices.tabla);
    this.transport.setEnabled('lehra', voices.lehra);
    this.transport.start(bpm);
    this.stopTimer = startTimer(() => this.tick());
  }

  tick(): void {
    this.transport.tick();
  }

  stop(): void {
    this.stopTimer?.();
    this.stopTimer = null;
    this.transport.stop();
  }

  /** Keeps the place in the piece. Everything can still be changed meanwhile. */
  pause(): void {
    this.transport.pause();
  }

  resume(bpm: number): void {
    this.context();
    this.transport.resume(bpm);
  }

  setVoice(id: VoiceId, on: boolean): void {
    if (id === 'tabla' && on && !this.transport.isEnabled('tabla')) this.tabla.begin();
    this.transport.setEnabled(id, on);
  }

  /** While playing, call prepareLehra first. The change is then heard at once, from the same matra. */
  setLehra(lehra: Lehra | null, saOffset: number): void {
    const was = this.transport.isEnabled('lehra');
    this.transport.setEnabled('lehra', false);
    this.lehra.setLehra(lehra);
    this.lehraNow = lehra;
    this.saOffset = saOffset;
    this.transport.setEnabled('lehra', was);
  }

  /** A looped timeline repeats until stopped. Any other is played as often as setLay says, then everything stops. */
  setTimeline(taal: Taal, timeline: Timeline, loop: boolean): void {
    this.matras = taal.matras;
    this.tabla.setAccents(taal);
    this.tabla.setTimeline(timeline, loop);
    this.transport.refresh('tabla');
  }

  setBpm(bpm: number): void {
    this.transport.setBpm(bpm);
  }

  setLay(mode: LayMode, passes: number): void {
    this.tabla.setLay(mode, passes);
    this.transport.refresh('tabla');
  }

  setSur(cents: number): void {
    if (cents === this.tabla.detune) return;
    this.tabla.detune = cents;
    for (const source of this.reeds) source.playbackRate.value = rateOf(cents);
    this.transport.refresh('tabla');
  }

  setVolume(id: VoiceId, volume: number): void {
    this.volumes[id] = volume;
    this.outputs?.[id].gain.setTargetAtTime(volume, this.ctx!.currentTime, 0.02);
  }

  async playBol(word: string): Promise<void> {
    const strokes = resolveBol(word);
    if (!strokes) return;
    await this.prepare('tabla');
    const now = this.ctx!.currentTime;
    strokes.forEach((stroke, i) => this.tabla.strike(stroke, now + i * 0.11));
  }

  /** Loads the whole keyboard in the current Sa. */
  async prepareHarmonium(): Promise<void> {
    await this.loadKeys(Array.from({ length: HIGHEST + 1 }, (_, i) => this.keyAt(i)));
  }

  /** Sounds a harmonium key, counted in semitones from the lowest Sa, until the returned function is called. */
  pressNote(semitone: number): { ready: Promise<void>; release(): void } {
    let note: NoteHandle | null = null;
    let over = false;
    const release = () => note?.release(this.ctx!.currentTime);
    const ready = this.loadKeys([this.keyAt(semitone)]).then(() => {
      const { swara, octave } = swaraAt(semitone);
      const now = this.ctx!.currentTime;
      note = this.playNote({ start: 0, duration: 0, swara, octave }, now);
      if (over) note.release(now + TAP); // let go before it was loaded
    });
    return { ready, release: () => { over = true; release(); } };
  }

  private keyAt(semitone: number): string {
    const { swara, octave } = swaraAt(semitone);
    return harmoniumKey(swara, octave, this.saOffset);
  }

  /** The matra being heard, with its fraction. Null when stopped. */
  matraNow(): number | null {
    return this.transport.position(this.ctx?.outputLatency || 0);
  }

  /** What is being heard now. Null when stopped. */
  playhead(): Playhead | null {
    const position = this.matraNow();
    if (position === null) return null;
    const matra = Math.max(0, position);
    const cell = this.tabla.cellAt(matra);
    return {
      ref: cell ? (cell.landed ? cell.cell.landing!.ref : cell.cell.ref) : null,
      avartan: Math.floor(matra / this.matras) + 1,
      matra: (Math.floor(matra) % this.matras) + 1,
      lay: cell?.lay ?? 1,
    };
  }
}

/** Ticks every 25 ms. The worker is part of the main script, so it needs no connection. */
function startTimer(tick: () => void): () => void {
  let fallback: ReturnType<typeof setInterval> | undefined;
  const useInterval = () => { fallback ??= setInterval(tick, 25); };
  let worker: Worker | undefined;
  try {
    worker = new TimerWorker();
    worker.onmessage = tick;
    worker.onerror = useInterval;
    worker.postMessage('start');
  } catch {
    useInterval();
  }
  return () => {
    clearInterval(fallback);
    worker?.terminate();
  };
}

export const engine = new Engine();
