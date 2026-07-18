/**
 * Мок-бэкенд (заменяется на shared/api/client + OpenAPI-типы, Arch §4).
 * Интерфейсы повторяют будущие контракты; экраны переезжают на реальный
 * API заменой импорта, без правок компонентов.
 *
 * Заказ после создания живёт по машине статусов с реальными задержками:
 * awaiting_payment → payment_detected → executing → completed —
 * История показывает живой переход статусов (демо поллинга).
 */
import type { OrderStatus } from '../ui';

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Курс                                                                */
/* ------------------------------------------------------------------ */

export interface Rate {
  rubMinorPerStar: number;       // 124 = 1.24 ₽
  officialRubMinorPerStar: number;
  tonNanoPerStar: bigint;        // 0.015 TON
  changePct24h: number;
  updatedAt: number;
}

export async function fetchRate(): Promise<Rate> {
  await delay(350);
  const wobble = Math.round(Math.sin(Date.now() / 60_000) * 2); // ±2 minor
  return {
    rubMinorPerStar: 124 + wobble,
    officialRubMinorPerStar: 190, // −35% к нашим 124 — цифра выгоды ЕДИНА с копией
    tonNanoPerStar: 15_000_000n,
    changePct24h: 2.34,
    updatedAt: Date.now(),
  };
}

export type ChartPeriod = '24h' | '7d' | '30d';

export async function fetchRateHistory(period: ChartPeriod): Promise<{ t: number; v: number }[]> {
  await delay(400);
  const points = period === '24h' ? 96 : period === '7d' ? 84 : 90;
  const stepMs = period === '24h' ? 15 * 60_000 : period === '7d' ? 2 * 3_600_000 : 8 * 3_600_000;
  const now = Date.now();
  return Array.from({ length: points }, (_, i) => {
    const t = now - (points - 1 - i) * stepMs;
    const base = 0.015;
    const v =
      base +
      Math.sin(i / 9) * 0.0004 +
      Math.sin(i / 3.1) * 0.00015 +
      ((i * 2654435761) % 100) / 100 * 0.0002 - 0.0001;
    return { t, v: Number(v.toFixed(6)) };
  });
}

/* ------------------------------------------------------------------ */
/* Лента сделок                                                        */
/* ------------------------------------------------------------------ */

export interface Trade {
  id: string;
  name: string;
  stars: number;
  side: 'buy' | 'sell';
  at: string;
}

const NAMES = ['A***v', 'M***a', 'D***r', 'K***n', 'S***y', 'T***k', 'L***a', 'R***o'];
const SIZES = [100, 250, 500, 500, 1000, 1000, 2500, 5000, 340, 750];

export async function fetchTrades(limit = 20): Promise<Trade[]> {
  await delay(300);
  const now = Date.now();
  return Array.from({ length: limit }, (_, i) => ({
    id: `t${now}-${i}`,
    name: NAMES[(i * 7 + Math.floor(now / 8000)) % NAMES.length],
    stars: SIZES[(i * 13 + Math.floor(now / 8000)) % SIZES.length],
    side: i % 6 === 4 ? 'sell' : 'buy',
    at: new Date(now - (i * 14 + 8) * 1000).toISOString(),
  }));
}

/* ------------------------------------------------------------------ */
/* Заказы                                                              */
/* ------------------------------------------------------------------ */

export interface MockOrder {
  id: string;
  status: OrderStatus;
  stars: number;
  amountMinor: number;
  counterparty: string; // 'себе' | '@user'
  createdAt: string;
  timeline: { status: OrderStatus; at: string }[];
}

const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();
const H = 3_600_000;

const orders: MockOrder[] = [
  {
    id: '48A2',
    status: 'executing',
    stars: 500,
    amountMinor: 62_000,
    counterparty: 'себе',
    createdAt: iso(4 * 60_000),
    timeline: [
      { status: 'awaiting_payment', at: iso(4 * 60_000) },
      { status: 'payment_detected', at: iso(60_000) },
      { status: 'executing', at: iso(35_000) },
    ],
  },
  { id: '47F1', status: 'completed', stars: 1000, amountMinor: 124_000, counterparty: '@lena_streams', createdAt: iso(3 * H), timeline: [{ status: 'completed', at: iso(3 * H) }] },
  { id: '47D9', status: 'completed', stars: 250, amountMinor: 31_000, counterparty: 'себе', createdAt: iso(7 * H), timeline: [{ status: 'completed', at: iso(7 * H) }] },
  { id: '46C3', status: 'refunded', stars: 500, amountMinor: 62_000, counterparty: 'себе', createdAt: iso(26 * H), timeline: [{ status: 'refunded', at: iso(26 * H) }] },
  { id: '46B0', status: 'completed', stars: 2500, amountMinor: 310_000, counterparty: '@shop_bot', createdAt: iso(30 * H), timeline: [{ status: 'completed', at: iso(30 * H) }] },
  { id: '45A7', status: 'completed', stars: 100, amountMinor: 12_400, counterparty: 'себе', createdAt: iso(52 * H), timeline: [{ status: 'completed', at: iso(52 * H) }] },
];

