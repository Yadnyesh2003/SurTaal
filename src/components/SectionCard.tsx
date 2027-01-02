import { useMemo, type ReactNode } from 'react';
import { TYPE_LABELS, type CompositionType, type Section } from '../domain/composition';
import { landingLabel } from '../domain/structure';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { usePlayer } from '../store/player';
import { Icon } from './Icon';
import styles from './SectionCard.module.css';

/** One part of the piece: its heading, its grid and, for the instructor, its editor. */
export function SectionCard({ section, type, taal, actions, children }: {
  section: Section; type: CompositionType; taal: Taal; actions?: ReactNode; children: ReactNode;
}) {
  const looping = usePlayer((s) => s.loopSectionId === section.id);
  const setLoop = usePlayer((s) => s.setLoop);
  const count = useMemo(() => parseSection(section, taal).cells.length * (section.repeat ?? 1), [section, taal]);
  const lands = section.kind === 'tihai' || section.kind === 'chakradhar';
  return (
    <section className="card" aria-label={section.title}>
      <div className={styles.head}>
        <h2>{section.title}</h2>
        <span className={styles.context}>
          {TYPE_LABELS[type]}{count > 0 && ` · ${count} matras`}{section.repeat ? ` · played ${section.repeat} times` : ''}
        </span>
        {lands && count > 0 && <span className="tag">{landingLabel(count, taal.matras)}</span>}
        <div className={styles.actions}>
          <button
            type="button" className="btn" aria-pressed={looping} disabled={count === 0 && !looping}
            aria-label={`Loop ${section.title}`} onClick={() => setLoop(looping ? null : section.id)}
          >
            <Icon name={looping ? 'check' : 'loop'} />Loop
          </button>
          {actions}
        </div>
      </div>
      {children}
    </section>
  );
}
