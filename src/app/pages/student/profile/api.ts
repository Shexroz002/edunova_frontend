import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import type { CurrentUser } from '../../../lib/currentUser';

/**
 * Profilni tahrirlash — mobil `profile/data/profile_repository.dart` va
 * `profile/domain/profile_edit.dart`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

interface CallOptions {
  method?: string;
  body?: BodyInit;
  json?: unknown;
}

/** Maydonga bog'langan server xatolari bilan birga keladigan xato. */
export class ApiError extends Error {
  constructor(message: string, readonly fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
  }
}

async function call<T>(path: string, options: CallOptions = {}): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new ApiError('Tizimga qayta kiring');

  const run = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      accept: 'application/json',
      ...(options.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${accessToken}`,
    },
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  let response = await run(token);
  if (response.status === 401) {
    token = (await refreshStoredAuthToken())?.access_token ?? null;
    if (!token) throw new ApiError('Sessiya tugagan. Qayta kiring');
    response = await run(token);
  }
  if (!response.ok) throw await describe(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text === '' ? undefined : JSON.parse(text)) as T;
}

/**
 * FastAPI xatosini o'zbekcha xabar va maydon xatolariga aylantiradi.
 *
 * `422` da `detail` — `[{loc, msg}]` ro'yxati, shuning uchun har maydon
 * o'z qatorining ostida ko'rsatiladi.
 */
async function describe(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try { body = await response.json(); } catch { body = null; }

  const detail = (body && typeof body === 'object')
    ? (body as { detail?: unknown }).detail
    : null;

  if (typeof detail === 'string') return new ApiError(detail);

  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    const messages: string[] = [];
    for (const item of detail) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { loc?: unknown; msg?: unknown };
      const message = typeof row.msg === 'string' ? row.msg : null;
      if (!message) continue;
      messages.push(message);
      const loc = Array.isArray(row.loc) ? row.loc : [];
      const name = loc.length > 0 ? String(loc[loc.length - 1]) : null;
      if (name && !(name in fields)) fields[name] = message;
    }
    return new ApiError(messages[0] ?? `So'rov bajarilmadi: ${response.status}`, fields);
  }

  return new ApiError(`So'rov bajarilmadi: ${response.status}`);
}

/**
 * Backenddagi `EducationLevel` qabul qiladigan o'n ikkita qiymat.
 *
 * Boshqasi `422` bilan rad etiladi (jonli tekshirilgan: `12-sinf`).
 */
export const EDUCATION_LEVELS = [
  '1-sinf', '2-sinf', '3-sinf', '4-sinf', '5-sinf', '6-sinf',
  '7-sinf', '8-sinf', '9-sinf', '10-sinf', '11-sinf', 'Universitet',
];

/** Tahrirlash formasi ushlab turadigan qiymatlar. */
export interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  school: string;
  /** [EDUCATION_LEVELS] dan biri yoki tanlanmagan bo'lsa bo'sh. */
  educationLevel: string;
  subjectIds: Set<number>;
}

export function formOf(user: CurrentUser): ProfileForm {
  return {
    firstName: user.first_name ?? '',
    lastName: user.last_name ?? '',
    email: user.email ?? '',
    phone: user.phone_number ?? '',
    school: user.school_name ?? '',
    educationLevel: user.education_level ?? '',
    subjectIds: new Set(
      (user.subjects ?? [])
        .map((row) => row.subject?.id ?? row.id)
        .filter((id): id is number => typeof id === 'number'),
    ),
  };
}

function sameSubjects(a: ProfileForm, b: ProfileForm): boolean {
  if (a.subjectIds.size !== b.subjectIds.size) return false;
  for (const id of a.subjectIds) if (!b.subjectIds.has(id)) return false;
  return true;
}

/**
 * `Ism`, `Familiya` va, to'ldirilgan bo'lsa, to'g'ri yozilgan email.
 *
 * Backend ikkala ism uchun 2–50 belgi talab qiladi va bo'sh email satrini
 * `422` bilan rad etadi — ikkalasi ham shu yerda tekshiriladi, shunda
 * foydalanuvchi pydantic xabari o'rniga o'zbekcha matn ko'radi.
 */
export function validateForm(form: ProfileForm): string | null {
  if (form.firstName.trim().length < 2) return "Ism kamida 2 ta belgidan iborat bo'lsin";
  if (form.lastName.trim().length < 2) return "Familiya kamida 2 ta belgidan iborat bo'lsin";
  const mail = form.email.trim();
  if (mail !== '' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
    return "Email noto'g'ri kiritilgan";
  }
  return null;
}

/**
 * Maydonlarning qanchasi to'ldirilgani — web'dagi "Profil to'ldirish"
 * chizig'i kabi. Web avatarni ham sanaydi, forma esa unga egalik qilmaydi.
 */
