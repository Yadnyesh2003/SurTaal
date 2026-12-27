import { taalOf, type Composition, type Section } from './composition';
import { parseNotation, type Cell, type ParseResult, type Stroke } from './notation';
import type { Taal } from './taals';

export type CellRef = { sectionId: string; index: number };
export type TimelineCell = {
  strokes: Stroke[];
  ref: CellRef | null; // null for rests added to reach sam
  /** Final stroke of the section before, which sounds here in place of this box. */
  landing?: { strokes: Stroke[]; ref: CellRef };
};
export type Timeline = { matras: number; cells: TimelineCell[] };

const mayLand = (s: Section) => s.kind === 'tihai' || s.kind === 'chakradhar';

/** The section as written, before any repeats. */
export function parseSection(section: Section, taal: Taal): ParseResult {
  const checkVibhags = section.kind !== 'leadIn' && section.kind !== 'chakradhar';
  return parseNotation(section.notation, taal, { allowLanding: mayLand(section), checkVibhags });
}

export function expandSection(section: Section, taal: Taal): Cell[] {
  const { cells } = parseSection(section, taal);
  return Array.from({ length: section.repeat ?? 1 }, () => cells).flat();
}

export function buildTimeline(c: Composition, loopSectionId?: string | null): Timeline {
  const taal = taalOf(c);
  const { matras } = taal;
  const cells: TimelineCell[] = [];
  const landings: { at: number; landing: NonNullable<TimelineCell['landing']> }[] = [];

  for (const section of c.sections) {
    if (loopSectionId && section.id !== loopSectionId) continue;
    const written = expandSection(section, taal);
    if (written.length === 0) continue;
    const lands = mayLand(section) && written.length > matras && written.length % matras === 1;
    const body = lands ? written.slice(0, -1) : written;
    body.forEach((cell, index) => cells.push({ strokes: cell.strokes, ref: { sectionId: section.id, index } }));
    while (cells.length % matras !== 0) cells.push({ strokes: [null], ref: null });
    if (lands) {
      const index = written.length - 1;
      landings.push({ at: cells.length, landing: { strokes: written[index].strokes, ref: { sectionId: section.id, index } } });
    }
  }
  for (const { at, landing } of landings) cells[at % cells.length].landing = landing;
  return { matras, cells };
}
