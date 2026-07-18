/**
 * Tailwind ← CSS-переменные токенов (ADR-5).
 * Компоненты знают только имена вида bg-surface / text-hint / rounded-l.
 * Прямые hex-значения в className ловятся eslint-правилом no-raw-colors.
 */
import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}', './shared/**/*.{ts,tsx}'],
  theme: {
    /* Брейкпоинты (Arch §15): compact — микробрейк 350, wide — кап колонны */
    screens: {
      compact: { max: '349px' },
      wide: '480px',
      hoverable: { raw: '(hover: hover)' },
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      'bg-base': 'var(--bg-base)',
      'bg-secondary': 'var(--bg-secondary)',
      surface: 'var(--surface-base)',
      separator: 'var(--separator)',
      primary: 'var(--text-primary)',
      loud: 'var(--text-loud)',
      secondary: 'var(--text-secondary)',
      hint: 'var(--text-hint)',
      link: 'var(--text-link)',
      accent: 'var(--accent)',
      'on-accent': 'var(--on-accent)',
      destructive: 'var(--destructive)',
      star: 'var(--star)',
      'star-deep': 'var(--star-deep)',
      'star-subtle': 'var(--star-subtle)',
      success: 'var(--success)',
      warning: 'var(--warning)',
      error: 'var(--error)',
      'success-subtle': 'var(--success-subtle)',
      'warning-subtle': 'var(--warning-subtle)',
      'error-subtle': 'var(--error-subtle)',
      dim: 'var(--dim-overlay)',
      'fg-4': 'var(--fg-a04)',
      'fg-8': 'var(--fg-a08)',
      'fg-16': 'var(--fg-a16)',
      'accent-12': 'var(--accent-a12)',
      'accent-20': 'var(--accent-a20)',
      'accent-30': 'var(--accent-a30)',
      'accent-60': 'var(--accent-a60)',
      'hint-40': 'var(--hint-a40)',
      'base-92': 'var(--bg-base-a92)',
    },
    borderRadius: {
      none: '0',
      s: 'var(--radius-s)',
      m: 'var(--radius-m)',
      l: 'var(--radius-l)',
      xl: 'var(--radius-xl)',
      full: '999px',
    },
    /* Типошкала DS §2.2: [size, {lineHeight, fontWeight?}] */
    fontSize: {
      'amount-xl': ['34px', { lineHeight: '41px', fontWeight: '700' }],
      'amount-l': ['28px', { lineHeight: '34px', fontWeight: '700' }],
      'title-l': ['22px', { lineHeight: '28px', fontWeight: '700' }],
      'title-m': ['17px', { lineHeight: '22px', fontWeight: '600' }],
      body: ['16px', { lineHeight: '21px' }],
      footnote: ['13px', { lineHeight: '18px' }],
      caption: ['11px', { lineHeight: '13px', fontWeight: '500', letterSpacing: '0.06em' }],
      mono: ['14px', { lineHeight: '20px', fontWeight: '500' }],
    },
    extend: {
      /* space.N = N×4 совпадает со стандартной шкалой Tailwind — используем её.
         Здесь только смысловые дополнения. */
      boxShadow: {
        card: 'var(--shadow-card)',
        overlay: 'var(--shadow-overlay)',
      },
      transitionDuration: {
        instant: '80ms',
        fast: '120ms',
        base: '200ms',
        gentle: '320ms',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.2, 0, 0, 1)',
        'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
        exit: 'cubic-bezier(0.4, 0, 1, 1)',
      },
      animation: {
        breath: 'ds-breath 1800ms cubic-bezier(0.4,0,0.2,1) infinite',
        shake: 'ds-shake 260ms cubic-bezier(0.4,0,0.2,1)',
        spin: 'spin 900ms linear infinite',
      },
      maxWidth: { column: '480px' },
    },
  },
  plugins: [],
} satisfies Config;
