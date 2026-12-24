import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import { parseDifficulty, type Difficulty } from '../tests/startTestApi';

/**
 * Sessiyani ishlash — mobil `session_repository.dart` va `session_models.dart`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/sessions';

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
  return response.json() as Promise<T>;
}

/**
 * Sana — mobil `parseTashkentDate`: smenasiz kelgan qiymat Toshkent vaqti
 * (`+05:00`) deb o'qiladi, aks holda taymer soatlarga adashadi.
 */
function parseTashkentDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  if (!value.includes('T') && !value.includes(' ')) {
    const bare = new Date(value);
    return Number.isNaN(bare.getTime()) ? null : bare;
  }
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}+05:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export interface AnswerOption {
  id: number;
  label: string;
  text: string;
}

export interface QuestionContent {
  id: number;
  text: string;
  subject: string | null;
  topic: string | null;
  difficulty: Difficulty;
  tableMarkdown: string | null;
  imageUrls: string[];
  options: AnswerOption[];
}

function resolveMedia(url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

interface QuestionApi {
  id?: number;
  question_text?: string;
  subject?: string | null;
  topic?: string | null;
  difficulty?: string | null;
  table_markdown?: string | null;
  images?: Array<{ image_url?: string }>;
  options?: Array<{ id?: number; label?: string; text?: string; is_correct?: unknown }>;
}

function mapQuestion(row: QuestionApi): QuestionContent {
  return {
    id: row.id ?? 0,
    text: row.question_text ?? '',
    subject: row.subject ?? null,
    topic: row.topic ?? null,
    difficulty: parseDifficulty(row.difficulty),
    tableMarkdown: row.table_markdown?.trim() ? row.table_markdown : null,
    imageUrls: (row.images ?? []).map((i) => resolveMedia(i.image_url ?? '')).filter(Boolean),
    options: (row.options ?? []).map((o) => ({
      id: o.id ?? 0,
      label: o.label ?? '',
      text: o.text ?? '',
    })),
  };
}

export type SessionType = 'single' | 'multiplayer' | 'group';

export interface SessionInfo {
  sessionId: number;
  quizName: string | null;
  subjectName: string | null;
  status: string;
  durationMinutes: number | null;
  startedAt: Date | null;
  deadlineAt: Date | null;
  type: SessionType;
  currentParticipantId: number | null;
}

export function isMultiplayer(info: SessionInfo | null): boolean {
  return info?.type === 'multiplayer' || info?.type === 'group';
}

export async function fetchInfo(sessionId: number): Promise<SessionInfo> {
  const data = await call<Record<string, unknown>>(`${BASE}/multiplayer/${sessionId}/info/`);
  const raw = String(data.session_type ?? '').toLowerCase();
  return {
    sessionId: Number(data.session_id ?? sessionId),
    quizName: (data.quiz_name as string | null) ?? null,
    subjectName: (data.subject_name as string | null) ?? null,
    status: String(data.status ?? 'running').toLowerCase(),
    durationMinutes: data.duration_minutes == null ? null : Number(data.duration_minutes),
    startedAt: parseTashkentDate(data.started_at),
    deadlineAt: parseTashkentDate(data.deadline_at),
    type: raw.includes('group') ? 'group' : raw.includes('multi') ? 'multiplayer' : 'single',
    currentParticipantId: data.current_participant_id == null ? null : Number(data.current_participant_id),
  };
}

export interface SessionQuestions {
  status: string;
  startedAt: Date | null;
  deadlineAt: Date | null;
  questions: QuestionContent[];
}

export async function fetchQuestions(sessionId: number): Promise<SessionQuestions> {
  const data = await call<{
    status?: string; started_at?: string; deadline_at?: string; questions?: QuestionApi[];
  }>(`${BASE}/multiplayer/${sessionId}/questions/`);

  return {
    status: (data.status ?? 'running').toLowerCase(),
    startedAt: parseTashkentDate(data.started_at),
    deadlineAt: parseTashkentDate(data.deadline_at),
    questions: (data.questions ?? []).map(mapQuestion),
  };
}

/** Serverda saqlangan javoblar — boshqa qurilmadan davom ettirish uchun. */
export async function fetchSavedAnswers(sessionId: number): Promise<Map<number, string>> {
  const rows = await call<Array<{ question_id?: number; selected_option?: string }>>(
    `${BASE}/${sessionId}/my-answers/`,
  );
  const out = new Map<number, string>();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (typeof row.question_id === 'number' && typeof row.selected_option === 'string') {
      out.set(row.question_id, row.selected_option);
    }
  }
  return out;
}

