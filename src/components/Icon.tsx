const PATHS = {
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" strokeLinejoin="round" />,
  pause: <path d="M8.5 6v12M15.5 6v12" strokeWidth="3.5" />,
  sliders: <path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5" />,
  pencil: <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5" />,
  headphones: <path d="M4 15v-2a8 8 0 0 1 16 0v2M4 14.5h3V20H5.5A1.5 1.5 0 0 1 4 18.5zM20 14.5h-3V20h1.5a1.5 1.5 0 0 0 1.5-1.5z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  record: <circle cx="12" cy="12" r="6.5" fill="currentColor" />,
  expand: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  collapse: <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />,
  backspace: <path d="M9 5.5h11v13H9L3.5 12zM12 9.5l5 5M17 9.5l-5 5" />,
  piano: <path d="M3.5 5h17v14h-17zM9.2 12v7M14.8 12v7M9.2 5v7M14.8 5v7" />,
  undo: <path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" />,
  playing: <path d="M5 10v4M9.7 6v12M14.3 8.5v7M19 5v14" />,
  loop: <path d="M17 3l3.5 3.5L17 10M20.5 6.5H8a4.5 4.5 0 0 0-4.5 4.5v1M7 21l-3.5-3.5L7 14M3.5 17.5H16a4.5 4.5 0 0 0 4.5-4.5v-1" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  grid: <path d="M4 5h16v14H4zM4 12h16M12 5v14M8 5v14M16 5v14" />,
  copies: <path d="M8 8h12v12H8zM16 8V4H4v12h4" />,
  /** The head of a tabla from above. */
  tabla: <><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="6.8" strokeWidth="1.2" /><circle cx="12" cy="12" r="3.2" fill="currentColor" /></>,
};

/** Decorative. The control or text beside it carries the meaning. */
export const Icon = ({ name, size = 16 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg
    aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
  >
    {PATHS[name]}
  </svg>
);
