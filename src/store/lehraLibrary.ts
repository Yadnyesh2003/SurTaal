import { readLehra, type Lehra } from '../domain/lehra';
import { createLibrary } from './createLibrary';
import { isBuiltInLehra, LEHRAS } from './lehras';

export const LEHRA_STORAGE_KEY = 'surtaal.lehras.v1';

/** The lehras an instructor saved in this browser. */
export const useLehraLibrary = createLibrary<Lehra>({ key: LEHRA_STORAGE_KEY, parse: readLehra, isBuiltIn: isBuiltInLehra });

export const allLehras = (): Lehra[] => [...LEHRAS, ...useLehraLibrary.getState().items];
