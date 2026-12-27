import { resolveBol } from '../domain/bols';
import type { LayMode } from '../domain/composition';
import type { Taal } from '../domain/taals';
import type { CellRef, Timeline } from '../domain/timeline';
import { loadSamples } from './samples';
import { TablaVoice, type PlaySample } from './tablaVoice';
import { Transport } from './transport';

export type VoiceId = 'tabla' | 'lehra';
export type Playhead = { ref: CellRef | null; avartan: number; matra: number; lay: number };

/** The only place that touches the browser's audio system. */
class Engine {
  private ctx: AudioContext | null = null;
  private outputs: Record<VoiceId, GainNode> | null = null;
  private volumes: Record<VoiceId, number> = { tabla: 0.9, lehra: 0.6 };
  private tablaSamples = new Map<string, AudioBuffer>();
  private matras = 16;
  private stopTimer: (() => void) | null = null;

  private transport = new Transport(() => this.ctx?.currentTime ?? 0);
  private playTabla: PlaySample = (key, when, gain, detune) => {
    const source = this.ctx!.createBufferSource();
    source.buffer = this.tablaSamples.get(key)!;
    source.playbackRate.value = 2 ** (detune / 1200);
    const level = this.ctx!.createGain();
    level.gain.value = gain;
    source.connect(level).connect(this.outputs!.tabla);
    source.start(when);
    return () => source.stop();
  };
  private tabla = new TablaVoice(this.playTabla, () => this.transport.position());

  constructor() {
    this.transport.addVoice('tabla', this.tabla);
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
  }

  start(bpm: number, voices: Record<VoiceId, boolean>): void {
    this.stop();
    this.tabla.reset();
    this.transport.setEnabled('tabla', voices.tabla);
    this.transport.start(bpm);
    this.stopTimer = startTimer(() => this.transport.tick());
  }

  stop(): void {
    this.stopTimer?.();
    this.stopTimer = null;
    this.transport.stop();
  }

  setVoice(id: VoiceId, on: boolean): void {
    if (id === 'tabla') this.transport.setEnabled(id, on);
  }

  setTimeline(taal: Taal, timeline: Timeline): void {
    this.matras = taal.matras;
    this.tabla.setAccents(taal);
    this.tabla.setTimeline(timeline);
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

  /** What is being heard now. Null when stopped. */
  playhead(): Playhead | null {
    const position = this.transport.position(this.ctx?.outputLatency || 0);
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

function startTimer(tick: () => void): () => void {
  if (typeof Worker === 'undefined') {
    const id = setInterval(tick, 25);
    return () => clearInterval(id);
  }
  const worker = new Worker(new URL('./timer.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = tick;
  worker.postMessage('start');
  return () => worker.terminate();
}

export const engine = new Engine();
