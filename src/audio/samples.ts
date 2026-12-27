type SampleSet = 'tabla' | 'harmonium';

const byName = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([^/]+)\.mp3$/)![1], url]));

const URLS: Record<SampleSet, Record<string, string>> = {
  tabla: byName(import.meta.glob('/assets/tabla-v1/*.mp3', { eager: true, query: '?url', import: 'default' })),
  harmonium: byName(import.meta.glob('/assets/harmonium-v1/*.mp3', { eager: true, query: '?url', import: 'default' })),
};

const cache = new Map<string, Promise<AudioBuffer>>();

function loadOne(ctx: BaseAudioContext, url: string): Promise<AudioBuffer> {
  let loading = cache.get(url);
  if (!loading) {
    loading = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return ctx.decodeAudioData(await response.arrayBuffer());
    })();
    loading.catch(() => cache.delete(url)); // so that it can be tried again
    cache.set(url, loading);
  }
  return loading;
}

/** Loads each sample once. `names` defaults to the whole set. */
export async function loadSamples(
  ctx: BaseAudioContext, set: SampleSet, names: Iterable<string> = Object.keys(URLS[set]),
): Promise<Map<string, AudioBuffer>> {
  return new Map(await Promise.all([...names].map(async (name) => [name, await loadOne(ctx, URLS[set][name])] as const)));
}
