import { Link } from 'react-router';
import { useTheme } from '../store/theme';
import styles from './Header.module.css';

export function Header({ page, title }: { page?: string; title?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand}>SurTaal</Link>
      {page && <span className={styles.page}>{page}</span>}
      {title && <h1 className={styles.title}>{title}</h1>}
      <button type="button" className={`btn ${styles.theme}`} onClick={toggle}>
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </button>
    </header>
  );
}
