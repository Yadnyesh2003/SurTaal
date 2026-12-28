import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { BolGrid } from '../components/BolGrid';
import { Header } from '../components/Header';
import { SectionCard } from '../components/SectionCard';
import { Toast } from '../components/Toast';
import { TransportBar } from '../components/TransportBar';
import barStyles from '../components/TransportBar.module.css';
import { taalOf, type Composition, type Section } from '../domain/composition';
import type { Taal } from '../domain/taals';
import { useFollow } from '../hooks/useFollow';
import { usePlayhead } from '../hooks/usePlayhead';
import { usePlayer } from '../store/player';
import styles from './PracticeView.module.css';

/** Plays and shows a composition. The instructor page adds its editor through the render props. */
export function PracticeView({ composition, toolbar, taalControl, renderBody, renderActions, footer }: {
  composition: Composition;
  toolbar: ReactNode;
  taalControl?: ReactNode;
  renderBody?: (section: Section, taal: Taal) => ReactNode;
  renderActions?: (section: Section) => ReactNode;
  footer?: ReactNode;
}) {
  const taal = useMemo(() => taalOf(composition), [composition]);
  const setComposition = usePlayer((s) => s.setComposition);
  const playing = usePlayer((s) => s.status === 'playing');
  const { following, followTo, resume } = useFollow(playing);
  const root = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLDivElement>(null);

  useEffect(() => setComposition(composition), [composition, setComposition]);
  useEffect(() => () => usePlayer.getState().stop(), []);

  useLayoutEffect(() => {
    const measure = () => root.current?.style.setProperty('--bars-height', `${bars.current!.offsetHeight}px`);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(bars.current!);
    return () => observer.disconnect();
  }, []);

  // Marked directly in the page, so that the grids are not drawn again on every beat.
  usePlayhead((head) => {
    const last = root.current?.querySelector('[data-active]');
    last?.removeAttribute('data-active');
    last?.removeAttribute('aria-current');
    if (!head?.ref) return;
    const cell = root.current?.querySelector(`[data-cell="${CSS.escape(`${head.ref.sectionId}:${head.ref.index}`)}"]`);
    if (!cell) return;
    cell.setAttribute('data-active', '');
    cell.setAttribute('aria-current', 'true');
    followTo(cell.closest('[data-vibhag]')!);
  });

  return (
    <div ref={root}>
      <div ref={bars} className={styles.bars} data-testid="bars">
        <Header title={composition.name} />
        <TransportBar taalControl={taalControl ?? <span className={`${styles.taal} ${barStyles.slider}`}>Taal <strong>{taal.name}, {taal.matras} matras</strong></span>} />
      </div>
      <main className={styles.main}>
        {toolbar}
        {composition.sections.map((s) => (
          <SectionCard key={s.id} section={s} type={composition.type} taal={taal} actions={renderActions?.(s)}>
            {renderBody ? renderBody(s, taal) : <BolGrid section={s} taal={taal} />}
          </SectionCard>
        ))}
        {footer}
      </main>
      {playing && !following && (
        <button type="button" className={`btn btn-primary ${styles.follow}`} onClick={resume}>Follow</button>
      )}
      <Toast />
    </div>
  );
}
