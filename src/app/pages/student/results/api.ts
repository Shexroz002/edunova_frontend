import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Natijalar tarixi va reyting — mobil `session_repository.dart` va
 * `session_models.dart` dagi `HistoryItem` / `LeaderboardEntry`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/sessions';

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

/** Server UTC yuboradi, lekin smenasiz; mobil `parseUtcDate` ham shunday o'qiydi. */
function parseUtcDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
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

/** `GET /student/sessions/me/history/` ning bitta qatori. */
export interface HistoryItem {
  sessionId: number;
  title: string | null;
  subject: string | null;
  rank: number;
  participantCount: number | null;
  correctAnswers: number | null;
  wrongAnswers: number | null;
  totalQuestions: number | null;
  finishedAt: Date | null;
  createdAt: Date | null;
  /** Sessiyaning o'z holati: `waiting | running | finished`. */
  status: string | null;
  /**
   * Sessiyaning vaqt chegarasi; cheklovsiz boshlangan bo'lsa null.
   * Bu o'quvchi sarflagan vaqt emas — uni `spentSeconds` aytadi.
   */
  limitMinutes: number | null;
  deadlineAt: Date | null;
  /**
   * Urinish baholanib yopilganmi.
   *
   * Server yubormasa `true` — xavfsiz javob: yopilgan testni davom ettirishni
   * taklif qilish faqat `409` ga olib boradi.
   */
  attemptFinished: boolean;
  /** Baholanganidan qat'i nazar, hozirgacha saqlangan javoblar soni. */
  answeredCount: number | null;
}

export function mapHistoryItem(json: Record<string, unknown>): HistoryItem {
  return {
    sessionId: asInt(json.session_id) ?? 0,
    title: asString(json.title),
    subject: asString(json.subject),
    rank: asInt(json.rank) ?? 1,
    participantCount: asInt(json.participant_count),
    correctAnswers: asInt(json.correct_answers),
    wrongAnswers: asInt(json.wrong_answers),
    totalQuestions: asInt(json.total_questions),
    finishedAt: parseUtcDate(json.finished_at),
    createdAt: parseUtcDate(json.created_at),
    status: asString(json.status),
    limitMinutes: asInt(json.duration_minutes),
    deadlineAt: parseUtcDate(json.deadline_at),
    attemptFinished: typeof json.attempt_finished === 'boolean' ? json.attempt_finished : true,
    answeredCount: asInt(json.answered_count),
  };
}

/**
 * O'quvchi testni qaytib olib ketishi mumkinmi.
 *
 * Faqat vaqtsiz test. Chegara tanlash — testni bir o'tirishda ishlashni
 * tanlash: o'quvchi chiqib ketganda soat to'xtamaydi, shuning uchun keyin
 * qaytish davom ettirish emas, birovning daqiqalarini sarflash bo'ladi.
 */
export function canResume(item: HistoryItem): boolean {
  if (item.attemptFinished || item.status !== 'running') return false;
  return item.limitMinutes === null && item.deadlineAt === null;
}

/**
 * Bu qator umuman natijami.
 *
 * Bo'sh sanoqlar ilgari tugallanmagan sessiyaning yagona belgisi edi. Endi
 * emas: javoblar berilishi bilan saqlanadi, ya'ni davom etayotgan testning
 * ham urinish qatori bor — nollari bilan, chunki u faqat yakunda baholanadi.
 */
export function isFinished(item: HistoryItem): boolean {
  return item.attemptFinished && item.correctAnswers !== null && item.totalQuestions !== null;
}

/**
 * O'quvchi aslida bergan javoblar.
 *
 * Baholangan urinish ularni to'g'ri va xatoga ajratadi. Davom etayotganida
 * ikkalasi ham yo'q, shuning uchun saqlangan sanoq yagona manba.
 */
export function answeredOf(item: HistoryItem): number {
  return item.attemptFinished
    ? (item.correctAnswers ?? 0) + (item.wrongAnswers ?? 0)
    : (item.answeredCount ?? 0);
}

/**
 * Baholangan urinishda bo'sh qolgan savollar.
 *
 * Ular xato sifatida sanaladi — foiz buni allaqachon aks ettiradi — lekin
 * o'quvchi bilmaslik bilan ulgurmaslik farqini bilishga haqli.
 */
export function unansweredOf(item: HistoryItem): number {
  const total = item.totalQuestions ?? 0;
  if (!isFinished(item) || total === 0) return 0;
  return Math.min(total, Math.max(0, total - answeredOf(item)));
}

export function isMultiplayer(item: HistoryItem): boolean {
  return (item.participantCount ?? 1) > 1;
}

