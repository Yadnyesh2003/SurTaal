import { customTaal, MAX_MATRAS, MIN_MATRAS, TAALS, type Taal, type TaalId } from '../domain/taals';
import { NumberField } from './NumberField';

/** Taal menu, with a matra count for a custom taal. */
export function TaalPicker({ taal, onChange }: { taal: Taal; onChange(taal: Taal): void }) {
  return (
    <>
      <label>
        Taal
        <select
          className="field" value={taal.id}
          onChange={(e) => onChange(e.target.value === 'custom' ? customTaal(taal.matras) : TAALS[e.target.value as TaalId])}
        >
          {Object.values(TAALS).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          <option value="custom">Custom</option>
        </select>
      </label>
      {taal.id === 'custom' && (
        <label>
          Matras
          <NumberField label="Matras" min={MIN_MATRAS} max={MAX_MATRAS} value={taal.matras} onCommit={(n) => onChange(customTaal(n))} />
        </label>
      )}
    </>
  );
}
