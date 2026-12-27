import { create } from 'zustand';

export type KeyMode = 'write-play' | 'write' | 'play';

/** The on-screen bol keyboard: whether it is open, what keys do, and the line they write to. */
export const useKeyboard = create<{ on: boolean; mode: KeyMode; field: HTMLTextAreaElement | null }>(() => ({
  on: false,
  mode: 'write-play',
  field: null,
}));
