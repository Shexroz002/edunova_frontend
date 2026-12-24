import { getTelegramInitData, getTelegramUser, isTelegram } from './telegram';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
export const AUTH_STORAGE_KEY = 'teacher_dashboard_auth';

export interface AuthUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  role: string | null;
  profile_image: string | null;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RefreshResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export type AppUserRole = 'teacher' | 'schoolboy' | null;

interface StoredAuthSession {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser | null;
  /** Sessiya Telegram orqali ochilgan bo'lsa — kimning hisobidan. */
  telegram_id?: number;
}

/** `POST /api/v1/bot/auth/`. Eski backend `refresh_token` ni qaytarmaydi. */
interface TelegramAuthResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  user_id: number;
}

export function normalizeUserRole(role: string | null | undefined): AppUserRole {
  const value = typeof role === 'string' ? role.trim().toLowerCase() : '';

  if (value === 'teacher') return 'teacher';
  if (value === 'schoolboy' || value === 'student' || value === 'pupil') return 'schoolboy';

  return null;
}

export function getStoredUserRole(): AppUserRole {
  return normalizeUserRole(getStoredAuthSession()?.user?.role);
}

export function getDefaultRouteForRole(role: string | null | undefined) {
  const normalizedRole = normalizeUserRole(role);

  if (normalizedRole === 'schoolboy') {
    return '/student';
  }

  return '/';
}

export function clearStoredAuthSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export function getStoredAuthSession(): StoredAuthSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as StoredAuthSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function persistAuthSession(
  data: (LoginResponse | (RefreshResponse & { user?: AuthUser })) & { telegram_id?: number },
) {
  const current = getStoredAuthSession();
  // To'liq kirish (`user` bilan) egani almashtiradi, yangilash esa saqlaydi.
  const isLogin = 'user' in data && data.user !== undefined;

  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      token_type: data.token_type,
      user: 'user' in data ? data.user ?? current?.user ?? null : current?.user ?? null,
      telegram_id: isLogin ? data.telegram_id : current?.telegram_id,
    }),
  );
}

class TelegramAuthError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** `initData` ni oddiy login beradigan tokenga almashtiradi va saqlaydi. */
async function authenticateWithTelegram(): Promise<RefreshResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/bot/auth/`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ init_data: getTelegramInitData() }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: unknown } | null;
    throw new TelegramAuthError(
      typeof body?.detail === 'string' ? body.detail : `Kirishda xatolik: ${response.status}`,
      response.status,
    );
  }

  const data: TelegramAuthResponse = await response.json();
  const telegramUser = getTelegramUser();
  const tokens: RefreshResponse = {
    access_token: data.access_token,
    refresh_token: data.refresh_token ?? '',
    token_type: data.token_type,
  };

  persistAuthSession({
    ...tokens,
    telegram_id: telegramUser?.id,
    user: {
      id: data.user_id,
      username: telegramUser?.username ?? '',
      first_name: telegramUser?.first_name ?? '',
      last_name: telegramUser?.last_name ?? '',
      // Backend bu yo'ldan faqat o'quvchini kiritadi, boshqasiga 403 beradi.
      role: 'schoolboy',
      profile_image: null,
    },
  });

  return tokens;
}

/**
 * Mini App ochilganda bir marta chaqiriladi.
 *
 * Saqlangan sessiya bo'lsa ham har safar qaytadan kiriladi: bitta qurilmada
 * Telegram hisobi almashgan bo'lishi mumkin. `initData` 1 soatdan keyin
 * eskiradi, shuning uchun sahifa kechroq qayta yuklansa kirish rad etiladi —
 * bunda, yoki tarmoq uzilganda, aynan shu odamning saqlangan sessiyasi
 * bilan davom etiladi.
 */
export async function startTelegramSession(): Promise<void> {
  try {
    await authenticateWithTelegram();
  } catch (error) {
    const refused = error instanceof TelegramAuthError && error.status === 403;
    const telegramId = getTelegramUser()?.id;
    const isSamePerson = telegramId !== undefined
      && getStoredAuthSession()?.telegram_id === telegramId;

    if (!refused && isSamePerson && await getValidAccessToken()) return;

    // Tarmoq xatosida o'z sessiyasi qoladi: "Qayta urinish" uni ishlatadi.
    if (refused || !isSamePerson) clearStoredAuthSession();
    throw error;
  }
}

let refreshInFlight: Promise<RefreshResponse | null> | null = null;

/**
 * Telegramda login sahifasi yo'q, shuning uchun refresh token bo'lmasa yoki
 * rad etilsa, o'quvchini test o'rtasida chiqarib yubormay, `initData` bilan
 * jimgina qayta kiriladi. Bu faqat zaxira yo'l: backend `initData` ni
 * 1 soatdan keyin qabul qilmaydi (`webapp_auth.py`).
 */
async function reauthenticateWithTelegram(): Promise<RefreshResponse> {
  try {
    return await authenticateWithTelegram();
  } catch (error) {
    if (error instanceof TelegramAuthError && (error.status === 401 || error.status === 403)) {
      clearStoredAuthSession();
    }
    throw error;
  }
}

async function performTokenRefresh(): Promise<RefreshResponse | null> {
  const session = getStoredAuthSession();
  if (!session?.refresh_token) {
    return isTelegram() ? reauthenticateWithTelegram() : null;
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh/`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      refresh_token: session.refresh_token,
    }),
  });

  if (!response.ok) {
    if (isTelegram()) return reauthenticateWithTelegram();
    clearStoredAuthSession();
    throw new Error(`Tokenni yangilashda xatolik: ${response.status}`);
  }

  const data: RefreshResponse = await response.json();
  persistAuthSession(data);
  return data;
}

/**
 * Har bir sahifa bir nechta so'rovni parallel yuboradi. Ular bir vaqtda
 * yangilashga urinsa, refresh token rotatsiyasida bir-birining tokenini
 * bekor qiladi va foydalanuvchi sababsiz tizimdan chiqib ketadi.
 * Shuning uchun bir vaqtning o'zidagi barcha chaqiruvlar bitta so'rovni
 * baham ko'radi.
 */
export function refreshStoredAuthToken(): Promise<RefreshResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = performTokenRefresh().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

function readAccessTokenExpiry(accessToken: string): number {
  try {
    const payload = JSON.parse(atob(accessToken.split('.')[1] ?? ''));
    return typeof payload?.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export async function getValidAccessToken() {
  const session = getStoredAuthSession();
  if (!session?.access_token) {
    // Brauzerda bu "tizimga kirilmagan" degani. Telegramda login sahifasi
    // yo'q, shuning uchun so'rovning o'zi qayta kiradi.
    if (!isTelegram()) return null;
    return refreshStoredAuthToken().then((data) => data?.access_token ?? null, () => null);
  }

  const expiresAt = readAccessTokenExpiry(session.access_token);

  // expiresAt = 0 => muddatni o'qib bo'lmadi. Tokenni o'zini qaytaramiz,
  // 401 kelsa chaqiruvchi baribir yangilashga uradi.
  if (!expiresAt || expiresAt - Date.now() > 60_000) {
    return session.access_token;
  }

  try {
    const refreshed = await refreshStoredAuthToken();
    return refreshed?.access_token ?? null;
  } catch {
    // Yangilash muvaffaqiyatsiz: sessiya allaqachon tozalangan.
    // Muddati o'tgan tokenni qaytarish o'rniga null qaytaramiz.
    return null;
  }
}