/**
 * Bitta javobni berilishi bilan saqlaydi — har qanday sessiya turi uchun.
 *
 * DIQQAT: web ilgari `multiplayer/{id}/answer` ga yozardi, lekin u javoblarni
 * saqlamaydi, faqat Redis monitoringiga boradi (`docs/BACKEND_ISSUES.md` #7).
 */
export function saveAnswer(sessionId: number, questionId: number, label: string): Promise<void> {
  return call<void>(`${BASE}/${sessionId}/answer`, {
    method: 'POST',
    body: JSON.stringify({ question_id: questionId, selected_option: label }),
  });
}

/** Faqat multiplayer: qatnashchi ko'rayotgan savol tartibi (1 dan boshlab). */
export function reportQuestionOrder(
  sessionId: number, participantId: number, order: number,
): Promise<void> {
  return call<void>(`${BASE}/multiplayer/${sessionId}/change/question/order`, {
    method: 'POST',
    body: JSON.stringify({ question_order_id: order, participant_id: participantId }),
  });
}

export interface TopicStat {
  name: string;
  total: number;
  correct: number;
}

export interface FinishResult {
  sessionId: number;
  subject: string | null;
  totalQuestions: number;
  answeredQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  spendSeconds: number | null;
  topics: TopicStat[];
}

export function percentOf(result: FinishResult): number {
  return result.totalQuestions === 0 ? 0 : (result.correctAnswers * 100) / result.totalQuestions;
}

/** Javobsiz qolganlar — baholangan urinishda ular xato sifatida sanaladi. */
export function skippedOf(result: FinishResult): number {
  return Math.max(0, result.totalQuestions - result.answeredQuestions);
}

