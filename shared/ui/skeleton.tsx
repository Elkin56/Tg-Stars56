'use client';
/**
 * Skeleton (Motion Spec §8, DS §18).
 *
 * Геометрия скелетона обязана повторять реальный контент — поэтому
 * примитив один, а формы задаёт вызывающий (w/h/rounded классами).
 *
 * Синфазность: у всех скелетонов отрицательный animation-delay,
 * привязанный к performance.now() — волна света идёт по экрану единым
 * фронтом независимо от момента монтирования блока.
 *
 * Reduce Motion: шиммер выключен, остаётся статичная заливка.
 */
import * as React from 'react';
import { cn } from '../lib/cn';

const PERIOD_MS = 2000; // 1600 проход + 400 пауза (Motion §8)

export function Skeleton({ className }: { className?: string }) {
  /* Фаза общего фронта: одинакова для всех инстансов в момент кадра. */
  const delay = React.useMemo(
    () => `-${(typeof performance !== 'undefined' ? performance.now() : 0) % PERIOD_MS}ms`,
    [],
  );
  return (
    <div aria-hidden className={cn('relative overflow-hidden rounded-s bg-bg-secondary', className)}>
      <div
        className="absolute inset-y-0 w-1/2 motion-reduce:hidden"
        style={{
          animation: `ds-shimmer ${PERIOD_MS}ms linear infinite`,
          animationDelay: delay,
          background:
            'linear-gradient(60deg, transparent, var(--elev-2-overlay, rgb(255 255 255 / 0.06)), transparent)',
        }}
      />
    </div>
  );
}

/** Готовая строка списка: аватар + две строки текста. Для *.skeleton.tsx экранов. */
export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 py-2', className)}>
      <Skeleton className="size-7 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-4 w-14" />
    </div>
  );
}
