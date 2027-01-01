import { create } from 'zustand';

type Item = { id: string; name: string };
type Parsed<T> = { ok: true; value: T } | { ok: false; errors: string[] };
type ImportResult<T> = { ok: true; item: T } | { ok: false; errors: string[] };
export type Library<T> = {
  items: T[];
  error: string | null;
  save(item: T): boolean;
  rename(id: string, name: string): boolean;
  remove(id: string): boolean;
  duplicate(item: T): T;
  /** Takes one item or a list. A list is imported as a whole or not at all, and its first item is returned. */
  importJson(text: string): ImportResult<T>;
  reload(): void;
};

/** Items the user saves in this browser. A backend would replace what is in here. */
export function createLibrary<T extends Item>({ key, parse, isBuiltIn }: {
  key: string; parse(json: unknown): Parsed<T>; isBuiltIn(id: string): boolean;
}) {
  function read(): Pick<Library<T>, 'items' | 'error'> {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
      if (raw === null) return { items: [], error: null };
      const results = (JSON.parse(raw) as unknown[]).map(parse);
      // A local item that was published as a default keeps its own place, under a new id.
      const items = results.flatMap((r) => (r.ok ? [isBuiltIn(r.value.id) ? { ...r.value, id: crypto.randomUUID() } : r.value] : []));
      if (items.length === results.length) {
        if (results.some((r) => r.ok && isBuiltIn(r.value.id))) localStorage.setItem(key, JSON.stringify(items));
        return { items, error: null };
      }
      localStorage.setItem(`${key}.backup`, raw);
      return { items, error: 'Some saved items could not be read. A backup was kept in this browser.' };
    } catch {
      try {
        if (raw !== null) localStorage.setItem(`${key}.backup`, raw);
      } catch {
        // Storage is unavailable, so there is nothing more to keep.
      }
      return { items: [], error: 'Saved items could not be read in this browser.' };
    }
  }

  const useLibrary = create<Library<T>>((set, get) => {
    const write = (items: T[]): boolean => {
      try {
        localStorage.setItem(key, JSON.stringify(items));
        set({ items, error: null });
        return true;
      } catch {
        set({ error: 'Could not save. Browser storage is full or blocked. Export the item to keep it.' });
        return false;
      }
    };
    return {
      ...read(),
      save(item) {
        if (isBuiltIn(item.id)) return false;
        const checked = parse(item);
        if (!checked.ok) {
          set({ error: `Could not save. ${checked.errors.join('; ')}` });
          return false;
        }
        const { items } = read(); // another tab may have saved since
        return write(items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
      },
      rename(id, name) {
        const item = get().items.find((i) => i.id === id);
        return !!item && name.trim() !== '' && get().save({ ...item, name: name.trim() });
      },
      remove(id) {
        const { items } = read();
        return items.some((i) => i.id === id) && write(items.filter((i) => i.id !== id));
      },
      duplicate: (item) => ({ ...structuredClone(item), id: crypto.randomUUID(), name: `${item.name.slice(0, 190)} copy` }),
      importJson(text) {
        let json: unknown;
        try {
          json = JSON.parse(text);
        } catch {
          return { ok: false, errors: ['The file is not valid JSON.'] };
        }
        const list = Array.isArray(json) ? json : [json];
        if (list.length === 0) return { ok: false, errors: ['The file is empty.'] };
        const { items } = read();
        const taken = new Set(items.map((i) => i.id));
        const added: T[] = [];
        const errors: string[] = [];
        list.forEach((one, i) => {
          const result = parse(one);
          if (!result.ok) return errors.push(...result.errors.map((e) => (list.length > 1 ? `Item ${i + 1}: ${e}` : e)));
          const item = taken.has(result.value.id) || isBuiltIn(result.value.id) ? { ...result.value, id: crypto.randomUUID() } : result.value;
          taken.add(item.id);
          added.push(item);
        });
        if (errors.length) return { ok: false, errors };
        return write([...items, ...added]) ? { ok: true, item: added[0] } : { ok: false, errors: [get().error!] };
      },
      reload: () => set(read()),
    };
  });

  // Another tab of this browser saved or deleted something.
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) useLibrary.getState().reload();
  });
  return useLibrary;
}

export function exportFile(item: Item): { filename: string; json: string } {
  const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return { filename: `${slug || 'composition'}.json`, json: JSON.stringify(item, null, 2) + '\n' };
}
