import { useEffect, useMemo, useState } from 'react';
import { engine } from '../audio/engine';
import { ask, Questions } from '../components/Dialog';
import { Header } from '../components/Header';
import { ImportButton } from '../components/ImportButton';
import { KeysPanel } from '../components/KeysPanel';
import { LehraGrid } from '../components/LehraGrid';
import { LehraNotation } from '../components/LehraNotation';
import { LibraryBar } from '../components/LibraryBar';
import { NewLehraDialog, RenameDialog } from '../components/NewItemDialog';
import { download, mayLeave, trySave } from '../components/saving';
import { Toast, toast } from '../components/Toast';
import { TransportBar } from '../components/TransportBar';
import { WorkspaceTabs } from '../components/WorkspaceTabs';
import { guideFor } from '../domain/guide';
import { fillCycle, formatLehra, HOLD, lehraCells, taalOfLehra, type Lehra } from '../domain/lehra';
import type { LehraKey } from '../domain/lehraKeys';
import { TAALS } from '../domain/taals';
import { useFullScreen } from '../hooks/useFullScreen';
import { useRecording } from '../hooks/useRecording';
import { exportFile } from '../store/createLibrary';
import { useLehraEditor } from '../store/lehraEditor';
import { allLehras, useLehraLibrary } from '../store/lehraLibrary';
import { LEHRAS } from '../store/lehras';
import { usePlayer } from '../store/player';
import { PRESETS } from '../store/presets';
import practice from './PracticeView.module.css';
import styles from './LehraStudio.module.css';

const taalNames = (l: Lehra) => l.taalIds.map((id) => TAALS[id].name).join(', ');
const BUILT_IN = [...new Set(LEHRAS.map(taalNames))].map((label) => ({ label, items: LEHRAS.filter((l) => taalNames(l) === label) }));
const problem = () => {
  const { error } = useLehraEditor.getState();
  return error && `Not saved. ${error}`;
};
const mayLeaveThis = () => mayLeave(useLehraEditor, problem);

