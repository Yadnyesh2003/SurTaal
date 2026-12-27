import { useMemo, useState } from 'react';
import type { Section } from '../domain/composition';
import { formatCell } from '../domain/notation';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { useEditor } from '../store/editor';
import { BolGrid } from './BolGrid';
import styles from './EditableGrid.module.css';

/** The grid, with a small editor for the box that was clicked. */
export function EditableGrid({ section, taal }: { section: Section; taal: Taal }) {
  const [index, setIndex] = useState<number | null>(null);
  const cell = useMemo(() => (index === null ? undefined : parseSection(section, taal).cells[index]), [section, taal, index]);
  return (
    <>
      <BolGrid section={section} taal={taal} onCellClick={setIndex} selectedIndex={cell ? index : null} />
      {cell && index !== null && (
        <BoxEditor
          key={index} label={`Matra ${(index % taal.matras) + 1}`} initial={formatCell(cell)}
          onSave={(text) => {
            const problem = useEditor.getState().setCell(section.id, index, text);
            if (!problem) setIndex(null);
            return problem;
          }}
          onClose={() => setIndex(null)}
        />
      )}
    </>
  );
}

function BoxEditor({ label, initial, onSave, onClose }: {
  label: string; initial: string; onSave(text: string): string | null; onClose(): void;
}) {
  const [text, setText] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      className={styles.editor}
      onSubmit={(e) => { e.preventDefault(); setProblem(onSave(text)); }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <label>
        {label}
        <input
          className="field" autoFocus value={text} aria-label={label} aria-invalid={!!problem}
          autoCapitalize="off" autoComplete="off" spellCheck={false}
          onFocus={(e) => e.target.select()} onChange={(e) => { setText(e.target.value); setProblem(null); }}
        />
      </label>
      <button type="submit" className="btn btn-primary">Update box</button>
      <button type="button" className="btn" onClick={onClose}>Cancel</button>
      {problem && <p role="alert" className="error-text">{problem}</p>}
    </form>
  );
}