export function completionPercent(form: ProfileForm, hasAvatar: boolean): number {
  const filled = [
    hasAvatar,
    form.firstName.trim() !== '',
    form.lastName.trim() !== '',
    form.email.trim() !== '',
    form.phone.trim() !== '',
    form.school.trim() !== '',
    form.subjectIds.size > 0,
  ].filter(Boolean).length;
  return Math.round((filled * 100) / 7);
}

/**
 * `PUT /api/v1/users/{id}/` qabul qiladigan maydonlar.
 *
 * Faqat foydalanuvchi o'zgartirgani yuboriladi: backend
 * `model_dump(exclude_unset=True)` qo'llaydi, ya'ni yuborilmagan maydon o'z
 * qiymatini saqlaydi, aniq `null` esa uni tozalaydi.
 */
export interface ProfilePatch {
  first_name?: string;
  last_name?: string;
  email?: string | null;
  phone_number?: string | null;
  school_name?: string | null;
  education_level?: string | null;
  subject_ids?: number[];
}

/** Bo'sh matn `null` ga aylanadi — maydon shunday tozalanadi. */
function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** [before] va [after] farqini yig'adi; o'zgarmagan maydon so'rovga kirmaydi. */
export function diffPatch(before: ProfileForm, after: ProfileForm): ProfilePatch {
  const patch: ProfilePatch = {};
  if (after.firstName !== before.firstName) patch.first_name = after.firstName.trim();
  if (after.lastName !== before.lastName) patch.last_name = after.lastName.trim();
  if (after.email !== before.email) patch.email = orNull(after.email);
  if (after.phone !== before.phone) patch.phone_number = orNull(after.phone);
  if (after.school !== before.school) patch.school_name = orNull(after.school);
  if (after.educationLevel !== before.educationLevel) {
    patch.education_level = orNull(after.educationLevel);
  }
  // To'liq tanlov: backend ro'yxatda yo'q fanlarni o'chiradi.
  if (!sameSubjects(after, before)) patch.subject_ids = [...after.subjectIds];
  return patch;
}

export function patchIsEmpty(patch: ProfilePatch): boolean {
  return Object.keys(patch).length === 0;
}

/**
 * `PUT /api/v1/users/{id}/`.
 *
 * Javob yuborilmagan har maydon uchun `null` qaytaradi, ya'ni saqlangan
 * foydalanuvchi haqida hech narsa aytmaydi; chaqiruvchi `/auth/me/` ni
 * qaytadan o'qiydi.
 */
export async function updateProfile(userId: number, patch: ProfilePatch): Promise<void> {
  if (patchIsEmpty(patch)) return;
  await call<unknown>(`/api/v1/users/${userId}/`, { method: 'PUT', json: patch });
}

/** Backend ruxsat beradigan rasm turi, boshqasi uchun null. */
function imageType(name: string): string | null {
  const value = name.toLowerCase();
  if (value.endsWith('.jpg') || value.endsWith('.jpeg')) return 'image/jpeg';
  if (value.endsWith('.png')) return 'image/png';
  if (value.endsWith('.webp')) return 'image/webp';
  return null;
}

/**
 * `PUT /api/v1/users/{id}/avatar/` — multipart, maydon nomi `avatar`.
 *
 * Backend faqat jpg, png va webp ni qabul qiladi va qismning `Content-Type`
 * iga qarab hal qiladi, shuning uchun u kengaytmadan aniq qo'yiladi.
 */
export async function uploadAvatar(userId: number, file: File): Promise<string | null> {
  const type = imageType(file.name);
  if (type === null) throw new ApiError('Faqat JPG, PNG yoki WEBP rasm yuklash mumkin');

  const form = new FormData();
  form.append('avatar', new File([file], file.name, { type }));

  const data = await call<Record<string, unknown>>(`/api/v1/users/${userId}/avatar/`, {
    method: 'PUT',
    body: form,
  });
  return typeof data?.profile_image === 'string' ? data.profile_image : null;
}

/** Fanlar ro'yxati — `GET /api/v1/subject/list/`. */
export interface SubjectOption {
  id: number;
  name: string;
}

export async function fetchSubjectOptions(): Promise<SubjectOption[]> {
  const data = await call<unknown>('/api/v1/subject/list/');
  const rows = Array.isArray(data)
    ? data
    : (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items))
      ? (data as { items: unknown[] }).items
      : [];
  return rows
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row) => ({
      id: typeof row.id === 'number' ? row.id : 0,
      name: typeof row.name === 'string' && row.name.trim() !== '' ? row.name : `Fan #${row.id}`,
    }))
    .filter((row) => row.id > 0);
}

/** Do'stlar soni — kontaktlar birinchi sahifasining `total` i. */
export async function fetchFriendsCount(): Promise<number> {
  const data = await call<{ total?: number }>('/api/v1/users/contact/list/?page=1&size=1');
  return data.total ?? 0;
}
