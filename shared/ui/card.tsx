'use client';
/**
 * Card-семейство (DS §10) и строчная сетка label–value (DS §6).
 *
 * <Card>       — универсальный контейнер: surface, radius.l, elevation.1.
 *                Вложенные карточки запрещены — линтуется на ревью.
 * <Row>        — строка label–value финансовых карточек.
 * <RowNav>     — навигационная строка «иконка + текст + value + ›»,
 *                тап-зона 44pt, pressed-пластика.
 * <ReceiptCard>— чек: группы Row с разделителями.
 * <MonoValue>  — технические значения (адрес/ID): mono, «EQAb…x7Kq»,
 *                копирование целиком с haptic (Motion §15.3).
 */
import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { spring } from '../motion/tokens';
import { truncateMiddle } from '../lib/format';

/* ------------------------------------------------------------------ */

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Плотный паддинг (space.4) или воздушный (space.5) для денежных карточек. */
  padding?: 'base' | 'roomy' | 'none';
}

export function Card({ padding = 'base', className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-l bg-surface shadow-card',
        /* dark elevation: бордер вместо тени (DS §5/§21) */
        'border border-separator',
        padding === 'base' && 'p-4',
        padding === 'roomy' && 'p-5',
        className,
      )}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ */

export interface RowProps {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Выделенное значение (итого) — body.strong. */
  strong?: boolean;
  className?: string;
}

/** Строка label–value: лейбл secondary слева, значение справа, tabular. */
export function Row({ label, value, strong, className }: RowProps) {
  return (
    <div className={cn('flex min-h-[21px] items-baseline justify-between gap-3 py-1.5', className)}>
      <span className="text-body text-secondary">{label}</span>
      <span className={cn('text-right text-body text-primary tabular', strong && 'font-semibold text-loud')}>
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export interface RowNavProps {
  icon?: React.ReactNode;
  label: React.ReactNode;
  value?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

/** Навигационная строка со шевроном. Вся строка — тап-зона (UX-закон). */
export function RowNav({ icon, label, value, onClick, disabled, className }: RowNavProps) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled || reduced ? undefined : { scale: 0.98 }}
      transition={spring.snappy}
      onClick={() => {
        haptic.tap();
        onClick?.();
      }}
      className={cn(
        'flex min-h-[52px] w-full items-center gap-3 px-1 text-left',
        'outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-s',
        'disabled:opacity-40',
        className,
      )}
    >
      {icon && <span className="grid size-6 shrink-0 place-items-center text-hint">{icon}</span>}
      <span className="flex-1 truncate text-body text-primary">{label}</span>
      {value && <span className="max-w-[45%] truncate text-body text-secondary tabular">{value}</span>}
      <svg width="7" height="12" viewBox="0 0 7 12" className="shrink-0 text-hint" aria-hidden>
        <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */

export interface ReceiptCardProps {
  /** Группы строк; между группами — разделитель. */
  groups: RowProps[][];
  className?: string;
}

/** Чек/детали заказа: строчная сетка с межгрупповыми разделителями. */
export function ReceiptCard({ groups, className }: ReceiptCardProps) {
  return (
    <Card className={className}>
      {groups.map((rows, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && <div className="my-2 h-px bg-separator" role="separator" />}
          {rows.map((row, ri) => (
            <Row key={ri} {...row} />
          ))}
        </React.Fragment>
      ))}
    </Card>
  );
}

/* ------------------------------------------------------------------ */

export interface MonoValueProps {
  value: string;
  /** Подпись для a11y и toast («Адрес», «ID заказа»). */
  label: string;
  /** Колбэк тоста снаружи (компонент не знает о Toaster — развязка слоёв). */
  onCopied?: () => void;
  className?: string;
}

/** Техническое значение: усечение серединой, копирование целиком по тапу. */
export function MonoValue({ value, label, onCopied, className }: MonoValueProps) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      aria-label={`${label}: ${value}. Скопировать`}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-s px-2 -mx-2',
        'font-mono text-mono text-primary tabular outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent active:bg-fg-8',
        className,
      )}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          haptic.tap();
          setCopied(true);
          onCopied?.();
          setTimeout(() => setCopied(false), 1200);
        } catch {
          /* клипборд недоступен — молча, значение видно глазами */
        }
      }}
    >
      <span>{truncateMiddle(value)}</span>
      {copied ? (
        <svg width="16" height="16" viewBox="0 0 16 16" className="text-success" aria-hidden>
          <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" className="text-hint" aria-hidden>
          <rect x="5" y="5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 10V4a1 1 0 0 1 1-1h6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
