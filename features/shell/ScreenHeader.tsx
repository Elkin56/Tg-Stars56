'use client';
/**
 * Каркас экрана (UI Spec: заголовок в контенте, не в псевдо-navbar).
 * ScreenHeader: title.l + опциональный слот справа.
 * В Telegram «назад» — нативный BackButton (useBackButton на странице);
 * вне Telegram рендерится компактный back-шеврон — dev-фоллбэк.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/shared/lib/cn';
import { getWebApp } from '@/shared/tma/telegram';
import { haptic } from '@/shared/tma/haptics';

export function ScreenHeader({
  title,
  trailing,
  back,
  className,
}: {
  title: string;
  trailing?: React.ReactNode;
  /** true → нативный BackButton + браузерный фоллбэк. */
  back?: boolean;
  className?: string;
}) {
  const router = useRouter();
  useBackButtonIf(back);
  const showFallback = back && !getWebApp()?.BackButton;

  return (
    <header className={cn('flex items-center gap-3 pt-4', className)}>
      {showFallback && (
        <button
          type="button"
          aria-label="Назад"
          className="-ml-2 grid size-11 place-items-center rounded-s text-secondary outline-none focus-visible:ring-2 focus-visible:ring-accent"
          onClick={() => {
            haptic.tap();
            router.back();
          }}
        >
          <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden>
            <path d="M8.5 1.5 2 8l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      <h1 className="flex-1 truncate text-title-l text-loud">{title}</h1>
      {trailing}
    </header>
  );
}

function useBackButtonIf(enabled?: boolean) {
  const router = useRouter();
  React.useEffect(() => {
    if (!enabled) return;
    const bb = getWebApp()?.BackButton;
    if (!bb) return;
    const fn = () => router.back();
    bb.show();
    bb.onClick(fn);
    return () => {
      bb.offClick(fn);
      bb.hide();
    };
  }, [enabled, router]);
}

/** Оверлайн секции (type.caption, DS §12). */
export function SectionLabel({ children, className }: React.PropsWithChildren<{ className?: string }>) {
  return <div className={cn('mb-2 text-caption uppercase text-secondary', className)}>{children}</div>;
}
