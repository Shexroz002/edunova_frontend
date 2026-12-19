import { useEffect, useState } from 'react';
import { getValidAccessToken, refreshStoredAuthToken } from './auth';

/**
 * Joriy foydalanuvchi profili.
 *
 * Sidebar, yuqori panel va sahifalarning o'zi bir xil ma'lumotni so'raydi —
 * ilgari har biri alohida `/auth/me/` chaqirardi va bitta sahifada 3-5 ta
 * bir xil so'rov ketardi. Shuning uchun natija modul darajasida keshlanadi
 * va bir vaqtda kelgan chaqiruvlar bitta so'rovni baham ko'radi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

export interface CurrentUserSubject {
  id: number | null;
  subject: {
    id: number | null;
    name: string | null;
    type: string | null;
    icon: string | null;
  } | null;
}

/** `/auth/me/` to'liq javobi. Maydonlar rolga qarab bo'sh kelishi mumkin. */
export interface CurrentUser {
  id: number | null;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  role: string | null;
  profile_image: string | null;
  email?: string | null;
  phone_number?: string | null;
  school_name?: string | null;
  education_level?: string | null;
  subjects?: CurrentUserSubject[] | null;
}

export interface DisplayProfile {
  fullName: string;
  roleLabel: string;
  profileImage: string | null;
}

/** Sidebar va yuqori panel bir xil ko'rinishni ishlatadi. */
export function toDisplayProfile(user: CurrentUser): DisplayProfile {
  const firstName = user.first_name?.trim() ?? '';
  const lastName = user.last_name?.trim() ?? '';

  return {
    fullName: `${firstName} ${lastName}`.trim() || user.username || 'Foydalanuvchi',
    roleLabel: user.role === 'teacher' ? "O'qituvchi" : 'Foydalanuvchi',
    profileImage: user.profile_image ?? null,
  };
}

let cachedUser: CurrentUser | null = null;
let inFlight: Promise<CurrentUser> | null = null;

async function requestCurrentUser(): Promise<CurrentUser> {
  let token = await getValidAccessToken();
  if (!token) {
    throw new Error('Tizimga qayta kiring');
  }

  const makeRequest = (accessToken: string) => fetch(`${API_BASE_URL}/api/v1/auth/me/`, {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  let response = await makeRequest(token);

  if (response.status === 401) {
    const refreshed = await refreshStoredAuthToken();
    token = refreshed?.access_token ?? null;
    if (!token) {
      throw new Error('Sessiya tugagan. Qayta kiring');
    }
    response = await makeRequest(token);
  }

  if (!response.ok) {
    throw new Error(`Profilni olishda xatolik: ${response.status}`);
  }

  return response.json() as Promise<CurrentUser>;
}

function startRequest(): Promise<CurrentUser> {
  const promise = requestCurrentUser().then((user) => {
    cachedUser = user;
    return user;
  });

  inFlight = promise;

  // Faqat o'zi boshlagan so'rovni tozalaydi: `force` bilan yangisi
  // boshlangan bo'lsa, eskisi uni o'chirib yubormasligi kerak.
  void promise.catch(() => undefined).then(() => {
    if (inFlight === promise) {
      inFlight = null;
    }
  });

  return promise;
}

export function getCachedCurrentUser() {
  return cachedUser;
}

export function fetchCurrentUser({ force = false }: { force?: boolean } = {}): Promise<CurrentUser> {
  if (force) {
    cachedUser = null;
    return startRequest();
  }

  if (cachedUser) return Promise.resolve(cachedUser);

  return inFlight ?? startRequest();
}

/** Tizimdan chiqishda chaqiriladi — keyingi foydalanuvchi eskisini ko'rmasligi uchun. */
export function clearCurrentUserCache() {
  cachedUser = null;
  inFlight = null;
}

export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(getCachedCurrentUser);
  const [loading, setLoading] = useState(() => getCachedCurrentUser() === null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    fetchCurrentUser()
      .then((data) => {
        if (cancelled) return;
        setUser(data);
        setError('');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Profilni yuklab bo'lmadi");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading, error };
}
