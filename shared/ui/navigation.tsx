'use client';
/**
 * Navigation (DS §12, Motion §5).
 *
 * <TabBar>    — 4 таба: filled/линейная иконка кроссфейдом, подпись
 *               обязательна, бейдж-каунтер входит spring.settle,
 *               повторный тап активного таба → onRetap (скролл к верху).
 *               Скрывается в платёжном туннеле — решает layout, не компонент.
 * <Segmented> — сегмент-контрол: подложка скользит layoutId-ом (Framer
 *               даёт shared-layout переход dur.fast).
 *
 * @example
 * <TabBar
 *   items={[{ key: 'home', label: 'Купить', icon: HomeIcon }, ...]}
 *   active="home" onChange={go} badges={{ history: 1 }} />
 */
import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease, spring } from '../motion/tokens';
import { CounterBadge } from './badge';

/* ------------------------------------------------------------------ */
/* TabBar                                                              */
/* ------------------------------------------------------------------ */

export interface TabIconProps {
  /** filled = активное состояние (DS §7: залитый = активное). */
  filled: boolean;
}

export interface TabItem<K extends string = string> {
  key: K;
  label: string;
  icon: React.ComponentType<TabIconProps>;
}

export interface TabBarProps<K extends string = string> {
  items: TabItem<K>[];
  active: K;
  onChange: (key: K) => void;
  /** Повторный тап по активному — скролл контента к верху (HIG). */
  onRetap?: (key: K) => void;
  badges?: Partial<Record<K, number>>;
  className?: string;
}

export function TabBar<K extends string>({ items, active, onChange, onRetap, badges, className }: TabBarProps<K>) {
  return (
    <nav
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 mx-auto max-w-column',
        'border-t border-separator bg-base-92 backdrop-blur-xl', // единственный blur §24
        'pb-[env(safe-area-inset-bottom)]',
        className,
      )}
      aria-label="Основная навигация"
    >
      <div className="flex h-[50px]">
        {items.map(({ key, label, icon: Icon }) => {
          const isActive = key === active;
          return (
            <button
              key={key}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-0.5 outline-none',
                'transition-colors duration-fast ease-out',
                'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                isActive ? 'text-accent' : 'text-hint',
              )}
              onClick={() => {
                if (isActive) return onRetap?.(key);
                haptic.select();
                onChange(key);
              }}
            >
              <span className="relative">
                <Icon filled={isActive} />
                <AnimatePresence>
                  {badges?.[key] ? (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={spring.settle}
                      className="absolute -right-2 -top-1"
                    >
                      <CounterBadge count={badges[key]} />
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </span>
              <span className="text-caption">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented                                                           */
/* ------------------------------------------------------------------ */

export interface SegmentedProps<K extends string = string> {
  options: ReadonlyArray<{ key: K; label: string }>;
  value: K;
  onChange: (key: K) => void;
  className?: string;
  'aria-label': string;
}

export function Segmented<K extends string>({ options, value, onChange, className, ...aria }: SegmentedProps<K>) {
  const id = React.useId();
  return (
    <div
      role="tablist"
      aria-label={aria['aria-label']}
      className={cn('flex h-9 rounded-s bg-bg-secondary p-0.5', className)}
    >
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <button
            key={opt.key}
            role="tab"
            aria-selected={active}
            type="button"
            className={cn(
              'relative flex-1 rounded-[6px] text-footnote outline-none',
              'transition-colors duration-fast ease-out focus-visible:ring-2 focus-visible:ring-accent',
              active ? 'font-semibold text-primary' : 'text-secondary',
            )}
            onClick={() => {
              if (active) return;
              haptic.select();
              onChange(opt.key);
            }}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ duration: dur.fast, ease: ease.inOut }}
                className="absolute inset-0 rounded-[6px] bg-surface shadow-card border border-separator"
                aria-hidden
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
