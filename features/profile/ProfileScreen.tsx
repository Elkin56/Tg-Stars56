'use client';
/**
 * Профиль (UI Spec §12): «кладовка», обязана быть скучной и предсказуемой.
 * Поддержка — первым пунктом (закон UX §13). Ни одного крупного числа.
 * Прогресс уровня заполняется один раз за визит (Motion §15.8).
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Card, RowNav, Avatar, Skeleton, dur, ease,
  IconChat, IconBell, IconUsers, IconBook, IconDoc, IconGlobe, IconCard, IconShield,
  formatStars, toast,
} from '@/shared/ui';
import { useTmaUser } from '@/shared/tma/telegram';
import { fetchLimits } from '@/shared/api/mock';
import { useSettingsStore, useDraftStore, PAY_METHODS } from '@/shared/stores';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

export function ProfileScreen() {
  const router = useRouter();
  const user = useTmaUser();
  const reduced = useReducedMotion();
  const limits = useQuery({ queryKey: ['limits'], queryFn: fetchLimits });
  const currency = useSettingsStore((s) => s.currency);
  const method = useDraftStore((s) => s.method);

  return (
    <div className="px-4 pb-28">
      <ScreenHeader
        title="Профиль"
        trailing={
          <button
            type="button"
            aria-label="Уведомления"
            className="grid size-11 place-items-center rounded-s text-secondary outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={() => toast.info('Пока тихо — статусы заказов приходят от бота')}
          >
            <IconBell />
          </button>
        }
      />

      {/* Шапка */}
      <div className="mt-4 flex items-center gap-4">
        <Avatar size={64} name={user.firstName} src={user.photoUrl} />
        <div>
          <div className="text-title-m text-loud">{user.firstName}</div>
          <div className="text-footnote text-hint">@{user.username}</div>
        </div>
      </div>

      {/* Уровень лимитов: ограничение подано как рост */}
      <Card className="mt-5">
        {limits.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-1 w-full" />
          </div>
        ) : limits.data ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-body font-semibold text-loud">Уровень {limits.data.level}</span>
              <span className="text-footnote text-secondary tabular">
                лимит {formatStars(limits.data.dailyMaxStars)} ★/день
              </span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-fg-8" role="progressbar" aria-valuenow={Math.round(limits.data.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={{ width: 0 }}
                animate={{ width: `${limits.data.progress * 100}%` }}
                transition={{ duration: reduced ? 0 : dur.gentle, ease: ease.out }}
              />
            </div>
            <p className="mt-2 text-footnote text-hint">
              До уровня {limits.data.level + 1} — ещё {limits.data.dealsToNextLevel} сделки
            </p>
          </>
        ) : null}
      </Card>

      {/* Сервис */}
      <section className="mt-6">
        <SectionLabel>Сервис</SectionLabel>
        <RowNav icon={<IconChat />} label="Поддержка" value="~4 мин" onClick={() => router.push('/support')} />
        <div className="h-px bg-separator" />
        <RowNav icon={<IconUsers />} label="Сохранённые получатели" value="2" onClick={() => toast.info('Управление получателями — в sheet получателя')} />
        <div className="h-px bg-separator" />
        <RowNav icon={<IconShield />} label="Безопасность и лимиты" onClick={() => router.push('/settings')} />
      </section>

      {/* Дефолты */}
      <section className="mt-6">
        <SectionLabel>По умолчанию</SectionLabel>
        <RowNav icon={<IconGlobe />} label="Валюта" value={currency === 'RUB' ? '₽ Рубль' : '$ Доллар'} onClick={() => router.push('/settings')} />
        <div className="h-px bg-separator" />
        <RowNav icon={<IconCard />} label="Метод оплаты" value={PAY_METHODS[method].label} onClick={() => router.push('/home')} />
      </section>

      {/* Документы */}
      <section className="mt-6">
        <SectionLabel>Документы</SectionLabel>
        <RowNav icon={<IconBook />} label="Вопросы и ответы" onClick={() => router.push('/faq')} />
        <div className="h-px bg-separator" />
        <RowNav icon={<IconDoc />} label="Условия и возврат" onClick={() => toast.info('Не исполним за 15 минут — вернём всё и добавим бонус. Полный текст — перед релизом')} />
      </section>

      <p className="mt-8 text-center text-caption text-hint">StarsHub · v1.0.0</p>
    </div>
  );
}
