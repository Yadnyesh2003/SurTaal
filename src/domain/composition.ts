import { z } from 'zod';
import { MAX_MATRAS, MIN_MATRAS, TAALS, type Taal, type TaalId } from './taals';
import { MAX_BPM } from './tempo';

export type LayMode = '1' | '2' | '4' | 'auto-1-2' | 'auto-1-2-4';
export type SectionKind = 'theka' | 'variation' | 'mukh' | 'dohra' | 'palta' | 'tihai' | 'leadIn' | 'chakradhar' | 'part';
export type CompositionType = 'theka' | 'kayda' | 'rela' | 'chakradhar' | 'custom';

export type Section = {
  id: string;
  kind: SectionKind;
  title: string;
  /** The text the instructor wrote. The grid is always parsed from it. */
  notation: string;
  repeat?: number;
};

export type Composition = {
  schemaVersion: 1;
  id: string;
  name: string;
  type: CompositionType;
  taalId: TaalId | 'custom';
  customTaal?: Pick<Taal, 'matras' | 'vibhags' | 'marks'>;
  defaults: { bpm: number; lay: LayMode; avartansPerLay: number; lehraId?: string };
  sections: Section[];
};

/** Lower than the slowest tempo offered, so that items saved with the earlier limit still open. */
const MIN_SAVED_BPM = 20;
export const MAX_AVARTANS_PER_LAY = 64;

/** density: strokes per box suggested to the writer. What is typed decides what plays. */
export type Part = { kind: SectionKind; label: string; min: number; max: number; density: number };

export const STRUCTURES: Record<CompositionType, Part[]> = {
  theka: [
    { kind: 'theka', label: 'Theka', min: 1, max: 1, density: 1 },
    { kind: 'variation', label: 'Variation', min: 0, max: Infinity, density: 1 },
  ],
  kayda: [
    { kind: 'mukh', label: 'Mukh', min: 1, max: 1, density: 1 },
    { kind: 'dohra', label: 'Dohra', min: 1, max: 1, density: 2 },
    { kind: 'palta', label: 'Palta', min: 1, max: Infinity, density: 2 },
    { kind: 'tihai', label: 'Tihai', min: 1, max: Infinity, density: 2 },
  ],
  rela: [
    { kind: 'mukh', label: 'Mukh', min: 1, max: 1, density: 4 },
    { kind: 'dohra', label: 'Dohra', min: 0, max: 1, density: 4 },
    { kind: 'palta', label: 'Palta', min: 1, max: Infinity, density: 4 },
    { kind: 'tihai', label: 'Tihai', min: 1, max: Infinity, density: 4 },
  ],
  chakradhar: [
    { kind: 'leadIn', label: 'Lead-in', min: 0, max: 1, density: 2 },
    { kind: 'chakradhar', label: 'Chakradhar', min: 1, max: Infinity, density: 2 },
  ],
  custom: [{ kind: 'part', label: 'Part', min: 1, max: Infinity, density: 1 }],
};

const sectionSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['theka', 'variation', 'mukh', 'dohra', 'palta', 'tihai', 'leadIn', 'chakradhar', 'part']),
  title: z.string().max(200),
  notation: z.string().max(20_000),
  repeat: z.number().int().min(1).max(9).optional(),
});

const customTaalSchema = z
  .object({
    matras: z.number().int().min(MIN_MATRAS).max(MAX_MATRAS),
    vibhags: z.array(z.number().int().min(1)).min(1),
    marks: z.array(z.union([z.literal('X'), z.literal('0'), z.number().int()])),
  })
  .refine((t) => t.vibhags.reduce((a, b) => a + b, 0) === t.matras, 'vibhags must add up to matras')
  .refine((t) => t.marks.length === t.vibhags.length, 'each vibhag needs one mark');

export const compositionSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().min(1),
    name: z.string().max(200).refine((n) => n.trim() !== '', 'name cannot be empty'),
    type: z.enum(['theka', 'kayda', 'rela', 'chakradhar', 'custom']),
    taalId: z.enum([...(Object.keys(TAALS) as [TaalId, ...TaalId[]]), 'custom']),
    customTaal: customTaalSchema.optional(),
    defaults: z.object({
      bpm: z.number().min(MIN_SAVED_BPM).max(MAX_BPM),
      lay: z.enum(['1', '2', '4', 'auto-1-2', 'auto-1-2-4']),
      avartansPerLay: z.number().int().min(1).max(MAX_AVARTANS_PER_LAY),
      lehraId: z.string().optional(),
    }),
    sections: z.array(sectionSchema).max(200),
  })
  .superRefine((c, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (c.taalId === 'custom' && !c.customTaal) fail('customTaal', 'a custom taal needs its matras and vibhags');
    if (new Set(c.sections.map((s) => s.id)).size !== c.sections.length) fail('sections', 'two sections have the same id');
    const parts = STRUCTURES[c.type];
    for (const part of parts) {
      const count = c.sections.filter((s) => s.kind === part.kind).length;
      if (count < part.min) fail('sections', `${part.label}: at least ${part.min} is needed`);
      if (count > part.max) fail('sections', `${part.label}: at most ${part.max} is allowed`);
    }
    for (const s of c.sections)
      if (!parts.some((p) => p.kind === s.kind)) fail('sections', `a ${c.type} cannot contain a ${s.kind}`);
  });

export function parseComposition(json: unknown): { ok: true; value: Composition } | { ok: false; errors: string[] } {
  const result = compositionSchema.safeParse(json);
  if (result.success) return { ok: true, value: result.data as Composition };
  return {
    ok: false,
    errors: result.error.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message)),
  };
}

export function taalOf(c: Composition): Taal {
  if (c.taalId !== 'custom') return TAALS[c.taalId];
  const t = c.customTaal!;
  return { id: 'custom', name: `Custom (${t.matras})`, matras: t.matras, vibhags: t.vibhags, marks: t.marks };
}

/** The composition fields that describe a taal. */
export function taalFields(taal: Taal): Pick<Composition, 'taalId' | 'customTaal'> {
  if (taal.id !== 'custom') return { taalId: taal.id };
  return { taalId: 'custom', customTaal: { matras: taal.matras, vibhags: taal.vibhags, marks: taal.marks } };
}

export const TYPE_LABELS: Record<CompositionType, string> = {
  kayda: 'Kayda', theka: 'Taal and variations', rela: 'Rela', chakradhar: 'Chakradhar', custom: 'Free form',
};
