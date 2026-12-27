// Browsers slow down timers of background tabs, but not those of a worker.
let timer: ReturnType<typeof setInterval> | undefined;

self.onmessage = ({ data }: MessageEvent<'start' | 'stop'>) => {
  clearInterval(timer);
  if (data === 'start') timer = setInterval(() => self.postMessage(null), 25);
};
