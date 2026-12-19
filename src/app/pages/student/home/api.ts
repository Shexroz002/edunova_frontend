import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Asosiy sahifaning ma'lumot qatlami.
 *
 * Har bir model mobil ilovadagi ekvivalentidan ko'chirilgan — maydon nomlari
 * va hisoblash qoidalari o'sha fayllarda jonli serverga qarshi tekshirilgan:
 *
 * * `analytics_models.dart` — `SubjectStats`, `OverallStats`
 * * `session_models.dart`   — `HistoryItem` (`canResume`, `answered`, `progress`)
 * * `mistake_models.dart`   — `MistakeOverview`
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

async function get<T>(path: string): Promise<T> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const request = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    headers: { accept: 'application/json', Authorization: `Bearer ${accessToken}` },
  });

  let response = await request(token);
  if (response.status === 401) {
    token = (await refreshStoredAuthToken())?.access_token ?? null;
    if (!token) throw new Error('Sessiya tugagan. Qayta kiring');
    response = await request(token);
  }
  if (!response.ok) throw new Error(`So'rov bajarilmadi: ${response.status}`);

  return response.json() as Promise<T>;
}

// ── Fan natijalari ────────────────────────────────────────────────────────────

export interface SubjectStats {
  subject: string;
  correct: number;
  wrong: number;
  total: number;
  percent: number;
}

interface SubjectApi {
  subject_name?: string;
  correct_answer?: number;
  wrong_answer?: number;
  total_answer?: number;
  percentage?: number;
}

/** Katta harfli yozilish afzal — fan nomi shunday yoziladi. */
function betterSpelling(a: string, b: string): string {
  const aUpper = a.length > 0 && a[0] === a[0].toUpperCase();
  const bUpper = b.length > 0 && b[0] === b[0].toUpperCase();
  if (aUpper === bUpper) return a;
  return aUpper ? a : b;
}

/**
 * Bir xil fanning turli yozilishlarini birlashtiradi.
 *
 * `analytics/subjects` har bir saqlangan yozilish uchun alohida qator
 * qaytaradi ("matematika", "Matematika"), shuning uchun ular qo'shiladi —
 * aks holda tavsiya besh javoblik tasodifiy qatorni haqiqiy natijadan
 * ustun qo'yadi (`SubjectStats.merged`).
 */
export function mergeSubjects(rows: SubjectStats[]): SubjectStats[] {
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
    });
  }

  return [...byName.values()];
}

/** Birlashtirilgan va eng past natijadan boshlab saralangan (`SubjectResults.ordered`). */
export function orderedSubjects(rows: SubjectStats[]): SubjectStats[] {
  return mergeSubjects(rows).sort((a, b) => a.percent - b.percent);
}

export async function fetchSubjects(): Promise<SubjectStats[]> {
  const data = await get<SubjectApi[]>('/api/v1/student/quizzes/analytics/subjects');
  return (Array.isArray(data) ? data : []).map((row) => ({
    subject: row.subject_name ?? 'Fan',
    correct: row.correct_answer ?? 0,
    wrong: row.wrong_answer ?? 0,
    total: row.total_answer ?? 0,
    percent: row.percentage ?? 0,
  }));
}

// ── Tugallanmagan sessiyalar ──────────────────────────────────────────────────

export interface UnfinishedSession {
  sessionId: number;
  title: string | null;
  answered: number;
  totalQuestions: number;
  /** 0..1 */
  progress: number;
}

interface HistoryApi {
  session_id?: number;
  title?: string | null;
  correct_answers?: number | null;
  wrong_answers?: number | null;
  total_questions?: number | null;
  status?: string | null;
  duration_minutes?: number | null;
  deadline_at?: string | null;
  attempt_finished?: boolean;
  answered_count?: number | null;
}

/**
 * Davom ettirish mumkinmi — `HistoryItem.canResume`.
 *
 * Vaqt chegarasi bor sessiya qaytarilmaydi: o'quvchi chiqib ketganda soat
 * to'xtamaydi, shuning uchun keyin qaytish — davom ettirish emas, birovning
 * daqiqalarini sarflash.
 */
function canResume(item: HistoryApi): boolean {
  const finished = item.attempt_finished ?? true;
  if (finished || (item.status ?? 'running').toLowerCase() !== 'running') return false;
  return item.duration_minutes == null && item.deadline_at == null;
}

export async function fetchUnfinished(): Promise<UnfinishedSession[]> {
  const data = await get<{ items?: HistoryApi[] }>('/api/v1/student/sessions/me/history/?page=1&size=30');

  return (data.items ?? []).filter(canResume).map((item) => {
    const finished = item.attempt_finished ?? true;
    const answered = finished
      ? (item.correct_answers ?? 0) + (item.wrong_answers ?? 0)
      : (item.answered_count ?? 0);
    const total = item.total_questions ?? 0;
    return {
      sessionId: item.session_id ?? 0,
      title: item.title ?? null,
      answered,
      totalQuestions: total,
      progress: total === 0 ? 0 : Math.min(1, Math.max(0, answered / total)),
    };
  });
}

// ── Xatolar banki ─────────────────────────────────────────────────────────────

export interface MistakeOverview {
  total: number;
  due: number;
}

export async function fetchMistakes(): Promise<MistakeOverview> {
  const data = await get<{ total?: number; due?: number }>('/api/v1/student/mistakes/overview/');
  return { total: data.total ?? 0, due: data.due ?? 0 };
}

// ── Umumiy ko'rsatkichlar ─────────────────────────────────────────────────────

export async function fetchAttempts(): Promise<number> {
  const data = await get<{ total_quiz_session?: number }>('/api/v1/student/quizzes/analytics/overall/cards');
  return data.total_quiz_session ?? 0;
}

// ── Bellashuv ko'rsatkichlari ─────────────────────────────────────────────────

/** `GET /student/duels/overview/` — `duel_models.dart` dagi `DuelOverview`. */
export interface DuelOverview {
  /** Hozir navbatda turganlar. */
  waiting: number;
  games: number;
  wins: number;
}

export async function fetchDuelOverview(): Promise<DuelOverview> {
  const data = await get<{ waiting?: number; games?: number; wins?: number }>(
    '/api/v1/student/duels/overview/',
  );
  return { waiting: data.waiting ?? 0, games: data.games ?? 0, wins: data.wins ?? 0 };
}
