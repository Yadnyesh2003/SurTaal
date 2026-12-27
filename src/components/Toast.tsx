import { create } from 'zustand';
import styles from './Toast.module.css';

let timer: ReturnType<typeof setTimeout>;
const useStore = create<{ message: string }>(() => ({ message: '' }));

export function toast(message: string): void {
  clearTimeout(timer);
  useStore.setState({ message });
  timer = setTimeout(() => useStore.setState({ message: '' }), 3500);
}

export function Toast() {
  const message = useStore((s) => s.message);
  return (
    <div role="status" className={styles.region}>
      {message && <p className={styles.toast}>{message}</p>}
    </div>
  );
}
