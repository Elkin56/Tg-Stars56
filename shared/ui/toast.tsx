'use client';
/**
 * Toast (DS §16, Motion §12).
 *
 * Законы: один тост на экране (новый вытесняет старый); success 2с,
 * info 3с; сетевые ошибки с Retry стоят до разрешения без пульсации;
 * тост НИКОГДА не сообщает статус денег после оплаты (для этого — статус-лента).
 *
 * API — модульный стор (useSyncExternalStore), чтобы звать из любого слоя:
 *   toast.success('Скопировано полностью')
 *   toast.error('Не удалось обновить', { retry: refetch })
 * <Toaster/> — один раз в корневом layout.
 */
import * as React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../lib/cn';
import { dur, ease, exitOf } from '../motion/tokens';

type Kind = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  kind: Kind;
  text: string;
  retry?: () => void;
}

/* ---------- стор ---------- */

let current: ToastItem | null = null;
let seq = 0;
const listeners = new Set<() => void>();
let hideTimer: ReturnType<typeof setTimeout> | null = null;

function emit(next: ToastItem | null) {
  current = next;
  listeners.forEach((l) => l());
}

function show(kind: Kind, text: string, opts?: { retry?: () => void }) {
  if (hideTimer) clearTimeout(hideTimer);
  emit({ id: ++seq, kind, text, retry: opts?.retry });
  const ttl = kind === 'success' ? 2000 : kind === 'info' ? 3000 : opts?.retry ? null : 4000;
  if (ttl) hideTimer = setTimeout(() => emit(null), ttl);
}

export const toast = {
  info: (text: string) => show('info', text),
  success: (text: string) => show('success', text),
  /** С retry — стоит до разрешения; dismiss() снаружи по успеху. */
  error: (text: string, opts?: { retry?: () => void }) => show('error', text, opts),
  dismiss: () => {
    if (hideTimer) clearTimeout(hideTimer);
    emit(null);
  },
} as const;

function useToastStore() {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => null,
  );
}

/* ---------- вью ---------- */

const kindIcon: Record<Kind, { cls: string; path: string }> = {
  success: { cls: 'text-success', path: 'M3 8.5 6.5 12 13 4.5' },
  error: { cls: 'text-error', path: 'M8 4.5v4.5m0 3v.01' },
  info: { cls: 'text-accent', path: 'M8 7.5V12m0-7.5v.01' },
};

/** Разместить один раз в корневом layout. */
export function Toaster() {
  const item = useToastStore();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-[max(8px,env(safe-area-inset-top))] z-[70] flex justify-center px-4">
      <AnimatePresence mode="popLayout">
        {item && (
          <motion.div
            key={item.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: exitOf(dur.base), ease: ease.exit } }}
            transition={{ duration: dur.base, ease: ease.out }}
            className={cn(
              'pointer-events-auto flex max-w-full items-center gap-2 rounded-m px-3 py-2.5',
              'border border-separator bg-surface shadow-overlay',
            )}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" className={cn('shrink-0', kindIcon[item.kind].cls)} aria-hidden>
              <path d={kindIcon[item.kind].path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="line-clamp-2 text-footnote font-semibold text-primary">{item.text}</span>
            {item.retry && (
              <button
                type="button"
                className="ml-1 shrink-0 text-footnote font-semibold text-link"
                onClick={() => {
                  item.retry?.();
                  toast.dismiss();
                }}
              >
                Повторить
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
