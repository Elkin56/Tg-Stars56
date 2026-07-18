/**
 * Форматирование чисел и денег — единственная точка в системе.
 * Компоненты не форматируют сами (закон «Never duplicate»).
 *
 * Деньги приходят в minor units (int, ADR/BestSave-принцип);
 * float-арифметики здесь нет — только деление для отображения.
 */

export type FiatCurrency = 'RUB' | 'USD';

const CURRENCY_LOCALE: Record<FiatCurrency, string> = { RUB: 'ru-RU', USD: 'en-US' };

/** 124037 minor RUB → «1 240,37 ₽»; целые суммы — без копеек. */
export function formatMoney(minor: number, currency: FiatCurrency): string {
  const hasCents = minor % 100 !== 0;
  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(minor / 100);
}

/** 1000 → «1 000» (группировка узким неразрывным пробелом, ru). */
export function formatStars(stars: number): string {
  return new Intl.NumberFormat('ru-RU').format(stars);
}

/** nanoTON (bigint | number) → «15.0742 TON», до 4 значащих дробных. */
export function formatTon(nano: bigint | number): string {
  const n = typeof nano === 'bigint' ? nano : BigInt(Math.trunc(nano));
  const whole = n / 1_000_000_000n;
  const frac = (n % 1_000_000_000n).toString().padStart(9, '0').slice(0, 4).replace(/0+$/, '');
  return frac ? `${whole}.${frac} TON` : `${whole} TON`;
}

/** Секунды → «14:32» для таймеров. Отрицательное клампится в 0:00. */
export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Адрес/ID → «EQAb…x7Kq» (DS §2.3). Короткие строки не трогаем. */
export function truncateMiddle(value: string, edge = 4): string {
  return value.length <= edge * 2 + 1 ? value : `${value.slice(0, edge)}…${value.slice(-edge)}`;
}

/** Относительное время для лент: «12 сек назад», «5 мин назад», «Вчера». */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec} сек назад`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} мин назад`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} ч назад`;
  return hrs < 48 ? 'Вчера' : new Date(iso).toLocaleDateString('ru-RU');
}
