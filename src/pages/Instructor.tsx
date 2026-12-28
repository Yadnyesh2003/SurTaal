import { useState } from 'react';
import { BolGrid } from '../components/BolGrid';
import { BolKeyboard } from '../components/BolKeyboard';
import { ask, Questions } from '../components/Dialog';
import { EditableGrid } from '../components/EditableGrid';
import { Icon } from '../components/Icon';
import { LibraryBar } from '../components/LibraryBar';
import { NewItemDialog, RenameDialog } from '../components/NewItemDialog';
import { NotationInput } from '../components/NotationInput';
import { TaalPicker } from '../components/TaalPicker';
import { toast } from '../components/Toast';
import { STRUCTURES, taalOf, type Section } from '../domain/composition';
import { canAdd, canDelete } from '../domain/structure';
import { useEditor } from '../store/editor';
import { exportFile, useLibrary } from '../store/library';
import { PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';
import styles from './Instructor.module.css';

/** Offers to save unsaved edits. Resolves to false if the user wants to stay. */
async function mayLeave(): Promise<boolean> {
  const { dirty, draft } = useEditor.getState();
  if (!dirty) return true;
  const answer = await ask('Save your changes?', `“${draft.name}” has changes that are not saved.`, ['Discard', 'Save']);
  if (answer === 'Discard') return true;
  return answer === 'Save' && trySave();
}

async function trySave(): Promise<boolean> {
  const { save, draft } = useEditor.getState();
  let saved = save();
  if (!saved && useEditor.getState().conflict) {
    const answer = await ask(
      'This item was changed in another tab',
      `“${draft.name}” was saved in another tab after you opened it here. Save yours as a copy, or replace the other version?`,
      ['Replace', 'Save as a copy'],
    );
    if (!answer) return false;
    saved = save(answer === 'Replace' ? 'replace' : 'copy');
  }
  if (saved) toast('Saved in this browser');
  else if (Object.keys(useEditor.getState().errors).length) toast('Not saved. Fix the marked lines first.');
  return saved;
}

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Instructor() {
  const { draft, dirty, readOnly, open, create, add, remove, setTaal, draftDohra, rename } = useEditor();
  const library = useLibrary();
  const [dialog, setDialog] = useState<'new' | 'rename' | null>(null);

  const deleteItem = async () => {
    const answer = await ask('Delete this item?', `“${draft.name}” will be removed from this browser. This cannot be undone.`, ['Delete']);
    if (!answer) return;
    if (library.items.some((i) => i.id === draft.id) && !library.remove(draft.id)) return;
    open(PRESETS[0]);
    toast('Deleted');
  };
  const importFile = async (file: File) => {
    if (!(await mayLeave())) return;
    const result = library.importJson(await file.text());
    if (result.ok) {
      open(result.item);
      toast(`Imported “${result.item.name}”`);
    } else
      await ask('This file could not be imported', <ul>{result.errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}</ul>, []);
  };
  const exportItem = () => {
    const item = useEditor.getState().snapshot();
    if (!item) return toast('Not exported. Fix the marked lines first.');
    const { filename, json } = exportFile(item);
    download(filename, json);
  };
  const addPart = (kind: Section['kind']) => {
    const id = add(kind);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`textarea[data-section="${id}"]`)?.focus());
  };
  const deletePart = async (s: Section) => {
    const empty = !s.notation.trim() && !useEditor.getState().texts[s.id]?.trim();
    if (empty || (await ask(`Delete ${s.title}?`, 'Its bols will be removed.', ['Delete']))) remove(s.id);
  };
  const fillDohra = async (dohra: Section) => {
    const text = useEditor.getState().texts[dohra.id] ?? dohra.notation;
    if (text.trim() && !(await ask('Replace the dohra?', 'The bols you wrote will be replaced with a draft made from the mukh.', ['Replace']))) return;
    if (!draftDohra()) toast('Write the mukh first.');
  };

  const parts = STRUCTURES[draft.type];
  const addButton = (kind: Section['kind'], label: string) => (
    <button key={kind} type="button" className="btn" onClick={() => addPart(kind)}>
      <Icon name="plus" />{`Add ${label.toLowerCase()}`}
    </button>
  );
  const absent = readOnly ? [] : parts.filter((p) => canAdd(draft, p.kind) && !draft.sections.some((s) => s.kind === p.kind));

  return (
    <>
      <PracticeView
        composition={draft}
        taalControl={readOnly ? undefined : <TaalPicker taal={taalOf(draft)} onChange={setTaal} />}
        toolbar={
          <LibraryBar
            current={draft} ownLabel="My saved" readOnly={readOnly}
            emptyHint="No saved items yet. Press New, or duplicate a default to edit it. Items are saved in this browser only."
            onSelect={async (c) => { if (await mayLeave()) open(c); }}
            actions={
              <>
                {dirty && <span className="tag tag-warning">Not saved</span>}
                <button type="button" className="btn" onClick={async () => { if (await mayLeave()) setDialog('new'); }}>New</button>
                {readOnly ? (
                  <button type="button" className="btn btn-primary" onClick={() => open(library.duplicate(draft), true)}>Duplicate to edit</button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => void trySave()}>Save</button>
                    <button type="button" className="btn" onClick={() => setDialog('rename')}>Rename</button>
                    <button type="button" className="btn" onClick={async () => { if (await mayLeave()) open(library.duplicate(useEditor.getState().draft), true); }}>Duplicate</button>
                    <button type="button" className="btn btn-danger" onClick={() => void deleteItem()}>Delete</button>
                  </>
                )}
                <label className={`btn ${styles.file}`}>
                  Import
                  <input
                    type="file" accept=".json,application/json" className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void importFile(file);
                    }}
                  />
                </label>
                <button type="button" className="btn" onClick={exportItem}>Export</button>
              </>
            }
          />
        }
        renderActions={(s) => {
          if (readOnly) return null;
          const part = parts.find((p) => p.kind === s.kind)!;
          const isLast = draft.sections.findLast((x) => x.kind === s.kind)!.id === s.id;
          return (
            <>
              {s.kind === 'dohra' && <button type="button" className="btn" onClick={() => void fillDohra(s)}>Draft from mukh</button>}
              {isLast && canAdd(draft, s.kind) && addButton(s.kind, part.label)}
              {canDelete(draft, s.id) && (
                <button type="button" className="btn btn-danger" aria-label={`Delete ${s.title}`} onClick={() => void deletePart(s)}>Delete</button>
              )}
            </>
          );
        }}
        renderBody={(s, taal) =>
          readOnly ? <BolGrid section={s} taal={taal} /> : (
            <>
              <EditableGrid section={s} taal={taal} />
              <NotationInput section={s} taal={taal} type={draft.type} />
            </>
          )}
        footer={absent.length > 0 && <div className={styles.absent}>{absent.map((p) => addButton(p.kind, p.label))}</div>}
      />
      {!readOnly && <BolKeyboard />}
      {dialog === 'new' && (
        <NewItemDialog onClose={() => setDialog(null)} onCreate={(type, taal, name) => { create(type, taal, name); setDialog(null); }} />
      )}
      {dialog === 'rename' && (
        <RenameDialog name={draft.name} onClose={() => setDialog(null)} onRename={(name) => { if (rename(name)) setDialog(null); }} />
      )}
      <Questions />
    </>
  );
}
