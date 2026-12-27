import { parseLehra, type Lehra, type LehraNote } from '../domain/lehra';
import type { Voice, VoiceEvent } from './transport';

export type NoteHandle = {
  /** Ends the note at this time. */
  release(when: number): void;
  /** Takes back a release that has not happened. */
  hold(): void;
  /** Removes a note that has not started. */
  cancel(): void;
};
export type PlayNote = (note: LehraNote, when: number) => NoteHandle;

/** Repeats a lehra. Each note sounds until the next one begins. */
export class LehraVoice implements Voice {
  private notes: LehraNote[] = [];
  private matras = 0;
  private sounding: NoteHandle | null = null;

  constructor(private play: PlayNote) {}

  setLehra(lehra: Lehra | null): void {
    this.notes = lehra ? parseLehra(lehra.notation) : [];
    this.matras = lehra?.matras ?? 0;
  }

  eventsBetween(from: number, to: number): VoiceEvent[] {
    const events: VoiceEvent[] = [];
    if (this.notes.length === 0) return events;
    for (let cycle = Math.floor(from / this.matras) * this.matras; cycle < to; cycle += this.matras)
      for (const note of this.notes) {
        const matra = cycle + note.start;
        if (matra >= from && matra < to) events.push({ matra, fire: (when) => this.begin(note, when) });
      }
    return events;
  }

  join(matra: number, when: number): void {
    const at = matra % this.matras;
    const note = this.notes.find((n) => n.start < at && at < n.start + n.duration);
    if (note) this.begin(note, when);
  }

  silence(when: number): void {
    this.sounding?.release(when);
    this.sounding = null;
  }

  private begin(note: LehraNote, when: number): () => void {
    const previous = this.sounding;
    const current = this.play(note, when);
    previous?.release(when);
    this.sounding = current;
    return () => {
      current.cancel();
      previous?.hold();
      this.sounding = previous;
    };
  }
}
