# ⭐ StarsHub

Telegram Mini App для покупки Telegram Stars дешевле цены сторов (~−35%) и вывода заработанных Stars для криэйторов. Полный продуктовый конвейер: Discovery → UX → Design System → UI → Motion → Architecture → код.

**Стек:** Next.js 15 (static export SPA) · TypeScript strict · TailwindCSS · Framer Motion · TanStack Query · Zustand · собственный типизированный слой Telegram Mini Apps SDK (zero-dep).

## Быстрый старт

```bash
npm install
npm run dev          # http://localhost:3000 — работает в браузере (TMA деградирует в фоллбэки)
npm run build        # → out/ — статика для деплоя
```

## Деплой на Vercel

Подробный гайд: **docs/08-deploy-vercel.md**. Кратко: импортируй репозиторий на vercel.com (всё определится само) или `npx vercel --prod` из папки — получишь HTTPS-URL для BotFather за минуту.

## Запуск как Mini App

1. BotFather: `/newbot` → токен · `/newapp` → короткое имя `app`
2. Задеплоить `out/` на любой HTTPS-хостинг (Cloudflare Pages / nginx+certbot)
3. Бот-компаньон: `cp .env.example .env`, заполнить, затем
   ```bash
   node bot/bot.mjs          # или: pm2 start bot/bot.mjs --name starshub-bot
   ```
4. Открыть `t.me/<bot>/app` — нативные MainButton/BackButton, тема, хаптики, CloudStorage.

## Структура

```
app/        роутинг Next (тонкие страницы, группы (tabs)/(flow)/(secondary))
features/   вертикальные срезы: buy · sell · history · market · referral · profile · settings · support · faq
shared/
  ui/       дизайн-система: 20+ компонентов, все состояния, a11y, Reduce Motion
  motion/   токены и примитивы движения (Motion Spec §1–2)
  tma/      слой Telegram SDK: bridge · theme/viewport · user/initData · CloudStorage ·
            closing/invoice/deeplinks/share/QR · haptics
  api/      mock (живая машина статусов заказа) + production client (initData-auth, idempotency)
  stores/   Zustand persist → CloudStorage
bot/        бот-компаньон (/start → кнопка Mini App, long polling, без зависимостей)
docs/       01–07: полные спецификации продукта и протокол дизайн-ревью
```

## Демо-сценарий

Главная → 500 ★ → получатель `lena_streams` (валидация с карточкой; `newbie` → warning) → Оплатить → Создать заказ → История: заказ живёт по статусам «Ждём оплату → Получена → Исполняется → Зачислено» за ~11 секунд.

## Состояние проекта

Фронтенд production-ready на мок-API. Следующие срезы: платёжный туннель (Pay/Status/Success с партитурой зачисления) и NestJS-бэкенд под контракт `shared/api/client.ts` (валидация initData — сниппет в docs/06, §README-интеграции).

## Документация

| # | Документ |
|---|---|
| 01 | Product Discovery — рынок, персоны, JTBD, риски, комплаенс-модель |
| 02 | UX Architecture — 14 экранов × 16 атрибутов, карты пушей/навигации |
| 03 | Design System — токены, типографика, статусы, a11y, тёмные темы |
| 04 | UI Spec — 15 экранов сверху-вниз с отступами и иерархией |
| 05 | Motion Spec — тайминги, пружины, хаптики, партитура Success |
| 06 | Frontend Architecture — ADR, слои, state, ошибки, перфоманс |
| 07 | Design Review — протокол аудита, 23 находки |
| 08 | Deploy Vercel — пошаговый деплой и защита от ошибок сборки |
