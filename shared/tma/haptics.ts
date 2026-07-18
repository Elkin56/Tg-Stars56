/**
 * Haptic-карта (Motion Spec §14) — единственная точка тактильности.
 * Компоненты зовут семантические методы, не типы вибрации:
 * это позволяет перекалибровать «звук» интерфейса в одном файле.
 *
 * Безопасен вне Telegram (браузер/тесты): деградирует в no-op.
 * Троттлинг notification-хаптиков — не чаще 1/2000мс (закон §14).
 */

type Impact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type Notif = 'success' | 'warning' | 'error';

interface TgHaptic {
  impactOccurred(style: Impact): void;
  notificationOccurred(type: Notif): void;
  selectionChanged(): void;
}

function api(): TgHaptic | null {
  if (typeof window === 'undefined') return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (window as any).Telegram?.WebApp?.HapticFeedback ?? null;
}

let lastNotif = 0;
function notify(type: Notif) {
  const now = Date.now();
  if (now - lastNotif < 2000) return;
  lastNotif = now;
  api()?.notificationOccurred(type);
}

export const haptic = {
  /** Тап значимой кнопки, копирование, докинг sheet после жеста. */
  tap: () => api()?.impactOccurred('light'),
  /** Деструктивная кнопка — вес необратимого. */
  heavy: () => api()?.impactOccurred('medium'),
  /** Выбор: пресеты, сегменты, табы, toggle, скраббинг графика. */
  select: () => api()?.selectionChanged(),
  /** Верификация ок, оплата найдена, зачисление. */
  success: () => notify('success'),
  /** Открытие confirm отмены заказа. */
  warn: () => notify('warning'),
  /** Ввод отвергнут / отклонение. Один раз, не на каждый символ. */
  error: () => notify('error'),
  /** Тик последних 10 сек таймера — вне троттлинга умышленно. */
  timerTick: () => api()?.impactOccurred('light'),
} as const;
