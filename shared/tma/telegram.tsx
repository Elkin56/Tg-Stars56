'use client';
/**
 * shared/tma — публичный фасад TMA-слоя (Arch §10).
 * Компоненты импортируют отсюда; внутренняя разбивка по модулям:
 * bridge · init (theme/viewport) · user · cloud-storage · capabilities.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from './haptics';
import { dur, ease, exitOf } from '../motion/tokens';
import { Spinner } from '../ui/loading';
import { getWebApp } from './bridge';

/* Реэкспорты фасада */
export { getWebApp, isTma, supports } from './bridge';
export type { InvoiceStatus } from './bridge';
export { useTmaInit, useViewport } from './init';
export { useTmaUser, readTmaUser, getInitDataRaw, getAuthHeaders, getStartParam } from './user';
export type { TmaUser } from './user';
export { cloudGet, cloudSet, cloudRemove, cloudGetJson, cloudSetJson, cloudStateStorage } from './cloud-storage';
export {
  useClosingGuard, claimClosingGuard,
  openInvoice,
  parseStartParam, buildStartAppLink, type DeepLink,
  shareLink, shareViaInline,
  scanQr, acceptTelegramUser,
} from './capabilities';
export { haptic } from './haptics';

/* ------------------------------------------------------------------ */
/* MainButton — декларативный (Arch §5)                                */
/* ------------------------------------------------------------------ */

export interface MainButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  progress?: boolean;
  /** true, когда под кнопкой таб-бар (браузерный фоллбэк приподнимается). */
  aboveTabBar?: boolean;
  visible?: boolean;
}

/** В Telegram — нативный MainButton; в браузере — эквивалентный фоллбэк. */
export function MainButton({ text, onClick, disabled, progress, aboveTabBar, visible = true }: MainButtonProps) {
  const tg = getWebApp();
  const cb = React.useRef(onClick);
  cb.current = onClick;

  React.useEffect(() => {
    const mb = tg?.MainButton;
    if (!mb) return;
    if (!visible) {
      mb.hide();
      return;
    }
    mb.setParams({ text, is_active: !disabled && !progress, is_visible: true });
    if (progress) mb.showProgress(false);
    else mb.hideProgress();
    const handler = () => cb.current();
    mb.onClick(handler);
    return () => mb.offClick(handler);
  }, [tg, text, disabled, progress, visible]);

  /* Гарантированное скрытие при размонтировании экрана */
  React.useEffect(() => {
    const mb = tg?.MainButton;
    return () => mb?.hide();
  }, [tg]);

  if (tg?.MainButton) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0, transition: { duration: exitOf(dur.base), ease: ease.exit } }}
          transition={{ duration: dur.base, ease: ease.out }}
          className={cn(
            'fixed inset-x-0 z-40 mx-auto max-w-column px-4',
            aboveTabBar
              ? 'bottom-[calc(58px+env(safe-area-inset-bottom))]'
              : 'bottom-[max(16px,env(safe-area-inset-bottom))]',
          )}
        >
          <button
            type="button"
            disabled={disabled || progress}
            onClick={() => {
              haptic.tap();
              cb.current();
            }}
            className={cn(
              'relative h-[50px] w-full rounded-m bg-accent text-body font-semibold text-on-accent',
              'shadow-overlay outline-none transition-opacity duration-fast',
              'focus-visible:ring-2 focus-visible:ring-loud disabled:opacity-40 active:opacity-90',
            )}
          >
            <span className={cn(progress && 'invisible')}>{text}</span>
            {progress && (
              <span className="absolute inset-0 grid place-items-center">
                <Spinner size={20} className="text-on-accent" />
              </span>
            )}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* BackButton (Arch §7: handler объявляет каждая страница)             */
/* ------------------------------------------------------------------ */

export function useBackButton(onBack?: () => void) {
  const router = useRouter();
  const handler = React.useRef(onBack);
  handler.current = onBack;
  React.useEffect(() => {
    const bb = getWebApp()?.BackButton;
    if (!bb) return;
    const fn = () => (handler.current ? handler.current() : router.back());
    bb.show();
    bb.onClick(fn);
    return () => {
      bb.offClick(fn);
      bb.hide();
    };
  }, [router]);
}
