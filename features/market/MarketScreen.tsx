'use client';
/**
 * Рынок (UI Spec §9). Не биржа: график вторичен относительно карточки
 * сравнения «вам выгодно». Морфинг линии при смене периода — Motion §10.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Segmented, Card, Row, Badge, Skeleton, CrossfadeValue, FadeRise,
  formatMoney, formatStars, formatRelative, cn,
} from '@/shared/ui';
import { MainButton } from '@/shared/tma/telegram';
import { fetchRate, fetchRateHistory, fetchTrades, type ChartPeriod } from '@/shared/api/mock';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

export function MarketScreen() {
  const router = useRouter();
  const [period, setPeriod] = React.useState<ChartPeriod>('24h');

  const rate = useQuery({ queryKey: ['rate'], queryFn: fetchRate, refetchInterval: 30_000 });
  const history = useQuery({
    queryKey: ['rate-history', period],
    queryFn: () => fetchRateHistory(period),
    placeholderData: (prev) => prev, // морфинг вместо скелетона при смене периода
  });
  const trades = useQuery({ queryKey: ['trades', 20], queryFn: () => fetchTrades(20) });

  const r = rate.data;
  const savePct = r ? Math.round((1 - r.rubMinorPerStar / r.officialRubMinorPerStar) * 100) : null;

  return (
    <div className="px-4 pb-28">
      <ScreenHeader back title="Курс Stars" />

      {/* Текущее значение + дельта */}
      <div className="mt-4">
        {r ? (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-amount-l text-loud tabular">
                1 ★ = <CrossfadeValue value={`${(Number(r.tonNanoPerStar) / 1e9).toFixed(3)} TON`} />
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-caption font-medium tabular transition-colors duration-base',
                  r.changePct24h >= 0 ? 'bg-success-subtle text-success' : 'bg-error-subtle text-error',
                )}
              >
                {r.changePct24h >= 0 ? '+' : ''}
                {r.changePct24h.toFixed(2)}%
              </span>
            </div>
            <p className="mt-1 text-footnote text-hint tabular">
              ≈ {formatMoney(r.rubMinorPerStar, 'RUB')} · обновлено {formatRelative(new Date(r.updatedAt).toISOString())}
            </p>
          </>
        ) : (
          <Skeleton className="h-10 w-2/3" />
        )}
      </div>

      {/* График */}
      <div className="mt-4">
        {history.data ? (
          <LineChart
            points={history.data}
            height={180}
            formatValue={(v) => `${v.toFixed(4)} TON`}
            formatTime={(t) =>
              period === '24h'
                ? new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
                : new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
            }
          />
        ) : (
          <Skeleton className="h-[180px] w-full rounded-l" />
        )}
        <Segmented
          aria-label="Период графика"
          className="mt-3"
          options={[
            { key: '24h', label: '24 часа' },
            { key: '7d', label: '7 дней' },
            { key: '30d', label: '30 дней' },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </div>

      {/* Конверсионное сердце экрана: сравнение цен */}
      {r && (
        <FadeRise>
          <Card className="mt-6">
            <Row label="Через StarsHub" value={<b className="font-semibold text-loud">{formatMoney(r.rubMinorPerStar, 'RUB')} / ★</b>} />
            <Row
              label="Через приложение"
              value={<s className="text-hint">{formatMoney(r.officialRubMinorPerStar, 'RUB')} / ★</s>}
            />
            <div className="my-2 h-px bg-separator" role="separator" />
            <Row label="Ваша выгода" value={<Badge variant="discount">−{savePct}%</Badge>} />
          </Card>
        </FadeRise>
      )}

      {/* Полная лента сделок */}
      <section className="mt-6">
        <SectionLabel>Последние сделки</SectionLabel>
        <ul className="divide-y divide-separator">
          {(trades.data ?? []).map((t) => (
            <li key={t.id} className="flex items-center gap-2 py-2.5 text-footnote">
              <span className={cn('size-1.5 rounded-full', t.side === 'buy' ? 'bg-success' : 'bg-accent')} aria-hidden />
              <span className="flex-1 text-primary">
                {t.name} {t.side === 'buy' ? 'купил' : 'вывел'} {formatStars(t.stars)} <span className="text-star">★</span>
              </span>
              <span className="text-caption text-hint tabular">{formatRelative(t.at)}</span>
            </li>
          ))}
          {trades.isPending && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="my-2 h-4 w-full" />)}
        </ul>
      </section>

      <MainButton visible text="Купить по этому курсу" onClick={() => router.push('/home')} />
    </div>
  );
}
