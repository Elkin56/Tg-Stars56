'use client';
/**
 * Button (DS §8, Motion §4).
 *
 * Варианты — иерархия DS §8.1 (MainButton — нативный Telegram, здесь его нет):
 *  secondary   — заметное второе действие: accent @12%, высота 50
 *  tertiary    — текстовое действие: только подложка, без scale
 *  destructive — необратимое: цвет destructive, haptic medium
 *  small       — действия в карточках: высота 36
 *
 * Состояния §23: pressed (scale 0.98 + spring.snappy), focused (кольцо),
 * disabled (opacity 40, мёртв тактильно), loading (спиннер, ширина фиксируется,
 * не кликабелен).
 *
 * @example
 * <Button variant="secondary" onClick={pay}>Открыть банк</Button>
 * <Button variant="small" loading={isPending}>Повторить</Button>
 */
import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { spring } from '../motion/tokens';
import { Spinner } from './loading';

type Variant = 'secondary' | 'tertiary' | 'destructive' | 'small';

export interface ButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  variant?: Variant;
  loading?: boolean;
  /** Иконка слева (только если добавляет смысл — DS §8.2). */
  icon?: React.ReactNode;
}

const base =
  'relative inline-flex items-center justify-center gap-1 select-none whitespace-nowrap ' +
  'transition-colors duration-fast ease-out outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base ' +
  'disabled:opacity-40 disabled:pointer-events-none ' +
  'hoverable:hover:bg-fg-4';

const variants: Record<Variant, string> = {
  secondary: 'h-[50px] w-full rounded-m px-4 text-body font-semibold text-accent bg-accent-12 active:bg-accent-20',
  tertiary: 'h-11 rounded-m px-3 text-body text-link active:bg-fg-8',
  destructive: 'h-11 rounded-m px-3 text-body text-destructive active:bg-error-subtle',
  small: 'h-9 rounded-s px-3 text-footnote font-semibold text-accent bg-accent-12 active:bg-accent-20',
};

/** Scale по варианту: текстовые не сжимаются (им нечего сжимать — Motion §4). */
const pressScale: Record<Variant, number | undefined> = {
  secondary: 0.98,
  tertiary: undefined,
  destructive: undefined,
  small: 0.96,
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', loading = false, icon, className, children, disabled, onClick, ...rest },
  ref,
) {
  const reduced = useReducedMotion();
  const inert = disabled || loading;
  const scale = pressScale[variant];

  return (
    <motion.button
      ref={ref}
      type="button"
      className={cn(base, variants[variant], className)}
      disabled={inert}
      aria-busy={loading || undefined}
      whileTap={!inert && !reduced && scale ? { scale } : undefined}
      transition={spring.snappy}
      onClick={(e) => {
        if (inert) return;
        (variant === 'destructive' ? haptic.heavy : haptic.tap)();
        onClick?.(e);
      }}
      {...rest}
    >
      {/* Loading: спиннер замещает контент, ширина не прыгает (§23) */}
      <span className={cn('inline-flex items-center gap-1', loading && 'invisible')}>
        {icon}
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner size={variant === 'small' ? 16 : 20} className="text-current" />
        </span>
      )}
    </motion.button>
  );
});
