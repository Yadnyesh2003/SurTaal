type SampleSet = 'tabla' | 'harmonium';

const FILES: Record<SampleSet, Record<string, string>> = {
  tabla: import.meta.glob<string>('/assets/tabla-v1/*.mp3', { eager: true, query: '?url', import: 'default' }),
  harmonium: import.meta.glob<string>('/assets/harmonium-v1/*.mp3', { eager: true, query: '?url', import: 'default' }),
};

const cache = new Map<SampleSet, Promise<Map<string, AudioBuffer>>>();

/** Loads a whole set once. A failed load is forgotten, so it can be tried again. */
export function loadSamples(ctx: BaseAudioContext, set: SampleSet): Promise<Map<string, AudioBuffer>> {
  let loading = cache.get(set);
  if (!loading) {
    loading = Promise.all(
      Object.entries(FILES[set]).map(async ([path, url]) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        return [path.match(/([^/]+)\.mp3$/)![1], buffer] as const;
      }),
    ).then((entries) => new Map(entries));
    loading.catch(() => cache.delete(set));
    cache.set(set, loading);
  }
  return loading;
}
