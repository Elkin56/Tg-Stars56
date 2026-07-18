'use client';
/**
 * Theme (Arch §8) + Viewport (Arch §15) + инициализация.
 *
 * Тема: themeParams → CSS-переменные (семантический слой поверх платформы,
 * DS §1); смена темы на лету — единый кроссфейд (Motion §16.8);
 * header/background красятся в bg приложения (Mini App = продолжение
 * Telegram, а не сайт в шапке чужого цвета).
 *
 * Viewport: публикует --tma-viewport-h / --tma-viewport-stable и
 * data-compact при полушторке (UI Spec §20: критический блок обязан
 * помещаться в compact-высоту). Хук useViewport — для JS-логики.
 */
import * as React from 'react';
import { getWebApp, supports, type TgThemeParams, type TgWebApp } from './bridge';

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const THEME_MAP: Array<[keyof TgThemeParams, string]> = [
  ['bg_color', '--bg-base'],
  ['secondary_bg_color', '--bg-secondary'],
  ['section_bg_color', '--surface-base'],
  ['text_color', '--text-loud'],
  ['subtitle_text_color', '--text-secondary'],
  ['hint_color', '--text-hint'],
  ['link_color', '--text-link'],
  ['button_color', '--accent'],
  ['button_text_color', '--on-accent'],
  ['section_separator_color', '--separator'],
  ['destructive_text_color', '--destructive'],
];

function applyTheme(tg: TgWebApp) {
  const root = document.documentElement;
  const p = tg.themeParams ?? {};
  for (const [tgKey, cssVar] of THEME_MAP) {
    if (p[tgKey]) root.style.setProperty(cssVar, p[tgKey] as string);
  }
  if (p.text_color) {
    /* body = 92% от loud: чистый белый запрещён (DS §21) */
    root.style.setProperty('--text-primary', `color-mix(in srgb, ${p.text_color} 92%, transparent)`);
  }
  root.dataset.scheme = tg.colorScheme === 'light' ? 'light' : 'dark';
  /* Шапка и фон клиента — в цвет приложения */
  const bg = p.bg_color ?? getComputedStyle(root).getPropertyValue('--bg-base').trim();
  try {
    tg.setHeaderColor(bg);
    tg.setBackgroundColor(bg);
  } catch {
    /* старые клиенты без методов — не критично */
  }
}

/* ------------------------------------------------------------------ */
/* Viewport                                                            */
/* ------------------------------------------------------------------ */

const COMPACT_THRESHOLD = 480; // полушторка: стабильная высота меньше порога

function applyViewport(tg: TgWebApp) {
  const root = document.documentElement;
  root.style.setProperty('--tma-viewport-h', `${tg.viewportHeight}px`);
  root.style.setProperty('--tma-viewport-stable', `${tg.viewportStableHeight}px`);
  root.dataset.compact = tg.viewportStableHeight < COMPACT_THRESHOLD ? 'true' : 'false';
}

export interface ViewportState {
  height: number;
  stableHeight: number;
  isExpanded: boolean;
  /** Полушторка (compact-height режим лейаута). */
  isCompact: boolean;
}

function readViewport(): ViewportState {
  const tg = getWebApp();
  if (!tg) {
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    return { height: h, stableHeight: h, isExpanded: true, isCompact: h < COMPACT_THRESHOLD };
  }
  return {
    height: tg.viewportHeight,
    stableHeight: tg.viewportStableHeight,
    isExpanded: tg.isExpanded,
    isCompact: tg.viewportStableHeight < COMPACT_THRESHOLD,
  };
}

const vpListeners = new Set<() => void>();
let vpCache: ViewportState = { height: 800, stableHeight: 800, isExpanded: true, isCompact: false };

/** Подписка на вьюпорт (общая на приложение — один слушатель моста). */
export function useViewport(): ViewportState {
  return React.useSyncExternalStore(
    (cb) => {
      vpListeners.add(cb);
      return () => vpListeners.delete(cb);
    },
    () => vpCache,
    () => vpCache,
  );
}

/* ------------------------------------------------------------------ */
/* Init — вызывается один раз в корневом layout                        */
/* ------------------------------------------------------------------ */

export function useTmaInit() {
  React.useEffect(() => {
    const root = document.documentElement;
    const tg = getWebApp();

    /* Браузер: тема Night как есть, вьюпорт от окна */
    if (!tg) {
      root.dataset.scheme = 'dark';
      const sync = () => {
        vpCache = readViewport();
        root.style.setProperty('--tma-viewport-h', `${vpCache.height}px`);
        root.style.setProperty('--tma-viewport-stable', `${vpCache.stableHeight}px`);
        vpListeners.forEach((l) => l());
      };
      sync();
      window.addEventListener('resize', sync);
      return () => window.removeEventListener('resize', sync);
    }

    tg.ready();
    tg.expand();
    /* Вертикальный свайп закрытия конфликтует со скроллом и sheet-жестами */
    if (supports('7.7')) tg.disableVerticalSwipes?.();

    applyTheme(tg);
    applyViewport(tg);
    vpCache = readViewport();

    const onTheme = () => {
      root.classList.add('theme-transitioning');
      applyTheme(tg);
      setTimeout(() => root.classList.remove('theme-transitioning'), 250);
    };
    const onViewport = () => {
      applyViewport(tg);
      vpCache = readViewport();
      vpListeners.forEach((l) => l());
    };

    tg.onEvent('themeChanged', onTheme);
    tg.onEvent('viewportChanged', onViewport);
    return () => {
      tg.offEvent('themeChanged', onTheme);
      tg.offEvent('viewportChanged', onViewport);
    };
  }, []);
}
