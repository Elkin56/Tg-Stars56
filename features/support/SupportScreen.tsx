'use client';
/**
 * Поддержка (UI Spec §14). SLA с первого пикселя; контекст последнего
 * заказа — карточкой в начале (пользователь ничего не пересказывает);
 * быстрые сценарии; недоставленное — повтор тапом по пузырю (паттерн
 * мессенджера). Пузыри входят fade+rise; «оператор печатает» — три точки.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  cn, dur, ease, haptic, formatMoney, formatStars,
  StatusPill, IconSend, IconPaperclip, FadeRise, toast,
} from '@/shared/ui';
import { fetchOrders } from '@/shared/api/mock';
import { ScreenHeader } from '@/features/shell/ScreenHeader';

interface Msg {
  id: number;
  from: 'me' | 'op';
  text: string;
  failed?: boolean;
}

const QUICK = ['Оплатил, но не зачислено', 'Ошибся получателем', 'Вопрос по выводу'];

const OP_REPLY: Record<string, string> = {
  'Оплатил, но не зачислено':
    'Вижу ваш заказ. СБП иногда идёт до 3 минут — запустил ручную проверку, статус обновится в течение минуты. Деньги в безопасности.',
  'Ошибся получателем':
    'Если заказ ещё не исполнен — поправим получателя без пересоздания. Напишите правильный @username.',
  'Вопрос по выводу':
    'Подскажу по выводу. Доступная сумма и календарная дата выплаты видны в кабинете — что именно уточнить?',
};

export function SupportScreen() {
  const orders = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
  const lastOrder = orders.data?.[0];

  const [messages, setMessages] = React.useState<Msg[]>([]);
  const [draft, setDraft] = React.useState('');
  const [typing, setTyping] = React.useState(false);
  const seq = React.useRef(0);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, typing]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const id = ++seq.current;
    haptic.tap();
    setMessages((m) => [...m, { id, from: 'me', text: trimmed }]);
    setDraft('');
    /* автоответ оператора */
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      const reply =
        OP_REPLY[trimmed] ??
        'Принял, разбираюсь. Контекст заказа уже вижу — ничего пересказывать не нужно. Отвечу в течение пары минут.';
      setMessages((m) => [...m, { id: ++seq.current, from: 'op', text: reply }]);
      haptic.success();
    }, 1600);
  };

  return (
    <div className="flex flex-col" style={{ height: 'var(--tma-viewport-stable, 100dvh)' }}>
      <div className="shrink-0 px-4">
        <ScreenHeader back title="Поддержка" />
        <p className="mt-1 text-footnote text-success">Отвечаем в среднем за 4 минуты</p>
      </div>

      {/* Лента */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4" aria-live="polite">
        {/* Контекст последнего заказа */}
        {lastOrder && (
          <FadeRise>
            <div className="mb-4 rounded-l border border-separator bg-bg-secondary p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-footnote text-secondary">Заказ #{lastOrder.id}</span>
                <StatusPill status={lastOrder.status} />
              </div>
              <div className="mt-1 text-body text-primary tabular">
                {formatStars(lastOrder.stars)} <span className="text-star">★</span> ·{' '}
                {formatMoney(lastOrder.amountMinor, 'RUB')} · {lastOrder.counterparty}
              </div>
            </div>
          </FadeRise>
        )}

        {messages.length === 0 && (
          <p className="text-footnote text-hint">
            Опишите проблему или выберите сценарий ниже — контекст заказа мы уже видим.
          </p>
        )}

        <ul className="space-y-2 pb-4">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: dur.base, ease: ease.out }}
                className={cn('flex', m.from === 'me' ? 'justify-end' : 'justify-start')}
              >
                <button
                  type="button"
                  disabled={!m.failed}
                  onClick={() => m.failed && toast.info('Повторная отправка')}
                  className={cn(
                    'max-w-[80%] px-3 py-2 text-left text-body',
                    m.from === 'me'
                      ? 'rounded-l rounded-br-s bg-accent-12 text-primary'
                      : 'rounded-l rounded-bl-s border border-separator bg-surface text-primary',
                  )}
                >
                  {m.text}
                </button>
              </motion.li>
            ))}
            {typing && (
              <motion.li
                key="typing"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: dur.base, ease: ease.out }}
                className="flex justify-start"
              >
                <span className="inline-flex items-center gap-1 rounded-l rounded-bl-s border border-separator bg-surface px-3 py-2.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-1.5 animate-breath rounded-full bg-hint"
                      style={{ animationDelay: `${i * 200}ms` }}
                      aria-hidden
                    />
                  ))}
                  <span className="sr-only">Оператор печатает</span>
                </span>
              </motion.li>
            )}
          </AnimatePresence>
        </ul>
        <div ref={bottomRef} />
      </div>

      {/* Быстрые сценарии (пустой диалог) */}
      {messages.length === 0 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-2">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              className="shrink-0 rounded-full border border-separator bg-bg-secondary px-3 py-1.5 text-footnote text-primary active:bg-fg-8"
              onClick={() => send(q)}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Входная зона */}
      <div className="flex shrink-0 items-center gap-2 border-t border-separator px-4 py-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <button type="button" aria-label="Прикрепить" className="grid size-11 shrink-0 place-items-center text-hint" onClick={() => toast.info('Прикрепление файлов — в следующем срезе')}>
          <IconPaperclip />
        </button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send(draft)}
          placeholder="Сообщение"
          aria-label="Сообщение"
          className="min-w-0 flex-1 rounded-full bg-bg-secondary px-4 py-2.5 text-body text-primary outline-none placeholder:text-hint focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="button"
          aria-label="Отправить"
          disabled={!draft.trim()}
          className="grid size-11 shrink-0 place-items-center rounded-full text-accent disabled:opacity-40"
          onClick={() => send(draft)}
        >
          <IconSend />
        </button>
      </div>
    </div>
  );
}
