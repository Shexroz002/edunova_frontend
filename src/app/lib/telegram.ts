/**
 * Telegram Mini App muhiti (`PLAN.md`, 7-bo'lim).
 *
 * Bitta build ikki rejimda ishlaydi: oddiy brauzerda va Telegram ichida.
 * SDK (`index.html`) brauzerda ham yuklanadi va `window.Telegram.WebApp` ni
 * yaratadi, shuning uchun obyektning o'zi emas, `initData` belgi bo'ladi —
 * u faqat Telegram ochgan sahifada bo'sh emas.
 */

export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: { user?: TelegramUser };
  ready: () => void;
  expand: () => void;
  BackButton: { show: () => void; hide: () => void; onClick: (handler: () => void) => void };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

/** Telegram imzolagan satr; brauzerda bo'sh. */
export function getTelegramInitData(): string {
  return window.Telegram?.WebApp?.initData ?? '';
}

export function isTelegram(): boolean {
  return getTelegramInitData() !== '';
}

/** SDK obyekti — faqat Telegram ichida, brauzerda `null`. */
export function getTelegramApp(): TelegramWebApp | null {
  return isTelegram() ? window.Telegram?.WebApp ?? null : null;
}

/** Faqat ko'rsatish va solishtirish uchun: imzoni backend tekshiradi. */
export function getTelegramUser(): TelegramUser | null {
  return window.Telegram?.WebApp?.initDataUnsafe?.user ?? null;
}
