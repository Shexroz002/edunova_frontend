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

export function persistAuthSession(data: LoginResponse | (RefreshResponse & { user?: AuthUser })) {
  const current = getStoredAuthSession();

  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      token_type: data.token_type,
      user: 'user' in data ? data.user ?? current?.user ?? null : current?.user ?? null,
    }),
  );
}

let refreshInFlight: Promise<RefreshResponse | null> | null = null;

async function performTokenRefresh(): Promise<RefreshResponse | null> {
  const session = getStoredAuthSession();
  if (!session?.refresh_token) return null;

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
  if (!session?.access_token) return null;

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
