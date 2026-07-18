'use client';
/**
 * История (UI Spec §8): агрегат-строка → закреплённый активный (живой
 * поллинг 2с, пока экран видим) → секции по дням → empty как вторая
 * точка продажи. Каскад входа — только первые 5 строк (Motion §11).
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ActiveOrderCard, TransactionRow, Segmented, EmptyState, SkeletonRow,
  Cascade, FadeRise, IconClock, toast,
  formatMoney, formatStars, type OrderStatus, type StatusStep,
} from '@/shared/ui';
import { MainButton } from '@/shared/tma/telegram';
import { fetchOrders, type MockOrder } from '@/shared/api/mock';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

const ACTIVE: OrderStatus[] = ['created', 'awaiting_payment', 'payment_detected', 'executing', 'refunding', 'failed_manual'];

function stepsOf(o: MockOrder): [StatusStep, StatusStep, StatusStep] {
  const at = (s: OrderStatus) => o.timeline.find((t) => t.status === s)?.at;
  return [
    { label: 'Оплата получена', at: at('payment_detected') ?? at('awaiting_payment') },
    { label: 'Исполняем', at: at('executing'), active: o.status === 'executing' },
    { label: 'Зачислено', at: at('completed'), active: false },
  ];
}

const dayLabel = (isoDate: string) => {
  const d = new Date(isoDate);
  const today = new Date();
  const diffDays = Math.floor((today.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
};

export function HistoryScreen() {
  const router = useRouter();
  const [filter, setFilter] = React.useState<'all' | 'buy' | 'sell'>('all');

  const orders = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
    refetchInterval: (q) =>
      (q.state.data ?? []).some((o) => ACTIVE.includes(o.status)) ? 2000 : false,
  });

  const list = orders.data ?? [];
  const active = list.filter((o) => ACTIVE.includes(o.status));
  const done = list.filter((o) => !ACTIVE.includes(o.status));

  const totalStars = done.filter((o) => o.status === 'completed').reduce((s, o) => s + o.stars, 0);
  /* Спред official−ours из mock (190−124): агрегат честен относительно курса */
  const savedMinor = totalStars * 66;

  /* Группировка по дням */
  const groups = React.useMemo(() => {
    const map = new Map<string, MockOrder[]>();
    for (const o of done) {
      const key = dayLabel(o.createdAt);
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return [...map.entries()];
  }, [done]);

  return (
    <div className="px-4 pb-32">
      <ScreenHeader
        title="История"
        trailing={
          done.length > 0 ? (
            <Segmented
              aria-label="Фильтр операций"
              className="w-44"
              options={[
                { key: 'all', label: 'Все' },
                { key: 'buy', label: 'Покупки' },
                { key: 'sell', label: 'Выводы' },
              ]}
              value={filter}
              onChange={setFilter}
            />
          ) : undefined
        }
      />

      {orders.isPending && (
        <div className="mt-4">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      )}

      {!orders.isPending && list.length === 0 && (
        <EmptyState
          icon={<IconClock />}
          title="Здесь появятся ваши покупки"
          description="В среднем −35% к цене сторов — первые Stars уже ждут"
          action={{ label: 'Купить первые Stars', onClick: () => router.push('/home') }}
        />
      )}

      {totalStars > 0 && (
        <p className="mt-3 text-footnote text-secondary tabular">
          Всего: {formatStars(totalStars)} <span className="text-star">★</span> · сэкономлено ~{formatMoney(savedMinor, 'RUB')}
        </p>
      )}

      {/* Закреплённые активные */}
      {active.map((o) => (
        <FadeRise key={o.id} className="mt-4">
          <ActiveOrderCard
            status={o.status}
            stars={o.stars}
            counterparty={o.counterparty}
            amountLabel={formatMoney(o.amountMinor, 'RUB')}
            steps={stepsOf(o)}
            onClick={() => toast.info(`Заказ #${o.id}: экран статуса — следующий срез флоу`)}
          />
        </FadeRise>
      ))}

      {/* Секции по дням; каскад — жест входа, только первый рендер */}
      {groups.map(([label, items], gi) => (
        <section key={label} className="mt-6">
          <SectionLabel>{label}</SectionLabel>
          {gi === 0 ? (
            <Cascade className="divide-y divide-separator">
              {items.map((o) => (
                <OrderRow key={o.id} order={o} />
              ))}
            </Cascade>
          ) : (
            <div className="divide-y divide-separator">
              {items.map((o) => (
                <OrderRow key={o.id} order={o} />
              ))}
            </div>
          )}
        </section>
      ))}

      <MainButton
        visible={active.length > 0}
        aboveTabBar
        text="К активному заказу"
        onClick={() => toast.info(`Заказ #${active[0]?.id}: экран статуса — следующий срез флоу`)}
      />
    </div>
  );
}

function OrderRow({ order }: { order: MockOrder }) {
  return (
    <TransactionRow
      direction="buy"
      stars={order.stars}
      counterparty={order.counterparty}
      amountLabel={formatMoney(order.amountMinor, 'RUB')}
      timeLabel={new Date(order.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
      status={order.status}
      onClick={() => toast.info(`Чек заказа #${order.id} — следующий срез флоу`)}
    />
  );
}
