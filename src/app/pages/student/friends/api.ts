import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Kontaktlar: do'stlar ro'yxati, foydalanuvchi qidiruvi va qo'shish —
 * mobil `friends/data/friends_repository.dart` va `domain/friend_models.dart`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/users';

async function call<T>(
  path: string, options: { method?: string; json?: unknown } = {},
): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const run = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      accept: 'application/json',
      ...(options.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${accessToken}`,
    },
    body: options.json !== undefined ? JSON.stringify(options.json) : undefined,
  });

  let response = await run(token);
  if (response.status === 401) {
    token = (await refreshStoredAuthToken())?.access_token ?? null;
    if (!token) throw new Error('Sessiya tugagan. Qayta kiring');
    response = await run(token);
  }
  if (!response.ok) {
    let detail: string | null = null;
    try {
      const body = await response.json() as { detail?: unknown };
      if (typeof body.detail === 'string') detail = body.detail;
    } catch { detail = null; }
    throw new Error(detail ?? `So'rov bajarilmadi: ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text === '' ? undefined : JSON.parse(text)) as T;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Kontakt va qidiruv endpointlari qaytaradigan foydalanuvchi. */
export interface UserBrief {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  /** Faqat `contact/list/` va `contact/suggestions/` da bor. */
  role: string | null;
  profileImage: string | null;
}

/** Ism maydonlari bo'sh bo'lsa username ga qaytadi. */
export function fullNameOf(user: UserBrief): string {
  const name = `${user.firstName} ${user.lastName}`.trim();
  return name === '' ? user.username : name;
}

/** `@username`, web ko'rsatgandek. */
export function handleOf(user: UserBrief): string {
  return user.username.startsWith('@') ? user.username : `@${user.username}`;
}

function mapUser(json: Record<string, unknown>): UserBrief {
  return {
    id: typeof json.id === 'number' ? json.id : 0,
    username: asString(json.username),
    firstName: asString(json.first_name),
    lastName: asString(json.last_name),
    role: typeof json.role === 'string' && json.role.trim() !== '' ? json.role : null,
    profileImage: typeof json.profile_image === 'string' && json.profile_image.trim() !== ''
      ? json.profile_image
      : null,
  };
}

/**
 * `GET /users/contact/list/` ning bitta qatori: `{id, friend}`.
 *
 * `id` — kontakt qatori, foydalanuvchi emas; qo'shish va yozishish
 * `friend.id` ni ishlatadi.
 */
export interface FriendContact {
  id: number;
  friend: UserBrief;
}

/**
 * `GET /users/search` yoki `contact/suggestions/` dan kelgan nomzod.
 *
 * API maydoni `contact_available` deb ataladi, bu teskarisidek o'qiladi;
 * backend `Contact` qatori mavjud bo'lganda uni `true` qiladi
 * (`user_repo.users_with_contact_status`), ya'ni faqat `false` ni qo'shsa
 * bo'ladi. `contact/suggestions/` maydonni umuman yubormaydi va faqat
 * kontakt bo'lmaganlarni qaytaradi — shuning uchun standart `false`.
 */
export interface UserSearchResult {
  user: UserBrief;
  isContact: boolean;
}

export interface Page<T> {
  items: T[];
  total: number;
  pages: number;
}

function mapPage<T>(
  data: { items?: unknown[]; total?: number; pages?: number },
  map: (row: Record<string, unknown>) => T,
): Page<T> {
  const rows = (data.items ?? [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object');
  return { items: rows.map(map), total: data.total ?? rows.length, pages: data.pages ?? 1 };
}

/** Kontaktlarning bitta sahifasi. Oxiridagi slash shart. */
export async function fetchFriends(
  { search, page = 1, size = 30 }: { search?: string; page?: number; size?: number } = {},
): Promise<Page<FriendContact>> {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (search) query.set('search', search);
  const data = await call<{ items?: unknown[]; total?: number; pages?: number }>(
    `${BASE}/contact/list/?${query}`,
  );
  return mapPage(data, (row) => ({
    id: typeof row.id === 'number' ? row.id : 0,
    friend: mapUser(
      (row.friend && typeof row.friend === 'object') ? row.friend as Record<string, unknown> : {},
    ),
  }));
}

/** Qidiruvga mos foydalanuvchilar, har biri kontaktmi yoki yo'qligi bilan. */
export async function searchUsers(
  { search, page = 1, size = 20 }: { search: string; page?: number; size?: number },
): Promise<Page<UserSearchResult>> {
  const query = new URLSearchParams({ search, page: String(page), size: String(size) });
  const data = await call<{ items?: unknown[]; total?: number; pages?: number }>(
    `${BASE}/search?${query}`,
  );
  return mapPage(data, (row) => ({
    user: mapUser(row),
    isContact: row.contact_available === true,
  }));
}

/**
 * Hali hech narsa yozilmaganda qo'shiladiganlar. Qatorlarda
 * `contact_available` maydoni yo'q, lekin endpoint faqat kontakt
 * bo'lmaganlarni qaytaradi.
 */
export async function fetchSuggestions(
  { page = 1, size = 20 }: { page?: number; size?: number } = {},
): Promise<Page<UserSearchResult>> {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  const data = await call<{ items?: unknown[]; total?: number; pages?: number }>(
    `${BASE}/contact/suggestions/?${query}`,
  );
  return mapPage(data, (row) => ({ user: mapUser(row), isContact: row.contact_available === true }));
}

/** Kontaktlarga qo'shadi. Bu haqiqatan ham qator yaratadigan `GET`. */
export function addContact(friendId: number): Promise<void> {
  return call<void>(`${BASE}/contact/create/${friendId}`);
}

/**
 * Shaxsiy chatni ochadi (bo'lmasa yaratadi) va uning id'sini qaytaradi.
 *
 * `POST /chats/private` — chat marshruti `/api/v1` prefiksisiz ulangan
 * (`app/main.py`: `include_router(base_chat_router)`).
 */
export async function openPrivateChat(friendId: number): Promise<number> {
  const data = await call<Record<string, unknown>>('/chats/private', {
    method: 'POST',
    json: { target_user_id: friendId },
  });
  return typeof data?.id === 'number' ? data.id : 0;
}
