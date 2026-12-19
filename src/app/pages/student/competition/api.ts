import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Musobaqa sessiyalari: yaratish, qo'shilish, xona, taklif, boshlash,
 * chiqish — mobil `competition/data/competition_repository.dart` va
 * `domain/competition_models.dart`.
 *
 * Yo'llar (oxiridagi slashlar bilan) jonli OpenAPI ga aynan mos.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/sessions/multiplayer';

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

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** Smenasiz kelgan qiymat Toshkent vaqti deb o'qiladi — mobil `parseTashkentDate`. */
function parseTashkentDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}+05:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Kutish xonasi va o'yin uchun sessiya ma'lumoti. */
export interface RoomInfo {
  sessionId: number;
  quizId: number;
  quizName: string | null;
  subjectName: string | null;
  hostId: number;
  joinCode: string;
  /** `waiting | running | finished`. */
  status: string;
  /** Vaqt cheklovi yo'q bo'lsa null. */
  durationMinutes: number | null;
  questionsCount: number;
  startedAt: Date | null;
  deadlineAt: Date | null;
  finishedAt: Date | null;
  /** Chaqiruvchining qatnashchi id'si (chiqish va savol tartibi uchun). */
  currentParticipantId: number | null;
}

function mapInfo(json: Record<string, unknown>): RoomInfo {
  return {
    sessionId: asInt(json.session_id) ?? 0,
    quizId: asInt(json.quiz_id) ?? 0,
    quizName: asString(json.quiz_name),
    subjectName: asString(json.subject_name),
    hostId: asInt(json.host_id) ?? 0,
    joinCode: asString(json.join_code) ?? '',
    status: (asString(json.status) ?? 'running').toLowerCase(),
    durationMinutes: asInt(json.duration_minutes),
    questionsCount: asInt(json.questions_count) ?? 0,
    startedAt: parseTashkentDate(json.started_at),
    deadlineAt: parseTashkentDate(json.deadline_at),
    finishedAt: parseTashkentDate(json.finished_at),
    currentParticipantId: asInt(json.current_participant_id),
  };
}

/**
 * Xonadagi qatnashchining jonli holati.
 *
 * Backend qatnashchini hech qachon o'chirmaydi: chiqish faqat holatni
 * `disconnected` ga aylantiradi va qator `participants/` da qolaveradi,
 * shuning uchun "hali shu yerda" bilan "chiqib ketgan" ni xonaning o'zi
 * ajratishi kerak.
 */
export type ParticipantStatus = 'joined' | 'ready' | 'disconnected' | 'finished';

export function parseStatus(raw: string | null | undefined): ParticipantStatus {
  switch (raw?.toLowerCase().trim()) {
    case 'ready': return 'ready';
    case 'disconnected': return 'disconnected';
    case 'finished': return 'finished';
    default: return 'joined';
  }
}

/** Qatnashchi hali xonada sanaladimi. */
export function isPresent(status: ParticipantStatus): boolean {
  return status !== 'disconnected';
}

export const STATUS_LABELS: Record<ParticipantStatus, string> = {
  ready: 'Tayyor',
  disconnected: 'Chiqib ketdi',
  finished: 'Yakunladi',
  joined: 'Kutilmoqda',
};

/** `GET /multiplayer/{id}/participants/` ning bitta qatori. */
export interface SessionParticipant {
  participantId: number;
  userId: number;
  nickname: string;
  isHost: boolean;
  status: ParticipantStatus;
  firstName: string | null;
  lastName: string | null;
  profileImage: string | null;
  joinedAt: Date | null;
}

/** To'liq ism, bo'sh bo'lsa nickname ga qaytadi. */
export function displayNameOf(p: SessionParticipant): string {
  const name = [p.firstName, p.lastName]
    .filter((part): part is string => typeof part === 'string')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ');
  return name === '' ? p.nickname : name;
}

function mapParticipant(json: Record<string, unknown>): SessionParticipant {
  return {
    participantId: asInt(json.participant_id) ?? 0,
    userId: asInt(json.user_id) ?? 0,
    nickname: asString(json.nickname) ?? '',
    isHost: json.is_host === true,
    status: parseStatus(asString(json.participant_status)),
    firstName: asString(json.first_name),
    lastName: asString(json.last_name),
    profileImage: asString(json.profile_image),
    joinedAt: parseTashkentDate(json.joined_at),
  };
}

