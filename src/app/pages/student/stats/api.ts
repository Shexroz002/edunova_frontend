import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import { fetchAllHistory, isFinished, answeredOf, type HistoryItem } from '../results/api';

/**
 * O'quvchi statistikasi — mobil `analytics_repository.dart` va
 * `analytics_models.dart`.
 *
 * Bular web klientda o'ylab topadigan gamifikatsiyani (XP, streak, daraja,
 * reyting) almashtiradi — `CLAUDE.md` 1-qarori.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/quizzes/analytics';

async function call<T>(path: string): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const run = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    headers: { accept: 'application/json', Authorization: `Bearer ${accessToken}` },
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
  return response.json() as Promise<T>;
}

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  }
  return null;
}

/** `average` string bo'lib keladi (`"30.77"`), shuning uchun alohida. */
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
  const date = new Date(hasOffset || !value.includes('T') ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `GET /analytics/overall/cards`. Butun obyekt `null` kelishi mumkin. */
export interface OverallStats {
  totalSessions: number;
  correctAnswers: number;
  averagePercent: number;
}

export const EMPTY_OVERALL: OverallStats = {
  totalSessions: 0, correctAnswers: 0, averagePercent: 0,
};

export async function fetchOverall(): Promise<OverallStats> {
  const data = await call<Record<string, unknown> | null>(`${BASE}/overall/cards`);
  if (!data || typeof data !== 'object') return EMPTY_OVERALL;
  return {
    totalSessions: asInt(data.total_quiz_session) ?? 0,
    correctAnswers: asInt(data.correct_answer) ?? 0,
    averagePercent: asDouble(data.average) ?? 0,
  };
}

/** `GET /analytics/subjects` ning bitta qatori. */
export interface SubjectStats {
  subject: string;
  correct: number;
  wrong: number;
  total: number;
  percent: number;
  firstAttempt: Date | null;
  lastAttempt: Date | null;
}

/** Bosh harfli yozilishni afzal ko'radi — fan shunday yoziladi. */
function betterSpelling(a: string, b: string): string {
  const aCapital = a.length > 0 && a[0] === a[0].toUpperCase();
  const bCapital = b.length > 0 && b[0] === b[0].toUpperCase();
  if (aCapital === bCapital) return a;
  return aCapital ? a : b;
}

function earlier(a: Date | null, b: Date | null): Date | null {
  if (!a || !b) return a ?? b;
  return a < b ? a : b;
}

function later(a: Date | null, b: Date | null): Date | null {
  if (!a || !b) return a ?? b;
  return a > b ? a : b;
}

/**
 * Backend bitta fanni bir necha imloda qaytargan qatorlarni birlashtiradi.
 *
 * `analytics/subjects` saqlangan fan nomi bo'yicha guruhlaydi, shuning uchun
 * "fizika" va "Fizika" ikki qator bo'lib keladi. Sanoqlar qo'shiladi va foiz
 * ulardan qayta hisoblanadi — ikki foizning o'rtachasini olish besh javobli
 * qatorni oltmish javobli qator bilan teng qilib qo'yardi.
 */
export function mergedSubjects(rows: SubjectStats[]): SubjectStats[] {
  const byName = new Map<string, SubjectStats>();
  for (const row of rows) {
    const key = row.subject.trim().toLowerCase();
    const seen = byName.get(key);
    if (!seen) {
      byName.set(key, row);
      continue;
    }
    const correct = seen.correct + row.correct;
    const total = seen.total + row.total;
    byName.set(key, {
      subject: betterSpelling(seen.subject, row.subject),
      correct,
      wrong: seen.wrong + row.wrong,
      total,
      percent: total === 0 ? 0 : (correct / total) * 100,
      firstAttempt: earlier(seen.firstAttempt, row.firstAttempt),
      lastAttempt: later(seen.lastAttempt, row.lastAttempt),
    });
  }
  return [...byName.values()];
}

export async function fetchSubjectStats(): Promise<SubjectStats[]> {
  const rows = await call<Array<Record<string, unknown>>>(`${BASE}/subjects`);
  return (Array.isArray(rows) ? rows : []).map((json) => ({
    subject: asString(json.subject_name) ?? 'Fan',
    correct: asInt(json.correct_answer) ?? 0,
    wrong: asInt(json.wrong_answer) ?? 0,
    total: asInt(json.total_answer) ?? 0,
    percent: asDouble(json.percentage) ?? 0,
    firstAttempt: parseUtcDate(json.first_attempt_date),
    lastAttempt: parseUtcDate(json.last_attempt_date),
  }));
}

/** `GET /analytics/recommendation` ning bitta bloki. */
export interface RecommendationBlock {
  title: string;
  text: string;
  icon: string | null;
}

function mapBlock(value: unknown): RecommendationBlock | null {
  if (!value || typeof value !== 'object') return null;
  const json = value as Record<string, unknown>;
  const text = asString(json.text);
  if (!text) return null;
  return { title: asString(json.title) ?? '', text, icon: asString(json.icon) };
}

/**
 * Qoidaga asoslangan tavsiya. Endpoint `any` tipida, shuning uchun har bir
 * maydon ixtiyoriy va sahifa yo'g'ini chizmaydi.
 */
export interface Recommendation {
  title: string;
  subtitle: string;
  badge: string | null;
  strongSides: RecommendationBlock | null;
  improvement: RecommendationBlock | null;
  nextGoal: RecommendationBlock | null;
}

/** Chizishga arziydigan narsa qolmaganmi. */
export function recommendationIsEmpty(value: Recommendation): boolean {
  return value.strongSides === null && value.improvement === null && value.nextGoal === null;
}

export async function fetchRecommendation(): Promise<Recommendation> {
  const data = await call<Record<string, unknown> | null>(`${BASE}/recommendation`);
  if (!data || typeof data !== 'object') {
    return {
      title: 'AI tavsiyasi', subtitle: '', badge: null,
      strongSides: null, improvement: null, nextGoal: null,
    };
  }
  return {
    title: asString(data.title) ?? 'AI tavsiyasi',
    subtitle: asString(data.subtitle) ?? '',
    badge: asString(data.badge),
    strongSides: mapBlock(data.strong_sides),
    improvement: mapBlock(data.improvement),
    nextGoal: mapBlock(data.next_goal),
  };
}

/** Bir kunning sessiyalari, yakunlanganiga qarab ajratilgan. */
export interface DailyActivity {
  /** Kunning mahalliy yarim tuni. */
  day: Date;
  /** Shu kuni boshlangan sessiyalar. */
  total: number;
  /** Ulardan nechtasi oxirigacha javob berilgan. */
  done: number;
}

const WEEKDAY_LABELS = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sha'];

export function dayLabel(day: Date): string {
  return WEEKDAY_LABELS[day.getDay()];
}

/** Test oxirigacha javob berilganmi — mobil `HistoryItem.isComplete`. */
function isComplete(item: HistoryItem): boolean {
  const total = item.totalQuestions ?? 0;
  if (!isFinished(item) || total === 0) return false;
  return answeredOf(item) >= total;
}

/**
 * Oxirgi 7 kundagi sessiyalar soni, eskisidan boshlab.
 *
 * Web `[4,7,3,8,5,2,6]` ni qattiq yozib qo'ygan edi; `CLAUDE.md` 3-qarori
 * uni tarixdan hisoblashni aytadi.
 *
 * Sanoq ikkiga bo'linadi, chunki *boshlangan* sessiyalar ustuni haftani
 * oshirib ko'rsatadi: ularning katta qismi bir nechta savoldan keyin
 * tashlab ketiladi, ya'ni ochilmagan test oxirigacha ishlangani bilan
 * bir xil balandlikda turardi.
 */
export function lastWeekActivity(
  sessions: Array<{ startedAt: Date | null; finished: boolean }>,
  now: Date = new Date(),
): DailyActivity[] {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days: Date[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    days.push(new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate() - i));
  }

  const total = new Map<number, number>(days.map((day) => [day.getTime(), 0]));
  const done = new Map<number, number>(days.map((day) => [day.getTime(), 0]));

  for (const session of sessions) {
    const raw = session.startedAt;
    if (!raw) continue;
    const key = new Date(raw.getFullYear(), raw.getMonth(), raw.getDate()).getTime();
    if (!total.has(key)) continue;
    total.set(key, (total.get(key) ?? 0) + 1);
    if (session.finished) done.set(key, (done.get(key) ?? 0) + 1);
  }

  return days.map((day) => ({
    day,
    total: total.get(day.getTime()) ?? 0,
    done: done.get(day.getTime()) ?? 0,
  }));
}

/** Haftalik faollik: tarixdan hisoblanadi (mobil `weeklyActivityProvider`). */
export async function fetchWeeklyActivity(): Promise<DailyActivity[]> {
  const history = await fetchAllHistory(200);
  return lastWeekActivity(history.map((item) => ({
    startedAt: item.createdAt,
    finished: isComplete(item),
  })));
}
