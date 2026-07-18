'use client';
/**
 * Корень: deeplink-роутер (Arch §7) до первого рендера контента.
 * ref_X → атрибуция в CloudStorage (TTL 30 дней) и на главную;
 * buy_N → префилл черновика; order_ID → История.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getStartParam, parseStartParam, cloudSetJson } from '@/shared/tma/telegram';
import { useDraftStore } from '@/shared/stores';

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    const link = parseStartParam(getStartParam());
    if (link?.kind === 'ref') {
      void cloudSetJson('ref-attribution', link.code, 30 * 864e5);
      router.replace('/home');
      return;
    }
    if (link?.kind === 'buy') {
      useDraftStore.getState().setStars(Math.min(link.stars, 25_000));
      router.replace('/home');
      return;
    }
    if (link?.kind === 'order') {
      router.replace('/history');
      return;
    }
    router.replace('/home');
  }, [router]);
  return null;
}
