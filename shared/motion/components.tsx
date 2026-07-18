'use client';
/**
 * Motion-примитивы — единственный легальный способ анимировать в фичах.
 *
 * <FadeRise>   — канонический вход элемента: fade + rise 8pt (Motion §3).
 * <Cascade>    — каскад детей с шагом 50мс, максимум 5 участников (§1).
 * <Pressable>  — эталонный тач-цикл §4: scale + подложка + haptic.
 * usePressProps — те же press-механики для нестандартных носителей.
 *
 * Все компоненты уважают prefers-reduced-motion (Motion §17):
 * входы деградируют в кроссфейд 120мс, scale-отклик отключается.
 */
import * as React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease, exitOf, spring, cascade } from './tokens';

/* ------------------------------------------------------------------ */
/* FadeRise                                                            */
/* ------------------------------------------------------------------ */

interface FadeRiseProps extends HTMLMotionProps<'div'> {
  /** Задержка появления, сек (для ручных партитур). */
  delay?: number;
  /** Дистанция подъёма, pt. По умолчанию 8 (Motion §3). */
  rise?: number;
}

export function FadeRise({ delay = 0, rise = 8, ...rest }: FadeRiseProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: reduced ? 0 : rise }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        y: reduced ? 0 : -rise,
        transition: { duration: exitOf(dur.base), ease: ease.exit },
      }}
      transition={{ duration: reduced ? dur.fast : dur.base, ease: ease.out, delay }}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Cascade — детям проставляются нарастающие делеи                     */
/* ------------------------------------------------------------------ */

export function Cascade({ children, className }: React.PropsWithChildren<{ className?: string }>) {
  const items = React.Children.toArray(children);
  return (
    <div className={className}>
      {items.map((child, i) => (
        <FadeRise key={i} delay={Math.min(i, cascade.max - 1) * cascade.step}>
          {child}
        </FadeRise>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pressable — эталонный цикл нажатия (Motion §4)                      */
/* ------------------------------------------------------------------ */

export interface PressableOptions {
  /** Глубина сжатия: карточки/кнопки 0.98, мелкие чипы 0.96. */
  scale?: 0.98 | 0.96 | 1;
  /** Haptic при отпускании: 'tap' | 'select' | 'heavy' | false. */
  haptic?: 'tap' | 'select' | 'heavy' | false;
  disabled?: boolean;
}

/** Пропсы Framer для press-цикла; используется Pressable и Button. */
export function usePressProps({ scale = 0.98, haptic: h = 'tap', disabled }: PressableOptions) {
  const reduced = useReducedMotion();
  return {
    whileTap: disabled || reduced || scale === 1 ? undefined : { scale },
    transition: spring.snappy,
    onTap: disabled || !h ? undefined : () => haptic[h](),
  } as const;
}

interface PressableProps extends HTMLMotionProps<'div'>, PressableOptions {}

/**
 * Обёртка для тап-зон, не являющихся кнопками (карточки-ссылки, строки).
 * Семантика кнопки (role, клавиатура) — на носителе; Pressable даёт пластику.
 */
export function Pressable({ scale, haptic: h, disabled, className, ...rest }: PressableProps) {
  const press = usePressProps({ scale, haptic: h, disabled });
  return (
    <motion.div
      className={cn('select-none', disabled && 'pointer-events-none opacity-40', className)}
      {...press}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ */
/* CrossfadeValue — единственная легальная «анимация числа» (Motion §9)*/
/* ------------------------------------------------------------------ */

/**
 * Кроссфейд + rise 4pt при смене значения. Для статистики/курса.
 * Деньги при вводе НЕ оборачиваются (замена мгновенна — закон §9).
 */
export function CrossfadeValue({ value, className }: { value: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      key={String(value)}
      initial={{ opacity: 0, y: reduced ? 0 : 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: dur.fast, ease: ease.out }}
      className={cn('inline-block', className)}
    >
      {value}
    </motion.span>
  );
}
