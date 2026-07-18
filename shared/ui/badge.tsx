'use client';
/**
 * Badge (DS §11) + StatusPill.
 *
 * Бейдж — только статус/метаданные, никогда не кнопка (закон §11).
 * Статус — всегда цвет + слово (+ пульс на активных): цвет не
 * единственный носитель (DS §19).
 *
 * @example
 * <Badge variant="discount">−35%</Badge>
 * <Badge variant="star">1 000</Badge>
 * <StatusPill status="executing" />
 * <CounterBadge count={3} />
 */
import * as React from 'react';
import { cn } from '../lib/cn';

type Variant = 'status' | 'star' | 'discount' | 'level';

const variantClass: Record<Variant, string> = {
  status: '', // цвет задаёт StatusPill
  star: 'bg-star-subtle text-star-deep',
  discount: 'bg-success-subtle text-success',
  level: 'bg-accent-12 text-accent',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
}

export function Badge({ variant = 'level', className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption uppercase tabular',
        variantClass[variant],
        className,
      )}
      {...rest}
    >
      {variant === 'star' && <span aria-hidden className="text-star">★</span>}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* StatusPill — словарь статусов заказа в одном месте                  */
/* ------------------------------------------------------------------ */

export type OrderStatus =
  | 'created'
  | 'awaiting_payment'
  | 'payment_detected'
  | 'executing'
  | 'completed'
  | 'expired'
  | 'cancelled'
  | 'refunding'
  | 'refunded'
  | 'failed_manual';

/** Копирайт и тон каждого статуса — единая точка (никаких дублей по экранам). */
const STATUS: Record<OrderStatus, { label: string; tone: 'info' | 'success' | 'warning' | 'error' | 'muted'; live?: boolean }> = {
  created: { label: 'Создан', tone: 'muted' },
  awaiting_payment: { label: 'Ждём оплату', tone: 'info', live: true },
  payment_detected: { label: 'Оплата получена', tone: 'success' },
  executing: { label: 'Исполняется', tone: 'info', live: true },
  completed: { label: 'Зачислено', tone: 'success' },
  expired: { label: 'Истёк', tone: 'muted' },
  cancelled: { label: 'Отменён', tone: 'muted' },
  refunding: { label: 'Возвращаем', tone: 'warning', live: true },
  refunded: { label: 'Возвращено', tone: 'muted' },
  failed_manual: { label: 'Проверяем вручную', tone: 'warning', live: true },
};

const toneClass = {
  info: 'bg-accent-12 text-accent',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  error: 'bg-error-subtle text-error',
  muted: 'bg-fg-8 text-secondary',
} as const;

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium uppercase',
        toneClass[s.tone],
        /* Пульс живых статусов — синфазный ds-breath (Motion §7) */
        s.live && 'animate-breath motion-reduce:animate-none',
        className,
      )}
    >
      {s.label}
    </span>
  );
}

/* ------------------------------------------------------------------ */

/** Счётчик непрочитанных (таб-бар, поддержка). null/0 — не рендерится. */
export function CounterBadge({ count, className }: { count?: number | null; className?: string }) {
  if (!count) return null;
  return (
    <span
      className={cn(
        'inline-flex min-w-4 items-center justify-center rounded-full bg-destructive px-1',
        'text-[10px] font-semibold leading-4 text-on-accent tabular',
        className,
      )}
      aria-label={`${count} непрочитанных`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
