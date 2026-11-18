// Line icons, 1.5 stroke, drawn to match the demo.
import type { CSSProperties } from 'react';

const P: Record<string, string> = {
  back: 'M15 18l-6-6 6-6', chev: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16zM10 21h4',
  home: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  card: 'M3 6h18v12H3zM3 10h18',
  save: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3c3 2 4 5 4 9',
  saveTab: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z',
  invest: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  nahl: 'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z',
  hive: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 4 6',
  arrowR: 'M5 12h14M13 6l6 6-6 6', arrowL: 'M19 12H5M11 6l-6 6 6 6', arrowUp: 'M12 19V5M6 11l6-6 6 6', arrowDown: 'M12 5v14M6 13l6 6 6-6',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  shieldCheck: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4',
  idcard: 'M4 5h16v14H4zM8 10h8M8 14h5',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  house: 'M4 10l8-6 8 6M6 9v11h12V9',
  bank: 'M3 10l9-6 9 6M5 10v9M19 10v9M3 20h18M9 13v4M15 13v4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0',
  face: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M9 10v1M15 10v1M9.5 15c1.5 1 3.5 1 5 0',
  robot: 'M6 9h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM12 9V5M9 14h.01M15 14h.01M10 17h4',
  hex: 'M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.3 6.3C3.6 8 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.7-1.2',
  mic: 'M9 3h6v11H9zM5 11a7 7 0 0 0 14 0M12 18v3',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  fileCheck: 'M7 3h7l5 5v13H7zM14 3v5h5M10 14l2 2 4-4',
  x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l4 4 10-10', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  lock: 'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', tv: 'M3 6h18v12H3zM8 21h8M9 2l3 4 3-4', wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  data: 'M4 20V14M9 20V10M14 20V7M19 20V4',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  alert: 'M12 3l10 18H2zM12 10v4M12 17.5h.01',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
  menu: 'M4 7h16M4 12h16M4 17h16', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  pause: 'M8 5v14M16 5v14', share: 'M12 15V3M7 8l5-5 5 5M5 13v8h14v-8',
  wallet: 'M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4zM4 7l12-3v3M16 13h.01',
  flame: 'M12 22c4 0 7-3 7-7 0-5-5-7-5-13-3 2-4 5-4 7-1-1-2-2-2-4-2 2-3 5-3 8 0 5 3 9 7 9z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
};

export function Icon({ n, s = 20, c = 'currentColor', w = 1.5, style, fill }: { n: string; s?: number; c?: string; w?: number; style?: CSSProperties; fill?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ?? 'none'} stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', ...style }} aria-hidden>
      <path d={P[n] ?? P.x} />
    </svg>
  );
}

/** The bee mark: a hexagon with a filled core, as on the welcome and armed screens. */
export function BeeMark({ s = 18, c = 'var(--amber)' }: { s?: number; c?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d={P.hex} stroke={c} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.2" fill={c} />
    </svg>
  );
}
