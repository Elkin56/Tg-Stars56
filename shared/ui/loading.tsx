'use client';
/**
 * Loading-примитивы (Motion Spec §7).
 *
 * <Spinner>    — 360°/900мс linear, цвет hint.
 * <DeferredSpinner> — появляется через 150мс: быстрые операции без вспышки.
 * <BreathDot>  — перманентный пульс «процесс идёт» (0.6↔1, 1800мс).
 *                Все точки экрана синфазны: CSS-анимация от общего timeline.
 * <TimerRing>  — determinate-кольцо, строго linear; зоны accent/warning/error.
 */
import * as React from 'react';
import { cn } from '../lib/cn';

/* ------------------------------------------------------------------ */

export function Spinner({ size = 20, className }: { size?: 16 | 20 | 24; className?: string }) {
  const stroke = size <= 16 ? 2 : 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn('animate-spin text-hint', className)}
      role="status"
      aria-label="Загрузка"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * 0.72}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

/** Спиннер с задержкой показа 150мс (Motion §7): не мигает на быстрых операциях. */
export function DeferredSpinner(props: React.ComponentProps<typeof Spinner>) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setShow(true), 150);
    return () => clearTimeout(t);
  }, []);
  return show ? <Spinner {...props} /> : <span style={{ width: props.size ?? 20, height: props.size ?? 20 }} aria-hidden />;
}

/* ------------------------------------------------------------------ */

/**
 * Пульсирующая точка процесса. Reduce Motion: статичная точка,
 * информацию несёт подпись рядом (обязательна по DS §19).
 */
export function BreathDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-2 rounded-full bg-accent',
        'animate-breath motion-reduce:animate-none',
        className,
      )}
    />
  );
}

/* ------------------------------------------------------------------ */

export interface TimerRingProps {
  /** Прогресс 0..1 (оставшаяся доля). */
  progress: number;
  /** Оставшиеся секунды — для цветовых зон (Motion §7). */
  secondsLeft: number;
  size?: number;
  className?: string;
}

/** Determinate-кольцо таймера. Цвет: accent → warning (≤60с) → error (≤10с). */
export function TimerRing({ progress, secondsLeft, size = 16, className }: TimerRingProps) {
  const zone = secondsLeft <= 10 ? 'text-error' : secondsLeft <= 60 ? 'text-warning' : 'text-accent';
  const stroke = 2;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn(zone, 'transition-colors duration-base ease-in-out -rotate-90', className)}
      aria-hidden
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} opacity={0.2} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
      />
    </svg>
  );
}
