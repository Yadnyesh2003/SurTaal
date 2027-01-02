import styles from './ImportButton.module.css';

export function ImportButton({ onFile }: { onFile(file: File): void }) {
  return (
    <label className={`btn ${styles.file}`}>
      Import
      <input
        type="file" accept=".json,application/json" className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    </label>
  );
}
