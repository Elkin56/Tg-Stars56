'use client';
/**
 * Рефералы (UI Spec §11). Условие начисления — под кнопкой шаринга,
 * не в глубине правил. Статистика скрыта до первого приглашённого
 * (нулевые таблицы не показываем — DS §18).
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Card, TrustMetrics, Avatar, Skeleton, FadeRise, toast, haptic,
  formatStars, cn,
} from '@/shared/ui';
import { MainButton, shareLink, buildStartAppLink } from '@/shared/tma/telegram';
import { fetchReferral } from '@/shared/api/mock';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

export function ReferralScreen() {
  const ref = useQuery({ queryKey: ['referral'], queryFn: fetchReferral });
  const d = ref.data;

  const share = async () => {
    if (!d) return;
    const url = buildStartAppLink(`ref_${d.code}`);
    const text = `Покупаю Stars на ~35% дешевле в StarsHub. По моей ссылке — скидка ${d.friendDiscountPct}% на первую покупку`;
    const channel = await shareLink(url, text);
    if (channel === 'clipboard') toast.success('Ссылка скопирована');
  };

  return (
    <div className="px-4 pb-32">
      <ScreenHeader title="Рефералы" />

      {ref.isPending && (
        <div className="mt-4 space-y-4">
          <Skeleton className="h-40 w-full rounded-l" />
          <Skeleton className="h-16 w-full rounded-l" />
        </div>
      )}

      {d && (
        <>
          <FadeRise>
            <Card padding="roomy" className="mt-4">
              <p className="text-body font-semibold text-loud">
                Вы получаете <span className="text-star">{d.rewardStars} ★</span> за друга
              </p>
              <p className="mt-1 text-body text-secondary">
                Друг получает скидку {d.friendDiscountPct}% на первую покупку
              </p>

              {/* Код-пилюля с копированием */}
              <button
                type="button"
                className={cn(
                  'mt-4 flex w-full items-center justify-between rounded-s bg-bg-secondary px-3 py-2.5',
                  'outline-none focus-visible:ring-2 focus-visible:ring-accent active:bg-fg-8',
                )}
                aria-label={`Реферальный код ${d.code}. Скопировать`}
                onClick={async () => {
                  await navigator.clipboard.writeText(d.code);
                  haptic.tap();
                  toast.success('Код скопирован');
                }}
              >
                <span className="font-mono text-mono text-primary">{d.code}</span>
                <svg width="16" height="16" viewBox="0 0 16 16" className="text-hint" aria-hidden>
                  <rect x="5" y="5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M3 10V4a1 1 0 0 1 1-1h6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>

              {/* Условие — прямо здесь, не в правилах */}
              <p className="mt-2 text-footnote text-hint">Начислим после первой покупки друга</p>
            </Card>
          </FadeRise>

          {d.invited > 0 && (
            <Card className="mt-4">
              <TrustMetrics
                items={[
                  { label: 'Приглашено', value: d.invited },
                  { label: 'Оплатили', value: d.paid },
                  { label: 'Заработано', value: <>{formatStars(d.earnedStars)} ★</>, star: true },
                ]}
              />
            </Card>
          )}

          {d.friends.length > 0 && (
            <section className="mt-6">
              <SectionLabel>Приглашённые</SectionLabel>
              <ul className="divide-y divide-separator">
                {d.friends.map((f) => (
                  <li key={f.name} className="flex items-center gap-3 py-2.5">
                    <Avatar size={28} name={f.name} />
                    <span className="flex-1 text-body text-primary">{f.name}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-caption font-medium uppercase',
                        f.status === 'paid' ? 'bg-success-subtle text-success' : 'bg-fg-8 text-secondary',
                      )}
                    >
                      {f.status === 'paid' ? 'Купил' : 'Перешёл'}
                    </span>
                    {f.earned > 0 && (
                      <span className="text-body text-star tabular">+{f.earned} ★</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <button type="button" className="mt-6 text-body text-link" onClick={() => toast.info('3 шага: поделитесь ссылкой → друг покупает со скидкой → вам 50 ★')}>
            Как это работает
          </button>
        </>
      )}

      <MainButton visible aboveTabBar text="Пригласить друга" disabled={!d} onClick={share} />
    </div>
  );
}
