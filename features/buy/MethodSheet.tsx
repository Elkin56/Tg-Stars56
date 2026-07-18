'use client';
/**
 * MethodSheet (UI Spec §3): строки методов, выбор тапом всей строкой,
 * sheet закрывается сам через 150мс (Motion).
 * ConfirmSheet (UI Spec §5 в форме sheet для первого среза): изолированная
 * сумма → карточка-чек → таймер фиксации курса → строка гарантии → CTA.
 */
import * as React from 'react';
import {
  Sheet, Row, Card, Button, TimerRing, Avatar, cn, haptic,
  formatMoney, formatStars, formatTimer,
} from '@/shared/ui';
import { useTmaUser, useClosingGuard } from '@/shared/tma/telegram';
import { useDraftStore, PAY_METHODS, type PayMethodId } from '@/shared/stores';
import type { Rate } from '@/shared/api/mock';

/* ------------------------------------------------------------------ */

export function MethodSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { method, setMethod } = useDraftStore();
  return (
    <Sheet open={open} onClose={onClose} title="Способ оплаты">
      <ul role="radiogroup" aria-label="Способ оплаты">
        {(Object.keys(PAY_METHODS) as PayMethodId[]).map((id) => {
          const m = PAY_METHODS[id];
          const active = id === method;
          return (
            <li key={id}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                className={cn(
                  'flex min-h-[52px] w-full items-center gap-3 rounded-s px-1 text-left outline-none',
                  'focus-visible:ring-2 focus-visible:ring-accent active:bg-fg-8',
                )}
                onClick={() => {
                  haptic.select();
                  setMethod(id);
                  setTimeout(onClose, 150);
                }}
              >
                <span className="flex-1">
                  <span className="block text-body text-primary">{m.label}</span>
                  <span className="block text-footnote text-hint">{m.sub}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'grid size-5 place-items-center rounded-full border',
                    active ? 'border-accent' : 'border-hint',
                  )}
                >
                  {active && <span className="size-2.5 rounded-full bg-accent" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */

const LOCK_SECONDS = 15 * 60;

export function ConfirmSheet({
  open,
  onClose,
  rate,
  creating,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  rate: Rate | undefined;
  creating: boolean;
  onConfirm: () => void;
}) {
  const user = useTmaUser();
  const { stars, recipient, method } = useDraftStore();

  /* Окно риска: подтверждение открыто / заказ создаётся (DS-карта closing) */
  useClosingGuard(open || creating);

  /* Таймер фиксации: стартует при открытии (UX §4) */
  const [left, setLeft] = React.useState(LOCK_SECONDS);
  React.useEffect(() => {
    if (!open) return;
    setLeft(LOCK_SECONDS);
    const t = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [open]);
  /* Последние 10 сек — haptic-тик (Motion §14) */
  React.useEffect(() => {
    if (open && left > 0 && left <= 10) haptic.timerTick();
  }, [left, open]);

  if (stars == null || !rate) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const totalMinor = stars * rate.rubMinorPerStar;
  const to = recipient ? `@${recipient.username}` : `@${user.username}`;

  return (
    <Sheet open={open} onClose={onClose} title="Подтверждение">
      {/* Главная сумма — изолирована воздухом (UI Spec §5) */}
      <div className="py-6 text-center">
        <div className="text-amount-xl text-loud tabular compact:text-amount-l">
          {formatMoney(totalMinor, 'RUB')}
        </div>
        <div className="mt-1 inline-flex items-center gap-1.5 text-body text-secondary">
          за {formatStars(stars)} <span className="text-star">★</span> →
          <Avatar size={20} name={recipient?.name ?? user.firstName} /> {to}
        </div>
      </div>

      <Card>
        <Row label="Количество" value={<>{formatStars(stars)} <span className="text-star">★</span></>} />
        <Row label="Курс" value={`${formatMoney(rate.rubMinorPerStar, 'RUB')} / ★ · зафиксирован`} />
        <Row label="Метод" value={PAY_METHODS[method].label} />
        <Row label="Комиссия сервиса" value="0 ₽" />
        <div className="my-2 h-px bg-separator" role="separator" />
        <Row label="Итого" value={formatMoney(totalMinor, 'RUB')} strong />
      </Card>

      {/* Таймер фиксации курса */}
      <div className="mt-4 flex items-center gap-2 text-footnote text-secondary" role="timer" aria-live="off">
        <TimerRing progress={left / LOCK_SECONDS} secondsLeft={left} />
        {left > 0 ? (
          <>Курс зафиксирован ещё <b className="tabular text-primary">{formatTimer(left)}</b></>
        ) : (
          <span className="text-warning">Курс обновился — продолжите по актуальному</span>
        )}
      </div>

      {/* Строка гарантии (трастовый элемент §17 Discovery) */}
      <div className="mt-3 flex items-start gap-2 text-footnote text-secondary">
        <svg width="16" height="16" viewBox="0 0 24 24" className="mt-0.5 shrink-0 text-success" aria-hidden>
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
        Не исполним за 15 минут — вернём всё и добавим бонус
      </div>

      <Button variant="secondary" className="mt-5" loading={creating} onClick={onConfirm}>
        {left > 0 ? 'Создать заказ' : 'Продолжить по новому курсу'}
      </Button>
    </Sheet>
  );
}
