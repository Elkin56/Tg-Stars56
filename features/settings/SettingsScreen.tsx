'use client';
/**
 * Настройки (UI Spec §13). Toggles применяются мгновенно, haptic select,
 * без модалок «Сохранено». Биометрии нет — не рисуем то, что не выполним;
 * второй фактор — код от бота. Тема следует за Telegram (строка объясняет).
 */
import * as React from 'react';
import {
  Toggle, Segmented, RowNav, confirm, toast,
  IconShield, IconWallet, IconTrash,
} from '@/shared/ui';
import { useSettingsStore, useSellStore } from '@/shared/stores';
import { ScreenHeader, SectionLabel } from '@/features/shell/ScreenHeader';

function ToggleRow({
  label,
  sub,
  checked,
  onChange,
}: {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex min-h-[52px] items-center gap-3">
      <div className="flex-1">
        <div className="text-body text-primary">{label}</div>
        {sub && <div className="text-footnote text-hint">{sub}</div>}
      </div>
      <Toggle checked={checked} onChange={onChange} aria-label={label} />
    </div>
  );
}

export function SettingsScreen() {
  const s = useSettingsStore();
  const sellConnected = useSellStore((st) => st.connected);

  return (
    <div className="px-4 pb-16">
      <ScreenHeader back title="Настройки" />

      <section className="mt-4">
        <SectionLabel>Безопасность</SectionLabel>
        <ToggleRow
          label="Подтверждение крупных сделок"
          sub="Код от бота при заказах от 10 000 ★"
          checked={s.confirmLargeDeals}
          onChange={(v) => s.set('confirmLargeDeals', v)}
        />
        {sellConnected && (
          <>
            <div className="h-px bg-separator" />
            <RowNav
              icon={<IconWallet />}
              label="Реквизиты выплат"
              value="USDT · TRC-20"
              onClick={() => toast.info('Смена реквизитов — с подтверждением кодом от бота')}
            />
          </>
        )}
      </section>

      <section className="mt-6">
        <SectionLabel>Отображение</SectionLabel>
        <div className="flex min-h-[52px] items-center gap-3">
          <span className="flex-1 text-body text-primary">Валюта</span>
          <Segmented
            aria-label="Валюта отображения"
            className="w-36"
            options={[
              { key: 'RUB', label: '₽' },
              { key: 'USD', label: '$' },
            ]}
            value={s.currency}
            onChange={(v) => s.set('currency', v)}
          />
        </div>
        <div className="h-px bg-separator" />
        <div className="flex min-h-[52px] items-center gap-3">
          <div className="flex-1">
            <div className="text-body text-primary">Тема</div>
            <div className="text-footnote text-hint">Следует за темой Telegram</div>
          </div>
          <span className="text-body text-secondary">Системная</span>
        </div>
      </section>

      <section className="mt-6">
        <SectionLabel>Уведомления от бота</SectionLabel>
        <ToggleRow label="Статусы заказов" checked={s.notifStatuses} onChange={(v) => s.set('notifStatuses', v)} />
        <div className="h-px bg-separator" />
        <ToggleRow label="Зачисления" checked={s.notifCredits} onChange={(v) => s.set('notifCredits', v)} />
        <div className="h-px bg-separator" />
        <ToggleRow label="Реферальные бонусы" checked={s.notifReferral} onChange={(v) => s.set('notifReferral', v)} />
        <div className="h-px bg-separator" />
        <ToggleRow label="Новости сервиса" checked={s.notifNews} onChange={(v) => s.set('notifNews', v)} />
      </section>

      <section className="mt-6">
        <SectionLabel>Данные</SectionLabel>
        <button
          type="button"
          className="flex min-h-[52px] w-full items-center gap-3 rounded-s px-1 text-left text-body text-destructive outline-none focus-visible:ring-2 focus-visible:ring-accent active:bg-error-subtle"
          onClick={async () => {
            const ok = await confirm({
              title: 'Очистить получателей?',
              message: 'Сохранённые получатели будут удалены. Историю заказов это не затронет.',
              confirmLabel: 'Очистить',
              destructive: true,
            });
            if (ok) toast.success('Сохранённые получатели очищены');
          }}
        >
          <IconTrash className="text-destructive" />
          Очистить сохранённых получателей
        </button>
      </section>
    </div>
  );
}