/** `participant_joined` socket payloadidan qatnashchi yig'adi. */
export function participantFromEvent(data: Record<string, unknown>): SessionParticipant {
  return {
    participantId: asInt(data.participant_id) ?? 0,
    userId: asInt(data.user_id) ?? 0,
    nickname: asString(data.nickname) ?? '',
    isHost: data.is_host === true,
    status: parseStatus(asString(data.status)),
    firstName: asString(data.first_name),
    lastName: asString(data.last_name),
    profileImage: asString(data.profile_image),
    joinedAt: parseTashkentDate(data.joined_at),
  };
}

/**
 * Xona socketi `/ws/quiz/sessions/{id}` yuboradigan hodisalar.
 *
 * Backendning o'z imlosi bir xil emas, shuning uchun `participant_ready`
 * (manba shuni tarqatadi) ham, `participant_read` (ilgari jonli yozib
 * olingan) ham bir xil hodisaga tushadi.
 */
export type RoomEvent =
  | 'participantJoined' | 'participantReady' | 'participantReconnected'
  | 'participantDisconnected' | 'sessionStarted' | 'sessionFinished'
  | 'chatMessage' | 'unknown';

export function parseRoomEvent(raw: string | null | undefined): RoomEvent {
  switch (raw) {
    case 'participant_joined': return 'participantJoined';
    case 'participant_ready':
    case 'participant_read': return 'participantReady';
    case 'participant_reconnected': return 'participantReconnected';
    case 'participant_disconnected': return 'participantDisconnected';
    case 'session_started': return 'sessionStarted';
    case 'session_finished': return 'sessionFinished';
    case 'chat_message': return 'chatMessage';
    default: return 'unknown';
  }
}

/**
 * Xona chatining bitta xabari (`chat_message`).
 *
 * Server ularni faqat uzatadi: hech narsa saqlanmaydi, ya'ni o'quvchi
 * xonada bo'lgan paytida aytilganini ko'radi. Payload yuboruvchini nomlaydi
 * (`user_info.first_name`, `last_name`, `avatar_url`), lekin foydalanuvchi
 * id'sini olib yurmaydi.
 */
export interface RoomChatMessage {
  /** Mahalliy, o'suvchi; server hech narsa yubormaydi. */
  id: number;
  sender: string;
  text: string;
  at: Date;
  avatarUrl: string | null;
  /** Shu brauzerdan yuborilgan. */
  mine: boolean;
}

/** `chat_message` payloadini o'qiydi; matnsiz bo'lsa null. */
export function chatFromEvent(
  data: Record<string, unknown>, id: number, at: Date,
): RoomChatMessage | null {
  const text = asString(data.message)?.trim() ?? '';
  if (text === '') return null;
  const user = (data.user_info && typeof data.user_info === 'object')
    ? data.user_info as Record<string, unknown>
    : {};
  const sender = [asString(user.first_name), asString(user.last_name)]
    .filter((part): part is string => typeof part === 'string')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ');
  return {
    id,
    sender: sender === '' ? 'O‘quvchi' : sender,
    text,
    at,
    avatarUrl: asString(user.avatar_url),
    mine: false,
  };
}

/** Klient ruxsat beradigan eng qisqa va eng uzoq musobaqa. */
export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;
export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 100;
export const PARTICIPANT_PRESETS = [2, 4, 6, 10, 20];
export const DURATION_PRESETS = [10, 20, 30, 45, 60];
/** Ikkala sozlama ham ishlaydigan holatda boshlanadi — ekranda bitta qaror qoladi. */
export const DEFAULT_PARTICIPANTS = 4;
export const DEFAULT_MINUTES = 30;

/** Backenddagi qo'shilish kodining uzunligi (`generate_join_code` — 6 belgi). */
export const JOIN_CODE_LENGTH = 6;

/**
 * Musobaqa yaratadi va xona ma'lumotini qaytaradi.
 *
 * `201` javobida `quiz_name` va `subject_name` bo'sh qoladi, shuning uchun
 * chaqiruvchi xona sarlavhasini ko'rsatishdan oldin [fetchInfo] bilan
 * yangilashi kerak.
 */
