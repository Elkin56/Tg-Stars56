# Frontend Architecture: StarsHub
## Полная архитектура проекта (без реализации UI)

**Версия:** 1.0 · **База:** все предыдущие документы (Discovery → Motion Spec)
**Стек:** Next.js 15 (App Router) · TypeScript strict · TailwindCSS · shadcn/ui · Framer Motion · @telegram-apps/sdk-react · TanStack Query v5 · Zustand

---

## 0. Ключевые архитектурные решения (ADR-сводка)

Решения уровня Staff, которые определяют всё остальное. Каждое — с обоснованием, чтобы будущий ревьюер понимал «почему», а не только «как».

**ADR-1. Next.js в режиме статического экспорта (SPA).**
SSR для TMA бесполезен: аутентификация — клиентский `initData`, контент на 100% персонален, SEO не существует (приложение живёт внутри Telegram). `output: 'export'` → статика на CDN → TTI < 1.5 сек (закон UX). Next.js оставляем ради: файлового роутинга, экосистемы, будущей admin-панели в том же монорепо. Никаких Server Components с данными, никаких API-роутов Next — весь бэкенд отдельный (NestJS, твой родной стек).

**ADR-2. Слоистая структура: features поверх shared-ядра.**
Не каноничный FSD (избыточен для команды из одного), а прагматичная трёхслойка: `app` (роутинг/провайдеры) → `features` (вертикальные срезы бизнеса) → `shared` (ядро без знания о бизнесе). Правило импортов: вниз можно, вверх и вбок между features — запрещено (см. §2.1).

**ADR-3. Жёсткая граница server/client state.**
Всё, что пришло с сервера — живёт ТОЛЬКО в TanStack Query. Zustand хранит ТОЛЬКО клиентское: черновик заказа, UI-состояние, сессию TMA. Копирование серверных данных в Zustand — запрещённый паттерн (источник рассинхрона №1 в таких приложениях).

**ADR-4. Машина состояний заказа — на клиенте отражение, не источник.**
Статусы заказа (`awaiting_payment → paid → executing → completed/…`) — серверная state machine. Клиент никогда не «переводит» статус сам; он поллит/получает и отражает. Оптимизм разрешён только для UI-настроек, никогда — для денег.

**ADR-5. Дизайн-токены → CSS-переменные → Tailwind.**
Единственный источник цвета в рантайме — CSS-переменные, заполняемые из `themeParams` + наши brand/status-токены. Tailwind ссылается на переменные, компоненты — на Tailwind-классы. Hex в компоненте = ошибка сборки (lint-правило).

**ADR-6. Motion как слой примитивов.**
Framer Motion не используется «врассыпную»: все токены длительностей/пружин из Motion Spec живут в `shared/motion`, компоненты потребляют готовые пресеты (`<FadeRise>`, `pressable`). Прямые magic-numbers в `transition={{...}}` — запрещены lint-ом.

---

## 1. Folder Structure

```
starshub/
├── app/                          # Next.js App Router — ТОЛЬКО роутинг и композиция
│   ├── layout.tsx                # Root: провайдеры, TMA-init, шрифтовые классы
│   ├── page.tsx                  # → редирект-логика (splash | home | активный заказ)
│   ├── (tabs)/                   # Группа с таб-баром
│   │   ├── layout.tsx            # TabBar + общий каркас
│   │   ├── home/page.tsx         # Купить (+ сегмент Продать)
│   │   ├── history/page.tsx
│   │   ├── referral/page.tsx
│   │   └── profile/page.tsx
│   ├── (flow)/                   # Платёжный туннель — БЕЗ таб-бара (UI-закон)
│   │   ├── layout.tsx            # Чистый каркас, closingConfirmation-логика
│   │   ├── confirm/page.tsx
│   │   ├── pay/[orderId]/page.tsx
│   │   ├── status/[orderId]/page.tsx
│   │   └── success/[orderId]/page.tsx
│   ├── (secondary)/              # Второй уровень навигации
│   │   ├── market/page.tsx
│   │   ├── order/[orderId]/page.tsx      # Детали/Чек
│   │   ├── sell/page.tsx                 # Онбординг|кабинет (внутренний свитч)
│   │   ├── notifications/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── support/page.tsx
│   │   └── faq/page.tsx
│   └── globals.css               # Слои Tailwind + CSS-переменные токенов
│
├── features/                     # Вертикальные срезы бизнеса
│   ├── buy/
│   ├── order/                    # Жизненный цикл заказа: статусы, поллинг, чеки
│   ├── sell/
│   ├── recipient/
│   ├── payment-methods/
│   ├── market/
│   ├── history/
│   ├── referral/
│   ├── notifications/
│   ├── support/
│   └── profile/
│
├── shared/                       # Ядро без знания о бизнесе
│   ├── api/                      # HTTP-клиент, интерсепторы, типы ошибок
│   ├── tma/                      # Обвязка Telegram SDK (§10)
│   ├── ui/                       # shadcn-производные + свои примитивы DS
│   ├── motion/                   # Токены и пресеты Motion Spec (§9)
│   ├── theme/                    # themeParams→CSS vars, витринная Night (§8)
│   ├── hooks/                    # Кросс-фичевые хуки
│   ├── lib/                      # Утилиты: money, format, validation
│   ├── config/                   # env, константы, feature flags
│   └── types/                    # Глобальные типы и брендированные примитивы
│
├── public/
├── next.config.ts                # output:'export', trailingSlash
├── tailwind.config.ts
└── package.json
```

