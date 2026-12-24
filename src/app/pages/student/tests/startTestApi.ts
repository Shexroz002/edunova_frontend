import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * "Test ishlash" oqimining ma'lumot qatlami.
 *
 * Manbalar: mobil `tests_repository.dart` (`fetchQuizzes`),
 * `session_repository.dart` (`startSinglePlayer`) va `domain/quiz.dart`
 * (`QuizSummary`).
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const call = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { accept: 'application/json', ...(init.headers ?? {}), Authorization: `Bearer ${accessToken}` },
  });

  let response = await call(token);
  if (response.status === 401) {
    token = (await refreshStoredAuthToken())?.access_token ?? null;
    if (!token) throw new Error('Sessiya tugagan. Qayta kiring');
    response = await call(token);
  }
  if (!response.ok) {
    // Server `detail` bersa — o'shani ko'rsatamiz (mobil `ApiException.message`).
    let detail: string | null = null;
    try {
      const body = await response.json() as { detail?: unknown };
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {
      detail = null;
    }
    throw new Error(detail ?? `So'rov bajarilmadi: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export interface QuizSummary {
  id: number;
  title: string;
  subject: string | null;
  questionCount: number;
  /**
   * `is_update` — o'quvchining o'z testi. `false` bo'lsa test EduNova
   * kutubxonasidan ("Tizim testi") va uning tafsilot sahifasi yo'q:
   * u savollar ro'yxatini ko'rsatardi, ya'ni hali ishlanmagan testning
   * javoblar varag'ini.
   */
  canEdit: boolean;
}

interface QuizApi {
  quiz_id?: number;
  id?: number;
  title?: string;
  subject?: string | null;
  question_count?: number;
  is_update?: boolean;
}

/**
 * Testga tavsiya etilgan daqiqa — `QuizSummary.suggestedMinutes`.
 * O'ntadan kam savolli test ham kamida 10 daqiqa oladi.
 */
export function suggestedMinutes(quiz: QuizSummary): number {
  return quiz.questionCount < 10 ? 10 : quiz.questionCount;
}

/** O'quvchiga taklif qilinadigan vaqt limitlari (web `StartTestModal` bilan bir xil). */
export const TIME_OPTIONS = [10, 15, 20, 30, 45, 60, 90, 120] as const;

/**
 * Testga mos eng kichik limit; test tanlanmagan bo'lsa `null` —
 * tavsiya qilish uchun hali asos yo'q.
 */
export function recommendedMinutes(quiz: QuizSummary | null): number | null {
  if (!quiz) return null;
  const want = suggestedMinutes(quiz);
  return TIME_OPTIONS.find((option) => option >= want) ?? TIME_OPTIONS[TIME_OPTIONS.length - 1];
}

function mapQuiz(row: QuizApi): QuizSummary {
  return {
    id: row.quiz_id ?? row.id ?? 0,
    title: row.title ?? 'Nomsiz test',
    subject: row.subject ?? null,
    questionCount: row.question_count ?? 0,
    canEdit: Boolean(row.is_update),
  };
}

/**
 * O'quvchining testlari.
 *
 * `quiz_list` da fan parametri yo'q, shuning uchun [subject] filtri
 * qaytgan sahifaga qo'llanadi — har bir test o'z fan nomini olib keladi
 * (mobil `quiz_picker_sheet.dart`).
 */
export interface QuizPage {
  items: QuizSummary[];
  total: number;
  page: number;
  pages: number;
}

export async function fetchQuizPage({
  search, subject, page = 1, size = 20,
}: {
  search?: string;
  subject?: string | null;
  page?: number;
  size?: number;
} = {}): Promise<QuizPage> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (search && search.trim()) params.set('search', search.trim());

  const data = await request<{ items?: QuizApi[]; total?: number; page?: number; pages?: number }>(
    `/api/v1/student/quizzes/list?${params}`,
  );
  let items = (data.items ?? []).map(mapQuiz);

  const want = subject?.trim().toLowerCase();
  if (want) items = items.filter((quiz) => quiz.subject?.trim().toLowerCase() === want);

  return {
    items,
    total: data.total ?? items.length,
    page: data.page ?? page,
    pages: data.pages ?? 1,
  };
}

/** Bitta sahifa — tanlov ro'yxati va "test bormi" tekshiruvi uchun. */
export async function fetchQuizzes(options: {
  search?: string;
  subject?: string | null;
  size?: number;
} = {}): Promise<QuizSummary[]> {
  const page = await fetchQuizPage({ ...options, size: options.size ?? 50 });
  return page.items;
}

export interface StartedSession {
  sessionId: number;
  /** Server yangi sessiya ochmadi — tugallanmagan eskisiga qaytardi. */
  resumed: boolean;
}

/**
 * Yakka tartibdagi sessiyani boshlaydi.
 *
 * [minutes] berilmasa `duration_minute` umuman yuborilmaydi va server
 * muddat qo'ymaydi — "Vaqtsiz" rejimi shu.
 */
export async function startSinglePlayer(quizId: number, minutes: number | null): Promise<StartedSession> {
  const query = minutes === null ? '' : `?duration_minute=${minutes}`;
  const data = await request<{ session_id?: number; resumed?: boolean }>(
    `/api/v1/student/sessions/${quizId}/start-single-player/${query}`,
    { method: 'POST' },
  );
  return { sessionId: data.session_id ?? 0, resumed: Boolean(data.resumed) };
}

// ── Test detali ───────────────────────────────────────────────────────────────

export type Difficulty = 'oson' | "o'rta" | 'qiyin' | 'unknown';

/** Mobil `Difficulty.parse` — yozilish xilma-xilligiga chidamli. */
export function parseDifficulty(raw: string | null | undefined): Difficulty {
  const value = (raw ?? '').trim().toLowerCase().replace(/[\u2018\u2019']/g, '');
  if (value.startsWith('os')) return 'oson';
  if (value.includes('rta') || value === 'medium') return "o'rta";
  if (value.startsWith('qiy') || value === 'hard') return 'qiyin';
  return 'unknown';
}

export function difficultyLabel(value: Difficulty): string {
  return { oson: 'Oson', "o'rta": "O'rta", qiyin: 'Qiyin', unknown: "Noma'lum" }[value];
}

export type QuizSource = 'ai' | 'pdf' | 'manual' | 'unknown';

export function parseSource(raw: string | null | undefined): QuizSource {
  switch ((raw ?? '').toUpperCase()) {
    case 'AI_GENERATE': return 'ai';
    case 'PDF': return 'pdf';
    case 'MANUAL': return 'manual';
    default: return 'unknown';
  }
}

export function sourceLabel(value: QuizSource): string {
  return { ai: 'AI', pdf: 'PDF', manual: "Qo'lda", unknown: 'Test' }[value];
}

export interface QuestionBrief {
  id: number;
  text: string;
  topic: string | null;
  difficulty: Difficulty;
}

export interface QuizDetail {
  id: number;
  title: string;
  description: string | null;
  subject: string | null;
  source: QuizSource;
  canEdit: boolean;
  questions: QuestionBrief[];
}

/** `QuizSummary.suggestedMinutes` bilan bir xil qoida. */
export function detailSuggestedMinutes(quiz: QuizDetail): number {
  return quiz.questions.length < 10 ? 10 : quiz.questions.length;
}

export function countOf(quiz: QuizDetail, difficulty: Difficulty): number {
  return quiz.questions.filter((q) => q.difficulty === difficulty).length;
}

export function asSummary(quiz: QuizDetail): QuizSummary {
  return {
    id: quiz.id,
    title: quiz.title,
    subject: quiz.subject,
    questionCount: quiz.questions.length,
    canEdit: quiz.canEdit,
  };
}

export async function fetchQuizDetail(quizId: number): Promise<QuizDetail> {
  const data = await request<{
    id?: number; quiz_id?: number; title?: string; description?: string | null;
    subject?: string | null; quiz_generate_type?: string | null; is_update?: boolean;
    questions?: Array<{ id?: number; question_text?: string; topic?: string | null; difficulty?: string | null }>;
  }>(`/api/v1/student/quizzes/${quizId}/`);

  return {
    id: data.id ?? data.quiz_id ?? quizId,
    title: data.title ?? 'Nomsiz test',
    description: data.description ?? null,
    subject: data.subject ?? null,
    source: parseSource(data.quiz_generate_type),
    canEdit: Boolean(data.is_update),
    questions: (data.questions ?? []).map((q) => ({
      id: q.id ?? 0,
      text: q.question_text ?? '',
      topic: q.topic ?? null,
      difficulty: parseDifficulty(q.difficulty),
    })),
  };
}

export interface AnswerOption {
  id: number;
  label: string;
  text: string;
  isCorrect: boolean;
}

/**
 * Savolga biriktirilgan rasm — mobil `QuestionImage`.
 *
 * Tahrirlashda `id` kerak: `DELETE /question/delete-image/{savol}/{rasm}`
 * aynan shu raqamni so'raydi.
 */
export interface QuestionImage {
  id: number;
  /** API manziliga nisbatan to'liq yechilgan. */
  url: string;
}

export interface QuestionContent {
  id: number;
  text: string;
  /** `QuestionDetail.subject` — tahrirlash sarlavhasida "Matematika · 7-savol". */
  subject: string | null;
  topic: string | null;
  difficulty: Difficulty;
  tableMarkdown: string | null;
  images: QuestionImage[];
  /** `images` ning manzillari — faqat ko'rsatadigan joylar uchun. */
  imageUrls: string[];
  options: AnswerOption[];
}

/** Media manzili — mobil `MediaUrl.resolve`. */
function resolveMedia(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export async function fetchQuestion(questionId: number): Promise<QuestionContent> {
  const data = await request<{
    id?: number; question_text?: string; subject?: string | null;
    topic?: string | null; difficulty?: string | null;
    table_markdown?: string | null;
    images?: Array<{ id?: number; image_url?: string }>;
    options?: Array<{ id?: number; label?: string; text?: string; is_correct?: boolean }>;
  }>(`/api/v1/question/detail/${questionId}`);

  const images: QuestionImage[] = (data.images ?? [])
    .filter((i) => (i.image_url ?? '').trim() !== '')
    .map((i) => ({ id: i.id ?? 0, url: resolveMedia(i.image_url!.trim()) }));

  return {
    id: data.id ?? questionId,
    text: data.question_text ?? '',
    subject: data.subject ?? null,
    topic: data.topic ?? null,
    difficulty: parseDifficulty(data.difficulty),
    tableMarkdown: data.table_markdown?.trim() ? data.table_markdown : null,
    images,
    imageUrls: images.map((i) => i.url),
    options: (data.options ?? []).map((o) => ({
      id: o.id ?? 0,
      label: o.label ?? '',
      text: o.text ?? '',
      isCorrect: Boolean(o.is_correct),
    })),
  };
}
