'use client';
/**
 * Клиентские сторы (Arch §11): ТОЛЬКО клиентское состояние.
 * Серверные данные сюда не копируются (ADR-3).
 *
 * useDraftStore    — черновик покупки: persist в Telegram CloudStorage
 *                    (браузер → localStorage тем же контрактом).
 *                    «Переоткрыл на другом устройстве — всё на месте».
 * useSettingsStore — дефолты пользователя (persist; в проде + CloudStorage).
 * useSellStore     — подключён ли кабинет вывода (persist).
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { cloudStateStorage } from '@/shared/tma/cloud-storage';

export type PayMethodId = 'sbp' | 'usdt' | 'ton';

export const PAY_METHODS: Record<PayMethodId, { label: string; sub: string }> = {
  sbp: { label: 'СБП', sub: 'зачисление ~2 мин' },
  usdt: { label: 'USDT · TRC-20', sub: 'зачисление ~1 мин' },
  ton: { label: 'TON', sub: 'зачисление ~15 сек' },
};

interface DraftState {
  stars: number | null;
  recipient: { username: string; name: string } | null; // null = себе
  method: PayMethodId;
  setStars: (v: number | null) => void;
  setRecipient: (r: DraftState['recipient']) => void;
  setMethod: (m: PayMethodId) => void;
  reset: () => void;
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      stars: 500,
      recipient: null,
      method: 'sbp',
      setStars: (stars) => set({ stars }),
      setRecipient: (recipient) => set({ recipient }),
      setMethod: (method) => set({ method }),
      reset: () => set({ stars: 500, recipient: null }),
    }),
    { name: 'starshub-draft', storage: createJSONStorage(() => cloudStateStorage) },
  ),
);

interface SettingsState {
  currency: 'RUB' | 'USD';
  notifStatuses: boolean;
  notifCredits: boolean;
  notifReferral: boolean;
  notifNews: boolean;
  confirmLargeDeals: boolean;
  set: <K extends keyof Omit<SettingsState, 'set'>>(key: K, value: SettingsState[K]) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      currency: 'RUB',
      notifStatuses: true,
      notifCredits: true,
      notifReferral: true,
      notifNews: false,
      confirmLargeDeals: true,
      set: (key, value) => set({ [key]: value } as Partial<SettingsState>),
    }),
    { name: 'starshub-settings', storage: createJSONStorage(() => cloudStateStorage) },
  ),
);

interface SellStoreState {
  connected: boolean;
  connect: () => void;
}

export const useSellStore = create<SellStoreState>()(
  persist(
    (set) => ({ connected: false, connect: () => set({ connected: true }) }),
    { name: 'starshub-sell', storage: createJSONStorage(() => cloudStateStorage) },
  ),
);
