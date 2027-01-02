import { useState } from 'react';
import { TYPE_LABELS as TYPES, type CompositionType } from '../domain/composition';
import { TAALS, type Taal } from '../domain/taals';
import { Dialog, dialogStyles as styles } from './Dialog';
import { TaalPicker } from './TaalPicker';

export function NewItemDialog({ onCreate, onClose }: {
  onCreate(type: CompositionType, taal: Taal, name: string): void; onClose(): void;
}) {
  const [type, setType] = useState<CompositionType>('kayda');
  const [taal, setTaal] = useState<Taal>(TAALS.teentaal);
  const [name, setName] = useState('');
  return (
    <Dialog title="New composition" onClose={onClose}>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); onCreate(type, taal, name.trim() || `${taal.name} ${TYPES[type]}`); }}>
        <label>Name
          <input className="field" value={name} maxLength={200} placeholder={`${taal.name} ${TYPES[type]}`} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>Type
          <select className="field" value={type} onChange={(e) => setType(e.target.value as CompositionType)}>
            {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <TaalPicker taal={taal} onChange={setTaal} />
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create</button>
        </div>
      </form>
    </Dialog>
  );
}

export function NewLehraDialog({ taal: initial, onCreate, onClose }: { taal: Taal; onCreate(taal: Taal, name: string): void; onClose(): void }) {
  const [taal, setTaal] = useState(initial);
  const [name, setName] = useState('');
  const suggestion = `My ${taal.name} lehra`;
  return (
    <Dialog title="New lehra" onClose={onClose}>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); onCreate(taal, name.trim() || suggestion); }}>
        <label>Name
          <input className="field" value={name} maxLength={200} placeholder={suggestion} onChange={(e) => setName(e.target.value)} />
        </label>
        <TaalPicker taal={taal} onChange={setTaal} />
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Create</button>
        </div>
      </form>
    </Dialog>
  );
}

export function RenameDialog({ name: old, onRename, onClose }: { name: string; onRename(name: string): void; onClose(): void }) {
  const [name, setName] = useState(old);
  return (
    <Dialog title="Rename" onClose={onClose}>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); onRename(name); }}>
        <label>Name
          <input className="field" value={name} maxLength={200} required onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Rename</button>
        </div>
      </form>
    </Dialog>
  );
}