/** Where an instructor plays, writes and saves lehras. */
export function LehraStudio() {
  const editor = useLehraEditor();
  const { draft, dirty, readOnly, at, parts, mode, open } = editor;
  const library = useLehraLibrary();
  const [dialog, setDialog] = useState<'new' | 'rename' | null>(null);
  const [loading, setLoading] = useState(false);
  const { full, enter, exit } = useFullScreen();

  const taal = useMemo(() => taalOfLehra(draft), [draft]);
  const guide = useMemo(() => guideFor(taal, PRESETS), [taal.id, taal.matras]);
  const cells = useMemo(() => lehraCells(draft.notation), [draft.notation]);

  // The tabla plays the theka, and the lehra is the one being written, also before it is saved.
  useEffect(() => {
    const { setComposition, setLoop } = usePlayer.getState();
    setComposition(guide);
    setLoop(guide.sections[0].id);
  }, [guide]);
  useEffect(() => {
    usePlayer.getState().setDraftLehra({ ...draft, notation: formatLehra(fillCycle(cells, draft.matras), taal) });
  }, [draft, cells, taal]);
  useEffect(() => () => {
    usePlayer.getState().stop();
    usePlayer.getState().setDraftLehra(null);
  }, []);

  const recording = useRecording({
    matras: draft.matras, parts,
    onDone(taken) {
      if (taken.length === 0) return toast('Nothing was recorded. Play after the count-in.');
      editor.replace(taken);
      toast('Recorded. Press Play to hear it, or Undo to go back.');
    },
  });
  useEffect(() => recording.cancel, [draft.id]);

  const press = (key: LehraKey): (() => void) => {
    const taken = recording.press(key.word);
    if (!taken && mode !== 'play' && !readOnly) editor.press(key.word);
    if (!taken && mode === 'write' && !readOnly) return () => {};
    const { ready, release } = engine.pressNote(key.semitone);
    const slow = setTimeout(() => setLoading(true), 150);
    void Promise.all([ready, engine.prepareHarmonium()])
      .catch(() => toast('The harmonium could not be loaded. Check your connection.'))
      .finally(() => { clearTimeout(slow); setLoading(false); });
    return release;
  };
  const write = (action: () => void) => () => { if (!readOnly && !recording.phase) action(); };

  const choose = async (next: () => Lehra, unsaved = false) => { if (await mayLeaveThis()) open(next(), unsaved); };
  const deleteItem = async () => {
    if (!(await ask('Delete this lehra?', `“${draft.name}” will be removed from this browser. This cannot be undone.`, ['Delete']))) return;
    if (library.items.some((i) => i.id === draft.id) && !library.remove(draft.id)) return;
    open(LEHRAS[0]);
    toast('Deleted');
  };
  const importFile = async (file: File) => {
    if (!(await mayLeaveThis())) return;
    const before = useLehraLibrary.getState().items.length;
    const result = library.importJson(await file.text());
    if (!result.ok)
      return void ask('This file could not be imported', <ul>{result.errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}</ul>, []);
    open(result.item);
    const count = useLehraLibrary.getState().items.length - before;
    toast(count > 1 ? `Imported ${count} lehras` : `Imported “${result.item.name}”`);
  };
  const exportItem = () => {
    const item = editor.snapshot();
    if (item) download(exportFile(item));
    else toast(`Not exported. ${useLehraEditor.getState().error}`);
  };

  const { phase } = recording;
  const keys = { onPress: press, onHold: write(() => editor.press(HOLD)), onDelete: write(editor.deleteLast) };
  return (
    <div>
      <div className={practice.bars} data-testid="bars" inert={full}>
        <Header title={draft.name} />
        <TransportBar taal={taal} lehraFixed taalControl={<span className={practice.taal}>Taal <strong>{taal.name}, {taal.matras} matras</strong></span>} />
      </div>
      <main className={`${practice.main} ${styles.main}`}>
        <div className={styles.page} inert={full}>
          <WorkspaceTabs />
          <LibraryBar
            label="Lehra" current={draft} readOnly={readOnly} error={library.error}
            groups={[...BUILT_IN, { label: 'My saved', items: library.items.map((l) => ({ id: l.id, name: `${l.name} · ${taalOfLehra(l).name}` })) }]}
            hint={library.items.length === 0 && 'No saved lehras yet. Press New, or duplicate a built-in one to edit it. Lehras are saved in this browser only.'}
            onSelect={(id) => void choose(() => allLehras().find((l) => l.id === id)!)}
            actions={
              <>
                {dirty && <span className="tag tag-warning">Not saved</span>}
                <button type="button" className="btn" onClick={async () => { if (await mayLeaveThis()) setDialog('new'); }}>New</button>
                {readOnly ? (
                  <button type="button" className="btn btn-primary" onClick={() => open(library.duplicate(draft), true)}>Duplicate to edit</button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => void trySave(useLehraEditor, problem)}>Save</button>
                    <button type="button" className="btn" onClick={() => setDialog('rename')}>Rename</button>
                    <button type="button" className="btn" onClick={() => void choose(() => library.duplicate(useLehraEditor.getState().draft), true)}>Duplicate</button>
                    <button type="button" className="btn btn-danger" onClick={() => void deleteItem()}>Delete</button>
                  </>
                )}
                <ImportButton onFile={(file) => void importFile(file)} />
                <button type="button" className="btn" onClick={exportItem}>Export</button>
              </>
            }
          />
          <section className="card" aria-label="Notes">
            <div className={styles.head}>
              <h2>{draft.name}</h2>
              {draft.draft && <span className="tag">Draft, not checked by a musician</span>}
            </div>
            <LehraGrid
              cells={phase ? recording.cells : cells} taal={taal} selected={readOnly || phase ? undefined : Math.floor(at)}
              onSelect={readOnly || phase ? undefined : editor.select}
            />
            {!full && <LehraNotation recorded={phase && formatLehra(recording.cells, taal)} />}
          </section>
        </div>
        <KeysPanel
          taal={taal} written={cells.length} keys={keys} onUndo={write(editor.undo)} recording={recording} loading={loading}
          full={full} onEnter={enter} onExit={exit}
        />
      </main>
      {dialog === 'new' && <NewLehraDialog taal={taal} onClose={() => setDialog(null)} onCreate={(t, name) => { editor.create(t, name); setDialog(null); }} />}
      {dialog === 'rename' && <RenameDialog name={draft.name} onClose={() => setDialog(null)} onRename={(name) => { if (editor.rename(name)) setDialog(null); }} />}
      <Questions />
      {!full && <Toast />}
    </div>
  );
}
