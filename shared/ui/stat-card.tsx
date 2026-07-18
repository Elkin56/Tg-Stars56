'use client';
/**
 * Статистические карточки (DS card.trust; UI Spec — виджет доверия,
 * статистика рефералов, метрики Splash).
 *
 * <TrustMetrics> — ряд из 2–4 метрик: caption-лейбл над body.strong-числом.
 *   Значения появляются ГОТОВЫМИ (Motion §9: счётчики не крутятся);
 *   обновление — CrossfadeValue.
 *   Правило Splash: если данные не пришли — ряд скрыт целиком
 *   (пустые нули хуже отсутствия), поэтому items=[] → null.
 *
 * @example
 * <TrustMetrics items={[
 *   { label: 'За 24 часа', value: '2.4M ★' },
 *   { label: 'Исполнение', value: '~40 сек' },
 *   { label: 'Работаем', value: 'с 2025' },
 * ]} />
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { CrossfadeValue } from '../motion/components';

export interface TrustMetricItem {
  label: string;
  value: React.ReactNode;
  /** Золотое значение — только если субъект = Stars (закон подписи). */
  star?: boolean;
}

export function TrustMetrics({ items, className }: { items: TrustMetricItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <div className={cn('flex items-stretch', className)}>
      {items.map((m, i) => (
        <React.Fragment key={m.label}>
          {i > 0 && <div className="mx-4 w-px self-stretch bg-separator" role="separator" />}
          <div className="min-w-0 flex-1">
            <div className="text-caption uppercase text-hint">{m.label}</div>
            <div className={cn('mt-1 truncate text-body font-semibold tabular', m.star ? 'text-star' : 'text-loud')}>
              <CrossfadeValue value={m.value} />
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  /** Вторичная строка («≈ $148.80», дельта). */
  sub?: React.ReactNode;
  star?: boolean;
  className?: string;
}

/**
 * Одиночная крупная метрика (кабинет вывода, агрегаты).
 * Бюджет DS: один amount-стиль на экран — следит вызывающий.
 */
export function StatCard({ label, value, sub, star, className }: StatCardProps) {
  return (
    <div className={cn('rounded-l border border-separator bg-surface p-5 shadow-card', className)}>
      <div className="text-caption uppercase text-secondary">{label}</div>
      <div className={cn('mt-1 text-amount-l tabular', star ? 'text-star' : 'text-loud')}>
        <CrossfadeValue value={value} />
      </div>
      {sub && <div className="mt-1 text-footnote text-hint tabular">{sub}</div>}
    </div>
  );
}