export async function createCompetition(
  { quizId, durationMinutes, maxParticipants }: {
    quizId: number;
    durationMinutes: number;
    maxParticipants?: number;
  },
): Promise<RoomInfo> {
  const data = await call<Record<string, unknown>>(`${BASE}/create/`, {
    method: 'POST',
    json: {
      quiz_id: quizId,
      duration_minutes: Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, durationMinutes)),
      ...(maxParticipants === undefined ? {} : { max_participants: maxParticipants }),
    },
  });
  return mapInfo(data);
}

/** Yozilgan kodni katta harfga o'tkazadi va bo'shliqlarni olib tashlaydi. */
export function normalizeCode(raw: string): string {
  return raw.replace(/\s/g, '').toUpperCase();
}

/**
 * Kod bo'yicha qo'shiladi va sessiya id'sini qaytaradi.
 *
 * Backend kodni **katta-kichik harfni farqlab** solishtiradi, shuning uchun
 * u har chaqiruv joyida emas, shu yerda to'g'rilanadi.
 */
export async function joinByCode(code: string): Promise<number> {
  const data = await call<Record<string, unknown>>(`${BASE}/join/`, {
    method: 'POST',
    json: { session_code: normalizeCode(code) },
  });
  return asInt(data.id) ?? 0;
}

/** Xona sarlavhasi ma'lumoti (test nomi, kod, holat, qatnashchi id'si). */
export async function fetchInfo(sessionId: number): Promise<RoomInfo> {
  return mapInfo(await call<Record<string, unknown>>(`${BASE}/${sessionId}/info/`));
}

/** Qo'shilganlarning hammasi, chiqib ketganlar ham. */
export async function fetchParticipants(sessionId: number): Promise<SessionParticipant[]> {
  const data = await call<{ items?: unknown[] }>(
    `${BASE}/${sessionId}/participants/?page=1&size=100`,
  );
  return (data.items ?? [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map(mapParticipant);
}

/** Faqat xona egasi: sessiyani boshlaydi, bu `session_started` ni tarqatadi. */
export async function startSession(sessionId: number): Promise<void> {
  await call<unknown>(`${BASE}/${sessionId}/start/`, { method: 'POST' });
}

/** Xonadan chiqadi. Qatnashchi o'chirilmaydi, `disconnected` deb belgilanadi. */
export async function leaveSession(sessionId: number, participantId: number): Promise<void> {
  await call<unknown>(`${BASE}/leave/`, {
    method: 'POST',
    json: { session_id: sessionId, participant_id: participantId },
  });
}

/** Taklif bildirishnomasini yuboradi. `session_code` — majburiy query parametri. */
export async function invite(
  { sessionId, joinCode, recipientId }: {
    sessionId: number;
    joinCode: string;
    recipientId: number;
  },
): Promise<void> {
  await call<unknown>(
    `${BASE}/${sessionId}/invite/?session_code=${encodeURIComponent(joinCode)}`,
    { method: 'POST', json: { recipient_id: recipientId } },
  );
}

/** Taklif qilsa bo'ladigan kontakt. */
export interface InvitableContact {
  userId: number;
  username: string;
  fullName: string;
  profileImage: string | null;
}

/** Taklif qilinadigan kontaktlar (o'quvchining do'stlari). */
export async function fetchContacts(search?: string): Promise<InvitableContact[]> {
  const query = new URLSearchParams({ page: '1', size: '100' });
  if (search) query.set('search', search);
  const data = await call<{ items?: unknown[] }>(`/api/v1/users/contact/list/?${query}`);
  return (data.items ?? [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row) => {
      const friend = (row.friend && typeof row.friend === 'object')
        ? row.friend as Record<string, unknown>
        : row;
      const name = [asString(friend.first_name), asString(friend.last_name)]
        .filter((part): part is string => typeof part === 'string')
        .map((part) => part.trim())
        .filter((part) => part !== '')
        .join(' ');
      const username = asString(friend.username) ?? '';
      return {
        userId: asInt(friend.id) ?? 0,
        username,
        fullName: name === '' ? username : name,
        profileImage: asString(friend.profile_image),
      };
    });
}
