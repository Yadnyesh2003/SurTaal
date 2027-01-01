import file from '../../assets/lehras/lehras.json';
import { readLehra, type Lehra } from '../domain/lehra';

/** Every valid lehra in assets/lehras/lehras.json, in its order: the first that fits a taal is its default. */
export const LEHRAS: Lehra[] = (file as unknown[]).flatMap((json, i) => {
  const result = readLehra(json);
  if (result.ok) return [result.value];
  const message = `Lehra ${i + 1} was skipped: ${result.errors.join('; ')}`;
  if (import.meta.env.MODE === 'test') throw new Error(message);
  console.error(message);
  return [];
});

const ids = new Set(LEHRAS.map((l) => l.id));
export const isBuiltInLehra = (id: string) => ids.has(id);
