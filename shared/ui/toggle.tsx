'use client';
/**
 * Toggle (DS §23; UI Spec §13 Settings).
 * Применяется мгновенно, haptic select, трек accent при вкл.
 * Ползунок — spring.snappy (layout-анимация Framer).
 */
import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { spring } from '../motion/tokens';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-label': string;
  className?: string;
}

export function Toggle({ checked, onChange, disabled, className, ...aria }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={aria['aria-label']}
      disabled={disabled}
      onClick={() => {
        haptic.select();
        onChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full px-0.5',
        'transition-colors duration-fast ease-out outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base',
        'disabled:opacity-40',
        checked ? 'justify-end bg-accent' : 'justify-start bg-fg-16',
        className,
      )}
    >
      <motion.span
        layout
        transition={spring.snappy}
        className="size-[26px] rounded-full bg-on-accent shadow-card"
        aria-hidden
      />
    </button>
  );
}
