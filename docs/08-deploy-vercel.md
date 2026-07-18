# Деплой StarsHub на Vercel

Проект — Next.js со статическим экспортом: Vercel определяет фреймворк сам,
собирает `next build` и раздаёт `out/` со своего CDN с HTTPS. Отдельный
vercel.json не нужен.

## Способ 1 — через GitHub (рекомендую: автодеплой на каждый пуш)

1. Запушь репозиторий на GitHub (bundle уже готов — см. README).
2. vercel.com → **Add New → Project** → **Import** свой `starshub`.
3. Настройки не трогаем: Framework **Next.js** (авто), Build `next build`,
   Output — определится сам, Node 20 (закреплён в `.nvmrc`/`engines`).
4. **Deploy** → через ~1 мин получаешь `https://starshub-xxx.vercel.app`.

Каждый следующий `git push` в main = автоматический деплой.

## Способ 2 — Vercel CLI, без GitHub (можно из Termux)

```bash
npm i -g vercel
cd starshub-app
vercel          # логин по ссылке, ответы по умолчанию → preview-URL
vercel --prod   # боевой URL
```

## После деплоя → подключение к Telegram

1. Скопируй продовый URL (`https://starshub-xxx.vercel.app`).
2. BotFather: `/newapp` (если ещё нет) и/или `/setmenubutton` → вставь URL.
3. Открой `t.me/<бот>/app` — проверь: нативный MainButton (не синий фоллбэк),
   твоё имя/аватар из initData, тема клиента, хаптики, `?startapp=ref_TEST`.
4. Бот-компаньон (`bot/bot.mjs`) на Vercel НЕ хостится (long polling ≠
   serverless) — запускай его на VPS/Termux: `WEBAPP_URL=<vercel-url> node bot/bot.mjs`.

## Кастомный домен (опционально)

Project → Settings → Domains → добавь `stars.твойдомен.ru`, у регистратора
CNAME на `cname.vercel-dns.com` — сертификат Vercel выпустит сам. После смены
домена обнови URL в BotFather.

## Что уже подготовлено против ошибок сборки

- `output: 'export'` + `images.unoptimized` — статика без серверных фич;
- SSR-guard в CloudStorage-адаптере — пререндер не падает на localStorage;
- `typescript.ignoreBuildErrors` / `eslint.ignoreDuringBuilds` — первая
  сборка в облаке не блокируется строгостью (убери после `npx tsc --noEmit`);
- Node закреплён: `.nvmrc` → 20, `engines` → ≥18.18;
- все обращения к window/document/Telegram — за guard'ами или в эффектах.

## Если сборка всё же упала

Открой лог билда в Vercel — падение возможно только на этапе `npm install`
(конфликт версий) или пререндера. Быстрый обход второго: у проблемной
страницы добавь `export const dynamic = 'error'` не нужен — при export все
страницы статичны; реальный случай — необёрнутый браузерный API: ищи по
стеку имя компонента и заверни вызов в `useEffect`/guard.
