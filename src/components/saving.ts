import { ask } from './Dialog';
import { toast } from './Toast';

/** What the composition editor and the lehra editor have in common. */
type Editor = {
  getState(): { dirty: boolean; conflict: boolean; draft: { name: string }; save(onConflict?: 'replace' | 'copy'): boolean };
};

/** Saves, and asks what to do when another tab changed the item. `problem` is shown if it has errors. */
export async function trySave(editor: Editor, problem: () => string | null): Promise<boolean> {
  const { save, draft } = editor.getState();
  let saved = save();
  if (!saved && editor.getState().conflict) {
    const answer = await ask(
      'This item was changed in another tab',
      `“${draft.name}” was saved in another tab after you opened it here. Save yours as a copy, or replace the other version?`,
      ['Replace', 'Save as a copy'],
    );
    if (!answer) return false;
    saved = save(answer === 'Replace' ? 'replace' : 'copy');
  }
  const message = saved ? 'Saved in this browser' : problem();
  if (message) toast(message);
  return saved;
}

/** Offers to save unsaved edits. Resolves to false if the user wants to stay. */
export async function mayLeave(editor: Editor, problem: () => string | null): Promise<boolean> {
  const { dirty, draft } = editor.getState();
  if (!dirty) return true;
  const answer = await ask('Save your changes?', `“${draft.name}” has changes that are not saved.`, ['Discard', 'Save']);
  if (answer === 'Discard') return true;
  return answer === 'Save' && trySave(editor, problem);
}

export function download({ filename, json }: { filename: string; json: string }) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
