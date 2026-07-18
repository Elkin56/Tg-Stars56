'use client';
/**
 * Сегмент «Продать» (UI Spec §4): два состояния.
 * A — онбординг: квалификация первым абзацем, калькулятор-витрина ДО
 *     подключения, три шага (нумерация легитимна — реальная последовательность).
 * B — кабинет: доступно (золотое amount) / холд с календарной датой /
 *     реквизиты (mono) / вывод.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Card, Row, StatCard, MonoValue, AmountInput, Skeleton,
  FadeRise, toast, formatStars, formatMoney,
} from '@/shared/ui';
import { MainButton } from '@/shared/tma/telegram';
import { fetchSellState } from '@/shared/api/mock';
import { useSellStore } from '@/shared/stores';

const USD_MINOR_PER_STAR = 1.2; // курс вывода: $0.012/★

const payoutDate = () => {
  const d = new Date(Date.now() + 21 * 864e5);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
};

export function SellView() {
  const { connected, connect } = useSellStore();
  return connected ? <SellCabinet /> : <SellOnboarding onConnect={connect} />;
}

/* ------------------------------------------------------------------ */

function SellOnboarding({ onConnect }: { onConnect: () => void }) {
  const [calc, setCalc] = React.useState<number | null>(10_000);
  const usd = calc != null ? Math.round(calc * USD_MINOR_PER_STAR) : null;

  return (
    <FadeRise className="mt-6 space-y-6">
      {/* Квалификация — первым абзацем, не мелким шрифтом (UI Spec §4) */}
      <p className="text-body text-secondary">
        Выводить можно Stars, заработанные вашим ботом или каналом — так устроен
        Telegram. Мы забираем на себя Fragment, TON и расчёт комиссий.
      </p>

      <Card padding="roomy">
        <div className="mb-2 text-caption uppercase text-secondary">Сколько получу</div>
        <AmountInput value={calc} onValueChange={setCalc} min={1000} />
        <div className="mt-5 space-y-1">
          <Row label="На руки" value={usd != null ? formatMoney(usd, 'USD') : '—'} strong />
          <Row label="Выплата" value={<>не позднее <b className="text-primary">{payoutDate()}</b></>} />
        </div>
      </Card>

      <ol className="space-y-3">
        {[
          'Подключите бота или канал — подтверждение кодом в Telegram',
          'Оставьте заявку: покажем сумму на руки до подтверждения',
          'Получите USDT или на карту в календарную дату — без сюрпризов',
        ].map((step, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-12 text-footnote font-semibold text-accent">
              {i + 1}
            </span>
            <span className="pt-1 text-body text-primary">{step}</span>
          </li>
        ))}
      </ol>

      <MainButton visible aboveTabBar text="Подключить вывод" onClick={() => {
        onConnect();
        toast.success('Кабинет вывода подключён');
      }} />
    </FadeRise>
  );
}

/* ------------------------------------------------------------------ */

function SellCabinet() {
  const state = useQuery({ queryKey: ['sell'], queryFn: fetchSellState });

  if (state.isPending)
    return (
      <div className="mt-6 space-y-4">
        <Skeleton className="h-32 w-full rounded-l" />
        <Skeleton className="h-14 w-full rounded-l" />
      </div>
    );
  if (!state.data) return null;
  const s = state.data;
  const holdDate = new Date(s.holdReleaseDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  return (
    <FadeRise className="mt-6 space-y-6">
      {/* Единственное золотое крупное число — субъект (закон подписи) */}
      <div>
        <StatCard
          star
          label="Доступно к выводу"
          value={<>{formatStars(s.availableStars)} ★</>}
          sub={`≈ ${formatMoney(s.availableUsdMinor, 'USD')}`}
        />
        <button
          type="button"
          className="mt-2 flex w-full items-center justify-between rounded-s px-1 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
          onClick={() => toast.info(`Ближайшая разморозка ${holdDate}: 3 200 ★`)}
        >
          <span className="text-footnote text-warning">
            В холде: {formatStars(s.holdStars)} ★ · разморозка {holdDate}
          </span>
          <svg width="7" height="12" viewBox="0 0 7 12" className="text-hint" aria-hidden>
            <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <Card>
        <div className="mb-1 text-caption uppercase text-secondary">Реквизиты выплаты</div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-body text-primary">USDT · TRC-20</span>
          <MonoValue value={s.payoutAddress} label="Адрес выплаты" onCopied={() => toast.success('Адрес скопирован полностью')} />
        </div>
        <p className="mt-2 text-footnote text-hint">Изменение реквизитов — с подтверждением кодом от бота</p>
      </Card>

      <MainButton
        visible
        aboveTabBar
        text={`Вывести ${formatStars(s.availableStars)} ★`}
        onClick={() =>
          toast.success(`Заявка создана · выплата не позднее ${payoutDate()}`)
        }
      />
    </FadeRise>
  );
}

