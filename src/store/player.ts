import { create } from 'zustand';
import { engine, type VoiceId } from '../audio/engine';
import { MAX_AVARTANS_PER_LAY, taalOf, type Composition, type LayMode } from '../domain/composition';
import { lehrasFor, type Lehra } from '../domain/lehra';
import { DEFAULT_BPM, MAX_BPM, MIN_BPM } from '../domain/tempo';
import { buildTimeline } from '../domain/timeline';
import { allLehras, useLehraLibrary } from './lehraLibrary';

export type Settings = {
  bpm: number;
  layMode: LayMode;
  avartansPerLay: number;
  surCents: number;
  saOffset: number;
  tablaVol: number;
  lehraVol: number;
  lehraId: string | null;
};
export type PlayMode = 'tabla' | 'lehra' | 'both';
type Player = {
  settings: Settings;
  status: 'stopped' | 'loading' | 'playing';
  /** True while playback is held at its current position. The status stays 'playing'. */
  paused: boolean;
  tablaOn: boolean;
  lehraOn: boolean;
  loopSectionId: string | null;
  /** True while harmonium sounds load behind a playing tabla. */
  busy: boolean;
  /** The sounds being loaded, if any. */
  loading: VoiceId | null;
  error: string | null;
  /** What Retry should play after sounds failed to load. */
  retry: PlayMode | null;
  /** The lehras that fit the current taal. */
  lehras: Lehra[];
  setComposition(c: Composition): void;
  update(patch: Partial<Settings>): void;
  setLoop(sectionId: string | null): void;
  /** Offers and selects a lehra that is still being written. Call again after each edit, and with null when done. */
  setDraftLehra(lehra: Lehra | null): void;
  play(mode: PlayMode): Promise<void>;
  toggleVoice(voice: VoiceId): Promise<void>;
  pause(): void;
  resume(): void;
  stop(): void;
};

const LIMITS: Partial<Record<keyof Settings, [number, number]>> = {
  bpm: [MIN_BPM, MAX_BPM],
  avartansPerLay: [1, MAX_AVARTANS_PER_LAY],
  surCents: [-600, 600],
  saOffset: [0, 11],
  tablaVol: [0, 1],
  lehraVol: [0, 1],
};

function clean(settings: Settings, patch: Partial<Settings>): Settings {
  const next: Record<string, unknown> = { ...settings };
  for (const [key, value] of Object.entries(patch)) {
    const limit = LIMITS[key as keyof Settings];
    if (!limit) next[key] = value;
    else if (Number.isFinite(value)) next[key] = Math.min(limit[1], Math.max(limit[0], value as number));
  }
  return next as Settings;
}

const LOAD_ERROR: Record<VoiceId, string> = {
  tabla: 'Tabla could not be loaded. Check your connection.',
  lehra: 'Lehra could not be loaded.',
};

