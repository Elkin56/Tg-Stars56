'use client';
/**
 * Sheet получателя (UX §3, UI Spec §3).
 * «Себе» одним тапом · debounce-валидация 500мс · карточка верификации
 * с аватаром (главная защита от ошибки) · warning пустого аккаунта ·
 * подтверждение недоступно без зелёной валидации.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Sheet, TextField, Avatar, Button, FadeRise, cn, haptic, spring,
} from '@/shared/ui';
import { motion } from 'framer-motion';
import { useTmaUser, scanQr, acceptTelegramUser, supports } from '@/shared/tma/telegram';
import { validateRecipient } from '@/shared/api/mock';
import { useDraftStore } from '@/shared/stores';

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Нормализация ввода: @user, t.me/user, ссылки → user (UX §3). */
const normalize = (raw: string) =>
  raw.trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@/, '').toLowerCase();

export function RecipientSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useTmaUser();
  const { recipient, setRecipient } = useDraftStore();
  const [input, setInput] = React.useState('');
  const username = useDebounced(normalize(input), 500);

  const check = useQuery({
    queryKey: ['recipient', username],
    queryFn: () => validateRecipient(username),
    enabled: open && username.length >= 3,
  });

  const found = check.data ?? null;
  const notFound = check.isFetched && !check.isFetching && found === null && username.length >= 3;

  React.useEffect(() => {
    if (found) haptic.success(); // синхронно с карточкой (Motion §11)
  }, [found]);

  React.useEffect(() => {
    if (!open) setInput('');
  }, [open]);

  const choose = (r: { username: string; name: string } | null) => {
    setRecipient(r);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Получатель" height="anchored">
      {/* Себе — крупно, первым (80% выбирают его) */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={spring.snappy}
        className={cn(
          'flex w-full items-center gap-3 rounded-l border border-separator bg-bg-secondary p-3',
          'outline-none focus-visible:ring-2 focus-visible:ring-accent',
        )}
        onClick={() => {
          haptic.tap();
          choose(null);
        }}
      >
        <Avatar size={40} name={user.firstName} src={user.photoUrl} />
        <span className="flex-1 text-left">
          <span className="block text-body font-semibold text-loud">Себе</span>
          <span className="block text-footnote text-hint">@{user.username}</span>
        </span>
        {recipient === null && (
          <svg width="18" height="18" viewBox="0 0 16 16" className="text-accent" aria-label="Выбрано">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </motion.button>

      <TextField
        className="mt-4"
        label="Другому пользователю"
        placeholder="@username"
        autoCapitalize="none"
        autoCorrect="off"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onClear={() => setInput('')}
        status={check.isFetching ? 'loading' : found ? 'success' : undefined}
        error={notFound ? `Не находим @${username} в Telegram — проверьте опечатки` : undefined}
        trailing={
          <span className="flex shrink-0 items-center gap-3">
            {supports('6.4') && (
              <button
                type="button"
                aria-label="Сканировать QR-код"
                className="text-footnote font-semibold text-link"
                onClick={async () => {
                  const username = await scanQr({
                    text: 'Наведите на QR профиля Telegram',
                    accept: acceptTelegramUser,
                  });
                  if (username) setInput(username);
                }}
              >
                QR
              </button>
            )}
            <button
              type="button"
              className="text-footnote font-semibold text-link"
              onClick={async () => {
                try {
                  setInput(await navigator.clipboard.readText());
                } catch {
                  /* доступ к буферу не дан — поле остаётся ручным */
                }
              }}
            >
              Вставить
            </button>
          </span>
        }
      />

      {/* Карточка верификации: spring.soft — «тёплое нашёл» (Motion §11) */}
      {found && (
        <FadeRise className="mt-3">
          <div
            className={cn(
              'flex items-center gap-3 rounded-l border p-3',
              found.suspicious
                ? 'border-warning/40 bg-warning-subtle'
                : 'border-separator bg-bg-secondary',
            )}
          >
            <Avatar size={40} name={found.name} src={found.photoUrl} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-body font-semibold text-loud">{found.name}</div>
              <div className="text-footnote text-hint">@{found.username}</div>
              {found.suspicious && (
                <div className="mt-1 text-footnote text-warning">
                  Аккаунт без фото, создан недавно — проверьте внимательно
                </div>
              )}
            </div>
          </div>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => choose({ username: found.username, name: found.name })}
          >
            Подтвердить получателя
          </Button>
        </FadeRise>
      )}

      <p className="mt-6 text-footnote text-hint">
        Подсказка для демо: gurov · lena_streams · shop_bot · newbie
      </p>
    </Sheet>
  );
}
