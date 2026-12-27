import { readLehra, type Lehra } from '../domain/lehra';

const files = import.meta.glob<unknown>('/assets/lehras/*.json', { eager: true, import: 'default' });

/** Every valid file in assets/lehras, by name. */
export const LEHRAS: Lehra[] = Object.entries(files)
  .flatMap(([path, json]) => {
    try {
      return [readLehra(json)];
    } catch (cause) {
      if (import.meta.env.MODE === 'test') throw cause;
      console.error(`Lehra ${path} was skipped`, cause);
      return [];
    }
  })
  .sort((a, b) => a.name.localeCompare(b.name));
