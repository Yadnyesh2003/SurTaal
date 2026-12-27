import { create } from 'zustand';

type Theme = 'light' | 'dark';
const KEY = 'surtaal.theme';

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function initial(): Theme {
  const stored = read();
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const useTheme = create<{ theme: Theme; toggle(): void }>((set, get) => ({
  theme: initial(),
  toggle() {
    const theme = get().theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // The switch still works for this visit.
    }
    set({ theme });
  },
}));

const apply = ({ theme }: { theme: Theme }) => {
  document.documentElement.dataset.theme = theme;
};
apply(useTheme.getState());
useTheme.subscribe(apply);
