import { STRUCTURES, taalFields, type Composition, type CompositionType, type Part, type Section, type SectionKind } from './composition';
import type { Cell } from './notation';
import type { Taal } from './taals';
import { DEFAULT_BPM } from './tempo';

const partOf = (c: Composition, kind: SectionKind): Part | undefined => STRUCTURES[c.type].find((p) => p.kind === kind);
const countOf = (c: Composition, kind: SectionKind) => c.sections.filter((s) => s.kind === kind).length;

const newSection = (part: Part): Section => ({
  id: crypto.randomUUID(),
  kind: part.kind,
  title: part.label,
  notation: '',
  ...(part.kind === 'chakradhar' ? { repeat: 3 } : {}),
});

function renumber(c: Composition): Composition {
  const seen: Partial<Record<SectionKind, number>> = {};
  return {
    ...c,
    sections: c.sections.map((s) => {
      const part = partOf(c, s.kind)!;
      const n = (seen[s.kind] = (seen[s.kind] ?? 0) + 1);
      return { ...s, title: part.max === 1 ? part.label : `${part.label} ${n}` };
    }),
  };
}

export function createComposition(type: CompositionType, taal: Taal, name: string): Composition {
  return renumber({
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name,
    type,
    ...taalFields(taal),
    defaults: { bpm: DEFAULT_BPM, lay: '1', avartansPerLay: 2 },
    sections: STRUCTURES[type].filter((p) => p.min > 0).map(newSection),
  });
}

export function canAdd(c: Composition, kind: SectionKind): boolean {
  const part = partOf(c, kind);
  return !!part && countOf(c, kind) < part.max;
}

export function addSection(c: Composition, kind: SectionKind): Composition {
  if (!canAdd(c, kind)) return c;
  const order = STRUCTURES[c.type].map((p) => p.kind);
  const at = c.sections.findLastIndex((s) => order.indexOf(s.kind) <= order.indexOf(kind)) + 1;
  return renumber({ ...c, sections: c.sections.toSpliced(at, 0, newSection(partOf(c, kind)!)) });
}

export function canDelete(c: Composition, sectionId: string): boolean {
  const section = c.sections.find((s) => s.id === sectionId);
  return !!section && countOf(c, section.kind) > partOf(c, section.kind)!.min;
}

export function deleteSection(c: Composition, sectionId: string): Composition {
  if (!canDelete(c, sectionId)) return c;
  return renumber({ ...c, sections: c.sections.filter((s) => s.id !== sectionId) });
}

/** The mukh played twice at double speed: two boxes of the mukh become one. */
export function draftDohra(mukh: Cell[]): Cell[] {
  const twice = [...mukh, ...mukh];
  return mukh.map((_, i) => ({ strokes: [...twice[2 * i].strokes, ...twice[2 * i + 1].strokes] }));
}

export function landingLabel(count: number, matras: number): string {
  if (count > matras && count % matras === 1) return 'Lands on sam';
  return `Ends on matra ${((count - 1) % matras) + 1}`;
}
