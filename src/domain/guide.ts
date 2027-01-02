import type { Composition } from './composition';
import { createComposition } from './structure';
import type { Taal } from './taals';

/** What the tabla plays while a lehra is written: the theka, or plain beats for a custom taal. */
export function guideFor(taal: Taal, presets: Composition[]): Composition {
  const id = `guide-${taal.id}-${taal.matras}`;
  const theka = presets.find((p) => p.type === 'theka' && p.taalId === taal.id);
  if (theka) return { ...theka, id, sections: theka.sections.filter((s) => s.kind === 'theka') };
  const guide = createComposition('theka', taal, taal.name);
  const beats = taal.vibhags.map((size, v) =>
    [taal.marks[v] === 'X' ? 'dha' : taal.marks[v] === '0' ? 'ta' : 'dhin', ...Array<string>(size - 1).fill('ti')].join(' '));
  return { ...guide, id, sections: [{ ...guide.sections[0], notation: beats.join(' | ') }] };
}
