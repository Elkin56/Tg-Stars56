'use client';
/**
 * Главная / Купить (UI Spec §2) — 90% трафика.
 * Композиция: заголовок+аватар → сегмент → карточка курса → калькулятор →
 * получатель → метод → виджет доверия → MainButton с живой суммой.
 * Сегмент «Продать» рендерит SellView (IA: продажа — сегмент, не таб).
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Avatar, Badge, Card, RowNav, Segmented, Sparkline, TrustMetrics,
  AmountInput, PresetChips, Skeleton, FadeRise, CrossfadeValue,
  formatMoney, formatStars, formatRelative, toast, cn,
} from '@/shared/ui';
import { IconCard } from '@/shared/ui';
import { MainButton, useTmaUser } from '@/shared/tma/telegram';
import { AnimatePresence } from 'framer-motion';
import { fetchRate, fetchTrades, createOrder } from '@/shared/api/mock';
import { useDraftStore, PAY_METHODS } from '@/shared/stores';
import { SellView } from '@/features/sell/SellView';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';
import { RecipientSheet } from './RecipientSheet';
import { MethodSheet } from './MethodSheet';
import { ConfirmSheet } from './ConfirmSheet';

const PRESETS = [100, 250, 500, 1000] as const;

export function BuyScreen() {
  const router = useRouter();
  const user = useTmaUser();
  const qc = useQueryClient();

  const [segment, setSegment] = React.useState<'buy' | 'sell'>('buy');

  /* Perceived perf: соседние экраны прогреты до первого тапа (Arch §7) */
  React.useEffect(() => {
    router.prefetch('/market');
    router.prefetch('/profile');
  }, [router]);
  const [sheet, setSheet] = React.useState<null | 'recipient' | 'method' | 'confirm'>(null);

  const { stars, recipient, method, setStars } = useDraftStore();

  const rate = useQuery({
    queryKey: ['rate'],
    queryFn: fetchRate,
    refetchInterval: 30_000,
    staleTime: 30_000,
  });

  const trades = useQuery({ queryKey: ['trades', 3], queryFn: () => fetchTrades(8), refetchInterval: 8000 });
  /* Тикер: сеть 8с, презентация тактом 4с (Motion §11) */
  const [tickOffset, setTickOffset] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setTickOffset((v) => v + 1), 4000);
    return () => clearInterval(t);
  }, []);
  const visibleTrades = React.useMemo(() => {
    const list = trades.data ?? [];
    if (list.length < 3) return list;
    const start = tickOffset % Math.max(1, list.length - 2);
    return list.slice(start, start + 3);
  }, [trades.data, tickOffset]);

  const totalMinor = stars != null && rate.data ? stars * rate.data.rubMinorPerStar : null;
  const savePct = rate.data
    ? Math.round((1 - rate.data.rubMinorPerStar / rate.data.officialRubMinorPerStar) * 100)
    : null;

  const create = useMutation({
    mutationFn: createOrder,
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      setSheet(null);
      toast.success(`Заказ #${order.id} создан`);
      router.push('/history');
    },
    onError: () => toast.error('Не удалось создать заказ', { retry: () => setSheet('confirm') }),
  });

  return (
    <div className="px-4 pb-32">
      {/* Заголовок — единый паттерн ScreenHeader; аватар = шорткат в профиль */}
      <ScreenHeader
        title="Купить Stars"
        trailing={
          <button
            type="button"
            aria-label="Профиль"
            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={() => router.push('/profile')}
          >
            <Avatar size={32} name={user.firstName} src={user.photoUrl} />
          </button>
        }
      />

      <Segmented
        aria-label="Купить или продать"
        className="mt-4"
        options={[
          { key: 'buy', label: 'Купить' },
          { key: 'sell', label: 'Продать' },
        ]}
        value={segment}
        onChange={setSegment}
      />

      {segment === 'sell' ? (
        <SellView />
      ) : (
        <>
          {/* Блок курса → Рынок */}
          <Card
            className="mt-6 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={() => router.push('/market')}
            onKeyDown={(e) => e.key === 'Enter' && router.push('/market')}
            role="link"
            tabIndex={0}
            aria-label="Открыть рынок"
          >
            {rate.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-7 w-full" />
              </div>
            ) : rate.data ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-semibold text-loud tabular">
                    1 ★ = <CrossfadeValue value={formatMoney(rate.data.rubMinorPerStar, 'RUB')} />
                  </span>
                  {savePct != null && <Badge variant="discount">−{savePct}%</Badge>}
                </div>
                <div className="mt-1 text-footnote text-hint">
                  в приложении: <s>{formatMoney(rate.data.officialRubMinorPerStar, 'RUB')}</s> за ★
                </div>
                <Sparkline className="mt-2" data={[3, 4, 3.6, 4.4, 4.1, 5, 4.7, 5.4, 5.1, 5.8, 5.5, 6]} />
              </>
            ) : (
              <div className="text-footnote text-secondary">
                Не удалось получить курс.{' '}
                <button className="text-link" onClick={(e) => { e.stopPropagation(); rate.refetch(); }}>
                  Повторить
                </button>
              </div>
            )}
          </Card>

          {/* Калькулятор */}
          <section className="mt-6">
            <SectionLabel className="mt-0">Количество</SectionLabel>
            <AmountInput
              value={stars}
              onValueChange={setStars}
              min={50}
              max={25_000}
              hint={
                totalMinor != null && (stars ?? 0) >= 50 ? (
                  <>
                    Итого: <b className="font-semibold text-loud">{formatMoney(totalMinor, 'RUB')}</b>
                    <span className="ml-2 text-footnote text-hint">
                      ≈ {(((stars ?? 0) * Number(rate.data?.tonNanoPerStar ?? 0n)) / 1e9).toFixed(2)} TON
                    </span>
                  </>
                ) : undefined
              }
              limitHint={
                <>
                  Максимум для вашего уровня — 25 000 ★ ·{' '}
                  <button type="button" className="text-link" onClick={() => router.push('/profile')}>
                    Повысить
                  </button>
                </>
              }
            />
            <PresetChips
              className="mt-3"
              options={PRESETS}
              value={stars != null && (PRESETS as readonly number[]).includes(stars) ? stars : null}
              onSelect={setStars}
              format={formatStars}
            />
          </section>

          {/* Получатель · Метод */}
          <section className="mt-6">
            <RowNav
              icon={<Avatar size={24} name={recipient?.name ?? user.firstName} />}
              label={recipient ? `${recipient.name}` : 'Себе'}
              value={`@${recipient?.username ?? user.username}`}
              onClick={() => setSheet('recipient')}
            />
            <div className="h-px bg-separator" />
            <RowNav
              icon={<IconCard />}
              label={PAY_METHODS[method].label}
              value={PAY_METHODS[method].sub}
              onClick={() => setSheet('method')}
            />
          </section>

          {/* Виджет доверия */}
          <FadeRise>
            <Card className="mt-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-title-m text-loud">Последние сделки</h2>
                <button className="text-footnote text-link" onClick={() => router.push('/market')}>
                  Все
                </button>
              </div>
              <TrustMetrics
                className="mt-3"
                items={[
                  { label: 'За 24 часа', value: '2.4M ★', star: true },
                  { label: 'Исполнение', value: '~40 сек' },
                  { label: 'Работаем', value: 'с 2025' },
                ]}
              />
              <ul className="mt-3 space-y-2 border-t border-separator pt-3" aria-live="polite">
                <AnimatePresence initial={false} mode="popLayout">
                {(trades.isPending ? [] : visibleTrades).map((t) => (
                  <FadeRise key={t.id}>
                    <li className="flex items-center gap-2 text-footnote">
                      <span className={cn('size-1.5 rounded-full', t.side === 'buy' ? 'bg-success' : 'bg-accent')} aria-hidden />
                      <span className="flex-1 text-primary">
                        {t.name} {t.side === 'buy' ? 'купил' : 'вывел'} {formatStars(t.stars)}{' '}
                        <span className="text-star">★</span>
                      </span>
                      <span className="text-caption text-hint tabular">{formatRelative(t.at)}</span>
                    </li>
                  </FadeRise>
                ))}
                </AnimatePresence>
                {trades.isPending &&
                  Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-4 w-full" />)}
              </ul>
            </Card>
          </FadeRise>
        </>
      )}

      {/* MainButton: живая сумма; disabled до курса (UI Spec §2).
          Условный рендер: при сегменте «Продать» кнопкой владеет SellView. */}
      {segment === 'buy' && (
      <MainButton
        aboveTabBar
        text={
          rate.isPending
            ? 'Загружаем курс…'
            : stars == null
              ? 'Введите количество'
              : stars < 50
                ? 'Минимум 50 ★'
                : stars > 25_000
                  ? 'Превышен лимит уровня'
                  : `Оплатить ${formatMoney(totalMinor!, 'RUB')}`
        }
        disabled={totalMinor == null || (stars ?? 0) > 25_000 || (stars ?? 0) < 50}
        onClick={() => setSheet('confirm')}
      />
      )}

      <RecipientSheet open={sheet === 'recipient'} onClose={() => setSheet(null)} />
      <MethodSheet open={sheet === 'method'} onClose={() => setSheet(null)} />
      <ConfirmSheet
        open={sheet === 'confirm'}
        onClose={() => setSheet(null)}
        rate={rate.data}
        creating={create.isPending}
        onConfirm={() => {
          if (stars == null || totalMinor == null) return;
          create.mutate({
            stars,
            amountMinor: totalMinor,
            counterparty: recipient ? `@${recipient.username}` : 'себе',
          });
        }}
      />
    </div>
  );
}