export const usePlayer = create<Player>((set, get) => {
  let current: Composition | null = null;
  let boxes = 0;
  let wanted = { tabla: false, lehra: false }; // what the user asked for, also while it loads
  let draft: Lehra | null = null;
  let lehraChange = 0; // Raised by every change of lehra or Sa, so an outdated load is ignored.
  let request = 0; // Raised by every play and stop, so an outdated load is ignored.

  const offered = (): Lehra[] => {
    if (!current) return [];
    const others = allLehras().filter((l) => l.id !== draft?.id);
    return lehrasFor(draft ? [...others, draft] : others, taalOf(current));
  };
  const chosen = () => get().lehras.find((l) => l.id === get().settings.lehraId) ?? null;

  const showTimeline = () => {
    if (!current) return;
    const timeline = buildTimeline(current, get().loopSectionId);
    boxes = timeline.cells.length;
    engine.setTimeline(taalOf(current), timeline, get().loopSectionId !== null);
  };

  const load = async (voice: VoiceId): Promise<boolean> => {
    try {
      await engine.prepare(voice);
      return true;
    } catch (cause) {
      console.error(cause);
      return false;
    }
  };

  const silenceLehra = () => {
    wanted = { ...wanted, lehra: false };
    if (!get().tablaOn) return get().stop();
    engine.setVoice('lehra', false);
    set({ lehraOn: false, busy: false, loading: null });
  };

  /** Hands the chosen lehra and Sa to the engine. A playing lehra carries on until the new sounds are loaded. */
  const changeLehra = async () => {
    const mine = ++lehraChange;
    const { saOffset } = get().settings;
    const lehra = chosen();
    if (get().lehraOn && lehra && !engine.lehraReady(lehra, saOffset)) {
      set({ busy: true, loading: 'lehra' });
      const ok = await engine.prepareLehra(lehra, saOffset).then(() => true, () => false);
      if (mine !== lehraChange) return; // a newer change takes over
      set({ busy: false, loading: null });
      if (!ok && get().lehraOn) {
        const retry = get().tablaOn ? 'both' : 'lehra';
        silenceLehra();
        set({ error: LOAD_ERROR.lehra, retry });
      }
    }
    engine.setLehra(lehra, saOffset);
  };

  engine.onEnd = () => get().stop();

  /** The lehras on offer changed: keeps the chosen one if it is still there, in its newest version. */
  const refreshLehras = () => {
    const before = JSON.stringify(chosen());
    set({ lehras: offered() });
    const { lehras, settings } = get();
    if (settings.lehraId !== null && !chosen()) get().update({ lehraId: lehras[0]?.id ?? null });
    else if (JSON.stringify(chosen()) !== before) void changeLehra();
  };
  useLehraLibrary.subscribe((now, before) => { if (now.items !== before.items) refreshLehras(); });

  return {
    settings: { bpm: DEFAULT_BPM, layMode: '1', avartansPerLay: 2, surCents: 0, saOffset: 1, tablaVol: 0.9, lehraVol: 0.6, lehraId: null },
    status: 'stopped',
    paused: false,
    tablaOn: false,
    lehraOn: false,
    loopSectionId: null,
    busy: false,
    loading: null,
    error: null,
    retry: null,
    lehras: [],

    setComposition(c) {
      if (c === current) return;
      const isNew = c.id !== current?.id;
      const newTaal = !current || JSON.stringify(taalOf(c)) !== JSON.stringify(taalOf(current));
      if (isNew || newTaal) get().stop();
      current = c;
      if (isNew) {
        set({ loopSectionId: null, error: null });
        get().update({ bpm: c.defaults.bpm, layMode: c.defaults.lay, avartansPerLay: c.defaults.avartansPerLay });
      } else if (!c.sections.some((s) => s.id === get().loopSectionId)) set({ loopSectionId: null });
      if (isNew || newTaal) {
        const lehras = offered();
        const saved = lehras.find((l) => l.id === (draft?.id ?? c.defaults.lehraId));
        set({ lehras });
        get().update({ lehraId: (saved ?? lehras[0])?.id ?? null });
      }
      showTimeline();
      if (boxes > 0) set({ error: null });
      else if (get().status !== 'stopped' && get().tablaOn) void get().toggleVoice('tabla');
    },

    update(patch) {
      const before = get().settings;
      const s = clean(before, patch);
      set({ settings: s });
      if (s.bpm !== before.bpm) engine.setBpm(s.bpm);
      engine.setLay(s.layMode, s.avartansPerLay);
      engine.setSur(s.surCents);
      engine.setVolume('tabla', s.tablaVol);
      engine.setVolume('lehra', s.lehraVol);
      if (s.lehraId !== before.lehraId || s.saOffset !== before.saOffset) void changeLehra();
      if (s.lehraId === null && get().lehraOn) silenceLehra();
    },

    setDraftLehra(lehra) {
      draft = lehra;
      refreshLehras();
      if (lehra && get().lehras.includes(lehra)) get().update({ lehraId: lehra.id });
    },

    setLoop(sectionId) {
      set({ loopSectionId: sectionId });
      showTimeline();
    },

    async play(mode) {
      const tablaOn = mode !== 'lehra';
      let lehraOn = mode !== 'tabla';
      let problem: string | null = null;
      if (tablaOn && boxes === 0) {
        get().stop();
        return set({ error: 'This item has no bols yet.', retry: null });
      }
      if (lehraOn && !get().settings.lehraId)
        return set({ error: get().lehras.length ? 'Choose a lehra first.' : 'There is no lehra for this taal yet.', retry: null });
      if (lehraOn && !chosen()?.notation) return set({ error: 'This lehra has no notes yet.', retry: null });
      const mine = ++request;
      wanted = { tabla: tablaOn, lehra: lehraOn };
      if (get().status !== 'playing') set({ status: 'loading' });
      set({ error: null, retry: null, busy: true });
      for (const voice of ['tabla', 'lehra'] as const) {
        if (!(voice === 'tabla' ? tablaOn : lehraOn)) continue;
        set({ loading: voice });
        let ok: boolean;
        do {
          ok = await load(voice);
          if (mine !== request) return;
        } while (ok && voice === 'lehra' && !engine.lehraReady()); // Sa or lehra changed while loading
        if (ok) continue;
        problem = LOAD_ERROR[voice];
        if (voice === 'lehra' && tablaOn) wanted.lehra = lehraOn = false;
        else {
          get().stop();
          return set({ error: problem, retry: mode });
        }
      }
      lehraOn &&= get().settings.lehraId !== null; // it may have been set to none meanwhile
      if (!tablaOn && !lehraOn) return get().stop();
      if (get().status === 'playing') {
        engine.setVoice('tabla', tablaOn);
        engine.setVoice('lehra', lehraOn);
      } else engine.start(get().settings.bpm, { tabla: tablaOn, lehra: lehraOn });
      set({ status: 'playing', tablaOn, lehraOn, busy: false, loading: null, error: problem, retry: problem ? mode : null });
    },

    async toggleVoice(voice) {
      const { play, stop } = get();
      const next = { ...wanted };
      next[voice] = !next[voice];
      if (!next.tabla && !next.lehra) return stop();
      await play(next.tabla && next.lehra ? 'both' : next.tabla ? 'tabla' : 'lehra');
    },

    pause() {
      if (get().status !== 'playing' || get().paused) return;
      engine.pause();
      set({ paused: true });
    },

    resume() {
      if (!get().paused) return;
      engine.resume(get().settings.bpm);
      set({ paused: false });
    },

    stop() {
      request++;
      wanted = { tabla: false, lehra: false };
      engine.stop();
      set({ status: 'stopped', paused: false, tablaOn: false, lehraOn: false, busy: false, loading: null });
    },
  };
});
