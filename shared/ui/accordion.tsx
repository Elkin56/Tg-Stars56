'use client';
/**
 * Accordion (Motion §15.6; UI Spec §15 FAQ).
 * Один открытый пункт единовременно — управляется родителем через openId.
 * Высота ease.in-out dur.base, шеврон 180°; обмен старого и нового —
 * одновременный (AnimatePresence не нужен: каждый item сам анимирует высоту).
 */
import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease } from '../motion/tokens';

export interface AccordionItemProps {
  id: string;
  question: string;
  children: React.ReactNode;
  openId: string | null;
  onToggle: (id: string | null) => void;
}

export function AccordionItem({ id, question, children, openId, onToggle }: AccordionItemProps) {
  const open = openId === id;
  const reduced = useReducedMotion();
  const panelId = `acc-panel-${id}`;
  const btnId = `acc-btn-${id}`;
  return (
    <div className="border-b border-separator">
      <button
        id={btnId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          'flex min-h-[52px] w-full items-center justify-between gap-3 py-3 text-left outline-none',
          'rounded-s focus-visible:ring-2 focus-visible:ring-accent',
        )}
        onClick={() => {
          haptic.select();
          onToggle(open ? null : id);
        }}
      >
        <span className="text-body font-semibold text-primary">{question}</span>
        <motion.svg
          width="12"
          height="8"
          viewBox="0 0 12 8"
          className="shrink-0 text-hint"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduced ? 0 : dur.base, ease: ease.inOut }}
          aria-hidden
        >
          <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </button>
      <motion.div
        id={panelId}
        role="region"
        aria-labelledby={btnId}
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: reduced ? 0 : dur.base, ease: ease.inOut }}
        className="overflow-hidden"
      >
        <div className="pb-4 text-body text-secondary">{children}</div>
      </motion.div>
    </div>
  );
}
