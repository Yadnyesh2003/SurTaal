import { create } from 'zustand';
import { engine, type VoiceId } from '../audio/engine';
import { MAX_AVARTANS_PER_LAY, MAX_BPM, MIN_BPM, taalOf, type Composition, type LayMode } from '../domain/composition';
import { buildTimeline } from '../domain/timeline';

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
type PlayMode = 'tabla' | 'lehra' | 'both';
type Player = {
  settings: Settings;
  status: 'stopped' | 'loading' | 'playing';
  tablaOn: boolean;
  lehraOn: boolean;
  loopSectionId: string | null;
  error: string | null;
  setComposition(c: Composition): void;
  update(patch: Partial<Settings>): void;
  setLoop(sectionId: string | null): void;
  play(mode: PlayMode): Promise<void>;
  toggleVoice(voice: VoiceId): Promise<void>;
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
  tabla: 'Could not load the tabla sounds. Check your connection and press play again.',
  lehra: 'Could not load the harmonium sounds. Check your connection and try again.',
};

export const usePlayer = create<Player>((set, get) => {
  let current: Composition | null = null;
  let boxes = 0;
  let request = 0; // Raised by every play and stop, so an outdated load is ignored.

  const showTimeline = () => {
    if (!current) return;
    const timeline = buildTimeline(current, get().loopSectionId);
    boxes = timeline.cells.length;
    engine.setTimeline(taalOf(current), timeline);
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

  return {
    settings: { bpm: 80, layMode: '1', avartansPerLay: 2, surCents: 0, saOffset: 1, tablaVol: 0.9, lehraVol: 0.6, lehraId: null },
    status: 'stopped',
    tablaOn: false,
    lehraOn: false,
    loopSectionId: null,
    error: null,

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
    },

    setLoop(sectionId) {
      set({ loopSectionId: sectionId });
      showTimeline();
    },

    async play(mode) {
      const tablaOn = mode !== 'lehra';
      const lehraOn = mode !== 'tabla';
      if (tablaOn && boxes === 0) {
        get().stop();
        return set({ error: 'This item has no bols yet.' });
      }
      const mine = ++request;
      if (get().status !== 'playing') set({ status: 'loading' });
      set({ error: null });
      for (const voice of ['tabla', 'lehra'] as const) {
        if (!(voice === 'tabla' ? tablaOn : lehraOn)) continue;
        const ok = await load(voice);
        if (mine !== request) return;
        if (!ok) {
          get().stop();
          return set({ error: LOAD_ERROR[voice] });
        }
      }
      if (get().status === 'playing') {
        engine.setVoice('tabla', tablaOn);
        engine.setVoice('lehra', lehraOn);
      } else engine.start(get().settings.bpm, { tabla: tablaOn, lehra: lehraOn });
      set({ status: 'playing', tablaOn, lehraOn });
    },

    async toggleVoice(voice) {
      const { tablaOn, lehraOn, status, play, stop } = get();
      const next = status === 'stopped' ? { tabla: false, lehra: false } : { tabla: tablaOn, lehra: lehraOn };
      next[voice] = !next[voice];
      if (!next.tabla && !next.lehra) return stop();
      await play(next.tabla && next.lehra ? 'both' : next.tabla ? 'tabla' : 'lehra');
    },

    stop() {
      request++;
      engine.stop();
      set({ status: 'stopped', tablaOn: false, lehraOn: false });
    },
  };
});
