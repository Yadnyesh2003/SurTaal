import { BOL_RECIPES } from '../domain/bols';
import type { LayMode } from '../domain/composition';
import type { Stroke } from '../domain/notation';
import { accentAt, TAALS, type Accent, type Taal } from '../domain/taals';
import type { Timeline, TimelineCell } from '../domain/timeline';
import { planLay, segmentAt, type LaySegment } from './lay';
import type { Voice, VoiceEvent } from './transport';

/** Plays one sample at an audio time and returns a function that cancels it. */
export type PlaySample = (key: string, when: number, gain: number, detune: number) => () => void;

const ACCENT_GAIN: Record<Accent, number> = { sam: 1.18, taali: 1, khali: 0.65, normal: 0.88 };

/** What is played from a given sam onward. */
type Program = { from: number; timeline: Timeline; plan: LaySegment[] };

export class TablaVoice implements Voice {
  /** Tuning in cents, added to every stroke. */
  detune = 0;
  private taal: Taal = TAALS.teentaal;
  private lay: LayMode = '1';
  private passes = 1;
  private programs: Program[] = [this.fresh({ matras: 16, cells: [] }, 0)];

  constructor(private play: PlaySample, private position: () => number | null) {}

  setAccents(taal: Taal): void {
    this.taal = taal;
  }

  /** Back to the first box, for a new start. */
  reset(): void {
    this.programs = [this.fresh(this.latest().timeline, 0)];
  }

  /** Same length: swapped at once. Different length: from the top at the next sam. */
  setTimeline(timeline: Timeline): void {
    const position = this.position();
    const latest = this.latest().timeline;
    if (position === null) this.programs = [this.fresh(timeline, 0)];
    else if (timeline.cells.length === latest.cells.length)
      this.programs = this.programs.map((p) => (p.timeline === latest ? { ...p, timeline } : p));
    else this.programs = [this.programAt(position), this.fresh(timeline, this.nextSam(position))];
  }

  /** Takes effect at the next sam, without losing the place in the piece. */
  setLay(mode: LayMode, passes: number): void {
    if (mode === this.lay && passes === this.passes) return;
    this.lay = mode;
    this.passes = passes;
    const position = this.position();
    if (position === null) return this.reset();
    const from = this.nextSam(position);
    const program = this.programAt(from);
    this.programs = [this.programAt(position), this.fresh(program.timeline, from, this.cellIndex(program, from).index)];
  }

  cellAt(matra: number): { cell: TimelineCell; landed: boolean; lay: number } | null {
    const program = this.programAt(matra);
    const { cells } = program.timeline;
    if (cells.length === 0) return null;
    const { index, lay } = this.cellIndex(program, matra);
    const cell = cells[index % cells.length];
    return { cell, landed: !!cell.landing && index > 0, lay };
  }

  eventsBetween(from: number, to: number): VoiceEvent[] {
    const events: VoiceEvent[] = [];
    for (let matra = Math.floor(from); matra < to; matra++) {
      const program = this.programAt(matra);
      const { cells, matras } = program.timeline;
      if (cells.length === 0) continue;
      const { index, lay } = this.cellIndex(program, matra);
      for (let k = 0; k < lay; k++) {
        const cell = cells[(index + k) % cells.length];
        const strokes = cell.landing && index + k > 0 ? cell.landing.strokes : cell.strokes;
        const accent = accentAt(this.taal, (index + k) % matras);
        strokes.forEach((stroke, i) => {
          const at = matra + (k + i / strokes.length) / lay;
          if (stroke !== null && at >= from && at < to) events.push(this.event(stroke, at, i === 0 ? accent : 'normal'));
        });
      }
    }
    return events;
  }

  /** A single stroke outside the timeline. */
  strike(stroke: string, when: number): void {
    this.event(stroke, 0, 'taali').fire(when);
  }

  silence(): void {
    // Strokes ring out naturally.
  }

  private event(stroke: Exclude<Stroke, null>, matra: number, accent: Accent): VoiceEvent {
    return {
      matra,
      fire: (when) => {
        const cancels = BOL_RECIPES[stroke].map((layer) =>
          this.play(layer.key, when, layer.gain * ACCENT_GAIN[accent], this.detune + (layer.detune ?? 0)));
        return () => cancels.forEach((cancel) => cancel());
      },
    };
  }

  private fresh(timeline: Timeline, from: number, startCell = 0): Program {
    return { from, timeline, plan: planLay(this.lay, this.passes, timeline.cells.length, timeline.matras, from, startCell) };
  }

  private latest(): Program {
    return this.programs[this.programs.length - 1];
  }

  private programAt(matra: number): Program {
    return this.programs.findLast((p) => p.from <= matra) ?? this.programs[0];
  }

  private nextSam(position: number): number {
    const { matras } = this.latest().timeline;
    return Math.max(0, Math.ceil(position / matras - 1e-9) * matras);
  }

  /** Counts boxes from the start of the piece, without wrapping. */
  private cellIndex(program: Program, matra: number): { index: number; lay: number } {
    const s = segmentAt(program.plan, matra);
    return { index: Math.max(0, s.startCell + Math.floor((matra - s.startMatra) * s.lay + 1e-9)), lay: s.lay };
  }
}