Правила:
- В `app/` НЕТ логики: страница = композиция фич + передача route-параметров. Файл страницы > 60 строк — сигнал утечки логики из features.
- `middleware.ts` отсутствует (статический экспорт); гейты — клиентские (§7).

---

## 2. Feature Structure

### 2.1 Анатомия среза (эталон — features/order/)

```
features/order/
├── api/
│   ├── order.api.ts          # Функции запросов: createOrder, getOrder, cancelOrder
│   ├── order.queries.ts      # queryOptions-фабрики + ключи (§4.3)
│   └── order.mutations.ts    # useCreateOrder, useCancelOrder
├── model/
│   ├── order.types.ts        # Доменные типы среза
│   ├── order.machine.ts      # Клиентское отражение статусной модели (§11)
│   └── order.selectors.ts    # Производные: canCancel(order), etaSeconds(order)
├── hooks/
│   ├── useOrderPolling.ts    # Адаптивный поллинг (§4.4)
│   ├── useOrderTimer.ts      # Таймеры фиксации/окна оплаты
│   └── useActiveOrderGuard.ts# Редирект на активный заказ при входе в апп
├── components/
│   ├── OrderStatusLine.tsx   # Статус-лента 3 шагов
│   ├── OrderReceiptCard.tsx
│   └── OrderTimerRing.tsx
└── index.ts                  # ЕДИНСТВЕННАЯ публичная поверхность среза
```

**Закон границ:** внешний мир импортирует только из `features/x` (index). Импорт `features/order/model/...` извне — запрещён (eslint no-restricted-imports). Feature→feature импорт запрещён; если двум срезам нужно одно — оно спускается в `shared` либо общается через route/query-инвалидацию. Пример: `buy` создаёт заказ и делает `router.push('/pay/'+id)` — дальше владеет `order`; они не знают классов друг друга, только контракт типов из `shared/types/order.ts` (доменные типы, нужные многим, живут в shared/types).

---

## 3. Types — система типов

### 3.1 Деньги: брендированные integer-типы (твой BestSave-принцип)

```ts
// shared/types/money.ts
type Brand<T, B> = T & { readonly __brand: B };

export type StarsAmount = Brand<number, 'StarsAmount'>;   // целые ⭐
export type MinorUnits  = Brand<number, 'MinorUnits'>;    // копейки/центы, int
export type NanoTon     = Brand<bigint, 'NanoTon'>;       // 1e-9 TON, bigint
export type FiatCurrency = 'RUB' | 'USD';
export interface Money { amount: MinorUnits; currency: FiatCurrency }

// Конструкторы-валидаторы — единственный легальный вход в тип:
export const starsAmount: (n: number) => StarsAmount;     // int>0, throw иначе
export const minorUnits:  (n: number) => MinorUnits;
```

Арифметика денег — только через `shared/lib/money.ts` (add, multiplyRate с банковским округлением). `number`-литерал в компоненте рядом со словом price/amount — ревью-блокер.

### 3.2 Доменные контракты (сервер — источник истины, типы генерируются)

