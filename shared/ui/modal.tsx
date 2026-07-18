'use client';
/**
 * Modal / Confirm (DS §15).
 *
 * Политика системы: confirm — ТОЛЬКО для необратимых действий с деньгами,
 * и в Telegram он нативный. confirm() ниже сначала пробует
 * WebApp.showPopup; вне Telegram (браузер-разработка, десктоп без
 * поддержки) деградирует в наш <ConfirmDialog> той же семантики.
 * Собственные полноэкранные модалки в системе запрещены — их здесь нет.
 *
 * Деструктивная кнопка никогда не первая/дефолтная (DS §15).
 * Оверлей диалога — единственное место blur-затемнения (DS §3 Motion/§24 DS).
 *
 * @example
 * const ok = await confirm({
 *   title: 'Отменить заказ?',
 *   message: 'Если вы уже перевели деньги — не отменяйте, платёж скоро найдётся.',
 *   confirmLabel: 'Отменить заказ',
 *   destructive: true,
 * });
 */
import * as React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease, exitOf, spring } from '../motion/tokens';
import { getWebApp } from '../tma/bridge';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}

/* ---------- императивный API поверх стора ---------- */

type PendingConfirm = ConfirmOptions & { resolve: (ok: boolean) => void };

let setPending: ((p: PendingConfirm | null) => void) | null = null;

/** Промис-confirm. true = подтверждено. Требует <ConfirmHost/> в дереве. */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  if (options.destructive) haptic.warn(); // Motion §14

  const tg = getWebApp();
  if (tg?.showPopup) {
    return new Promise((resolve) => {
      try {
        tg.showPopup(
          {
            title: options.title,
            message: options.message,
            buttons: [
              { id: 'cancel', type: 'cancel' },
              {
                id: 'ok',
                type: options.destructive ? 'destructive' : 'default',
                text: options.confirmLabel,
              },
            ],
          },
          (id: string) => resolve(id === 'ok'),
        );
      } catch {
        resolve(fallbackConfirm(options));
      }
    });
  }
  return fallbackConfirm(options);
}

function fallbackConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!setPending) {
      resolve(window.confirm(`${options.title}\n\n${options.message}`));
      return;
    }
    setPending({ ...options, resolve });
  });
}

/* ---------- фоллбэк-диалог ---------- */

/** Разместить один раз в корневом layout. */
export function ConfirmHost() {
  const [pending, set] = React.useState<PendingConfirm | null>(null);
  /* SSR/prerender-guard (как в Toaster/Sheet): document существует только
     в браузере, при статическом экспорте Next рендерит этот компонент
     и на сервере — без проверки здесь падал билд /_not-found (ReferenceError). */
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  React.useEffect(() => {
    setPending = set;
    return () => {
      setPending = null;
    };
  }, []);

  const close = React.useCallback((ok: boolean) => {
    pending?.resolve(ok);
    set(null);
  }, [pending]);

  React.useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending, close]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {pending && (
        <div className="fixed inset-0 z-[60] grid place-items-center p-6">
          <motion.div
            className="absolute inset-0 bg-dim backdrop-blur-sm" /* blur §3 Motion */
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: exitOf(dur.base), ease: ease.exit } }}
            transition={{ duration: dur.base, ease: ease.out }}
            onClick={() => close(false)}
            aria-hidden
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cfm-title"
            aria-describedby="cfm-msg"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94, transition: { duration: exitOf(dur.base), ease: ease.exit } }}
            transition={spring.settle}
            className="relative w-full max-w-[300px] overflow-hidden rounded-xl border border-separator bg-surface shadow-overlay"
          >
            <div className="px-4 pb-4 pt-5 text-center">
              <h2 id="cfm-title" className="text-title-m text-loud">{pending.title}</h2>
              <p id="cfm-msg" className="mt-1.5 text-footnote text-secondary">{pending.message}</p>
            </div>
            <div className="grid grid-cols-2 border-t border-separator">
              {/* Отмена — первая/безопасная (DS §15) */}
              <button
                type="button"
                autoFocus
                className="h-11 border-r border-separator text-body text-link outline-none transition-colors duration-fast active:bg-fg-8 focus-visible:bg-fg-4"
                onClick={() => close(false)}
              >
                {pending.cancelLabel ?? 'Отмена'}
              </button>
              <button
                type="button"
                className={cn(
                  'h-11 text-body outline-none transition-colors duration-fast focus-visible:bg-fg-4',
                  pending.destructive
                    ? 'font-semibold text-destructive active:bg-error-subtle'
                    : 'font-semibold text-link active:bg-fg-8',
                )}
                onClick={() => {
                  if (pending.destructive) haptic.heavy();
                  close(true);
                }}
              >
                {pending.confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
