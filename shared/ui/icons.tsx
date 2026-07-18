'use client';
/**
 * Иконки (DS §7): линейные 24×24, round cap, currentColor.
 * Таб-иконки принимают { filled } — залитый = активное (системная семантика).
 * Свой набор вместо пакета-тысячника (Arch §14: tree-shaken по определению).
 */
import * as React from 'react';
import type { TabIconProps } from './navigation';

const S = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none' } as const;
const L = { stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/* ---------------- Таб-бар ---------------- */

export function IconStarTab({ filled }: TabIconProps) {
  const d = 'M12 3.5l2.47 5 5.53.8-4 3.9.94 5.5L12 16.1l-4.94 2.6.94-5.5-4-3.9 5.53-.8z';
  return <svg {...S} aria-hidden>{filled ? <path d={d} fill="currentColor" /> : <path d={d} {...L} />}</svg>;
}

export function IconHistoryTab({ filled }: TabIconProps) {
  return (
    <svg {...S} aria-hidden>
      <circle cx="12" cy="12" r="8.5" {...(filled ? { fill: 'currentColor' } : L)} />
      <path d="M12 7.5V12l3 2" {...L} stroke={filled ? 'var(--bg-base)' : 'currentColor'} />
    </svg>
  );
}

export function IconGiftTab({ filled }: TabIconProps) {
  return (
    <svg {...S} aria-hidden>
      <rect x="4" y="9" width="16" height="11" rx="2" {...(filled ? { fill: 'currentColor' } : L)} />
      <path d="M4 12.5h16M12 9v11" {...L} stroke={filled ? 'var(--bg-base)' : 'currentColor'} />
      <path d="M12 8.5c-1.5-3.5-6-3.5-6-1s4 2.5 6 1zm0 0c1.5-3.5 6-3.5 6-1s-4 2.5-6 1z" {...L} />
    </svg>
  );
}

export function IconProfileTab({ filled }: TabIconProps) {
  return (
    <svg {...S} aria-hidden>
      <circle cx="12" cy="8" r="4" {...(filled ? { fill: 'currentColor' } : L)} />
      <path d="M4.5 20c1.4-3.6 4.2-5 7.5-5s6.1 1.4 7.5 5" {...(filled ? { fill: 'currentColor', ...L } : L)} />
    </svg>
  );
}

/* ---------------- Сервисные 24 ---------------- */

const Icon = (path: React.ReactNode) =>
  function GeneratedIcon({ className }: { className?: string }) {
    return <svg {...S} className={className} aria-hidden>{path}</svg>;
  };

export const IconShield = Icon(<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" {...L} />);
export const IconBell = Icon(<><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2.5H4.5z" {...L} /><path d="M10 21a2.2 2.2 0 0 0 4 0" {...L} /></>);
export const IconChat = Icon(<path d="M20 12a8 8 0 1 0-3.1 6.3L20.5 19l-.8-3.4A7.9 7.9 0 0 0 20 12z" {...L} />);
export const IconBook = Icon(<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" {...L} /><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" {...L} /></>);
export const IconDoc = Icon(<><path d="M6 3h8l4 4v14H6z" {...L} /><path d="M14 3v4h4M9 12h6M9 16h6" {...L} /></>);
export const IconGlobe = Icon(<><circle cx="12" cy="12" r="8.5" {...L} /><path d="M3.5 12h17M12 3.5c-4.7 4.7-4.7 12.3 0 17 4.7-4.7 4.7-12.3 0-17z" {...L} /></>);
export const IconCard = Icon(<><rect x="3" y="6" width="18" height="13" rx="2.5" {...L} /><path d="M3 10.5h18M7 15h4" {...L} /></>);
export const IconUsers = Icon(<><circle cx="9" cy="9" r="3.2" {...L} /><path d="M3.5 19c1-2.8 3-4 5.5-4s4.5 1.2 5.5 4M15.5 6.5a3.2 3.2 0 0 1 0 5M17.5 15.3c1.6.5 2.6 1.7 3 3.7" {...L} /></>);
export const IconWallet = Icon(<><rect x="3" y="6" width="18" height="13" rx="2.5" {...L} /><path d="M16 12.5h2M17 6V4.8A1.8 1.8 0 0 0 14.9 3L5 4.8" {...L} /></>);
export const IconArrowUpRight = Icon(<path d="M7 17L17 7M9 7h8v8" {...L} />);
export const IconClock = Icon(<><circle cx="12" cy="12" r="8.5" {...L} /><path d="M12 7.5V12l3 2" {...L} /></>);
export const IconSearch = Icon(<><circle cx="11" cy="11" r="6.5" {...L} /><path d="M15.8 15.8 20 20" {...L} /></>);
export const IconPaperclip = Icon(<path d="M8 12.5l6.2-6.2a3.2 3.2 0 0 1 4.5 4.5l-7.4 7.4a5 5 0 0 1-7-7l7-7" {...L} />);
export const IconSend = Icon(<path d="M4 12l16-7-4.5 14L11 14zm7 2l9-9" {...L} />);
export const IconTrash = Icon(<><path d="M5 7h14M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M7 7l1 12.5A1.5 1.5 0 0 0 9.5 21h5a1.5 1.5 0 0 0 1.5-1.5L17 7" {...L} /><path d="M10 11v6M14 11v6" {...L} /></>);
