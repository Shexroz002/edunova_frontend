import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import type { Difficulty, QuestionContent } from '../tests/startTestApi';

/**
 * Bitta savolni tahrirlash — mobil `question_edit/data/question_edit_repository.dart`
 * va `domain/question_patch.dart`.
 *
 * Backend variantlar **matnini** o'zgartirishga endpoint bermaydi — faqat
 * `update-correct-option`. Shuning uchun bu yerda ham matn tegmaydi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

const BASE = '/api/v1/question';

/** Backend bitta savolga ruxsat beradigan rasmlar soni (`question_repo.py:60`). */
export const MAX_QUESTION_IMAGES = 2;

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

interface CallOptions {
  method?: string;
  json?: unknown;
  body?: BodyInit;
}

async function call<T>(path: string, options: CallOptions = {}): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new ApiError('Tizimga qayta kiring');

  const run = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      accept: 'application/json',
      // FormData o'z chegarasini (`boundary`) qo'yadi — qo'lda yozilmaydi.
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

/** FastAPI `detail` ini o'qiydi — mobil `ApiException.message` kabi. */
async function describe(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try { body = await response.json(); } catch { body = null; }

  const detail = (body && typeof body === 'object')
    ? (body as { detail?: unknown }).detail
    : null;

  if (typeof detail === 'string') {
    // Backend inglizcha yozadi; o'quvchi ko'radigan yagona xabar shu.
    if (detail === 'Only one image can be uploaded') {
      return new ApiError(`Bitta savolga ko'pi bilan ${MAX_QUESTION_IMAGES} ta rasm qo'shiladi`);
    }
    if (detail === 'Question not found') return new ApiError('Savol topilmadi');
    if (detail === 'Image not found') return new ApiError('Rasm topilmadi');
    if (detail === 'Option not found') return new ApiError('Variant topilmadi');
    return new ApiError(detail);
  }

  if (Array.isArray(detail)) {
    const first = detail.find((item) => item && typeof item === 'object' && typeof (item as { msg?: unknown }).msg === 'string');
    if (first) return new ApiError(String((first as { msg: string }).msg));
  }

  return new ApiError(`So'rov bajarilmadi: ${response.status}`);
}

// ── Tahrir holati ─────────────────────────────────────────────────────────────

/**
 * `PUT /question/{id}/edit` qabul qiladigan maydonlar.
 *
 * Backend `model_dump(exclude_unset=True)` qiladi — faqat o'zgargani
 * yuboriladi. `subject` u yerda oddiy matn, fan raqami emas.
 */
export interface QuestionPatch {
  question_text?: string;
  topic?: string;
  difficulty?: string;
  table_markdown?: string;
}

export function patchIsEmpty(patch: QuestionPatch): boolean {
  return Object.keys(patch).length === 0;
}

/** Tahrirlash paytida formada turgan qiymatlar — mobil `QuestionForm`. */
export interface QuestionForm {
  text: string;
  topic: string;
  difficulty: Difficulty;
  /** Variantlar id'siz kelgan savolda `null`. */
  correctOptionId: number | null;
}

export function formOf(question: QuestionContent): QuestionForm {
  return {
    text: question.text,
    topic: question.topic ?? '',
    difficulty: question.difficulty,
    correctOptionId: question.options.find((o) => o.isCorrect)?.id ?? null,
  };
}

/** Yuklangan savol bilan forma orasidagi farq — mobil `QuestionPatch.diff`. */
export function diffPatch(before: QuestionContent, after: QuestionForm): QuestionPatch {
  const patch: QuestionPatch = {};
  const text = after.text.trim();
  const topic = after.topic.trim();
  if (text !== before.text) patch.question_text = text;
  if (topic !== (before.topic ?? '')) patch.topic = topic;
  if (after.difficulty !== before.difficulty) patch.difficulty = after.difficulty;
  return patch;
}

/** Backend savol matnisiz ishlamaydi — mobil `QuestionForm.validate`. */
export function validateForm(form: QuestionForm): string | null {
  return form.text.trim() === '' ? "Savol matni bo'sh bo'lmasligi kerak" : null;
}

// ── So'rovlar ─────────────────────────────────────────────────────────────────

/** `PUT /question/{id}/edit` — qisman, `202` qaytaradi. */
export async function updateQuestion(questionId: number, patch: QuestionPatch): Promise<void> {
  if (patchIsEmpty(patch)) return;
  await call(`${BASE}/${questionId}/edit`, { method: 'PUT', json: patch });
}

/** Tanlangan variantni to'g'ri, qolganini noto'g'ri qilib belgilaydi. */
export async function setCorrectOption(questionId: number, optionId: number): Promise<void> {
  await call(`${BASE}/update-correct-option/${questionId}/${optionId}`, { method: 'PUT' });
}

/** Mobil ruxsat beradigan rasm turlari (`_imageType`). */
const IMAGE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};

export function imageTypeOf(name: string): string | null {
  const dot = name.lastIndexOf('.');
  if (dot < 0) return null;
  return IMAGE_TYPES[name.slice(dot + 1).toLowerCase()] ?? null;
}

/**
 * Fayl nomini xavfsiz holga keltiradi.
 *
 * Backend nomni o'zgartirmasdan `media/image/{savol}/` ichiga yozadi
 * (`question_service.py:28`), shuning uchun yo'l bo'laklari bu yerda
 * tozalanadi.
 */
function safeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'rasm';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '');
  return cleaned === '' ? 'rasm.png' : cleaned;
}

/**
 * `POST /question/upload-image/{id}` — `image` nomli multipart maydon.
 *
 * Backend fayl turini tekshirmaydi, shuning uchun kengaytma shu yerda
 * tekshiriladi (mobil ham shunday qiladi).
 */
export async function uploadImage(questionId: number, file: File): Promise<void> {
  const type = imageTypeOf(file.name);
  if (type === null) {
    throw new ApiError("Faqat JPG, PNG yoki WEBP rasm yuklash mumkin");
  }
  const form = new FormData();
  form.append('image', new File([file], safeName(file.name), { type }));
  await call(`${BASE}/upload-image/${questionId}`, { method: 'POST', body: form });
}

/** `DELETE /question/delete-image/{savol}/{rasm}`. */
export async function deleteImage(questionId: number, imageId: number): Promise<void> {
  await call(`${BASE}/delete-image/${questionId}/${imageId}`, { method: 'DELETE' });
}
