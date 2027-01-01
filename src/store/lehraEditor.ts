import { create } from 'zustand';
import { fillCycle, formatLehra, HOLD, lehraCells, readLehra, shorten, spread, taalOfLehra, taalsLike, type Lehra } from '../domain/lehra';
import type { Taal } from '../domain/taals';
import type { KeyMode } from './keyboard';
import { useLehraLibrary } from './lehraLibrary';
import { LEHRAS, isBuiltInLehra } from './lehras';

/** Equal parts of a matra that one key press fills. */
export type Parts = 1 | 2 | 4;

type LehraEditor = {
  /** Its notation can always be read, but may be shorter than the cycle while it is written. */
  draft: Lehra;
  dirty: boolean;
  /** True for the built-in lehras. */
  readOnly: boolean;
  /** Typed text that is not in the grid yet. */
  text: string | null;
  error: string | null;
  /** Where the next key writes, in matras. */
  at: number;
  parts: Parts;
  mode: KeyMode;
  /** Earlier versions of the notation, latest last. */
  past: string[];
  conflict: boolean;
  open(l: Lehra, unsaved?: boolean): void;
  create(taal: Taal, name: string): void;
  select(matra: number): void;
  /** Writes a note or a hold at the current place and moves on. */
  press(word: string): void;
  deleteLast(): void;
  undo(): void;
  /** Replaces all matras, for example with a recording. */
  replace(cells: string[][]): void;
  setText(text: string): void;
  loadText(): boolean;
  rename(name: string): boolean;
  /** The draft with everything typed, its empty matras filled with holds. Null when it cannot be used. */
  snapshot(): Lehra | null;
  /** Stops and sets `conflict` when another tab has saved a different version since it was opened here. */
  save(onConflict?: 'replace' | 'copy'): boolean;
};

const fingerprint = (l: Lehra | undefined): string | null => {
  const result = l && readLehra(l);
  return result?.ok ? JSON.stringify(result.value) : null;
};
const storedVersion = (id: string) => fingerprint(useLehraLibrary.getState().items.find((i) => i.id === id));
const MAX_UNDO = 100;

