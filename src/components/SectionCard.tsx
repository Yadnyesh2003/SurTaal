import { useMemo, type ReactNode } from 'react';
import type { Section } from '../domain/composition';
import { landingLabel } from '../domain/structure';
import type { Taal } from '../domain/taals';
import { parseSection } from '../domain/timeline';
import { usePlayer } from '../store/player';
import styles from './SectionCard.module.css';

/** One part of the piece: its heading, its grid and, for the instructor, its editor. */
export function SectionCard({ section, taal, actions, children }: {
  section: Section; taal: Taal; actions?: ReactNode; children: ReactNode;
}) {
  const looping = usePlayer((s) => s.loopSectionId === section.id);
  const setLoop = usePlayer((s) => s.setLoop);
  const count = useMemo(() => parseSection(section, taal).cells.length * (section.repeat ?? 1), [section, taal]);
  const lands = section.kind === 'tihai' || section.kind === 'chakradhar';
  return (
    <section className="card" aria-label={section.title}>
      <div className={styles.head}>
        <h2>{section.title}</h2>
        {lands && count > 0 && <span className={styles.landing}>{landingLabel(count, taal.matras)}</span>}
        <div className={styles.actions}>
          <button
            type="button" className="btn" aria-pressed={looping} disabled={count === 0 && !looping}
            aria-label={`Loop ${section.title}`} onClick={() => setLoop(looping ? null : section.id)}
          >
            Loop
          </button>
          {actions}
        </div>
      </div>
      {children}
    </section>
  );
}
