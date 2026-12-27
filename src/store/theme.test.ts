import { expect, it, vi } from 'vitest';

const load = async (prefersDark: boolean) => {
  vi.resetModules();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q) => ({ matches: prefersDark && q.includes('dark'), addEventListener() {} }) as unknown as MediaQueryList,
  );
  return (await import('./theme')).useTheme;
};

it('follows the device when nothing is stored', async () => {
  expect((await load(true)).getState().theme).toBe('dark');
  expect((await load(false)).getState().theme).toBe('light');
  expect(document.documentElement.dataset.theme).toBe('light');
});

it('remembers the chosen theme', async () => {
  const first = await load(true);
  first.getState().toggle();
  expect(document.documentElement.dataset.theme).toBe('light');
  expect((await load(true)).getState().theme).toBe('light');
});
