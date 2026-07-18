'use client';
/**
 * Bottom Sheet (DS §13, Motion §6) — самый «физический» объект системы.
 *
 * Пластика по спецификации:
 *  - открытие: translateY 100%→0, dur.base, ease.out; оверлей 0→64% параллельно;
 *  - жест: 1:1 до 30% высоты, дальше резина ×0.55;
 *  - закрытие: скорость > 500pt/s ИЛИ смещение > 35% — пружина с
 *    velocity-matching (drag momentum Framer); иначе докинг spring.settle;
 *  - оверлей затемняется от ПОЗИЦИИ листа (useTransform), не от времени;
 *  - haptic tap при докинге после жеста (не при программном открытии);
 *  - закрытие: свайп / тап по оверлею — эквивалентно «отмена без сохранения».
 *
 * Высоты: 'auto' (по контенту, ≤60vh) | 'anchored' (90%, для клавиатурных).
 * A11y: role=dialog, фокус-ловушка простая (фокус внутрь при открытии,
 * Escape закрывает), скролл боди блокируется.
 *
 * @example
 * <Sheet open={open} onClose={close} title="Получатель" height="anchored">
 *   ...контент...
 * </Sheet>
 */
import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import { cn } from '../lib/cn';
import { haptic } from '../tma/haptics';
import { dur, ease, exitOf, spring, sheetGesture } from '../motion/tokens';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  height?: 'auto' | 'anchored';
  children: React.ReactNode;
  className?: string;
}

export function Sheet({ open, onClose, title, height = 'auto', children, className }: SheetProps) {
  const y = useMotionValue(0);
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  /* Свободный ход 1:1 до 30% высоты (Motion §6): измеряем после открытия. */
  const [freeTravel, setFreeTravel] = React.useState(120);
  React.useEffect(() => {
    if (open && sheetRef.current) {
      setFreeTravel(sheetRef.current.offsetHeight * sheetGesture.rubberBandFrom);
    }
  }, [open]);

  /* Оверлей привязан к позиции листа, не ко времени (Motion §6) */
  const overlayOpacity = useTransform(y, (v) => {
    const h = sheetRef.current?.offsetHeight ?? 400;
    return Math.max(0, 1 - v / h);
  });

  /* Скролл-лок боди */
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  /* Escape + автофокус внутрь */
  React.useEffect(() => {
    if (!open) return;
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const h = sheetRef.current?.offsetHeight ?? 400;
    const shouldClose =
      info.velocity.y > sheetGesture.velocityClose ||
      info.offset.y > h * sheetGesture.offsetCloseRatio;
    if (shouldClose) {
      onClose(); // exit-анимация уводит с velocity через AnimatePresence
    } else {
      haptic.tap(); // докинг после жеста (Motion §14)
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 mx-auto max-w-column">
          {/* Оверлей: затемнение без blur (перф-бюджет DS §24) */}
          <motion.button
            aria-label="Закрыть"
            className="absolute inset-0 bg-dim"
            style={{ opacity: overlayOpacity }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: exitOf(dur.base), ease: ease.exit } }}
            transition={{ duration: dur.base, ease: ease.out }}
            onClick={onClose}
          />

          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            drag="y"
            /* 1:1 в пределах freeTravel; за ним — резина ×0.55 */
            dragConstraints={{ top: 0, bottom: freeTravel }}
            dragElastic={{ top: 0, bottom: sheetGesture.rubberBandFactor }}
            dragMomentum={false}
            /* Докинг обратно — spring.settle (Motion §2.2) */
            dragSnapToOrigin
            dragTransition={{ bounceStiffness: 260, bounceDamping: 26 }}
            onDragEnd={onDragEnd}
            style={{ y }}
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: { duration: dur.base, ease: ease.out } }}
            exit={{ y: '100%', transition: { duration: exitOf(dur.base), ease: ease.exit } }}
            className={cn(
              'absolute inset-x-0 bottom-0 flex flex-col rounded-t-xl',
              'bg-surface shadow-overlay outline-none',
              /* dark elevation.3: осветление + бордер (DS §5) */
              'border-t border-x border-separator',
              height === 'anchored' ? 'h-[calc(var(--tma-viewport-stable,100dvh)*0.9)]' : 'max-h-[60dvh]',
              className,
            )}
          >
            {/* Греббер: scale X при захвате (Motion §6) */}
            <motion.div
              className="flex shrink-0 justify-center pb-2 pt-2 cursor-grab active:cursor-grabbing"
              whileTap={{ scaleX: 1.15 }}
              transition={spring.snappy}
            >
              <span className="h-1 w-9 rounded-full bg-hint-40" aria-hidden />
            </motion.div>

            {title && (
              <h2 className="shrink-0 px-4 pb-3 text-center text-title-m text-loud">{title}</h2>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