export const useLehraEditor = create<LehraEditor>((set, get) => {
  let opened: string | null = null; // the stored version this draft started from

  const cellsNow = () => lehraCells(get().draft.notation);
  const change = (cells: string[][], at: number) => {
    const { draft, past } = get();
    set({
      draft: { ...draft, notation: formatLehra(cells, taalOfLehra(draft)) },
      past: [...past, draft.notation].slice(-MAX_UNDO), dirty: true, text: null, error: null, at,
    });
  };
  /** Typed text goes into the grid before a key changes it. */
  const ready = () => !get().readOnly && get().loadText();
  const place = () => {
    const { at, parts } = get();
    const slot = Math.ceil(at * parts - 1e-9); // the part may be longer than the one before
    return { matra: Math.floor(slot / parts), part: slot % parts };
  };

  return {
    draft: LEHRAS[0],
    dirty: false,
    readOnly: true,
    text: null,
    error: null,
    at: 0,
    parts: 1,
    mode: 'write-play',
    past: [],
    conflict: false,

    open(l, unsaved = false) {
      opened = storedVersion(l.id);
      set({ draft: l, dirty: unsaved, readOnly: isBuiltInLehra(l.id), text: null, error: null, at: 0, past: [], conflict: false });
    },
    create(taal, name) {
      get().open({ id: crypto.randomUUID(), name, taalIds: taalsLike(taal), matras: taal.matras, draft: false, notation: '' }, true);
    },
    select(matra) {
      if (!ready()) return;
      const { length } = cellsNow();
      set({ at: Math.min(matra, length), error: matra > length ? 'The matras before this one are still empty. Writing starts there.' : null });
    },
    press(word) {
      if (!ready()) return;
      const { matra, part } = place();
      const { parts, draft } = get();
      if (matra >= draft.matras) return set({ error: 'The cycle is full. Choose a matra to write over it.' });
      if (word === HOLD && matra === 0 && part === 0) return set({ error: 'Begin with a note. There is nothing to hold yet.' });
      const cells = cellsNow();
      const slots = (part > 0 && cells[matra] && spread(cells[matra], parts)) || Array<string>(parts).fill(HOLD);
      slots[part] = word;
      cells[matra] = shorten(slots);
      change(cells, matra + (part + 1) / parts);
    },
    deleteLast() {
      if (!ready()) return;
      const { parts } = get();
      const { matra, part } = place();
      const slot = matra * parts + part - 1;
      if (slot < 0) return;
      const m = Math.floor(slot / parts);
      const cells = cellsNow();
      const slots = spread(cells[m], parts) ?? Array<string>(parts).fill(HOLD);
      slots[slot % parts] = HOLD;
      if (slot % parts === 0 && m === cells.length - 1) cells.pop();
      else if (slot === 0) return set({ at: 0, error: 'The first matra needs a note. Press a key to replace it.' });
      else cells[m] = shorten(slots);
      change(cells, slot / parts);
    },
    undo() {
      const { past, draft, readOnly } = get();
      if (readOnly || past.length === 0) return;
      const notation = past.at(-1)!;
      set({ draft: { ...draft, notation }, past: past.slice(0, -1), dirty: true, text: null, error: null, at: lehraCells(notation).length });
    },
    replace(cells) {
      if (!get().readOnly) change(cells, cells.length);
    },
    setText(text) {
      if (!get().readOnly) set({ text, error: null, dirty: true });
    },
    loadText() {
      const { text, draft } = get();
      if (text === null) return true;
      try {
        const cells = lehraCells(text);
        if (cells.length > draft.matras) throw new Error(`This has ${cells.length} matras. The cycle has ${draft.matras}`);
        change(cells, cells.length);
        return true;
      } catch (cause) {
        set({ error: (cause as Error).message });
        return false;
      }
    },
    rename(name) {
      const { draft, readOnly } = get();
      const trimmed = name.trim();
      if (readOnly || !trimmed) return false;
      const library = useLehraLibrary.getState();
      if (library.items.some((i) => i.id === draft.id) && !library.rename(draft.id, trimmed)) return false;
      set({ draft: { ...draft, name: trimmed } });
      opened = storedVersion(draft.id);
      return true;
    },
    snapshot() {
      if (get().readOnly) return get().draft;
      if (!get().loadText()) return null;
      const { draft } = get();
      const cells = cellsNow();
      if (cells.length === 0) {
        set({ error: 'Write at least one note first.' });
        return null;
      }
      return { ...draft, notation: formatLehra(fillCycle(cells, draft.matras), taalOfLehra(draft)) };
    },
    save(onConflict) {
      let draft = get().readOnly ? null : get().snapshot();
      if (!draft) return false;
      useLehraLibrary.getState().reload();
      const stored = storedVersion(draft.id);
      if (stored !== null && stored !== opened) {
        if (!onConflict) {
          set({ conflict: true });
          return false;
        }
        if (onConflict === 'copy') draft = useLehraLibrary.getState().duplicate(draft);
      }
      // Marked as saved first, or the change below would look like another tab's.
      const before = get();
      set({ draft, dirty: false, conflict: false });
      if (!useLehraLibrary.getState().save(draft)) {
        set({ draft: before.draft, dirty: true });
        return false;
      }
      opened = storedVersion(draft.id);
      return true;
    },
  };
});

// Another tab saved this lehra. With nothing edited here, show the newer version.
useLehraLibrary.subscribe(({ items }) => {
  const { draft, dirty, open } = useLehraEditor.getState();
  const stored = items.find((i) => i.id === draft.id);
  if (!dirty && stored && fingerprint(stored) !== fingerprint(draft)) open(stored);
});

window.addEventListener('beforeunload', (e) => {
  if (useLehraEditor.getState().dirty) e.preventDefault();
});
