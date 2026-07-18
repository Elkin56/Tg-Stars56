'use client';
/**
 * Карточки истории (UI Spec §8; DS card.order / transaction-row).
 *
 * <TransactionRow> — завершённая операция: направление, сумма, статус.
 * <ActiveOrderCard>— закреплённый активный заказ: StatusPill (живой пульс)
 *                    + мини-лента 3 шагов. Синфазность пульсов — через
 *                    общий keyframe ds-breath (Motion §7).
 * <StatusLine>     — статус-лента 3 шагов с таймстампами (экран Статуса
 *                    и мини-режим в карточке) — один компонент, два размера:
 *                    никакого дублирования между экраном и карточкой.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { formatStars } from '../lib/format';
import { Pressable } from '../motion/components';
import { StatusPill, type OrderStatus } from './badge';

/* ------------------------------------------------------------------ */
/* StatusLine                                                          */
/* ------------------------------------------------------------------ */

export interface StatusStep {
  label: string;
  /** ISO-время завершения; undefined = шаг не начат. */
  at?: string;
  active?: boolean;
}

export interface StatusLineProps {
  steps: [StatusStep, StatusStep, StatusStep];
  size?: 'full' | 'mini';
  className?: string;
}

/**
 * Лента из трёх шагов. Завершённый — залитая точка success;
 * активный — accent с пульсом; будущий — контур hint.
 */
export function StatusLine({ steps, size = 'full', className }: StatusLineProps) {
  const mini = size === 'mini';
  return (
    <ol className={cn('flex', mini ? 'items-center gap-2' : 'flex-col gap-4', className)} aria-label="Статус заказа">
      {steps.map((step, i) => {
        const done = Boolean(step.at) && !step.active;
        const dot = (
          <span
            aria-hidden
            className={cn(
              'grid shrink-0 place-items-center rounded-full',
              mini ? 'size-2' : 'size-5',
              done && 'bg-success',
              step.active && 'bg-accent animate-breath motion-reduce:animate-none',
              !done && !step.active && 'border border-hint bg-transparent',
            )}
          >
            {done && !mini && (
              <svg width="10" height="10" viewBox="0 0 10 10">
                <path d="M2 5.5 4.2 8 8 2.5" fill="none" stroke="var(--on-accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        );
        if (mini)
          return (
            <li key={i} className="flex items-center gap-2">
              {dot}
              {i < 2 && <span className="h-px w-4 bg-separator" aria-hidden />}
            </li>
          );
        return (
          <li key={i} className="flex items-start gap-3">
            {dot}
            <div className="min-w-0 flex-1 -mt-0.5">
              <div className={cn('text-body', step.active ? 'font-semibold text-loud' : done ? 'text-primary' : 'text-hint')}>
                {step.label}
              </div>
              {step.at && (
                <div className="text-footnote text-hint tabular">
                  {new Date(step.at).toLocaleTimeString('ru-RU')}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* TransactionRow                                                      */
/* ------------------------------------------------------------------ */

export interface TransactionRowProps {
  direction: 'buy' | 'sell';
  stars: number;
  /** «@gurov» | «себе». */
  counterparty: string;
  amountLabel: string; // «15.07 TON» / «1 240 ₽» — форматирует вызывающий через lib/format
  timeLabel: string;
  status: OrderStatus;
  onClick?: () => void;
  className?: string;
}

const statusGlyph: Partial<Record<OrderStatus, { cls: string; d: string }>> = {
  completed: { cls: 'text-success', d: 'M2 5.5 4.2 8 8 2.5' },
  refunded: { cls: 'text-hint', d: 'M5 1v8M1.5 5.5 5 9l3.5-3.5' },
};

/** Строка завершённой операции: высота 56, разделители — на списке. */
export function TransactionRow({
  direction,
  stars,
  counterparty,
  amountLabel,
  timeLabel,
  status,
  onClick,
  className,
}: TransactionRowProps) {
  const glyph = statusGlyph[status];
  return (
    <Pressable
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      className={cn('flex h-14 items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-s', className)}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full',
          direction === 'buy' ? 'bg-success-subtle text-success' : 'bg-accent-12 text-accent',
        )}
      >
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path
            d={direction === 'buy' ? 'M6 10V2M2.5 5.5 6 2l3.5 3.5' : 'M6 2v8M2.5 6.5 6 10l3.5-3.5'}
            fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-body text-primary">
          {formatStars(stars)} <span className="text-star">★</span> · {counterparty}
        </div>
        <div className="text-caption text-hint tabular">{timeLabel}</div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-body text-primary tabular">{amountLabel}</span>
        {glyph && (
          <svg width="14" height="14" viewBox="0 0 10 10" className={glyph.cls} aria-hidden>
            <path d={glyph.d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* ActiveOrderCard                                                     */
/* ------------------------------------------------------------------ */

export interface ActiveOrderCardProps {
  status: OrderStatus;
  stars: number;
  counterparty: string;
  amountLabel: string;
  steps: StatusLineProps['steps'];
  onClick: () => void;
  className?: string;
}

/** Закреплённая карточка активного заказа — единственная живая в Истории. */
export function ActiveOrderCard({
  status,
  stars,
  counterparty,
  amountLabel,
  steps,
  onClick,
  className,
}: ActiveOrderCardProps) {
  return (
    <Pressable
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className={cn(
        'rounded-l border border-accent-30 bg-surface p-4 shadow-card',
        'outline-none focus-visible:ring-2 focus-visible:ring-accent',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <StatusPill status={status} />
        <span className="text-body font-semibold text-loud tabular">{amountLabel}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="truncate text-body text-primary">
          {formatStars(stars)} <span className="text-star">★</span> → {counterparty}
        </span>
        <StatusLine steps={steps} size="mini" />
      </div>
    </Pressable>
  );
}
