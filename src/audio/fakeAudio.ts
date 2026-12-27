// A stand-in for the browser audio system, used only by tests.
import { vi } from 'vitest';

export type Started = { url: string; when: number; rate: number; loop: boolean; stoppedAt: number | null };

export function installFakeAudio() {
  const audio = { time: 0, started: [] as Started[], failing: new Set<string>(), fetches: [] as string[] };
  const param = (value = 0) => ({
    value,
    setValueAtTime(v: number) { this.value = v; return this; },
    linearRampToValueAtTime(v: number) { this.value = v; return this; },
    setTargetAtTime(v: number) { this.value = v; return this; },
    cancelScheduledValues() { return this; },
  });
  const node = () => ({ connect: (n: unknown) => n, disconnect() {}, gain: param(1), threshold: param(), knee: param(), ratio: param() });
  class FakeContext {
    state = 'running';
    sampleRate = 100;
    outputLatency = 0;
    destination = node();
    get currentTime() { return audio.time; }
    resume = async () => {};
    createGain = node;
    createDynamicsCompressor = node;
    createBuffer = (_c: number, length: number, sampleRate: number) => {
      const data = new Float32Array(length);
      return { length, sampleRate, duration: length / sampleRate, numberOfChannels: 1, getChannelData: () => data, url: '' };
    };
    decodeAudioData = async (bytes: ArrayBuffer) => ({
      ...this.createBuffer(1, 400, 100), url: new TextDecoder().decode(bytes),
    });
    createBufferSource() {
      const entry: Started = { url: '', when: 0, rate: 1, loop: false, stoppedAt: null };
      const source = {
        ...node(), buffer: null as { url: string } | null, playbackRate: param(1), loop: false, loopStart: 0, loopEnd: 0,
        start(when: number) {
          Object.assign(entry, { url: source.buffer!.url, when, rate: source.playbackRate.value, loop: source.loop });
          audio.started.push(entry);
        },
        stop(when = 0) { entry.stoppedAt = Math.max(when, audio.time); },
      };
      return source;
    }
  }
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('Worker', undefined);
  vi.stubGlobal('fetch', async (url: string) => {
    audio.fetches.push(url);
    if ([...audio.failing].some((f) => url.includes(f))) return new Response(null, { status: 404 });
    return new Response(new TextEncoder().encode(url));
  });
  return audio;
}
