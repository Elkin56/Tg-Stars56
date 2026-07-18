# StarsHub Design System

Реализация Design System v1.0 + Motion Spec v1.0. Библиотека кладётся в `shared/` проекта (Arch §1): `lib/` → `shared/lib`, `motion/` → `shared/motion`, `tma/haptics.ts` → `shared/tma`, `ui/` → `shared/ui`, `styles/tokens.css` подключается в `globals.css` до слоёв Tailwind.

## Зависимости

```
react ≥18 · framer-motion ≥11 · clsx · tailwind-merge · tailwindcss ≥3.4
```

Осознанно без Radix/shadcn-рантайма: Sheet/Modal/Toast реализованы на Framer — это дало velocity-matching жестов (Motion §6), которого vaul не даёт, и −40KB зависимостей. A11y-контракты (role/aria/фокус/Escape) реализованы вручную и перечислены в JSDoc каждого компонента.

## Подключение

```css
/* globals.css */
@import './styles/tokens.css';
@tailwind base;
@tailwind components;
@tailwind utilities;
```

```tsx
/* корневой layout */
import { Toaster, ConfirmHost } from '@/shared/ui'; // = index.ts библиотеки
<body>
  {children}
  <Toaster />
  <ConfirmHost />
</body>
```

В проде поверх токенов пишется `telegram-sync.ts` (живые themeParams → CSS-переменные); без него работает витринная тема StarsHub Night — удобно для браузерной разработки.

## Инварианты (нарушение = ревью-блокер)

1. Hex/px-радиусы в компонентах запрещены — только токены (ADR-5).
2. Числа движения — только из `motion/tokens` (ни одного magic number в `transition`).
3. Haptic — только через `tma/haptics` (семантические методы, троттлинг внутри).
4. Форматирование денег/чисел — только `lib/format` (компоненты принимают готовые строки `amountLabel` там, где формат зависит от контекста).
5. Деньги не анимируются барабаном: для обновляющихся значений — `CrossfadeValue`, при вводе — мгновенная замена.
6. Один тост на экране; тосты не сообщают статус денег после оплаты.
7. `confirm()` сперва пробует нативный `showPopup`; фоллбэк — только вне Telegram.

## Карта компонентов

| Файл | Экспорт | Покрывает из DS |
|---|---|---|
| `ui/button.tsx` | Button (secondary/tertiary/destructive/small, loading) | §8, Motion §4 |
| `ui/card.tsx` | Card, Row, RowNav, ReceiptCard, MonoValue | §10, §6, §2.3 |
| `ui/input.tsx` | TextField, AmountInput, PresetChips | §9, Motion §15 |
| `ui/avatar.tsx` | Avatar (20–64, фоллбэк-инициалы) | UI Spec |
| `ui/chart.tsx` | Sparkline, LineChart (скраббинг, морфинг) | §14, Motion §10 |
| `ui/navigation.tsx` | TabBar, Segmented | §12, Motion §5 |
| `ui/sheet.tsx` | Sheet (auto/anchored, жесты) | §13, Motion §6 |
| `ui/modal.tsx` | confirm(), ConfirmHost | §15 |
| `ui/toast.tsx` | toast, Toaster | §16 |
| `ui/badge.tsx` | Badge, StatusPill, CounterBadge | §11, §17 |
| `ui/stat-card.tsx` | TrustMetrics, StatCard | card.trust |
| `ui/history-card.tsx` | TransactionRow, ActiveOrderCard, StatusLine | card.order, статус-лента |
| `ui/loading.tsx` | Spinner, DeferredSpinner, BreathDot, TimerRing | Motion §7 |
| `ui/skeleton.tsx` | Skeleton, SkeletonRow (синфазный шиммер) | §18, Motion §8 |
| `ui/state.tsx` | EmptyState, ErrorState | §18 |
| `motion/components.tsx` | FadeRise, Cascade, Pressable, CrossfadeValue | Motion §3–4, §9 |

## Что сознательно НЕ здесь

- MainButton/BackButton — нативные Telegram, обвязка живёт в `shared/tma` проекта (Arch §10), не в DS.
- SuccessOrchestra (партитура Motion §13) — фичевой компонент `features/order`, собирается из FadeRise/spring-токенов.
- Экраны и их скелетоны — `features/*`, композиция этих примитивов.

## Общий контракт состояний (§23 DS)

Каждый интерактивный компонент реализует: default · pressed (scale+spring.snappy) · focused (ring accent) · disabled (opacity 40, тактильно мёртв) · loading (где применимо: спиннер, ширина фиксирована) · hover (только `hoverable:` — медиа `(hover:hover)`). Reduce Motion уважается везде: `useReducedMotion` в JS-пластике, `motion-reduce:` в CSS-анимациях.
