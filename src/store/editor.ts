import { create } from 'zustand';
import { parseComposition, taalFields, taalOf, type Composition, type CompositionType, type Section, type SectionKind } from '../domain/composition';
import { formatCells, parseNotation, type Issue } from '../domain/notation';
import { addSection, createComposition, deleteSection, draftDohra } from '../domain/structure';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { useLibrary } from './library';
import { usePlayer } from './player';
import { isPreset, PRESETS } from './presets';

type Editor = {
  draft: Composition;
  dirty: boolean;
  /** True for default presets. */
  readOnly: boolean;
  /** Typed text that has not been loaded into the grid yet, by section. */
  texts: Record<string, string>;
  /** Why the last attempt to load a section failed. */
  errors: Record<string, Issue[]>;
  conflict: boolean;
  open(c: Composition, unsaved?: boolean): void;
  create(type: CompositionType, taal: Taal, name: string): void;
  setText(sectionId: string, text: string): void;
  load(sectionId: string): boolean;
  /** Returns a message when the text is not exactly one valid box. */
  setCell(sectionId: string, index: number, text: string): string | null;
  add(kind: SectionKind): string | null;
  remove(sectionId: string): void;
  setTaal(taal: Taal): void;
  draftDohra(): boolean;
  rename(name: string): boolean;
  /**
   * Without a choice, stops and sets `conflict` when another tab has saved a
   * different version of this item since it was opened here.
   */
  save(onConflict?: 'replace' | 'copy'): boolean;
  /** The draft with everything typed and the current playback settings. Null if a line has an error. */
  snapshot(): Composition | null;
};

/** The same text for equal compositions, whatever the order of their fields. */
const fingerprint = (c: Composition | undefined): string | null => {
  const result = c && parseComposition(c);
  return result?.ok ? JSON.stringify(result.value) : null;
};
const storedVersion = (id: string) => fingerprint(useLibrary.getState().items.find((i) => i.id === id));

const without = <T>(record: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

export const useEditor = create<Editor>((set, get) => {
  let opened: string | null = null; // the stored version this draft started from

  const find = (id: string) => get().draft.sections.find((s) => s.id === id);
  const change = (draft: Composition) => set({ draft, dirty: true });
  const setNotation = (id: string, notation: string) => {
    change({ ...get().draft, sections: get().draft.sections.map((s) => (s.id === id ? { ...s, notation } : s)) });
    set({ texts: without(get().texts, id), errors: without(get().errors, id) });
  };

  return {
    draft: PRESETS[0],
    dirty: false,
    readOnly: true,
    texts: {},
    errors: {},
    conflict: false,

    open(c, unsaved = false) {
      opened = storedVersion(c.id);
      set({ draft: c, dirty: unsaved, readOnly: isPreset(c.id), texts: {}, errors: {}, conflict: false });
    },
    create(type, taal, name) {
      get().open(createComposition(type, taal, name), true);
    },
    setText(id, text) {
      if (get().readOnly) return;
      set({ texts: { ...get().texts, [id]: text }, errors: without(get().errors, id), dirty: true });
    },
    load(id) {
      const section = find(id);
      const text = get().texts[id];
      if (!section || text === undefined) return true;
      const errors = parseSection({ ...section, notation: text }, taalOf(get().draft)).issues.filter((i) => i.severity === 'error');
      if (errors.length) {
        set({ errors: { ...get().errors, [id]: errors } });
        return false;
      }
      setNotation(id, text);
      return true;
    },
    setCell(id, index, text) {
      const section = find(id);
      if (!section || get().readOnly) return null;
      if ((get().texts[id] ?? section.notation) !== section.notation) return 'Load the bols you typed into the grid first';
      const taal = taalOf(get().draft);
      const { cells, issues } = parseNotation(text, taal, { checkVibhags: false });
      if (issues.length) return issues[0].message;
      if (cells.length !== 1) return 'Write one box, for example ti or [ti te]';
      setNotation(id, formatCells(parseSection(section, taal).cells.with(index, cells[0]), taal));
      return null;
    },
    add(kind) {
      if (get().readOnly) return null;
      const before = new Set(get().draft.sections.map((s) => s.id));
      const draft = addSection(get().draft, kind);
      const added = draft.sections.find((s: Section) => !before.has(s.id));
      if (!added) return null;
      change(draft);
      return added.id;
    },
    remove(id) {
      if (get().readOnly) return;
      change(deleteSection(get().draft, id));
      set({ texts: without(get().texts, id), errors: without(get().errors, id) });
    },
    setTaal(taal) {
      if (get().readOnly) return;
      const { customTaal: _old, ...rest } = get().draft;
      change({ ...rest, ...taalFields(taal) });
    },
    draftDohra() {
      const mukh = get().draft.sections.find((s) => s.kind === 'mukh');
      const dohra = get().draft.sections.find((s) => s.kind === 'dohra');
      if (get().readOnly || !mukh || !dohra || !get().load(mukh.id)) return false;
      const taal = taalOf(get().draft);
      const { cells } = parseSection(find(mukh.id)!, taal);
      if (cells.length === 0) return false;
      setNotation(dohra.id, formatCells(draftDohra(cells), taal));
      return true;
    },
    rename(name) {
      const { draft, readOnly } = get();
      const trimmed = name.trim();
      if (readOnly || !trimmed) return false;
      const library = useLibrary.getState();
      if (library.items.some((i) => i.id === draft.id) && !library.rename(draft.id, trimmed)) return false;
      set({ draft: { ...draft, name: trimmed } });
      opened = storedVersion(draft.id);
      return true;
    },
    snapshot() {
      if (get().readOnly) return get().draft;
      const loaded = Object.keys(get().texts).map((id) => get().load(id));
      if (loaded.includes(false)) return null;
      const { bpm, layMode, avartansPerLay, lehraId } = usePlayer.getState().settings;
      return {
        ...get().draft,
        defaults: { bpm, lay: layMode, avartansPerLay, ...(lehraId ? { lehraId } : {}) },
      };
    },
    save(onConflict) {
      let draft = get().readOnly ? null : get().snapshot();
      if (!draft) return false;
      useLibrary.getState().reload();
      const stored = storedVersion(draft.id);
      if (stored !== null && stored !== opened) {
        if (!onConflict) {
          set({ conflict: true });
          return false;
        }
        if (onConflict === 'copy') draft = useLibrary.getState().duplicate(draft);
      }
      if (!useLibrary.getState().save(draft)) return false;
      opened = storedVersion(draft.id);
      set({ draft, dirty: false, conflict: false });
      return true;
    },
  };
});

// Another tab saved this item. With nothing edited here, show the newer version.
useLibrary.subscribe(({ items }) => {
  const { draft, dirty, open } = useEditor.getState();
  const stored = items.find((i) => i.id === draft.id);
  if (!dirty && stored && fingerprint(stored) !== fingerprint(draft)) open(stored);
});

// Kept here, not on the page, because the draft also outlives a visit to another page.
window.addEventListener('beforeunload', (e) => {
  if (useEditor.getState().dirty) e.preventDefault();
});
