import { Link } from 'react-router';
import large from '/assets/images/tabla-harmonium-1440.webp';
import small from '/assets/images/tabla-harmonium-720.webp';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import styles from './Landing.module.css';

const BENEFITS = [
  { icon: 'grid', title: 'Structured bol grids', text: 'Every matra has its own box, grouped by vibhag, with sam, taali and khali marked.' },
  { icon: 'playing', title: 'Tabla and lehra together', text: 'Both follow one matra clock, so they stay in time when you change the BPM.' },
  { icon: 'copies', title: 'Reusable compositions', text: 'Start from a default, make a copy and shape it into your own kayda, rela or chakradhar.' },
] as const;

export function Landing() {
  return (
    <>
      <Header />
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1>Practise tabla with a steady lehra</h1>
          <p>SurTaal plays tabla compositions with a synchronized harmonium lehra, and shows every bol as you hear it.</p>
        </div>
        <div className={styles.picture}>
          <img
            src={large} srcSet={`${small} 720w, ${large} 1440w`} sizes="(width < 1024px) 100vw, 640px"
            width={1440} height={960} alt="A copper bayan and a wooden dayan, the two drums of a tabla, in front of a harmonium"
          />
        </div>
        <div className={styles.choices}>
          <section className="card">
            <span className={styles.badge}><Icon name="pencil" size={22} /></span>
            <h2>Instructor workspace</h2>
            <p className="muted">Write taals, kaydas, relas and chakradhars, then save them for practice.</p>
            <Link className="btn" to="/instructor">Open workspace</Link>
          </section>
          <section className={`card ${styles.primary}`}>
            <span className={styles.badge}><Icon name="headphones" size={22} /></span>
            <h2>Student practice</h2>
            <p className="muted">Choose a composition, follow the active matra and play along.</p>
            <Link className="btn btn-primary" to="/student">Start practice<Icon name="arrow" /></Link>
          </section>
        </div>
        <ul className={styles.benefits}>
          {BENEFITS.map(({ icon, title, text }) => (
            <li key={title}>
              <Icon name={icon} size={22} />
              <div>
                <h2>{title}</h2>
                <p className="muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className={`muted ${styles.note}`}>
          Items an instructor saves are kept in this browser only. To move one to another computer, export it and import it there.
        </p>
      </main>
    </>
  );
}
