import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { create } from 'zustand';
import styles from './Dialog.module.css';

/** A modal built on the browser's own dialog, which keeps focus inside and closes on Escape. */
export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Closed before it leaves the page, so the browser gives focus back to where it was.
  useLayoutEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}

export const dialogStyles = styles;

const DESTRUCTIVE = ['Delete', 'Discard', 'Replace'];
const look = (action: string, isLast: boolean) =>
  DESTRUCTIVE.includes(action) ? (isLast ? 'btn-danger-solid' : 'btn-danger') : isLast ? 'btn-primary' : '';

type Question = { title: string; body: ReactNode; actions: string[]; answer(action: string | null): void };
const useQuestion = create<{ question: Question | null }>(() => ({ question: null }));

/** Asks the user and resolves with the chosen action, or null for Cancel. */
export function ask(title: string, body: ReactNode, actions: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    useQuestion.setState({
      question: { title, body, actions, answer: (action) => { useQuestion.setState({ question: null }); resolve(action); } },
    });
  });
}

/** Shows questions from ask(). Render once per page. */
export function Questions() {
  const question = useQuestion((s) => s.question);
  if (!question) return null;
  return (
    <Dialog title={question.title} onClose={() => question.answer(null)}>
      <div className={styles.body}>{question.body}</div>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={() => question.answer(null)}>{question.actions.length ? 'Cancel' : 'Close'}</button>
        {question.actions.map((action, i) => (
          <button key={action} type="button" className={`btn ${look(action, i === question.actions.length - 1)}`} onClick={() => question.answer(action)}>
            {action}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
