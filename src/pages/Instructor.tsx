import { useState } from 'react';
import { BolGrid } from '../components/BolGrid';
import { BolKeyboard } from '../components/BolKeyboard';
import { ask, Questions } from '../components/Dialog';
import { EditableGrid } from '../components/EditableGrid';
import { Icon } from '../components/Icon';
import { LibraryBar } from '../components/LibraryBar';
import { NewItemDialog, RenameDialog } from '../components/NewItemDialog';
import { ImportButton } from '../components/ImportButton';
import { NotationInput } from '../components/NotationInput';
import { download, mayLeave, trySave } from '../components/saving';
import { TaalPicker } from '../components/TaalPicker';
import { toast } from '../components/Toast';
import { WorkspaceTabs } from '../components/WorkspaceTabs';
import { STRUCTURES, taalOf, type Section } from '../domain/composition';
import { canAdd, canDelete } from '../domain/structure';
import { useEditor } from '../store/editor';
import { exportFile, useLibrary } from '../store/library';
import { PRESETS } from '../store/presets';
import { PracticeView } from './PracticeView';
import styles from './Instructor.module.css';

const problem = () => (Object.keys(useEditor.getState().errors).length ? 'Not saved. Fix the marked lines first.' : null);
const mayLeaveThis = () => mayLeave(useEditor, problem);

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
    if (!(await mayLeaveThis())) return;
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
    download(exportFile(item));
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
          <>
            <WorkspaceTabs />
            <LibraryBar
              current={draft} readOnly={readOnly} error={library.error}
              groups={[{ label: 'Defaults', items: PRESETS }, { label: 'My saved', items: library.items }]}
              hint={library.items.length === 0 && 'No saved items yet. Press New, or duplicate a default to edit it. Items are saved in this browser only.'}
              onSelect={async (id) => { if (await mayLeaveThis()) open([...PRESETS, ...library.items].find((c) => c.id === id)!); }}
              actions={
                <>
                  {dirty && <span className="tag tag-warning">Not saved</span>}
                  <button type="button" className="btn" onClick={async () => { if (await mayLeaveThis()) setDialog('new'); }}>New</button>
                  {readOnly ? (
                    <button type="button" className="btn btn-primary" onClick={() => open(library.duplicate(draft), true)}>Duplicate to edit</button>
                  ) : (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => void trySave(useEditor, problem)}>Save</button>
                      <button type="button" className="btn" onClick={() => setDialog('rename')}>Rename</button>
                      <button type="button" className="btn" onClick={async () => { if (await mayLeaveThis()) open(library.duplicate(useEditor.getState().draft), true); }}>Duplicate</button>
                      <button type="button" className="btn btn-danger" onClick={() => void deleteItem()}>Delete</button>
                    </>
                  )}
                  <ImportButton onFile={(file) => void importFile(file)} />
                  <button type="button" className="btn" onClick={exportItem}>Export</button>
                </>
              }
            />
          </>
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
