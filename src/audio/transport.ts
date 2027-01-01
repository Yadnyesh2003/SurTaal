import { Clock } from './clock';

export type VoiceEvent = {
  matra: number;
  /** Schedules the sound and returns a function that cancels it. */
  fire(when: number): () => void;
};

export interface Voice {
  /** Events with from <= matra < to. */
  eventsBetween(from: number, to: number): VoiceEvent[];
  /** Called when the voice starts in the middle of the cycle. */
  join?(matra: number, when: number): void;
  silence(when: number): void;
}

const LOOKAHEAD = 0.12;
const START_DELAY = 0.05;
/** Behind by more than this, the page was frozen: what was missed is skipped. */
const MAX_LATE = 0.05;

type Pending = { matra: number; when: number; cancel(): void };
type Track = { voice: Voice; enabled: boolean; scheduledUntil: number; pending: Pending[] };

/** Plays any number of voices from one clock, so they cannot drift apart. */
export class Transport {
  private clock: Clock | null = null;
  private pausedAt: number | null = null;
  private tracks = new Map<string, Track>();

  /** `endAt` gives the matra at which everything stops by itself, or null. */
  constructor(private now: () => number, private endAt: () => number | null = () => null, private onEnd: () => void = () => {}) {}

  addVoice(id: string, voice: Voice): void {
    this.tracks.set(id, { voice, enabled: false, scheduledUntil: 0, pending: [] });
  }

  setEnabled(id: string, on: boolean): void {
    const track = this.tracks.get(id)!;
    if (track.enabled === on) return;
    track.enabled = on;
    if (!this.clock) return;
    const now = this.now();
    if (!on) {
      this.cancelPending(track, now);
      track.voice.silence(now);
      return;
    }
    const position = this.clock.matraAt(now);
    track.scheduledUntil = Math.max(0, position);
    if (position > 0) track.voice.join?.(position, now);
    this.schedule(track, now);
  }

  isEnabled(id: string): boolean {
    return this.tracks.get(id)!.enabled;
  }

  start(bpm: number): void {
    this.stop();
    this.clock = new Clock(this.now() + START_DELAY, 0, bpm);
    for (const track of this.tracks.values()) track.scheduledUntil = 0;
    this.tick();
  }

  /** Falls silent but keeps the position, until `resume` or `stop`. */
  pause(): void {
    if (!this.clock) return;
    const at = Math.max(0, this.clock.matraAt(this.now()));
    this.stop();
    this.pausedAt = at;
  }

  resume(bpm: number): void {
    if (this.pausedAt === null) return;
    const from = this.pausedAt;
    const when = this.now() + START_DELAY;
    this.pausedAt = null;
    this.clock = new Clock(when, from, bpm);
    for (const track of this.tracks.values()) {
      track.scheduledUntil = from;
      if (track.enabled && from > 0) track.voice.join?.(from, when);
    }
    this.tick();
  }

  stop(): void {
    this.pausedAt = null;
    if (!this.clock) return;
    const now = this.now();
    for (const track of this.tracks.values()) {
      this.cancelPending(track, now);
      track.voice.silence(now);
    }
    this.clock = null;
  }

  tick(): void {
    const now = this.now();
    const end = this.endAt();
    if (this.clock && end !== null && this.clock.matraAt(now) >= end) {
      this.stop();
      this.onEnd();
      return;
    }
    for (const track of this.tracks.values()) this.schedule(track, now);
  }

  setBpm(bpm: number): void {
    if (!this.clock) return;
    const now = this.now();
    for (const track of this.tracks.values()) this.cancelPending(track, now);
    this.clock.setBpm(now, bpm);
    this.tick();
  }

  refresh(id: string): void {
    const track = this.tracks.get(id)!;
    const now = this.now();
    this.cancelPending(track, now);
    this.schedule(track, now);
  }

  /** Matras since the start, also while paused, or null when stopped. `latency` looks back by that many seconds. */
  position(latency = 0): number | null {
    return this.clock ? this.clock.matraAt(this.now() - latency) : this.pausedAt;
  }

  private schedule(track: Track, now: number): void {
    if (!this.clock || !track.enabled) return;
    track.pending = track.pending.filter((p) => p.when > now);
    if (this.clock.timeAt(track.scheduledUntil) < now - MAX_LATE) {
      const position = this.clock.matraAt(now);
      track.scheduledUntil = position;
      track.voice.silence(now);
      track.voice.join?.(position, now);
    }
    const until = Math.min(this.clock.matraAt(now + LOOKAHEAD), this.endAt() ?? Infinity);
    if (until <= track.scheduledUntil) return;
    for (const event of track.voice.eventsBetween(track.scheduledUntil, until)) {
      const when = Math.max(now, this.clock.timeAt(event.matra));
      track.pending.push({ matra: event.matra, when, cancel: event.fire(when) });
    }
    track.scheduledUntil = until;
  }

  /** Takes back sounds that have not started, so they can be scheduled again. */
  private cancelPending(track: Track, now: number): void {
    // Latest first, so that each cancel finds the state its own sound left behind.
    for (const p of track.pending.reverse()) {
      if (p.when <= now) continue;
      p.cancel();
      track.scheduledUntil = Math.min(track.scheduledUntil, p.matra);
    }
    track.pending = [];
  }
}