```ts
// shared/types/order.ts — зеркало OpenAPI бэкенда (генерация: orval/openapi-ts)
export type OrderStatus =
  | 'created' | 'awaiting_payment' | 'payment_detected'
  | 'executing' | 'completed'
  | 'expired' | 'cancelled' | 'refunding' | 'refunded' | 'failed_manual';

export interface Order {
  id: string;
  status: OrderStatus;
  stars: StarsAmount;
  price: Money;
  rateLockedUntil: string;        // ISO
  paymentWindow: { expiresAt: string; requisites: PaymentRequisites };
  recipient: RecipientPublic;
  timeline: Array<{ status: OrderStatus; at: string }>;
  etaSeconds: number | null;      // серверная медиана — для честного ETA
}
```

Ручное дублирование серверных типов запрещено: контракт генерируется из OpenAPI NestJS в CI; дрейф типов = красный билд.

### 3.3 Ошибки как типы

```ts
// shared/api/errors.ts
export type ApiError =
  | { kind: 'network' }                                   // ретраится
  | { kind: 'auth' }                                      // ре-инициализация TMA
  | { kind: 'validation'; fields: Record<string,string> } // в формы
  | { kind: 'domain'; code: DomainCode; message: string } // 'RATE_EXPIRED' | 'LIMIT_EXCEEDED' | ...
  | { kind: 'server'; traceId: string };                  // в поддержку с traceId
```

Каждый `kind` имеет предписанный UI-исход (§12) — обработка ошибок перестаёт быть творчеством.

---

## 4. API Layer

### 4.1 Транспорт

```
shared/api/
├── client.ts        # fetch-обёртка: baseURL, таймауты, AbortController
├── auth.ts          # initData → Authorization: tma <initDataRaw>; авто-реаут при 401
├── errors.ts        # normalizeError(response) → ApiError (§3.3)
└── idempotency.ts   # генерация Idempotency-Key для мутаций с деньгами
```

Решения: нативный fetch (не axios — минус 30KB, AbortSignal из коробки, TanStack дружит нативно). Таймауты: 10с чтение / 15с мутации. **Ретраи на транспорте — ноль**: политика ретраев принадлежит Query-слою, двух этажей ретраев не бывает (классический источник дублей).

### 4.2 Идемпотентность денег

`useCreateOrder` / `useCreateWithdrawal`: ключ генерируется при монтировании формы подтверждения (не при клике!) и переживает ретраи — двойной тап, повтор после network-fail, гонка «отменил-но-запрос-ушёл» дают один заказ. Ключ сбрасывается только при изменении параметров заказа.

### 4.3 Query-ключи — единый реестр

```ts
// Фабрика на срез, плоской иерархией:
export const orderKeys = {
  all:    ['orders'] as const,
  active: () => [...orderKeys.all, 'active'] as const,
  detail: (id: string) => [...orderKeys.all, id] as const,
  history:(f: HistoryFilter) => [...orderKeys.all, 'history', f] as const,
};
// Аналогично: rateKeys, recipientKeys, referralKeys, profileKeys...
```

Инвалидация — только по фабрикам; строковые ключи в компонентах запрещены.

### 4.4 Поллинг — центральная нервная система продукта

```ts
// features/order/hooks/useOrderPolling.ts — интервал зависит от статуса:
awaiting_payment → 10_000      // + форс-refetch на viewport-возврат (§10)
payment_detected → 5_000
executing        → 3_000       // экран Статуса — самый нетерпеливый
терминальные     → false       // поллинг мёртв
+ refetchIntervalInBackground: false   // batteries (Motion Spec §18)
+ notifyOnChangeProps: ['data']        // ререндер только по данным
```

Курс: `staleTime: 30_000`, `refetchInterval: 30_000` только на Home/Market (подписка живёт, пока экран смонтирован). Тикер сделок: один запрос 20 строк + догрузка по интервалу 8с, презентация тактом 4с из локальной очереди (сеть и пластика развязаны — Motion Spec §11).

---

## 5. Hooks — реестр

**shared/hooks:** `useViewport()` (высота/полушторка TMA), `useBackButton(handler)`, `useMainButton(cfg)` (декларативная обвязка: текст/состояние/progress из пропсов эффектом), `useHaptic()` (карта Motion §14 одним объектом), `useCloudStorage<T>(key)`, `useReducedMotion()`, `useCopy()` (клипборд+haptic+toast), `useNow(tickMs)` (единый источник времени для всех таймеров экрана — синфазность).

