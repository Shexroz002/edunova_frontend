import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import { resolveMediaUrl } from '../../../components/registon';

/**
 * 1v1 Bellashuv — mobil `duel/data/duel_repository.dart` va
 * `domain/duel_models.dart`.
 *
 * O'qish HTTP orqali; jonli hamma narsa `/ws/duel` socketida.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/student/duels';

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

export function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  }
  return null;
}

export function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

export function parseUtcDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasOffset ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function asRecord(value: unknown): Record<string, unknown> {
  return (value && typeof value === 'object') ? value as Record<string, unknown> : {};
}

function asList(value: unknown): Record<string, unknown>[] {
  return (Array.isArray(value) ? value : [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object');
}

/** Asosiy sahifa kartasining raqamlari: hozir kim kutyapti va o'quvchi tarixi. */
export interface DuelOverview {
  /** Hozir har qanday bellashuv navbatida turganlar. */
  waiting: number;
  games: number;
  wins: number;
}

export async function fetchDuelOverview(): Promise<DuelOverview> {
  const data = asRecord(await call<unknown>(`${BASE}/overview/`));
  return {
    waiting: asInt(data.waiting) ?? 0,
    games: asInt(data.games) ?? 0,
    wins: asInt(data.wins) ?? 0,
  };
}

/** O'quvchi bellasha oladigan bitta fan. */
export interface DuelSubject {
  /** Kichik harfdagi fan nomi; navbatga shu bilan qo'shiladi. */
  key: string;
  name: string;
  /** Fanda to'liq bellashuvga yetarli savol bor. */
  playable: boolean;
  games: number;
  wins: number;
  /** Oxirgi beshta natija, eskisidan: `w`, `l` yoki `d`. */
  form: string[];
  waiting: number;
}

export async function fetchDuelSubjects(): Promise<DuelSubject[]> {
  return asList(await call<unknown>(`${BASE}/subjects/`)).map((json) => ({
    key: asString(json.subject) ?? '',
    name: asString(json.name) ?? asString(json.subject) ?? '',
    playable: json.playable === true,
    games: asInt(json.games) ?? 0,
    wins: asInt(json.wins) ?? 0,
    form: (Array.isArray(json.form) ? json.form : []).map((mark) => String(mark)),
    waiting: asInt(json.waiting) ?? 0,
  }));
}

/** Bellashuv ko'rsatadigan o'yinchi. */
export interface DuelPlayer {
  userId: number;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  profileImage: string | null;
  schoolName: string | null;
  /** `11-sinf`, `Universitet`… */
  educationLevel: string | null;
  games: number;
  wins: number;
}

/** To'liq ism, bo'lmasa username. */
export function displayName(player: DuelPlayer): string {
  const name = [player.firstName, player.lastName]
    .filter((part): part is string => typeof part === 'string')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ');
  return name !== '' ? name : (player.username ?? 'O‘quvchi');
}

/** Ism, bo'lmasa bor nomi. */
export function shortName(player: DuelPlayer): string {
  const first = player.firstName?.trim() ?? '';
  return first !== '' ? first : displayName(player);
}

/** "42-maktab · 11-sinf", yo'g'ini tashlab. */
export function playerSubtitle(player: DuelPlayer): string {
  return [player.schoolName, player.educationLevel]
    .filter((part): part is string => typeof part === 'string')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' · ');
}

export function mapPlayer(value: unknown): DuelPlayer {
  const json = asRecord(value);
  return {
    userId: asInt(json.user_id) ?? 0,
    firstName: asString(json.first_name),
    lastName: asString(json.last_name),
    username: asString(json.username),
    profileImage: resolveMediaUrl(asString(json.profile_image)),
    schoolName: asString(json.school_name),
    educationLevel: asString(json.education_level),
    games: asInt(json.games) ?? 0,
    wins: asInt(json.wins) ?? 0,
  };
}

/** Ikki o'yinchi orasidagi hisob, o'quvchi tomonidan. */
export interface HeadToHead {
  me: number;
  opponent: number;
}

export function mapHeadToHead(value: unknown): HeadToHead {
  const json = asRecord(value);
  return { me: asInt(json.me) ?? 0, opponent: asInt(json.opponent) ?? 0 };
}

/** Ikkalasi hech qachon bellashuvni tugatmagan. */
export function isFirstMeeting(h: HeadToHead): boolean {
  return h.me === 0 && h.opponent === 0;
}

