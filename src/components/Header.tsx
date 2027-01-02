import { Link, NavLink } from 'react-router';
import { useTheme } from '../store/theme';
import { Icon } from './Icon';
import styles from './Header.module.css';

export function Header({ title }: { title?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}><Icon name="tabla" size={22} />SurTaal</Link>
      <nav aria-label="Workspaces" className={styles.nav}>
        <NavLink to="/instructor">Instructor</NavLink>
        <NavLink to="/student">Student</NavLink>
      </nav>
      {title && <h1 className={styles.title} title={title}>{title}</h1>}
      <button type="button" className={`btn btn-quiet ${styles.theme}`} onClick={toggle}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
        <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
      </button>
    </header>
  );
}
