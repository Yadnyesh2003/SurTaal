import { BOL_RECIPES } from '../domain/bols';
import type { LayMode } from '../domain/composition';
import type { Stroke } from '../domain/notation';
import { accentAt, TAALS, type Accent, type Taal } from '../domain/taals';
import type { Timeline, TimelineCell } from '../domain/timeline';
import { planLay, segmentAt, type LayPlan } from './lay';
import type { Voice, VoiceEvent } from './transport';

/** Plays one sample at an audio time and returns a function that cancels it. */
export type PlaySample = (key: string, when: number, gain: number, detune: number) => () => void;

const ACCENT_GAIN: Record<Accent, number> = { sam: 1.18, taali: 1, khali: 0.65, normal: 0.88 };

/**
 * What is played from a given sam onward: one round through the lays, then
 * further rounds until `end`. A looped program has no end.
 */
type Program = { from: number; timeline: Timeline; first: LayPlan; next: LayPlan; end: number | null };

export class TablaVoice implements Voice {
  /** Tuning in cents, added to every stroke. */
  detune = 0;
  private taal: Taal = TAALS.teentaal;
  private lay: LayMode = '1';
  private passes = 1;
  private loop = false;
  private programs: Program[] = [this.fresh({ matras: 16, cells: [] }, 0)];

  constructor(private play: PlaySample, private position: () => number | null) {}

  setAccents(taal: Taal): void {
    this.taal = taal;
  }

  /** Back to the first box, from the start of the current avartan. */
  begin(): void {
    const { timeline } = this.latest();
    const avartan = Math.floor((this.position() ?? 0) / timeline.matras);
    this.programs = [this.fresh(timeline, Math.max(0, avartan) * timeline.matras)];
  }

  /** The matra at which there is nothing left to play. Null while looping. */
  end(): number | null {
    const { timeline, first, end } = this.latest();
    if (end === null || timeline.cells.length === 0) return null;
    return timeline.cells[0].landing ? end + 1 / first.segments.at(-1)!.lay : end; // the last stroke of a tihai falls on the sam after it
  }

  /** Same length: swapped at once. Different length: from the top at the next sam. */
  setTimeline(timeline: Timeline, loop: boolean): void {
    const position = this.position();
    const latest = this.latest().timeline;
    const loopChanged = loop !== this.loop;
    this.loop = loop;
    if (position === null) this.programs = [this.fresh(timeline, 0)];
    else if (timeline.cells.length === latest.cells.length)
      this.programs = this.programs.map((p) => {
        if (p.timeline !== latest) return p;
        return { ...p, timeline, end: loopChanged ? this.endOfRound(p, position) : p.end };
      });
    else this.programs = [this.programAt(position), this.fresh(timeline, this.nextSam(position))];
  }

  /** Takes effect at the next sam, without losing the place in the piece. */
  setLay(mode: LayMode, passes: number): void {
    if (mode === this.lay && passes === this.passes) return;
    this.lay = mode;
    this.passes = passes;
    const position = this.position();
    if (position === null) return this.begin();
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
      const over = program.end !== null && matra >= program.end;
      const now = this.cellIndex(program, matra);
      const { index } = now;
      const lay = over ? program.first.segments.at(-1)!.lay : now.lay; // the last stroke keeps the last speed
      if (over && (matra > program.end! || !cells[0].landing)) continue;
      for (let k = 0; k < (over ? 1 : lay); k++) {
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
    const plan = (cell: number) => planLay(this.lay, this.passes, timeline.cells.length, timeline.matras, 0, cell);
    const first = plan(startCell);
    const next = plan(startCell + first.cells);
    return { from, timeline, first, next, end: this.loop ? null : from + first.matras };
  }

  /** Where the round being played at `position` ends, or null when looping. */
  private endOfRound(p: Program, position: number): number | null {
    if (this.loop) return null;
    const later = position - p.from - p.first.matras;
    return p.from + p.first.matras + (later > 0 ? Math.ceil(later / p.next.matras) * p.next.matras : 0);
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
  private cellIndex({ from, timeline, first, next }: Program, matra: number): { index: number; lay: number } {
    let at = matra - from;
    let before = 0;
    let plan = first;
    if (at >= first.matras && next.matras > 0) {
      const round = Math.floor((at - first.matras) / next.matras);
      at -= first.matras + round * next.matras;
      before = round * next.cells;
      plan = next;
    }
    const s = segmentAt(plan.segments, at);
    const index = before + s.startCell + Math.floor((at - s.startMatra) * s.lay + 1e-9);
    return { index: timeline.cells.length ? Math.max(0, index) : 0, lay: s.lay };
  }
}
