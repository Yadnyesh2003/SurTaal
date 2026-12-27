import { parseComposition, type Composition } from '../domain/composition';

const files = import.meta.glob<unknown>('/assets/presets/*.json', { eager: true, import: 'default' });

/** Every valid file in assets/presets, thekas first, then by name. */
export const PRESETS: Composition[] = Object.entries(files)
  .flatMap(([path, json]) => {
    const result = parseComposition(json);
    if (result.ok) return [result.value];
    const message = `Preset ${path} was skipped: ${result.errors.join('; ')}`;
    if (import.meta.env.MODE === 'test') throw new Error(message);
    console.error(message);
    return [];
  })
  .sort((a, b) => Number(b.type === 'theka') - Number(a.type === 'theka') || a.name.localeCompare(b.name));

const ids = new Set(PRESETS.map((p) => p.id));
export const isPreset = (id: string) => ids.has(id);
