'use client';
/** Группа с таб-баром (Arch §1). Активный таб — из pathname; табы = replace. */
import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { TabBar, IconStarTab, IconHistoryTab, IconGiftTab, IconProfileTab } from '@/shared/ui';
import { fetchOrders } from '@/shared/api/mock';

const TABS = [
  { key: 'home', label: 'Купить', icon: IconStarTab },
  { key: 'history', label: 'История', icon: IconHistoryTab },
  { key: 'referral', label: 'Рефералы', icon: IconGiftTab },
  { key: 'profile', label: 'Профиль', icon: IconProfileTab },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const active = (TABS.find((t) => pathname.startsWith('/' + t.key))?.key ?? 'home') as TabKey;

  /* Бейдж на Истории — активный заказ (UI Spec §12) */
  const orders = useQuery({ queryKey: ['orders'], queryFn: fetchOrders, staleTime: 5000 });
  const activeCount =
    orders.data?.filter((o) =>
      ['awaiting_payment', 'payment_detected', 'executing', 'refunding', 'failed_manual'].includes(o.status),
    ).length ?? 0;

  return (
    <div className="pb-[calc(50px+env(safe-area-inset-bottom))]">
      {children}
      <TabBar<TabKey>
        items={[...TABS]}
        active={active}
        onChange={(k) => router.replace('/' + k)}
        onRetap={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        badges={{ history: activeCount }}
      />
    </div>
  );
}