/* демо: закреплённый заказ дозревает до completed */
setTimeout(() => {
  const o = orders.find((x) => x.id === '48A2');
  if (o && o.status === 'executing') {
    o.status = 'completed';
    o.timeline.push({ status: 'completed', at: new Date().toISOString() });
  }
}, 45_000);

export async function fetchOrders(): Promise<MockOrder[]> {
  await delay(250);
  return orders.map((o) => ({ ...o, timeline: [...o.timeline] }));
}

export async function createOrder(input: {
  stars: number;
  amountMinor: number;
  counterparty: string;
}): Promise<MockOrder> {
  await delay(700);
  const order: MockOrder = {
    id: Math.random().toString(16).slice(2, 6).toUpperCase(),
    status: 'awaiting_payment',
    stars: input.stars,
    amountMinor: input.amountMinor,
    counterparty: input.counterparty,
    createdAt: new Date().toISOString(),
    timeline: [{ status: 'awaiting_payment', at: new Date().toISOString() }],
  };
  orders.unshift(order);
  /* живая машина статусов для демо */
  const advance = (status: OrderStatus, after: number) =>
    setTimeout(() => {
      order.status = status;
      order.timeline.push({ status, at: new Date().toISOString() });
    }, after);
  advance('payment_detected', 4000);
  advance('executing', 7000);
  advance('completed', 11_000);
  return { ...order };
}

/* ------------------------------------------------------------------ */
/* Получатели                                                          */
/* ------------------------------------------------------------------ */

export interface RecipientInfo {
  username: string;
  name: string;
  photoUrl?: string;
  suspicious?: boolean; // пустой/свежий аккаунт → warning-карточка
}

const USERS: Record<string, RecipientInfo> = {
  gurov: { username: 'gurov', name: 'Георгий' },
  lena_streams: { username: 'lena_streams', name: 'Лена · стримы' },
  shop_bot: { username: 'shop_bot', name: 'Shop Bot' },
  newbie: { username: 'newbie', name: 'Аккаунт', suspicious: true },
};

export async function validateRecipient(username: string): Promise<RecipientInfo | null> {
  await delay(600);
  return USERS[username.toLowerCase()] ?? null;
}

/* ------------------------------------------------------------------ */
/* Рефералы · Лимиты · Вывод                                           */
/* ------------------------------------------------------------------ */

export interface ReferralData {
  code: string;
  rewardStars: number;
  friendDiscountPct: number;
  invited: number;
  paid: number;
  earnedStars: number;
  friends: { name: string; status: 'paid' | 'visited'; earned: number }[];
}

export async function fetchReferral(): Promise<ReferralData> {
  await delay(300);
  return {
    code: 'STARSHUB-GRV',
    rewardStars: 50,
    friendDiscountPct: 5,
    invited: 12,
    paid: 8,
    earnedStars: 1250,
    friends: [
      { name: 'Марат', status: 'paid', earned: 50 },
      { name: 'Оля', status: 'paid', earned: 50 },
      { name: 'Тимур', status: 'visited', earned: 0 },
      { name: 'Влад', status: 'paid', earned: 50 },
    ],
  };
}

export interface Limits {
  level: number;
  dailyMaxStars: number;
  dealsToNextLevel: number;
  progress: number; // 0..1
}

export async function fetchLimits(): Promise<Limits> {
  await delay(200);
  return { level: 2, dailyMaxStars: 25_000, dealsToNextLevel: 2, progress: 0.6 };
}

export interface SellState {
  availableStars: number;
  availableUsdMinor: number;
  holdStars: number;
  holdReleaseDate: string;
  payoutAddress: string;
}

export async function fetchSellState(): Promise<SellState> {
  await delay(300);
  return {
    availableStars: 12_400,
    availableUsdMinor: 14_880,
    holdStars: 8_200,
    holdReleaseDate: '2026-07-24',
    payoutAddress: 'TQm4vPq8sN2xWfL7hR3kD9jY5tB1cE9dXk',
  };
}
