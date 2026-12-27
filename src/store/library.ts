import { create } from 'zustand';
import { parseComposition, type Composition } from '../domain/composition';
import { isPreset } from './presets';

export const STORAGE_KEY = 'surtaal.compositions.v1';

type ImportResult = { ok: true; item: Composition } | { ok: false; errors: string[] };
type Library = {
  items: Composition[];
  error: string | null;
  save(c: Composition): boolean;
  rename(id: string, name: string): boolean;
  remove(id: string): boolean;
  duplicate(c: Composition): Composition;
  importJson(text: string): ImportResult;
  reload(): void;
};

function read(): Pick<Library, 'items' | 'error'> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { items: [], error: null };
    const results = (JSON.parse(raw) as unknown[]).map(parseComposition);
    // A local item that was published as a default keeps its own place, under a new id.
    const items = results.flatMap((r) => (r.ok ? [isPreset(r.value.id) ? { ...r.value, id: crypto.randomUUID() } : r.value] : []));
    if (items.length === results.length) {
      if (results.some((r) => r.ok && isPreset(r.value.id))) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return { items, error: null };
    }
    localStorage.setItem(`${STORAGE_KEY}.backup`, raw);
    return { items, error: 'Some saved items could not be read. A backup was kept in this browser.' };
  } catch {
    try {
      if (raw !== null) localStorage.setItem(`${STORAGE_KEY}.backup`, raw);
    } catch {
      // Storage is unavailable, so there is nothing more to keep.
    }
    return { items: [], error: 'Saved items could not be read in this browser.' };
  }
}

export const useLibrary = create<Library>((set, get) => {
  const write = (items: Composition[]): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      set({ items, error: null });
      return true;
    } catch {
      set({ error: 'Could not save. Browser storage is full or blocked. Export the item to keep it.' });
      return false;
    }
  };
  return {
    ...read(),
    save(c) {
      if (isPreset(c.id)) return false;
      const checked = parseComposition(c);
      if (!checked.ok) {
        set({ error: `Could not save. ${checked.errors.join('; ')}` });
        return false;
      }
      const { items } = read(); // another tab may have saved since
      return write(items.some((i) => i.id === c.id) ? items.map((i) => (i.id === c.id ? c : i)) : [...items, c]);
    },
    rename(id, name) {
      const item = get().items.find((i) => i.id === id);
      return !!item && name.trim() !== '' && get().save({ ...item, name: name.trim() });
    },
    remove(id) {
      const { items } = read();
      return items.some((i) => i.id === id) && write(items.filter((i) => i.id !== id));
    },
    duplicate: (c) => ({ ...structuredClone(c), id: crypto.randomUUID(), name: `${c.name.slice(0, 190)} copy` }),
    importJson(text) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        return { ok: false, errors: ['The file is not valid JSON.'] };
      }
      const result = parseComposition(json);
      if (!result.ok) return result;
      const taken = isPreset(result.value.id) || get().items.some((i) => i.id === result.value.id);
      const item = taken ? { ...result.value, id: crypto.randomUUID() } : result.value;
      return get().save(item) ? { ok: true, item } : { ok: false, errors: [get().error!] };
    },
    reload: () => set(read()),
  };
});

export function exportFile(c: Composition): { filename: string; json: string } {
  const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return { filename: `${slug || 'composition'}.json`, json: JSON.stringify(c, null, 2) + '\n' };
}

// Another tab of this browser saved or deleted something.
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY || e.key === null) useLibrary.getState().reload();
});