**features/*:** `useBuyDraft()` (черновик из Zustand+CloudStorage), `useRecipientValidation(username)` (debounce 500 + query + статусы поля), `useOrderPolling`, `useOrderTimer(deadline)` (производный от useNow; зоны accent/warning/error), `useRateLock()`, `useWithdrawalCalc()`, `useTicker()` (очередь ленты сделок), `useLimits()`, `useUnreadBadges()`.

Правило: хук либо чистая логика (тестируется без DOM), либо обвязка эффекта платформы. Хуки-«комбайны» (логика+фетч+эффекты TMA в одном) — запрещены: композиция на уровне компонента.

---

## 6. Components — иерархия и политика shadcn

```
shared/ui/
├── primitives/      # shadcn-производные: button, input, sheet, dialog, toast,
│                    #   skeleton, badge, toggle, segmented, tabs
├── ds/              # Наши составные примитивы DS:
│   ├── AmountInput.tsx      # amount-типографика, tabular, ⭐-суффикс
│   ├── RowNav.tsx           # строка label-value-chevron
│   ├── StatusPill.tsx       # badge.status со всеми статусами
│   ├── TrustMetric.tsx
│   ├── MonoAddress.tsx      # группировка EQAb…x7Kq + копирование
│   ├── TimerRing.tsx
│   └── EmptyState.tsx / ErrorState.tsx  # каноничные состояния §18 DS
└── layout/          # Screen, Section, ContentColumn (кап 480pt)
```

Политика shadcn: компоненты копируются (владение кодом), перекрашиваются ТОЛЬКО через CSS-переменные токенов, обрезаются до нужных вариантов (наши 5 кнопок, не 8 шадсиэновских). Радиксовские примитивы под ними (Dialog, Sheet) сохраняем — там a11y, которую не хочется писать самим. Sheet заменяет пластику на нашу (vaul + velocity-matching из Motion §6).

Компоненты фич — только композиция shared/ui + своя model. Компонент, рисующий `<div className="rounded-[13px]">` с сырым значением — блокер (только токены).

---

## 7. Routing

- **Гейт активного заказа:** `app/page.tsx` → `useActiveOrderGuard`: есть заказ в `awaiting_payment|executing` → replace на `/pay/:id` | `/status/:id` (UX-закон: активный заказ встречает пользователя). Иначе: `onboarded?` → `/home` : splash.
- **Deeplink-роутер:** `shared/tma/deeplink.ts` парсит `startapp` до первого рендера: `ref_X` → пишет реферал и на home; `buy_500` → префилл черновика; `order_ID` → прямой пуш в статус/детали.
- **История и BackButton:** группа `(flow)` управляет назад-семантикой: на `/pay` BackButton = «свернуть» (push на home, заказ жив), не браузерный back; на `/status` → history; на `/success` → replace home (флоу неповторим — UX §7). Реализация: `useBackButton` каждой страницы объявляет свой handler — назад-логика видна в коде страницы, а не размазана.
- Переходы между табами — `replace` (табы не копят историю); вглубь — `push`.
- Prefetch: с Home префетчатся чанки `(flow)/confirm` и `pay` (критический путь тёплый).

---

## 8. Theme

```
shared/theme/
├── tokens.css        # Все переменные: --bg-base, --star-base, --status-success...
├── night.ts          # Витринная калибровка StarsHub Night (UI Spec §0)
├── telegram-sync.ts  # themeParams → переменные + подписка на смену темы
└── index.ts          # initTheme(): порядок применения
```

Порядок применения: (1) дефолт Night из tokens.css → (2) поверх — маппинг живых `themeParams` (platform-слой DS §1.2) → (3) brand/status-переменные — наши всегда, с light/dark-веткой по `colorScheme`. Смена темы на лету: пересчёт переменных + класс `theme-transitioning` на 200мс (кроссфейд единым фронтом, Motion §16.8).

Tailwind: `colors: { 'bg-base': 'var(--bg-base)', ... }`, шкалы spacing/radius — из DS-токенов; `fontVariantNumeric` утилита `tabular` — обязательный класс всех денежных текстов (кастомное lint-правило: `<Amount>`-компоненты вне ds/ запрещены).

---

## 9. Motion слой

```
shared/motion/
├── tokens.ts       # dur.*, ease.*, spring.* — числа из Motion Spec §1–2
├── presets.ts      # variants: fadeRise, cascade(i), sheetSlide, pressable
├── components.tsx  # <FadeRise>, <Cascade>, <Pressable> — обёртки motion.*
└── reduced.ts      # useReducedMotion → глобальная подмена пресетов (§17 Motion)
```

`LazyMotion` + `domAnimation` (минус ~25KB против полного пакета). Оркестровка Success — единственный файл с ручным тайм-кодом (`features/order/components/SuccessOrchestra.tsx`), реализует партитуру Motion §13 как последовательность variants с делеями; частицы — CSS-трансформации по прекомпьютнутым траекториям (не физдвижок).

---

## 10. Слой TMA

```
shared/tma/
├── init.ts           # mount SDK, ready(), expand()-политика, retrieveLaunchParams
├── main-button.ts / back-button.ts   # императив SDK → декларативные хуки
├── haptics.ts        # карта Motion §14: haptic.confirm(), haptic.money(), ...
├── viewport.ts       # высоты, полушторка, стабилизированные вьюпорт-переменные
├── closing.ts        # enable/disable closingConfirmation по статусу заказа (карта DS)
├── cloud-storage.ts  # промис-обёртка с TTL-JSON-конвенцией
└── deeplink.ts
```

Принцип: **ни один компонент не импортирует `@telegram-apps/sdk` напрямую** — только через этот слой. Даёт: моки для разработки в браузере (`?mock-tma`), единую точку деградации (десктоп-клиенты без haptic), тестируемость.

`closing.ts` — подписка на статус активного заказа из Query-кэша: `created|awaiting_payment` → enable, иначе disable. Логика окна риска — в одном файле, а не по страницам.

---

## 11. State Management — итоговая карта

```
TanStack Query (сервер):  курс · заказы · история · рефералы · лимиты · лента · профиль
Zustand (клиент):
├── useDraftStore     # черновик покупки: stars, recipient, method (persist→CloudStorage)
├── useUiStore        # открытые sheets, активный сегмент, эфемерные флаги
└── useSessionStore   # launch-параметры, платформа, colorScheme, mock-режим
CloudStorage (Telegram): onboarded, валюта, последний метод, сохранённые пресеты
URL:                     весь навигационный state (orderId в пути, фильтры в query)
```

Правила: сторы плоские и маленькие (3 штуки — потолок); селекторы обязательны (`useDraftStore(s => s.stars)`); `getState()` в эффектах вместо подписки, где не нужен ререндер. Черновик синхронизируется в CloudStorage debounce 1с — «переоткрыл апп, всё на месте».

`order.machine.ts`: не XState (оверкилл), а таблица переходов для UI-предикатов — `isTerminal(s)`, `canCancel(s)`, `pollingInterval(s)`, `closingConfirmation(s)`. Сервер владеет переходами; клиент владеет ре-акцией на них, и она вся в одном модуле.

---

## 12. Error Boundaries + маппинг ApiError

Три яруса границ:
1. **Root boundary** (`app/layout`): катастрофа (упал init TMA, чанк не загрузился) → полноэкранный ErrorState «Не удалось запустить» + Retry (reload). Логирование с traceId.
2. **Route boundary** (в layout каждой группы): падение экрана не роняет апп; для `(flow)` — специальный текст: «Экран перезагрузился, ваш заказ в безопасности» + кнопка к статусу заказа (деньги никогда не выглядят потерянными — даже при краше рендера).
3. **Islands** (график, тикер, реферальная статистика): декоративные зоны падают молча в скрытие (Motion-закон: главное действие не зависит от второстепенных данных).

Маппинг ApiError → UI (единая функция `resolveErrorUi`):
```
network     → toast с Retry (persist) | в (flow): inline-баннер, поллинг сам восстановится
auth        → тихая реинициализация initData; фейл → root ErrorState
validation  → в поля форм (field-level)
domain      → предписанные сценарии: RATE_EXPIRED → sheet пересчёта;
              LIMIT_EXCEEDED → инлайн под полем + ссылка на уровни;
              RECIPIENT_INVALID → состояние поля получателя
server      → ErrorState с traceId + «Написать в поддержку» (traceId уходит в тикет)
```

Query-политика ретраев: reads — 2 ретрая экспоненциально (кроме 4xx); mutations — 0 автоматических (деньги ретраятся только явным действием пользователя поверх идемпотентности).

---

## 13. Loading Architecture

Каскад стратегий (сопоставлен Motion §7–8):
1. **Мгновенный каркас:** статика страницы рендерится сразу (SPA, чанк уже префетчен).
2. **Skeleton-слой:** у каждого экрана — парный `*.skeleton.tsx` с геометрией реального контента; показывается через Suspense-границу страницы. Общий шиммер-фронт: один CSS-keyframe на корне, дети наследуют фазу (синфазность из Motion §8).
3. **Задержка 150мс:** обёртка `<DeferredSpinner>` — спиннеры не вспыхивают на быстрых операциях.
4. **Кэш-first навигация:** История/Профиль показывают stale-данные мгновенно + фоновый refetch (`placeholderData: keepPreviousData` на фильтрах).
5. **(flow) без скелетонов:** Confirmation получает данные с собой (черновик), Pay/Status держат заказ в кэше с момента создания — платёжный туннель не мерцает загрузками вообще. Это архитектурная цель, не пожелание: `createOrder` в `onSuccess` делает `setQueryData(orderKeys.detail(id))` — экран оплаты открывается на прогретом кэше.

---

## 14. Performance Strategy

**Бюджеты (CI-гейт, size-limit):** initial JS ≤ 180KB gz; чанк роута ≤ 60KB; TTI на среднем Android ≤ 1.5с; анимации 60fps (Motion §18).

Тактика:
- Код-сплит по route-группам; `recharts` НЕ используется — график курса пишем на лёгком svg-примитиве (~2KB) вместо 90KB библиотеки: один линейный график не оправдывает чартинг-фреймворк.
- LazyMotion (§9); иконки — свой набор из ~30 SVG-компонентов (tree-shaken), не пакет на 1000 иконок.
- Шрифты: система (0KB — решение DS §2 окупается здесь).
- Ререндер-гигиена: селекторы Zustand, `notifyOnChangeProps` в Query, мемо только по профилю (не карго-культом); тикер и таймеры изолированы в листовые компоненты (тик секунды не ререндерит экран — ререндерит цифру).
- Списки: История виртуализируется только после 100+ строк (виртуализация раньше — усложнение без выгоды); пагинация по 30.
- Сеть: заголовок `Accept-Encoding` br; статика — immutable-кэш; API — ETag на курсе.
- Мониторинг: web-vitals → бэкенд-эндпоинт; деградация blur по FID (Motion §18) через `useSessionStore.perfTier`.

---

## 15. Responsive Strategy

- Единственный брейкпоинт поведения: **480pt** — `ContentColumn` капает ширину, фон `bg.secondary` по краям (DS §20). Многоколоночности нет по закону — стратегия тривиальна by design.
- Микробрейк **350pt**: пресеты 2×2, amount.xl→28 — через Tailwind-вариант `compact:` (кастомный screen).
- Высота — главная ось TMA: `viewport.ts` публикует `--tma-viewport-h` (стабилизированную, без прыжков клавиатуры); полушторка → layout-режим `compact-height`: критический блок (сумма+MainButton) закреплён, остальное скроллится. Проверка каждого экрана на 480×400 (полушторка) — часть DoD.
- Safe-area: переменные `env(safe-area-inset-*)` замешаны в паддинги layout/ — ни один экран не думает о них сам.
- Ландшафт/desktop-Telegram: та же колонна по центру; hover-состояния активируются медиа-запросом `(hover:hover)` — на таче ветка мертва.

---

## 16. Тестовая стратегия (минимальный обязательный контур)

- **Unit (vitest):** `shared/lib/money` — 100% (банковское округление, конверсии); `order.machine` предикаты; deeplink-парсер; таймер-зоны.
- **Hooks:** `useOrderPolling` интервалы по статусам; `useRecipientValidation` дебаунс/гонки (testing-library + msw).
- **MSW-моки** всего API — общие для тестов и браузерной разработки (`?mock-tma` + msw = полная разработка без Telegram и бэкенда).
- **E2E (playwright, 3 сценария-инварианта):** happy-path покупки; истечение курса → пересчёт; двойной тап оплаты → один заказ (идемпотентность). Больше e2e на старте не нужно — эти три защищают деньги.

---

## 17. Порядок сборки (roadmap реализации)

1. Каркас: next static export + tailwind-токены + theme-sync + tma/init + mock-режим.
2. `shared/ui` primitives + ds-компоненты + motion-слой (визуальная песочница /dev-gallery, вне прод-бандла).
3. API-слой + типогенерация из OpenAPI + MSW.
4. Вертикаль денег: buy → order (create/pay/status/success) с поллингом и идемпотентностью — **первый прод-срез**.
5. История + детали + гейт активного заказа.
6. Recipient + методы оплаты + лимиты.
7. Рынок, рефералы, профиль/настройки, поддержка, FAQ.
8. Sell-кабинет.
9. Перф-паспорт: бюджеты в CI, web-vitals, деградации.

Каждый шаг — деплоящееся состояние: вертикаль денег (шаг 4) уже продукт.
