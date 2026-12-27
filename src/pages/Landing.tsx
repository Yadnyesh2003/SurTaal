import { Link } from 'react-router';
import { Header } from '../components/Header';
import styles from './Landing.module.css';

export function Landing() {
  return (
    <>
      <Header />
      <main className={styles.main}>
        <h1>Practice tabla with a steady lehra</h1>
        <div className={styles.choices}>
          <section className="card">
            <h2>Instructor</h2>
            <p className="muted">Write taals, kaydas, relas and chakradhars, then save them for students.</p>
            <Link className="btn btn-primary" to="/instructor">Open instructor page</Link>
          </section>
          <section className="card">
            <h2>Student</h2>
            <p className="muted">Pick a composition, follow the bols and play along.</p>
            <Link className="btn btn-primary" to="/student">Open student page</Link>
          </section>
        </div>
      </main>
    </>
  );
}
