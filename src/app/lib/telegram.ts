/**
 * Telegram Mini App muhiti (`PLAN.md`, 7-bo'lim).
 *
 * Bitta build ikki rejimda ishlaydi: oddiy brauzerda va Telegram ichida.
 * SDK (`index.html`) brauzerda ham yuklanadi va `window.Telegram.WebApp` ni
 * yaratadi, shuning uchun obyektning o'zi emas, `initData` belgi bo'ladi —
 * u brauzerda doim bo'sh. Istisno — `isTelegramWindow()`.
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
  platform: string;
  isVersionAtLeast: (version: string) => boolean;
  ready: () => void;
  expand: () => void;
  requestFullscreen: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setBottomBarColor: (color: string) => void;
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

/** Telegram foydalanuvchini tanitgan: ilova o'zi kira oladi. */
export function isTelegram(): boolean {
  return getTelegramInitData() !== '';
}

/**
 * Sahifa Telegram oynasida turibdimi — foydalanuvchi noma'lum bo'lsa ham.
 *
 * Klaviatura tugmasidan ("🚀 Ilovaga kirish") ochilganda Telegram `initData`
 * bermaydi: o'zi kirish ishlamaydi (`isTelegram()` — `false`), lekin mavzu,
 * to'liq ekran va "Orqaga" tugmasi baribir Telegramniki bo'lishi kerak.
 * Brauzerda SDK `platform` ni `unknown` qoldiradi.
 */
export function isTelegramWindow(): boolean {
  return isTelegram() || (window.Telegram?.WebApp?.platform ?? 'unknown') !== 'unknown';
}

/** SDK obyekti — faqat Telegram oynasida, brauzerda `null`. */
export function getTelegramApp(): TelegramWebApp | null {
  return isTelegramWindow() ? window.Telegram?.WebApp ?? null : null;
}

/**
 * Oynani butun ekranga ochadi: Telegramning sarlavhasi yo'qoladi, o'rnida
 * faqat suzuvchi tugmalari qoladi (ularning joyi — `--r-safe-top`).
 *
 * Faqat telefonda: kompyuterda bu butun monitorni egallab olardi. Eski
 * Telegramda (Bot API 8.0 dan oldin) oyna avvalgidek sarlavhali qoladi.
 */
export function openTelegramFullscreen() {
  const app = getTelegramApp();
  if (!app) return;
  app.expand();
  if (['android', 'android_x', 'ios'].includes(app.platform) && app.isVersionAtLeast('8.0')) {
    app.requestFullscreen();
  }
}

/**
 * Tizim qatorlarini sahifa rangiga moslaydi. To'liq ekranda soat va batareya
 * belgilarining och yoki to'q bo'lishini ham Telegram shu ranglardan tanlaydi.
 */
export function setTelegramBars(top: string, bottom: string) {
  const app = getTelegramApp();
  if (!app) return;
  // Bot API 6.9 dan oldin sarlavhaga ixtiyoriy rang berib bo'lmaydi.
  if (app.isVersionAtLeast('6.9')) {
    app.setHeaderColor(top);
    app.setBackgroundColor(bottom);
  }
  if (app.isVersionAtLeast('7.10')) app.setBottomBarColor(bottom);
}

/** Faqat ko'rsatish va solishtirish uchun: imzoni backend tekshiradi. */
export function getTelegramUser(): TelegramUser | null {
  return window.Telegram?.WebApp?.initDataUnsafe?.user ?? null;
}
