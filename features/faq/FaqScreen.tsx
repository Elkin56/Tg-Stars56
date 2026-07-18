'use client';
/**
 * FAQ (UI Spec §15). Первый вопрос всей страницы — принудительно
 * «Это безопасно?»: отвечаем на главный вопрос ниши до того, как его
 * зададут. Поиск фильтрует по мере ввода (debounce 300мс).
 * Empty поиска — CTA в поддержку с автоподстановкой запроса.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AccordionItem, TextField, EmptyState, IconSearch } from '@/shared/ui';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

interface QA {
  id: string;
  q: string;
  a: string;
  cat: 'Покупка' | 'Оплата' | 'Вывод' | 'Безопасность';
}

const DATA: QA[] = [
  {
    id: 'safe',
    cat: 'Безопасность',
    q: 'Это безопасно?',
    a: 'Мы не храним ваши средства: деньги живут в транзакции ровно столько, сколько занимает покупка через официальный Fragment, а Stars зачисляются напрямую в ваш аккаунт Telegram. Каждый заказ виден в живом статусе, каждая копейка — в чеке. Если исполнение задержится дольше 15 минут — вернём всё и добавим бонус.',
  },
  {
    id: 'why-cheaper',
    cat: 'Покупка',
    q: 'Почему у вас дешевле, чем в приложении?',
    a: 'Покупка через App Store и Google Play включает комиссию сторов до 30–40%. Мы покупаем Stars через Fragment за TON — официальный механизм без этой наценки — и берём небольшой спред. Разницу вы видите на главном экране до копейки.',
  },
  {
    id: 'gift',
    cat: 'Покупка',
    q: 'Можно купить Stars другому человеку?',
    a: 'Да — укажите @username получателя перед оплатой. Мы покажем его имя и фото для проверки, чтобы звёзды точно ушли тому, кому вы хотели. Получатель увидит зачисление у себя в Telegram.',
  },
  {
    id: 'where-stars',
    cat: 'Покупка',
    q: 'Где посмотреть купленные Stars?',
    a: 'Stars зачисляются в ваш аккаунт Telegram, не в наш сервис. Проверить баланс: Настройки Telegram → Мои звёзды. У нас остаётся чек каждой покупки в Истории.',
  },
  {
    id: 'pay-methods',
    cat: 'Оплата',
    q: 'Какие способы оплаты доступны?',
    a: 'СБП (зачисление ~2 минуты), USDT в сети TRC-20 (~1 минута) и TON (~15 секунд). Список зависит от вашего региона — недоступные методы мы не показываем вовсе.',
  },
  {
    id: 'pay-stuck',
    cat: 'Оплата',
    q: 'Оплатил, а Stars не пришли. Что делать?',
    a: 'Не волнуйтесь: оплата не пропадает. СБП иногда идёт до 3 минут — экран заказа проверяет поступление каждые 10 секунд. Если задержка затянулась, на экране появится кнопка возврата, а из карточки заказа можно написать оператору — номер и детали мы передадим сами.',
  },
  {
    id: 'wrong-sum',
    cat: 'Оплата',
    q: 'Перевёл не ту сумму. Деньги пропали?',
    a: 'Нет. При недоплате предложим доплатить разницу или пересчитать количество звёзд вниз — на ваш выбор. Переплату зачтём в Stars или вернём. Оба случая решаются прямо на экране заказа, без обращения в поддержку.',
  },
  {
    id: 'who-sell',
    cat: 'Вывод',
    q: 'Могу ли я продать свои Stars?',
    a: 'Выводить можно только Stars, заработанные вашим ботом или каналом — так устроен Telegram, и обойти это нельзя ни в одном сервисе. Если у вас есть бот или канал с доходом в Stars — подключите кабинет вывода во вкладке «Продать».',
  },
  {
    id: 'hold',
    cat: 'Вывод',
    q: 'Что за холд 21 день?',
    a: 'Это правило Telegram: заработанные Stars становятся доступны для вывода через 21 день. Мы показываем не абстрактный срок, а календарную дату по каждой сумме — вы всегда знаете, когда придут деньги.',
  },
  {
    id: 'limits',
    cat: 'Безопасность',
    q: 'Почему у меня есть лимит на покупку?',
    a: 'Лимиты защищают от мошеннических схем и растут вместе с вашей историей: чем больше успешных сделок, тем выше уровень. Текущий уровень и прогресс до следующего — в Профиле.',
  },
];

const CATS = ['Безопасность', 'Покупка', 'Оплата', 'Вывод'] as const;

function useDebounced(value: string, ms: number) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function FaqScreen() {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const q = useDebounced(query.trim().toLowerCase(), 300);
  const [openId, setOpenId] = React.useState<string | null>('safe');

  const filtered = q
    ? DATA.filter((x) => x.q.toLowerCase().includes(q) || x.a.toLowerCase().includes(q))
    : DATA;

  return (
    <div className="px-4 pb-16">
      <ScreenHeader back title="Вопросы" />

      <TextField
        className="mt-4"
        label="Поиск"
        placeholder="Например: висит оплата"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery('')}
        trailing={<IconSearch className="shrink-0 text-hint" />}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<IconSearch />}
          title={`Ничего не нашли по «${query}»`}
          description="Оператор ответит быстрее, чем кажется"
          action={{ label: 'Спросить поддержку', onClick: () => router.push('/support') }}
        />
      ) : q ? (
        <div className="mt-2">
          {filtered.map((item) => (
            <AccordionItem key={item.id} id={item.id} question={item.q} openId={openId} onToggle={setOpenId}>
              {item.a}
            </AccordionItem>
          ))}
        </div>
      ) : (
        CATS.map((cat) => (
          <section key={cat} className="mt-6">
            <SectionLabel>{cat}</SectionLabel>
            {DATA.filter((x) => x.cat === cat).map((item) => (
              <AccordionItem key={item.id} id={item.id} question={item.q} openId={openId} onToggle={setOpenId}>
                {item.a}
              </AccordionItem>
            ))}
          </section>
        ))
      )}

      <button type="button" className="mt-8 text-body text-link" onClick={() => router.push('/support')}>
        Не нашли ответ? Написать в поддержку
      </button>
    </div>
  );
}