/** Ball foizda (0..100); tugallanmagan bo'lsa 0. */
export function percentOf(item: HistoryItem): number {
  const total = item.totalQuestions ?? 0;
  return total === 0 ? 0 : ((item.correctAnswers ?? 0) * 100) / total;
}

/** Urinish qancha davom etgani (soniya), baholanmagan bo'lsa null. */
export function spentSeconds(item: HistoryItem): number | null {
  const start = item.createdAt;
  const end = item.finishedAt;
  if (!isFinished(item) || !start || !end) return null;
  const spent = (end.getTime() - start.getTime()) / 1000;
  return spent < 0 ? null : spent;
}

interface PageResponse<T> {
  items?: T[];
  total?: number;
  page?: number;
  size?: number;
  pages?: number;
}

/** Tarixning bitta sahifasi (yangisi birinchi). */
async function fetchHistoryPage(page: number, size: number): Promise<{
  items: HistoryItem[];
  hasMore: boolean;
}> {
  const data = await call<PageResponse<Record<string, unknown>>>(
    `${BASE}/me/history/?page=${page}&size=${size}`,
  );
  const items = (data.items ?? []).map(mapHistoryItem);
  const pages = data.pages ?? 1;
  return { items, hasMore: page < pages };
}

/** Butun tarix — mobil `fetchAllHistory` kabi sahifama-sahifa yig'iladi. */
export async function fetchAllHistory(maxItems = 500): Promise<HistoryItem[]> {
  const items: HistoryItem[] = [];
  let page = 1;
  while (items.length < maxItems) {
    const result = await fetchHistoryPage(page, 100);
    items.push(...result.items);
    if (!result.hasMore || result.items.length === 0) break;
    page += 1;
  }
  return items;
}

/** Sessiya va guruh reytinglaridagi bitta qatnashchi. */
export interface LeaderboardEntry {
  userId: number;
  fullName: string;
  profileImage: string | null;
  /** To'g'ri javoblar soni; yakunlamagan bo'lsa null. */
  score: number | null;
  wrongAnswers: number | null;
  totalQuestions: number | null;
  spendSeconds: number | null;
  /** Klientda hisoblangan o'rin (0 — o'rinsiz). */
  rank: number;
}

export function entryPercent(entry: LeaderboardEntry): number {
  const total = entry.totalQuestions ?? 0;
  return total === 0 ? 0 : ((entry.score ?? 0) * 100) / total;
}

function mapEntry(json: Record<string, unknown>): LeaderboardEntry {
  const name = `${asString(json.first_name) ?? ''} ${asString(json.last_name) ?? ''}`.trim();
  return {
    userId: asInt(json.user_id) ?? 0,
    fullName: name === '' ? "O'quvchi" : name,
    profileImage: asString(json.profile_image),
    score: asInt(json.score),
    wrongAnswers: asInt(json.wrong_answers),
    totalQuestions: asInt(json.total_questions),
    spendSeconds: typeof json.spend_time === 'number' ? json.spend_time : asInt(json.spend_time),
    rank: 0,
  };
}

/**
 * Qatnashchilarni tartiblab o'rin beradi — mobil `LeaderboardEntry.ranked`.
 *
 * Yakunlamaganlar oxirida va o'rinsiz qoladi; teng ball va teng vaqt bir xil
 * o'rinni ulashadi.
 */
export function ranked(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (a.score === null && b.score !== null) return 1;
    if (b.score === null && a.score !== null) return -1;
    const byScore = (b.score ?? 0) - (a.score ?? 0);
    if (byScore !== 0) return byScore;
    return (a.spendSeconds ?? Infinity) - (b.spendSeconds ?? Infinity);
  });

  const result: LeaderboardEntry[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const entry = sorted[i];
    if (entry.score === null) {
      result.push({ ...entry, rank: 0 });
      continue;
    }
    const previous = i > 0 ? result[i - 1] : null;
    const sameAsPrevious = previous !== null
      && previous.score === entry.score
      && previous.spendSeconds === entry.spendSeconds;
    result.push({ ...entry, rank: sameAsPrevious ? previous.rank : i + 1 });
  }
  return result;
}

/** Sessiya reytingi; o'rin klientda hisoblanadi (API da `rank` maydoni yo'q). */
export async function fetchLeaderboard(sessionId: number): Promise<LeaderboardEntry[]> {
  const data = await call<PageResponse<Record<string, unknown>>>(
    `${BASE}/${sessionId}/leaderboard/?page=1&size=100`,
  );
  return ranked((data.items ?? []).map(mapEntry));
}