export interface DuelOption {
  label: string;
  text: string;
}

/** Bellashuv savoli — kalitlarsiz, tartibda. */
export interface DuelQuestion {
  id: number;
  text: string;
  subject: string | null;
  topic: string | null;
  tableMarkdown: string | null;
  imageUrls: string[];
  options: DuelOption[];
}

export function parseDuelQuestions(value: unknown): DuelQuestion[] {
  return asList(value).map((json) => ({
    id: asInt(json.id) ?? 0,
    text: asString(json.text) ?? '',
    subject: asString(json.subject),
    topic: asString(json.topic),
    tableMarkdown: asString(json.table_markdown),
    imageUrls: (Array.isArray(json.images) ? json.images : [])
      .map((url) => resolveMediaUrl(String(url)))
      .filter((url): url is string => url !== null),
    options: asList(json.options).map((o) => ({
      label: asString(o.label) ?? '',
      text: asString(o.text) ?? '',
    })),
  }));
}

/** `duel:matched`: kim kim bilan o'ynaydi va soat qachon boshlanib tugaydi. */
export interface DuelIntro {
  duelId: number;
  subject: string;
  questionCount: number;
  /** Server vaqti [serverOffset] bilan shu brauzer soatiga keltirilgan. */
  startsAt: Date;
  endsAt: Date;
  me: DuelPlayer;
  opponent: DuelPlayer;
  headToHead: HeadToHead;
}

export function mapIntro(json: Record<string, unknown>, received: Date): DuelIntro {
  const server = parseUtcDate(json.server_time) ?? received;
  // Brauzer soati minus server soati, shunda ikkala tomon bir lahzani sanaydi.
  const offset = received.getTime() - server.getTime();
  const local = (key: string) => {
    const value = parseUtcDate(json[key]) ?? server;
    return new Date(value.getTime() + offset);
  };
  return {
    duelId: asInt(json.duel_id) ?? 0,
    subject: asString(json.subject) ?? '',
    questionCount: asInt(json.question_count) ?? 20,
    startsAt: local('starts_at'),
    endsAt: local('ends_at'),
    me: mapPlayer(json.me),
    opponent: mapPlayer(json.opponent),
    headToHead: mapHeadToHead(json.head_to_head),
  };
}

/** Bellashuv o'quvchi uchun qanday tugagani. */
export type DuelOutcome = 'win' | 'loss' | 'draw';

export function parseOutcome(raw: string | null): DuelOutcome {
  if (raw === 'win') return 'win';
  if (raw === 'loss') return 'loss';
  return 'draw';
}

/** `duel:finished`. */
export interface DuelResult {
  duelId: number;
  outcome: DuelOutcome;
  /** `completed`, `timeout`, `abandoned` yoki `interrupted`. */
  reason: string;
  myScore: number;
  opponentScore: number;
  myBestStreak: number;
  /** Eng uzun ketma-ketlik oldingi hamma bellashuvdan yaxshi. */
  newRecord: boolean;
  headToHead: HeadToHead;
}

export function mapResult(json: Record<string, unknown>): DuelResult {
  return {
    duelId: asInt(json.duel_id) ?? 0,
    outcome: parseOutcome(asString(json.result)),
    reason: asString(json.reason) ?? '',
    myScore: asInt(json.my_score) ?? 0,
    opponentScore: asInt(json.opponent_score) ?? 0,
    myBestStreak: asInt(json.my_best_streak) ?? 0,
    newRecord: json.new_record === true,
    headToHead: mapHeadToHead(json.head_to_head),
  };
}

/** Tugagan bellashuvning bitta savoli: kalit va o'quvchi javobi bilan. */
export interface DuelReviewQuestion {
  position: number;
  question: DuelQuestion;
  correctOption: string;
  /** O'quvchi unga yetmagan bo'lsa null. */
  selected: string | null;
}

export function reviewIsCorrect(item: DuelReviewQuestion): boolean {
  return item.selected !== null && item.selected === item.correctOption;
}

/** `GET /student/duels/{id}/`. */
export interface DuelDetail {
  duelId: number;
  subject: string;
  outcome: DuelOutcome;
  reason: string;
  me: DuelPlayer;
  opponent: DuelPlayer;
  myScore: number;
  opponentScore: number;
  myBestStreak: number;
  headToHead: HeadToHead;
  questions: DuelReviewQuestion[];
  finishedAt: Date | null;
}

