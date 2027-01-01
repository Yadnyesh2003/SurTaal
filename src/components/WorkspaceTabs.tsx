import { NavLink } from 'react-router';
import styles from './WorkspaceTabs.module.css';

/** The two things an instructor makes. */
export const WorkspaceTabs = () => (
  <nav aria-label="Instructor pages" className={styles.tabs}>
    <NavLink to="/instructor" end>Compositions</NavLink>
    <NavLink to="/instructor/lehra">Lehras</NavLink>
  </nav>
);