/** Barcha javoblarni yuboradi va urinishni baholaydi. Qayta chaqirish xavfsiz. */
export async function finish(
  sessionId: number, answers: Map<number, string>,
): Promise<FinishResult> {
  const body = [...answers.entries()].map(([questionId, label]) => ({
    question_id: questionId,
    selected_option: label,
  }));

  const data = await call<Record<string, unknown>>(`${BASE}/${sessionId}/finish-single-player/`, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return mapFinish(sessionId, data);
}

/** Bot xonasining holati. So'rovning o'zi o'quvchining vaqtini boshlaydi. */
export async function fetchBotRoomStatus(sessionId: number): Promise<string> {
  const data = await call<{ status?: string }>(`/api/v1/bot/rooms/${sessionId}/state/`);
  return String(data.status ?? '').toLowerCase();
}

/**
 * Botdan ochilgan xona yoki kanal testini yakunlaydi.
 *
 * DIQQAT: bu yerda `finish` ishlatilmaydi — `finish-single-player` butun
 * sessiyani yopadi, ya'ni birinchi tugatgan o'quvchi testni hammaga yopib
 * qo'yardi. Xona yo'li faqat shu o'quvchining urinishini yakunlaydi va
 * chatdagi reytingni yangilaydi, lekin javoblarni qabul qilmaydi: yetib
 * bormaganlari avval bittalab yuboriladi.
 */
export async function finishBotRoom(
  sessionId: number, answers: Map<number, string>,
): Promise<FinishResult> {
  // Server rad etsa (vaqt tugagan) — yakunlayveramiz; tarmoq uzilgan bo'lsa
  // (`TypeError`) to'xtaymiz, aks holda javoblar yo'qoladi.
  const ignoreRefusal = (error: unknown): undefined => {
    if (error instanceof TypeError) throw error;
    return undefined;
  };

  const saved = await fetchSavedAnswers(sessionId).catch(ignoreRefusal);
  for (const [questionId, label] of answers) {
    if (saved?.get(questionId) !== label) {
      await saveAnswer(sessionId, questionId, label).catch(ignoreRefusal);
    }
  }

  const data = await call<Record<string, unknown>>(`/api/v1/bot/rooms/${sessionId}/finish/`, {
    method: 'POST',
  });
  return mapFinish(sessionId, data);
}

/** Yakka test natijasini botga yuboradi — chatga "Batafsil tahlil" keladi. */
export function sendResultToBot(sessionId: number): Promise<void> {
  return call<void>(`/api/v1/bot/single-player/${sessionId}/result/`, { method: 'POST' });
}

/** `FinishQuizResponse` — mobil `FinishResult.fromJson`. */
function mapFinish(sessionId: number, data: Record<string, unknown>): FinishResult {
  const topics = Array.isArray(data.topic_statistic)
    ? data.topic_statistic as Array<Record<string, unknown>>
    : [];
  return {
    sessionId: Number(data.session_id ?? sessionId),
    subject: null,
    totalQuestions: Number(data.total_questions ?? 0),
    answeredQuestions: Number(data.answered_questions ?? 0),
    correctAnswers: Number(data.correct_answers ?? data.score ?? 0),
    wrongAnswers: Number(data.wrong_answers ?? 0),
    spendSeconds: data.spend_time == null ? null : Number(data.spend_time),
    topics: topics.map((t) => ({
      name: (typeof t.topic_name === 'string' && t.topic_name.trim()) ? t.topic_name : 'Umumiy',
      total: Number(t.total_questions ?? 0),
      correct: Number(t.correct_answers ?? 0),
    })),
  };
}

/** Ko'rib chiqishdagi bitta savol — mobil `ReviewItem`. */
export interface ReviewItem {
  question: ReviewQuestion;
  /** O'quvchi tanlagan harf, javobsiz bo'lsa null. */
  selected: string | null;
  selectedIsCorrect: boolean | null;
}

export type ReviewOption = AnswerOption & {
  /** Server aytgan to'g'ri variant; aytmagan bo'lsa null. */
  isCorrect: boolean | null;
};

export interface ReviewQuestion extends QuestionContent {
  options: ReviewOption[];
}

export function isAnswered(item: ReviewItem): boolean {
  return item.selected !== null;
}

export function isCorrect(item: ReviewItem): boolean {
  if (!isAnswered(item)) return false;
  if (item.selectedIsCorrect !== null) return item.selectedIsCorrect;
  const right = item.question.options.find((o) => o.isCorrect === true);
  return right?.label === item.selected;
}

export function isWrong(item: ReviewItem): boolean {
  return isAnswered(item) && !isCorrect(item);
}

/** Xatolar tahlili: savol, to'g'ri variant va o'quvchi tanlovi. */
export async function fetchReview(sessionId: number): Promise<ReviewItem[]> {
  const rows = await call<QuestionApi[]>(`${BASE}/${sessionId}/single-player-error-analysis/`);
  const items: ReviewItem[] = (Array.isArray(rows) ? rows : []).map((row) => {
    const base = mapQuestion(row);
    const extra = row as QuestionApi & {
      user_select_option?: unknown;
      user_select_option_is_correct?: unknown;
    };
    return {
      question: {
        ...base,
        options: base.options.map((option, index) => ({
          ...option,
          isCorrect: typeof row.options?.[index]?.is_correct === 'boolean'
            ? row.options[index].is_correct as boolean
            : null,
        })),
      },
      selected: typeof extra.user_select_option === 'string' ? extra.user_select_option : null,
      selectedIsCorrect: typeof extra.user_select_option_is_correct === 'boolean'
        ? extra.user_select_option_is_correct
        : null,
    };
  });
  // Mobil kabi savol id bo'yicha tartiblanadi: urinishdagi tartib bilan bir xil.
  return items.sort((a, b) => a.question.id - b.question.id);
}

/**
 * Natijani tahlil ma'lumotidan tiklaydi — mobil `FinishResult.fromReview`.
 *
 * Tarixdan yoki to'g'ridan-to'g'ri havoladan kirilganda `finish` javobi
 * qo'lda bo'lmaydi, shuning uchun hisob shu yerdan yig'iladi.
 */
export function resultFromReview(sessionId: number, items: ReviewItem[]): FinishResult {
  const byTopic = new Map<string, ReviewItem[]>();
  for (const item of items) {
    const key = item.question.topic?.trim() || 'Umumiy';
    const list = byTopic.get(key);
    if (list) list.push(item); else byTopic.set(key, [item]);
  }
  return {
    sessionId,
    subject: items.length === 0 ? null : items[0].question.subject,
    totalQuestions: items.length,
    answeredQuestions: items.filter(isAnswered).length,
    correctAnswers: items.filter(isCorrect).length,
    wrongAnswers: items.filter(isWrong).length,
    spendSeconds: null,
    topics: [...byTopic].map(([name, list]) => ({
      name,
      total: list.length,
      correct: list.filter(isCorrect).length,
    })),
  };
}

/** Mavzu foizi (0..100). */
export function topicPercent(topic: TopicStat): number {
  return topic.total === 0 ? 0 : (topic.correct * 100) / topic.total;
}

/** Ko'rib chiqishga arziydigan savollar: xato va javobsizlar. */
export function toReviewCount(result: FinishResult): number {
  return result.wrongAnswers + skippedOf(result);
}
