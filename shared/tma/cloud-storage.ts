'use client';
/**
 * CloudStorage (Arch §10): промис-обёртка + JSON/TTL-конвенция +
 * StateStorage-адаптер для zustand persist.
 *
 * Деградация: вне Telegram (и на клиентах < 6.9) — localStorage с тем же
 * контрактом: разработка в браузере не отличается от прода.
 *
 * Лимиты платформы: ключ ≤128 симв. [A-Za-z0-9_-], значение ≤4096,
 * ≤1024 ключей. cloudSet валидирует ключ и режет молча ничего не режет —
 * кидает понятную ошибку: тихая потеря данных хуже исключения.
 */
import { getWebApp, supports } from './bridge';

const KEY_RE = /^[A-Za-z0-9_-]{1,128}$/;

function assertKey(key: string) {
  if (!KEY_RE.test(key)) throw new Error(`CloudStorage: недопустимый ключ «${key}»`);
}

function hasCloud(): boolean {
  return Boolean(getWebApp()?.CloudStorage) && supports('6.9');
}

/** SSR/пререндер Next: хранилища нет — тихий no-op, гидратация докатит на клиенте. */
const isServer = () => typeof window === 'undefined';

/* ---------- базовые промисы ---------- */

export function cloudSet(key: string, value: string): Promise<void> {
  assertKey(key);
  if (value.length > 4096) return Promise.reject(new Error(`CloudStorage: значение «${key}» > 4096`));
  if (isServer()) return Promise.resolve();
  if (!hasCloud()) {
    localStorage.setItem(`cs:${key}`, value);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    getWebApp()!.CloudStorage.setItem(key, value, (err) => (err ? reject(err) : resolve()));
  });
}

export function cloudGet(key: string): Promise<string | null> {
  assertKey(key);
  if (isServer()) return Promise.resolve(null);
  if (!hasCloud()) return Promise.resolve(localStorage.getItem(`cs:${key}`));
  return new Promise((resolve, reject) => {
    getWebApp()!.CloudStorage.getItem(key, (err, value) =>
      err ? reject(err) : resolve(value === undefined || value === '' ? null : value),
    );
  });
}

export function cloudRemove(key: string): Promise<void> {
  assertKey(key);
  if (isServer()) return Promise.resolve();
  if (!hasCloud()) {
    localStorage.removeItem(`cs:${key}`);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    getWebApp()!.CloudStorage.removeItem(key, (err) => (err ? reject(err) : resolve()));
  });
}

/* ---------- JSON + TTL конвенция ---------- */

interface Boxed<T> {
  v: T;
  /** unix ms; отсутствие = вечно */
  exp?: number;
}

export async function cloudGetJson<T>(key: string): Promise<T | null> {
  const raw = await cloudGet(key);
  if (raw == null) return null;
  try {
    const boxed = JSON.parse(raw) as Boxed<T>;
    if (boxed.exp && Date.now() > boxed.exp) {
      void cloudRemove(key);
      return null;
    }
    return boxed.v;
  } catch {
    return null; // повреждённое значение эквивалентно отсутствию
  }
}

export function cloudSetJson<T>(key: string, value: T, ttlMs?: number): Promise<void> {
  const boxed: Boxed<T> = ttlMs ? { v: value, exp: Date.now() + ttlMs } : { v: value };
  return cloudSet(key, JSON.stringify(boxed));
}

/* ---------- адаптер zustand persist (async StateStorage) ---------- */

export const cloudStateStorage = {
  getItem: (name: string) => cloudGet(name),
  setItem: (name: string, value: string) => cloudSet(name, value),
  removeItem: (name: string) => cloudRemove(name),
};
