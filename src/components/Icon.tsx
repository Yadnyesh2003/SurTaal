const PATHS = {
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" strokeLinejoin="round" />,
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
