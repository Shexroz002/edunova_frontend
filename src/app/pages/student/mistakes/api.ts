import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Xatolar banki — mobil `mistakes/data/mistakes_repository.dart` va
 * `domain/mistake_models.dart`.
 *
 * Bankni server o'quvchining o'z javoblar tarixidan to'ldiradi, shuning
 * uchun birinchi so'rovning o'zi u xato qilgan hamma narsani qaytaradi —
 * klient hech narsa urug'lantirmaydi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/mistakes';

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

function parseUtcDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Bankdagi bitta fanning ulushi. */
export interface MistakeSubject {
  subject: string;
  /** Shu fandagi ochiq savollar. */
  total: number;
  /** Ulardan nechtasi hozir takrorlashga tayyor. */
  due: number;
  /** Keyingisi qachon qaytadi; allaqachon tayyorlari bo'lsa null. */
  nextDueAt: Date | null;
}

/** Takrorlash boshlanishidan oldin bank ekrani ko'rsatadigan narsa. */
export interface MistakeOverview {
  total: number;
  due: number;
  clearedLast30Days: number;
  subjects: MistakeSubject[];
  nextDueAt: Date | null;
}

export const EMPTY_OVERVIEW: MistakeOverview = {
  total: 0, due: 0, clearedLast30Days: 0, subjects: [], nextDueAt: null,
};

/** Hech qachon xato qilinmagan, ya'ni ko'rsatadigan bank ham yo'q. */
export function overviewIsEmpty(overview: MistakeOverview): boolean {
  return overview.total === 0;
}

/** Bank ekranining sanoqlari. */
export async function fetchOverview(): Promise<MistakeOverview> {
  const data = await call<Record<string, unknown> | null>(`${BASE}/overview/`);
  if (!data || typeof data !== 'object') return EMPTY_OVERVIEW;
  const subjects = Array.isArray(data.subjects) ? data.subjects : [];
  return {
    total: asInt(data.total) ?? 0,
    due: asInt(data.due) ?? 0,
    clearedLast30Days: asInt(data.cleared_last_30_days) ?? 0,
    nextDueAt: parseUtcDate(data.next_due_at),
    subjects: subjects
      .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
      .map((row) => ({
        subject: asString(row.subject) ?? 'Boshqa',
        total: asInt(row.total) ?? 0,
        due: asInt(row.due) ?? 0,
        nextDueAt: parseUtcDate(row.next_due_at),
      })),
  };
}

export interface MistakeOption {
  label: string;
  text: string;
}

/**
 * Takrorlashga berilgan savol.
 *
 * To'g'ri variant u bilan birga keladi: takrorlash — mashq, imtihon emas,
 * shuning uchun javob o'quvchi tanlashi bilan ochiladi.
 */
export interface MistakeQuestion {
  questionId: number;
  questionText: string;
  subject: string | null;
  topic: string | null;
  tableMarkdown: string | null;
  imageUrls: string[];
  options: MistakeOption[];
  correctOption: string | null;
  /** O'quvchi bu savolda necha marta xato qilgani. */
  wrongCount: number;
}

/**
 * Hozir takrorlanadigan savollar. Hali muddati kelmagan bo'lsa bo'sh —
 * muddatdan oldin mashq qilish yo'q.
 */
export async function fetchReview(subject?: string): Promise<MistakeQuestion[]> {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  const rows = await call<unknown>(`${BASE}/review/${query}`);
  return (Array.isArray(rows) ? rows : [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row) => ({
      questionId: asInt(row.question_id) ?? 0,
      questionText: asString(row.question_text) ?? '',
      subject: asString(row.subject),
      topic: asString(row.topic),
      tableMarkdown: asString(row.table_markdown),
      imageUrls: (Array.isArray(row.image_urls) ? row.image_urls : [])
        .map(asString)
        .filter((url): url is string => url !== null),
      options: (Array.isArray(row.options) ? row.options : [])
        .filter((o): o is Record<string, unknown> => Boolean(o) && typeof o === 'object')
        .map((o) => ({ label: asString(o.label) ?? '', text: asString(o.text) ?? '' })),
      correctOption: asString(row.correct_option),
      wrongCount: asInt(row.wrong_count) ?? 1,
    }));
}

/** Bitta javob jadvalga nima qilgani. */
export interface MistakeAnswerResult {
  questionId: number;
  isCorrect: boolean;
  /** Ketma-ket to'g'ri javoblar, 0..2. */
  streak: number;
  /** Savol bankdan butunlay chiqqani. */
  cleared: boolean;
  remainingDue: number;
  correctOption: string | null;
  nextDueAt: Date | null;
}

/** Bitta javobni yozadi va u jadvalga nima qilganini qaytaradi. */
export async function answerMistake(
  questionId: number, selectedOption: string,
): Promise<MistakeAnswerResult> {
  const data = await call<Record<string, unknown> | null>(`${BASE}/${questionId}/answer/`, {
    method: 'POST',
    json: { selected_option: selectedOption },
  });
  const row = (data && typeof data === 'object') ? data : {};
  return {
    questionId: asInt(row.question_id) ?? 0,
    isCorrect: row.is_correct === true,
    streak: asInt(row.streak) ?? 0,
    cleared: row.cleared === true,
    remainingDue: asInt(row.remaining_due) ?? 0,
    correctOption: asString(row.correct_option),
    nextDueAt: parseUtcDate(row.next_due_at),
  };
}
