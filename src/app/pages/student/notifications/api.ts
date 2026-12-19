import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Bildirishnomalar — mobil `notifications/domain/app_notification.dart` va
 * `data/notifications_repository.dart`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/notifications';

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const run = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
      Authorization: `Bearer ${accessToken}`,
    },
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

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  }
  return null;
}

function asDouble(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function parseUtcDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Ilova ishlov beradigan bildirishnoma turlari.
 *
 * Backend ro'yxati kengroq (`friend_accepted`, `achievement`, …); jonli
 * ma'lumotda ilova ishlata oladigan payload bilan faqat shu to'rttasi
 * uchraydi, qolgani oddiy xabar kartasi bo'lib chiqadi.
 */
export type NotificationKind =
  | 'competitionResult' | 'testInvite' | 'friendRequest'
  /** Xatolar bankining kunlik "N ta savol takrorlashga tayyor". */
  | 'reminder' | 'other';

export function parseKind(raw: string | null | undefined): NotificationKind {
  switch (raw?.toLowerCase().trim()) {
    case 'competition_result': return 'competitionResult';
    case 'test_invite_notification': return 'testInvite';
    case 'friend_request': return 'friendRequest';
    case 'test_reminder': return 'reminder';
    default: return 'other';
  }
}

/** Ro'yxat ustidagi bo'limlar. Ishlov berilmaydigan tur faqat "Barchasi" da. */
export type NotificationFilter = 'all' | 'invites' | 'competitions' | 'reminders';

export const FILTER_LABELS: Record<NotificationFilter, string> = {
  all: 'Barchasi',
  invites: 'Takliflar',
  competitions: 'Musobaqa',
  reminders: 'Takrorlash',
};

export function filterMatches(filter: NotificationFilter, kind: NotificationKind): boolean {
  switch (filter) {
    case 'all': return true;
    case 'invites': return kind === 'testInvite' || kind === 'friendRequest';
    case 'competitions': return kind === 'competitionResult';
    case 'reminders': return kind === 'reminder';
  }
}

/**
 * `GET /api/v1/notifications/` ning bitta qatori yoki
 * `/ws/notifications/{userId}` orqali kelgan freym.
 *
 * Push qilingan payloadda `is_read` va `created_at` bo'lmaydi, shuning uchun
 * socketdan kelgan bildirishnoma o'qilmagan deb olinadi va kelgan vaqti
 * bilan belgilanadi.
 */
export interface AppNotification {
  id: number;
  kind: NotificationKind;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
  actionType: string | null;
  payload: Record<string, unknown>;
  senderName: string | null;
  senderImage: string | null;
}

export function mapNotification(json: Record<string, unknown>): AppNotification {
  const sender = (json.sender && typeof json.sender === 'object')
    ? json.sender as Record<string, unknown>
    : {};
  const senderName = [asString(sender.first_name), asString(sender.last_name)]
    .filter((part): part is string => part !== null)
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ');

  return {
    id: asInt(json.id) ?? 0,
    kind: parseKind(asString(json.type)),
    title: asString(json.title) ?? '',
    message: asString(json.message) ?? '',
    // Socket freymida yo'q: yangi kelgan bildirishnoma o'qilmagan.
    isRead: 'is_read' in json ? json.is_read === true : false,
    createdAt: parseUtcDate(json.created_at) ?? new Date(),
    actionType: asString(json.action_type),
    payload: (json.payload && typeof json.payload === 'object')
      ? json.payload as Record<string, unknown>
      : {},
    senderName: senderName === '' ? null : senderName,
    senderImage: asString(sender.profile_image),
  };
}

/** Test taklifidagi sessiya kodi. */
export function sessionCodeOf(n: AppNotification): string | null {
  return asString(n.payload.session_code);
}

/** Do'stlik so'rovidagi foydalanuvchi id'si. */
export function friendIdOf(n: AppNotification): number | null {
  return asInt(n.payload.friend_id);
}

/** Musobaqa natijasidagi sessiya id'si. */
export function resultSessionIdOf(n: AppNotification): number | null {
  return asInt(n.payload.session_id);
}

/** Eslatmadagi takrorlashga tayyor savollar soni. */
export function dueCountOf(n: AppNotification): number | null {
  return asInt(n.payload.due);
}

/** Musobaqa natijasidagi test nomi. */
export function quizTitleOf(n: AppNotification): string | null {
  return asString(n.payload.quiz_title);
}

/** Musobaqa natijasidagi o'rin. */
export function rankOf(n: AppNotification): number | null {
  return asInt(n.payload.rank);
}

/** Musobaqa natijasidagi ball foizi. */
export function scorePercentOf(n: AppNotification): number | null {
  return asDouble(n.payload.score_percent);
}

/**
 * Kartadagi sarlavha. Server `competition_result` sarlavhalarini inglizcha
 * yozadi (`"Competition result"`), takliflarni esa "Quiz Session  taklif"
 * deb, shuning uchun bu ikkisi qat'iy o'zbekcha sarlavha oladi.
 */
export function displayTitle(n: AppNotification): string {
  if (n.kind === 'competitionResult') return 'Musobaqa natijasi';
  if (n.kind === 'testInvite') return 'Birgalikda test taklifi';
  return n.title;
}

/** O'rin yoki test nomi bo'lmagan musobaqa natijasining matni. */
export const COMPETITION_FALLBACK_MESSAGE =
  "Musobaqa natijangiz tayyor. Natijangiz va reytingni ko'rish uchun quyidagi tugmani bosing.";

/** `2-o'rin medali` — za'faron qutida. */
export function medalLabelOf(n: AppNotification): string | null {
  const rank = rankOf(n);
  return rank === null ? null : `${rank}-o‘rin medali`;
}

/** `Natija: 20%` — medal ostida. */
export function percentLabelOf(n: AppNotification): string | null {
  const percent = scorePercentOf(n);
  return percent === null ? null : `Natija: ${Math.round(percent)}%`;
}

interface PageResponse<T> {
  items?: T[];
  total?: number;
  pages?: number;
}

/** Bitta sahifa, yangisi birinchi. Oxiridagi slash shart (`307` bo'lmasa). */
export async function fetchNotifications(page = 1, size = 30): Promise<AppNotification[]> {
  const data = await call<PageResponse<Record<string, unknown>>>(`${BASE}/?page=${page}&size=${size}`);
  return (data.items ?? []).map(mapNotification);
}

/** Bitta bildirishnomani o'qilgan qiladi. */
export function markRead(id: number): Promise<void> {
  return call<void>(`${BASE}/${id}/read/`, { method: 'PATCH' });
}

/** Barchasini o'qilgan qiladi; javob — nechtasiga ta'sir qilgani. */
export async function markAllRead(): Promise<number> {
  const data = await call<unknown>(`${BASE}/read-all/`, { method: 'PATCH' });
  return asInt(data) ?? 0;
}

/** Do'stlik so'rovini qabul qiladi. Bu haqiqatan ham kontakt yaratadigan `GET`. */
export function acceptFriend(friendId: number): Promise<void> {
  return call<void>(`/api/v1/users/contact/create/${friendId}`);
}

/** Kodni katta harfga o'tkazadi va bo'shliqlarni olib tashlaydi. */
export function normalizeCode(raw: string): string {
  return raw.replace(/\s/g, '').toUpperCase();
}

/** Taklif kodi bo'yicha musobaqaga qo'shiladi; sessiya id'sini qaytaradi. */
export async function joinByCode(code: string): Promise<number> {
  const data = await call<Record<string, unknown>>('/api/v1/student/sessions/multiplayer/join/', {
    method: 'POST',
    body: JSON.stringify({ session_code: normalizeCode(code) }),
  });
  return asInt(data.id) ?? 0;
}
