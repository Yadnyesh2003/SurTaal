import { parseComposition, type Composition } from '../domain/composition';
import { createLibrary } from './createLibrary';
import { isPreset } from './presets';

export { exportFile } from './createLibrary';
export const STORAGE_KEY = 'surtaal.compositions.v1';

export const useLibrary = createLibrary<Composition>({ key: STORAGE_KEY, parse: parseComposition, isBuiltIn: isPreset });