export async function fetchDuelDetail(duelId: number): Promise<DuelDetail> {
  const json = asRecord(await call<unknown>(`${BASE}/${duelId}/`));
  return {
    duelId: asInt(json.duel_id) ?? 0,
    subject: asString(json.subject) ?? '',
    outcome: parseOutcome(asString(json.result)),
    reason: asString(json.end_reason) ?? 'completed',
    me: mapPlayer(json.me),
    opponent: mapPlayer(json.opponent),
    myScore: asInt(json.my_score) ?? 0,
    opponentScore: asInt(json.opponent_score) ?? 0,
    myBestStreak: asInt(json.my_best_streak) ?? 0,
    headToHead: mapHeadToHead(json.head_to_head),
    finishedAt: parseUtcDate(json.finished_at),
    questions: asList(json.questions).map((q) => ({
      position: asInt(q.position) ?? 0,
      correctOption: asString(q.correct_option) ?? '',
      selected: asString(q.selected),
      question: parseDuelQuestions([{ ...q, id: q.question_id }])[0],
    })),
  };
}

/** Natijani tugagan bellashuv ko'rinishiga aylantiradi. */
export function detailToResult(detail: DuelDetail): DuelResult {
  return {
    duelId: detail.duelId,
    outcome: detail.outcome,
    reason: detail.reason,
    myScore: detail.myScore,
    opponentScore: detail.opponentScore,
    myBestStreak: detail.myBestStreak,
    newRecord: false,
    headToHead: detail.headToHead,
  };
}

/** `GET /student/duels/history/` ning bitta qatori. */
export interface DuelHistoryItem {
  duelId: number;
  subject: string;
  opponent: DuelPlayer;
  myScore: number;
  opponentScore: number;
  outcome: DuelOutcome;
  finishedAt: Date | null;
}

export async function fetchDuelHistory(limit = 20): Promise<DuelHistoryItem[]> {
  return asList(await call<unknown>(`${BASE}/history/?limit=${limit}`)).map((json) => ({
    duelId: asInt(json.duel_id) ?? 0,
    subject: asString(json.subject) ?? '',
    opponent: mapPlayer(json.opponent),
    myScore: asInt(json.my_score) ?? 0,
    opponentScore: asInt(json.opponent_score) ?? 0,
    outcome: parseOutcome(asString(json.result)),
    finishedAt: parseUtcDate(json.finished_at),
  }));
}

/**
 * Bir o'yinchi ikkinchisiga yuboradigan tayyor stiker. Faqat shular bor —
 * erkin matn yo'q — va server har o'yinchidan 10 soniyada bittasini o'tkazadi.
 */
export type DuelReactionKind = 'clap' | 'fire' | 'wow' | 'oops' | 'fair';

export const REACTION_LABELS: Record<DuelReactionKind, string> = {
  clap: 'Qoyil!',
  fire: 'Zo‘r!',
  wow: 'Voy!',
  oops: 'Ups!',
  fair: 'Halol o‘yin',
};

export function parseReaction(wire: string | null): DuelReactionKind | null {
  return wire !== null && wire in REACTION_LABELS ? wire as DuelReactionKind : null;
}

/**
 * Fan navbati, uning a'zosi ko'rgandek (`queue:joined` / `queue:waiting`):
 * kutayotgan boshqalar va server juftlarni qachon tanlashi.
 */
export interface DuelQueueView {
  /** Navbatdagilar, o'quvchining o'zi ham. */
  waiting: number;
  /** Boshqalar, eng uzoq kutgani birinchi. */
  candidates: DuelPlayer[];
  /** Tanlov qachon ishlaydi; ikkitadan kam kutayotgan bo'lsa null. */
  pickAt: Date | null;
}

export function mapQueue(json: Record<string, unknown>, received: Date): DuelQueueView {
  const server = parseUtcDate(json.server_time) ?? received;
  const pickAt = parseUtcDate(json.pick_at);
  const offset = received.getTime() - server.getTime();
  return {
    waiting: asInt(json.waiting) ?? 0,
    candidates: asList(json.candidates).map(mapPlayer),
    pickAt: pickAt === null ? null : new Date(pickAt.getTime() + offset),
  };
}
