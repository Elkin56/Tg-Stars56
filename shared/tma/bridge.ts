/**
 * shared/tma/bridge — типизированный доступ к Telegram WebApp.
 *
 * ADR: интегрируемся с нативным мостом window.Telegram.WebApp напрямую,
 * без пакета-обёртки. Мост — это и есть контракт платформы (все SDK лишь
 * оборачивают его); нулевые зависимости, полный контроль деградации,
 * версионные гейты — наши. Ни один компонент не импортирует этот файл
 * напрямую — только модули shared/tma/* (Arch §10).
 */

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

export interface TgThemeParams {
  bg_color?: string;
  secondary_bg_color?: string;
  section_bg_color?: string;
  text_color?: string;
  subtitle_text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  section_separator_color?: string;
  destructive_text_color?: string;
  header_bg_color?: string;
}

export type TgEvent =
  | 'themeChanged'
  | 'viewportChanged'
  | 'mainButtonClicked'
  | 'backButtonClicked'
  | 'invoiceClosed'
  | 'qrTextReceived'
  | 'scanQrPopupClosed'
  | 'clipboardTextReceived';

export type InvoiceStatus = 'paid' | 'cancelled' | 'failed' | 'pending';

export interface TgWebApp {
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  themeParams: TgThemeParams;
  initData: string;
  initDataUnsafe: {
    user?: TgUser;
    start_param?: string;
    auth_date?: string;
    hash?: string;
  };
  viewportHeight: number;
  viewportStableHeight: number;
  isExpanded: boolean;

  ready(): void;
  expand(): void;
  close(): void;
  isVersionAtLeast(v: string): boolean;

  onEvent(event: TgEvent, cb: (...args: unknown[]) => void): void;
  offEvent(event: TgEvent, cb: (...args: unknown[]) => void): void;

  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  enableClosingConfirmation(): void;
  disableClosingConfirmation(): void;
  disableVerticalSwipes?(): void;

  MainButton: {
    setParams(p: { text?: string; is_active?: boolean; is_visible?: boolean; color?: string; text_color?: string }): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
    show(): void;
    hide(): void;
    showProgress(leaveActive?: boolean): void;
    hideProgress(): void;
  };
  BackButton: {
    show(): void;
    hide(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
  };
  HapticFeedback: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
    notificationOccurred(type: 'success' | 'warning' | 'error'): void;
    selectionChanged(): void;
  };
  CloudStorage: {
    setItem(key: string, value: string, cb?: (err: Error | null, ok?: boolean) => void): void;
    getItem(key: string, cb: (err: Error | null, value?: string) => void): void;
    getItems(keys: string[], cb: (err: Error | null, values?: Record<string, string>) => void): void;
    removeItem(key: string, cb?: (err: Error | null, ok?: boolean) => void): void;
    removeItems(keys: string[], cb?: (err: Error | null, ok?: boolean) => void): void;
    getKeys(cb: (err: Error | null, keys?: string[]) => void): void;
  };

  openInvoice(url: string, cb?: (status: InvoiceStatus) => void): void;
  openTelegramLink(url: string): void;
  openLink(url: string, opts?: { try_instant_view?: boolean }): void;
  switchInlineQuery?(query: string, chatTypes?: Array<'users' | 'bots' | 'groups' | 'channels'>): void;
  showScanQrPopup?(params: { text?: string }, cb?: (text: string) => boolean | void): void;
  closeScanQrPopup?(): void;
  showPopup?(
    params: {
      title?: string;
      message: string;
      buttons?: Array<{ id?: string; type?: 'default' | 'ok' | 'close' | 'cancel' | 'destructive'; text?: string }>;
    },
    cb?: (id: string) => void,
  ): void;
  requestWriteAccess?(cb?: (granted: boolean) => void): void;
}

/* ------------------------------------------------------------------ */

export function getWebApp(): TgWebApp | null {
  if (typeof window === 'undefined') return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((window as any).Telegram?.WebApp as TgWebApp) ?? null;
}

/** true, когда реально запущены внутри Telegram (initData непустой). */
export function isTma(): boolean {
  const tg = getWebApp();
  return Boolean(tg && tg.initData);
}

/** Версионный гейт: фича есть и клиент её поддерживает. */
export function supports(minVersion: string): boolean {
  const tg = getWebApp();
  try {
    return Boolean(tg?.isVersionAtLeast(minVersion));
  } catch {
    return false;
  }
}
