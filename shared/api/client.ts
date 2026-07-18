/**
 * HTTP-клиент (Arch §4.1): fetch + initData-авторизация + нормализация
 * ошибок. Мутации с деньгами передают Idempotency-Key (Arch §4.2).
 * Мок shared/api/mock.ts заменяется функциями поверх этого клиента.
 */
import { getAuthHeaders } from '@/shared/tma/user';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://api.starshub.example';

export type ApiError =
  | { kind: 'network' }
  | { kind: 'auth' }
  | { kind: 'validation'; fields: Record<string, string> }
  | { kind: 'domain'; code: string; message: string }
  | { kind: 'server'; traceId: string };

export class ApiFailure extends Error {
  constructor(public readonly detail: ApiError) {
    super(detail.kind);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, idempotencyKey, timeoutMs = method === 'GET' ? 10_000 : 15_000 } = opts;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiFailure({ kind: 'network' });
  } finally {
    clearTimeout(timer);
  }

  if (res.ok) return (await res.json()) as T;
  if (res.status === 401) throw new ApiFailure({ kind: 'auth' });
  const payload = await res.json().catch(() => null);
  if (res.status === 422 && payload?.fields) throw new ApiFailure({ kind: 'validation', fields: payload.fields });
  if (res.status === 409 || res.status === 400)
    throw new ApiFailure({ kind: 'domain', code: payload?.code ?? 'UNKNOWN', message: payload?.message ?? '' });
  throw new ApiFailure({ kind: 'server', traceId: payload?.traceId ?? res.headers.get('x-trace-id') ?? '—' });
}
