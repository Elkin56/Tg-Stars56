'use client';
/**
 * Closing Confirmation · Invoice · Deep Links · Share · QR.
 * Каждый модуль — версионные гейты и честная деградация вне Telegram.
 */
import * as React from 'react';
import { getWebApp, isTma, supports, type InvoiceStatus } from './bridge';
import { haptic } from './haptics';

/* ------------------------------------------------------------------ */
/* Closing Confirmation (DS-карта: только окно риска потери денег)     */
/* ------------------------------------------------------------------ */

/**
 * Refcount-контроллер: несколько «претендентов» (sheet подтверждения,
 * активный платёж) могут держать защиту одновременно; выключается,
 * когда отпустил последний. Логика окна риска — в одном месте (Arch §10).
 */
let closingClaims = 0;

function syncClosing() {
  const tg = getWebApp();
  if (!tg) return;
  if (closingClaims > 0) tg.enableClosingConfirmation();
  else tg.disableClosingConfirmation();
}

export function claimClosingGuard(): () => void {
  closingClaims++;
  syncClosing();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    closingClaims = Math.max(0, closingClaims - 1);
    syncClosing();
  };
}

/** Держит closingConfirmation, пока active === true. */
export function useClosingGuard(active: boolean) {
  React.useEffect(() => {
    if (!active) return;
    return claimClosingGuard();
  }, [active]);
}

/* ------------------------------------------------------------------ */
/* Invoice                                                             */
/* ------------------------------------------------------------------ */

/**
 * Оплата Telegram-инвойса (ссылка от Bot API createInvoiceLink).
 * Резолвится финальным статусом; haptic по исходу — здесь, чтобы
 * каждая точка оплаты не дублировала тактильность.
 * Вне Telegram — 'failed' без исключения (вызывающий покажет альтернативу).
 */
export function openInvoice(url: string): Promise<InvoiceStatus> {
  const tg = getWebApp();
  if (!tg || !supports('6.1')) return Promise.resolve('failed');
  return new Promise((resolve) => {
    tg.openInvoice(url, (status) => {
      if (status === 'paid') haptic.success();
      if (status === 'failed') haptic.error();
      resolve(status);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Deep Links (Arch §7)                                                */
/* ------------------------------------------------------------------ */

export type DeepLink =
  | { kind: 'ref'; code: string }
  | { kind: 'buy'; stars: number }
  | { kind: 'order'; id: string };

const BOT_APP_URL = 'https://t.me/starshub_bot/app';

/** Парсинг start_param: ref_X · buy_500 · order_ID. Мусор → null. */
export function parseStartParam(raw: string | null): DeepLink | null {
  if (!raw) return null;
  const ref = /^ref_([A-Za-z0-9-]{1,64})$/.exec(raw);
  if (ref) return { kind: 'ref', code: ref[1] };
  const buy = /^buy_(\d{1,7})$/.exec(raw);
  if (buy) return { kind: 'buy', stars: Number(buy[1]) };
  const order = /^order_([A-Za-z0-9]{1,16})$/.exec(raw);
  if (order) return { kind: 'order', id: order[1] };
  return null;
}

export function buildStartAppLink(param: string): string {
  return `${BOT_APP_URL}?startapp=${encodeURIComponent(param)}`;
}

/* ------------------------------------------------------------------ */
/* Share (Motion/UI: нативный шаринг с превью)                         */
/* ------------------------------------------------------------------ */

/**
 * Каскад: t.me/share (нативный пикер Telegram) → Web Share API →
 * клипборд. Возвращает канал, чтобы вызывающий показал правильный toast
 * («Ссылка скопирована» только для клипборда).
 */
export async function shareLink(url: string, text: string): Promise<'telegram' | 'system' | 'clipboard'> {
  const tg = getWebApp();
  if (tg) {
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    return 'telegram';
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ url, text });
      return 'system';
    } catch {
      /* пользователь закрыл системный шит — падаем в клипборд */
    }
  }
  await navigator.clipboard.writeText(`${text}\n${url}`);
  return 'clipboard';
}

/** Инлайн-шаринг через бота (сообщение с превью в выбранный чат). */
export function shareViaInline(query: string): boolean {
  const tg = getWebApp();
  if (!tg?.switchInlineQuery || !supports('6.7')) return false;
  tg.switchInlineQuery(query, ['users', 'groups', 'channels']);
  return true;
}

/* ------------------------------------------------------------------ */
/* QR                                                                  */
/* ------------------------------------------------------------------ */

export interface ScanQrOptions {
  /** Подпись в попапе сканера. */
  text?: string;
  /** Валидатор: вернул строку — принято и закрываем; null — сканируем дальше. */
  accept?: (raw: string) => string | null;
}

/**
 * Сканер QR (6.4+). Резолвится принятым значением или null (закрыл сам /
 * недоступно). Один активный скан на приложение — повторный вызов при
 * открытом попапе резолвит null сразу (мост не поддерживает вложенность).
 */
let scanActive = false;

export function scanQr(options: ScanQrOptions = {}): Promise<string | null> {
  const tg = getWebApp();
  if (!tg?.showScanQrPopup || !supports('6.4') || scanActive) return Promise.resolve(null);
  scanActive = true;

  return new Promise((resolve) => {
    const done = (value: string | null) => {
      scanActive = false;
      tg.offEvent('scanQrPopupClosed', onClosed);
      resolve(value);
    };
    const onClosed = () => done(null);
    tg.onEvent('scanQrPopupClosed', onClosed);

    tg.showScanQrPopup({ text: options.text }, (raw) => {
      const accepted = options.accept ? options.accept(raw) : raw;
      if (accepted != null) {
        haptic.success();
        tg.closeScanQrPopup?.();
        done(accepted);
        return true; // сигнал мосту закрыть попап
      }
      return false; // продолжаем сканировать
    });
  });
}

/** Валидатор QR «ссылка на пользователя Telegram» → username. */
export function acceptTelegramUser(raw: string): string | null {
  const m = /^(?:https?:\/\/)?t\.me\/([A-Za-z][A-Za-z0-9_]{3,31})\/?$/.exec(raw.trim());
  return m ? m[1] : null;
}

/* ------------------------------------------------------------------ */

export { isTma };
