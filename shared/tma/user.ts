'use client';
/**
 * Пользователь и InitData.
 *
 * useTmaUser — единая точка личности: id, имя, username, аватар, premium.
 *   Аутентификация «zero-registration» (DS §18): личность = initData,
 *   ни одного поля регистрации во всём продукте.
 *
 * getAuthHeader — заголовок для КАЖДОГО запроса к бэкенду:
 *   Authorization: tma <initDataRaw>
 *   Сервер (NestJS) валидирует HMAC-подпись и TTL ≤ 1 час (Discovery §16).
 *   Клиент initData НЕ парсит для доверия — только для отображения:
 *   источник истины о пользователе — проверенный сервером initData.
 */
import * as React from 'react';
import { getWebApp, isTma } from './bridge';

export interface TmaUser {
  id: number;
  firstName: string;
  lastName?: string;
  /** Отображаемый атрибут; идентификация всегда по id (Edge Case UX §12.8). */
  username: string;
  photoUrl?: string;
  isPremium: boolean;
  languageCode: string;
}

const BROWSER_MOCK: TmaUser = {
  id: 0,
  firstName: 'Георгий',
  username: 'gurov',
  isPremium: false,
  languageCode: 'ru',
};

export function readTmaUser(): TmaUser {
  const u = getWebApp()?.initDataUnsafe?.user;
  if (!u) return BROWSER_MOCK;
  return {
    id: u.id,
    firstName: u.first_name,
    lastName: u.last_name,
    username: u.username ?? `id${u.id}`,
    photoUrl: u.photo_url,
    isPremium: Boolean(u.is_premium),
    languageCode: u.language_code ?? 'ru',
  };
}

export function useTmaUser(): TmaUser {
  return React.useMemo(readTmaUser, []);
}

/* ------------------------------------------------------------------ */
/* InitData → auth                                                     */
/* ------------------------------------------------------------------ */

export function getInitDataRaw(): string {
  return getWebApp()?.initData ?? '';
}

/**
 * Заголовки авторизации для API-клиента (Arch §4.1).
 * Вне Telegram — dev-заголовок для локального бэкенда с mock-режимом.
 */
export function getAuthHeaders(): Record<string, string> {
  return isTma()
    ? { Authorization: `tma ${getInitDataRaw()}` }
    : { Authorization: 'tma-dev' };
}

/** start_param из initData (deeplink-полезная нагрузка). */
export function getStartParam(): string | null {
  return getWebApp()?.initDataUnsafe?.start_param ?? null;
}
