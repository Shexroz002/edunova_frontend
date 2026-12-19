import { useCallback, useEffect, useRef, useState } from 'react';
import { getValidAccessToken } from '../../../lib/auth';
import {
  asInt, asString, fetchDuelDetail, detailToResult, mapIntro, mapQueue, mapResult,
  parseDuelQuestions, parseReaction,
  type DuelIntro, type DuelPlayer, type DuelQuestion, type DuelReactionKind, type DuelResult,
} from './api';

/**
 * Bitta Bellashuvni `/ws/duel` ustida olib boradi: navbat, sanoq, o'yin,
 * natija — mobil `duel/presentation/duel_controller.dart`.
 *
 * Hakam — server: u har javobni baholaydi va soatga egalik qiladi, shuning
 * uchun bu yerda faqat u aytganning aksi chiziladi. Uzilgan socket o'zi
 * qayta ulanadi; server keyin `connection:ready` ni o'ynalayotgan bellashuv
 * bilan yuboradi va holat o'sha suratdan tiklanadi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

/** Javob hukmi keyingi savolgacha qancha turadi. */
export const REVEAL_MS = 800;
/** Server baholamagan javob shuncha vaqtdan keyin qo'yib yuboriladi. */
const PENDING_TIMEOUT_MS = 6000;
/** Teng hisob "qaytish" bo'lishi uchun o'quvchi qanchalik orqada bo'lgani kerak. */
const COMEBACK_FROM = 3;
/** Tanlangan raqib VS kartasidan oldin navbatda qancha belgilanib turadi. */
const PICKED_MS = 1500;
/** Shuncha vaqtda bitta stiker — server tezrog'ini tashlab yuboradi. */
export const REACTION_COOLDOWN_MS = 10_000;

/** [sentAt] da yuborilgan stiker [now] da hali keyingisini to'syaptimi. */
export function reactionCoolingDown(sentAt: Date | null, now: Date): boolean {
  return sentAt !== null && now.getTime() - sentAt.getTime() < REACTION_COOLDOWN_MS;
}

/** O'quvchi Bellashuvning qayerida. */
export type DuelPhase =
  /** Socket ochilmoqda. */
  | 'connecting'
  /** Fan navbatida. */
  | 'searching'
  /** Juftlashdi; savollar kelguncha 3-2-1 ishlaydi. */
  | 'matched'
  /** Javob bermoqda. */
  | 'playing'
  /** Hamma savolga javob berildi; raqib hali davom etyapti. */
  | 'waiting'
  | 'finished'
  /** Raqib sanoq paytida chiqib ketdi; hech kimga hisoblanmaydi. */
  | 'cancelled'
  /** Bellashuv boshlanmadi (savol yetmadi, allaqachon bellashuvda…). */
  | 'failed';

export type SocketStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'closed';

/** O'yin paytida tost qilishga arziydigan narsa. */
export type DuelNoticeKind =
  | 'opponentAhead' | 'youAhead' | 'comeback' | 'opponentLeft' | 'opponentBack';

/** Tost; [id] har yangisida o'zgaradi, shunda bir xil turi takrorlana oladi. */
export interface DuelNotice {
  kind: DuelNoticeKind;
  id: number;
}

/** Endigina berilgan javob, keyingi savoldan oldin bir lahza ko'rsatiladi. */
export interface DuelReveal {
  position: number;
  selected: string;
  correctOption: string;
}

/** Ekrandagi stiker; [id] har yangisida o'zgaradi. */
export interface DuelReaction {
  kind: DuelReactionKind;
  /** O'quvchi yuborgan, raqibdan kelgan emas. */
  mine: boolean;
  id: number;
}

export interface DuelState {
  subject: string;
  subjectName: string;
  phase: DuelPhase;
  socket: SocketStatus;
  /** Navbatdagilar, o'quvchining o'zi ham. */
  waiting: number;
  searchStartedAt: Date | null;
  intro: DuelIntro | null;
  questions: DuelQuestion[];
  /** Har javob to'g'ri yoki xato, tartibda. */
  myResults: boolean[];
  opponentResults: boolean[];
  myScore: number;
  opponentScore: number;
  myStreak: number;
  opponentOnline: boolean;
  opponentDone: boolean;
  /** Yuborilgan va hali baholanmagan variant. */
  pending: string | null;
  reveal: DuelReveal | null;
  notice: DuelNotice | null;
  result: DuelResult | null;
  error: string | null;
  /** Hisob tenglashganidan beri o'quvchi eng ko'p qancha orqada bo'lgani. */
  worstDeficit: number;
  reaction: DuelReaction | null;
  reactedAt: Date | null;
  /** O'quvchi raqib stikerlarini shu bellashuv uchun o'chirdi. */
  reactionsHidden: boolean;
  /** Navbatdagi boshqalar, tanlovdan oldin ko'rsatiladi. */
  candidates: DuelPlayer[];
  /** Server juftlarni qachon tanlashi, shu brauzer soatida. */
  pickAt: Date | null;
  /** Server tanlagan nomzod; VS kartasidan oldin ro'yxatda belgilanadi. */
  pickedId: number | null;
}

/** Ekrandagi savolning 1 dan boshlangan raqami. */
export function positionOf(state: DuelState): number {
  return state.reveal?.position ?? state.myResults.length + 1;
}

/** Ekrandagi savol, qolgani bo'lsa. */
export function currentQuestion(state: DuelState): DuelQuestion | null {
  const index = positionOf(state) - 1;
  return index >= 0 && index < state.questions.length ? state.questions[index] : null;
}

/** Raqib turgan savol. */
export function opponentPositionOf(state: DuelState): number {
  return state.opponentResults.length + (state.opponentDone ? 0 : 1);
}

export function isOffline(status: SocketStatus): boolean {
  return status === 'reconnecting' || status === 'closed';
}

const initialState = (subject: string, subjectName: string): DuelState => ({
  subject,
  subjectName,
  phase: 'connecting',
  socket: 'idle',
  waiting: 0,
  searchStartedAt: null,
  intro: null,
  questions: [],
  myResults: [],
  opponentResults: [],
  myScore: 0,
  opponentScore: 0,
  myStreak: 0,
  opponentOnline: true,
  opponentDone: false,
  pending: null,
  reveal: null,
  notice: null,
  result: null,
  error: null,
  worstDeficit: 0,
  reaction: null,
  reactedAt: null,
  reactionsHidden: false,
  candidates: [],
  pickAt: null,
  pickedId: null,
});

export interface DuelActions {
  /** Ekrandagi savolning javobini yuboradi. Biri yo'lda bo'lsa e'tiborsiz. */
  answer: (option: string) => void;
  /** Raqibga stiker yuboradi; o'yindan tashqarida va sovish vaqtida e'tiborsiz. */
  react: (kind: DuelReactionKind) => void;
  /** Raqib stikerlarini shu bellashuv oxirigacha ko'rsatadi yoki yashiradi. */
  toggleReactions: () => void;
  /** O'sha fan navbatiga qaytadi: bekordan keyin yoki yangi raqib uchun. */
  searchAgain: () => void;
  /** Navbatdan chiqadi (socket ekran bilan yopiladi). */
  leaveQueue: () => void;
}

export function useDuel(subject: string, subjectName: string): DuelState & DuelActions {
  const [state, setState] = useState<DuelState>(() => initialState(subject, subjectName));

  const socket = useRef<WebSocket | null>(null);
  const heartbeat = useRef<number | undefined>(undefined);
  const revealTimer = useRef<number | undefined>(undefined);
  const pendingTimer = useRef<number | undefined>(undefined);
  const pickedTimer = useRef<number | undefined>(undefined);
  const noticeIds = useRef(0);
  const reactionIds = useRef(0);
  const lastDuelId = useRef<number | null>(null);
  /** Freym ishlovchisi doim oxirgi holatni ko'rishi uchun. */
  const live = useRef(state);
  live.current = state;

  const send = useCallback((event: string, data: Record<string, unknown> = {}) => {
    const ws = socket.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify({ event, data }));
    return true;
  }, []);

  const joinQueue = useCallback(() => {
    if (send('queue:join', { subject })) {
      setState((s) => ({
        ...s,
        phase: 'searching',
        searchStartedAt: s.searchStartedAt ?? new Date(),
      }));
    }
  }, [send, subject]);

  const notice = (kind: DuelNoticeKind): DuelNotice => {
    noticeIds.current += 1;
    return { kind, id: noticeIds.current };
  };

  /**
   * Yetakchilik qo'ldan qo'lga o'tganda va o'quvchi ancha orqadan
   * tenglashganda tost chiqaradi.
   */
  const noticeAfterScore = (s: DuelState, before: number): Partial<DuelState> => {
    const now = s.myScore - s.opponentScore;
    const deficit = now < 0 ? -now : 0;
    let worst = deficit > s.worstDeficit ? deficit : s.worstDeficit;
    let next: DuelNotice | null = null;
    if (now === 0 && before < 0 && worst >= COMEBACK_FROM) {
      next = notice('comeback');
      worst = 0;
    } else if (now < 0 && before >= 0) {
      next = notice('opponentAhead');
    } else if (now > 0 && before <= 0) {
      next = notice('youAhead');
      worst = 0;
    }
    return { worstDeficit: worst, notice: next ?? s.notice };
  };

  const loadFinished = useCallback(async (duelId: number) => {
    try {
      const detail = await fetchDuelDetail(duelId);
      window.clearTimeout(revealTimer.current);
      window.clearTimeout(pendingTimer.current);
      setState((s) => ({
        ...s,
        phase: 'finished',
        result: detailToResult(detail),
        reveal: null,
        pending: null,
      }));
    } catch {
      setState((s) => ({
        ...s,
        phase: 'failed',
        error: 'Bellashuv natijasini yuklab bo‘lmadi.',
      }));
    }
  }, []);

  const onFrame = useCallback((raw: string) => {
    let frame: { event?: unknown; data?: unknown };
    try {
      frame = JSON.parse(raw) as { event?: unknown; data?: unknown };
    } catch {
      return;
    }
    const data = (frame.data && typeof frame.data === 'object')
      ? frame.data as Record<string, unknown>
      : {};

    switch (frame.event) {
      case 'connection:ready': {
        const snapshot = data.active_duel;
        if (snapshot && typeof snapshot === 'object') {
          restore(snapshot as Record<string, unknown>);
          return;
        }
        const previous = live.current;
        const wasInDuel = ['matched', 'playing', 'waiting'].includes(previous.phase);
        if (wasInDuel && lastDuelId.current !== null) {
          // Socket uzilganida bellashuv tugagan: server faqat jonli
          // socketlarga aytadi.
          void loadFinished(lastDuelId.current);
        } else if (previous.phase === 'connecting' || previous.phase === 'searching') {
          // Qayta ulanish serverdagi navbat o'rnini bekor qiladi: qayta olamiz.
          joinQueue();
        }
        return;
      }
      case 'queue:joined':
      case 'queue:waiting': {
        const queue = mapQueue(data, new Date());
        setState((s) => ({
          ...s,
          phase: 'searching',
          waiting: queue.waiting,
          candidates: queue.candidates,
          pickAt: queue.pickAt,
        }));
        return;
      }
      case 'duel:matched':
        onMatched(data);
        return;
      case 'duel:started':
        setState((s) => ({
          ...s,
          phase: 'playing',
          questions: parseDuelQuestions(data.questions),
        }));
        return;
      case 'duel:answer_result':
        onMyAnswer(data);
        return;
      case 'duel:progress':
        onOpponentAnswer(data);
        return;
      case 'duel:opponent_left':
        setState((s) => ({ ...s, opponentOnline: false, notice: notice('opponentLeft') }));
        return;
      case 'duel:opponent_returned':
        setState((s) => ({ ...s, opponentOnline: true, notice: notice('opponentBack') }));
        return;
      case 'duel:reaction': {
        const kind = parseReaction(asString(data.kind));
        if (kind === null || live.current.reactionsHidden) return;
        reactionIds.current += 1;
        const id = reactionIds.current;
        setState((s) => ({ ...s, reaction: { kind, mine: false, id } }));
        return;
      }
      case 'duel:cancelled':
        setState((s) => ({ ...s, phase: 'cancelled' }));
        return;
      case 'duel:finished':
        window.clearTimeout(revealTimer.current);
        window.clearTimeout(pendingTimer.current);
        setState((s) => ({
          ...s,
          phase: 'finished',
          result: mapResult(data),
          reveal: null,
          pending: null,
        }));
        return;
      case 'error':
        onError(asString(data.code), asString(data.message));
        return;
      default:
        // `ping` javobiga qo'shib ortiqcha freym kelishi mumkin — e'tiborsiz.
        return;
    }

    /**
     * Tanlov bo'ldi. O'quvchi ro'yxatda ko'rgan raqib avval o'sha yerda
     * [PICKED_MS] belgilanadi; sanoq baribir server soatida ketadi.
     */
    function onMatched(payload: Record<string, unknown>) {
      const intro = mapIntro(payload, new Date());
      lastDuelId.current = intro.duelId;
      const previous = live.current;
      const seen = previous.phase === 'searching'
        && previous.candidates.some((c) => c.userId === intro.opponent.userId);
      if (!seen) {
        setState((s) => ({ ...s, phase: 'matched', intro }));
        return;
      }
      setState((s) => ({ ...s, intro, pickedId: intro.opponent.userId, pickAt: null }));
      window.clearTimeout(pickedTimer.current);
      pickedTimer.current = window.setTimeout(() => {
        setState((s) => (s.phase === 'searching' ? { ...s, phase: 'matched' } : s));
      }, PICKED_MS);
    }

    function restore(payload: Record<string, unknown>) {
      const intro = mapIntro(payload, new Date());
      lastDuelId.current = intro.duelId;
      const results = (key: string) => (Array.isArray(payload[key]) ? payload[key] : [])
        .map((value) => value === true);
      const mine = results('my_results');
      const theirs = results('opponent_results');
      const started = payload.started === true;
      const done = mine.length >= intro.questionCount;
      setState((s) => ({
        ...s,
        phase: !started ? 'matched' : (done ? 'waiting' : 'playing'),
        intro,
        questions: started ? parseDuelQuestions(payload.questions) : [],
        myResults: mine,
        opponentResults: theirs,
        myScore: asInt(payload.my_score) ?? mine.filter(Boolean).length,
        opponentScore: asInt(payload.opponent_score) ?? theirs.filter(Boolean).length,
        myStreak: asInt(payload.my_streak) ?? 0,
        opponentOnline: payload.opponent_online !== false,
        opponentDone: theirs.length >= intro.questionCount,
        pending: null,
        reveal: null,
      }));
    }

    function onMyAnswer(payload: Record<string, unknown>) {
      window.clearTimeout(pendingTimer.current);
      const previous = live.current;
      const position = asInt(payload.position) ?? positionOf(previous);
      const correct = payload.is_correct === true;
      const reveal: DuelReveal = {
        position,
        selected: asString(payload.selected) ?? previous.pending ?? '',
        correctOption: asString(payload.correct_option) ?? '',
      };
      const before = previous.myScore - previous.opponentScore;
      const myScore = asInt(payload.score) ?? previous.myScore + (correct ? 1 : 0);

      setState((s) => {
        const next: DuelState = {
          ...s,
          myResults: [...s.myResults, correct],
          myScore,
          myStreak: asInt(payload.streak) ?? 0,
          reveal,
          pending: null,
        };
        return { ...next, ...noticeAfterScore(next, before) };
      });

      window.clearTimeout(revealTimer.current);
      const done = payload.done === true;
      revealTimer.current = window.setTimeout(() => {
        setState((s) => ({ ...s, reveal: null, phase: done ? 'waiting' : s.phase }));
      }, REVEAL_MS);
    }

    function onOpponentAnswer(payload: Record<string, unknown>) {
      const previous = live.current;
      const before = previous.myScore - previous.opponentScore;
      const correct = payload.is_correct === true;
      setState((s) => {
        const next: DuelState = {
          ...s,
          opponentResults: [...s.opponentResults, correct],
          opponentScore: asInt(payload.score) ?? s.opponentScore + (correct ? 1 : 0),
          opponentDone: payload.done === true,
        };
        return { ...next, ...noticeAfterScore(next, before) };
      });
    }

    function onError(code: string | null, message: string | null) {
      if (code === 'wrong_position' || code === 'not_running' || code === 'bad_option') {
        // Server bilan qadam adashdi: o'quvchi yana urinib ko'rsin.
        window.clearTimeout(pendingTimer.current);
        setState((s) => ({ ...s, pending: null }));
        return;
      }
      if (code === 'not_enough_questions' || code === 'bad_subject' || code === 'in_duel') {
        setState((s) => ({
          ...s,
          phase: 'failed',
          error: message ?? 'Bellashuvni boshlab bo‘lmadi.',
        }));
      }
    }
  }, [joinQueue, loadFinished]);

  // ── Socket ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    let closed = false;
    let retry: number | undefined;

    const connect = (reconnecting: boolean) => {
      if (closed) return;
      setState((s) => ({ ...s, socket: reconnecting ? 'reconnecting' : 'connecting' }));

      void (async () => {
        const token = await getValidAccessToken();
        if (!token || closed) return;
        const wsBase = API_BASE_URL.replace(/^http/, 'ws').replace(/\/+$/, '');
        const ws = new WebSocket(`${wsBase}/ws/duel?token=${encodeURIComponent(token)}`);
        socket.current = ws;

        ws.onopen = () => {
          if (closed) return;
          setState((s) => ({ ...s, socket: 'connected' }));
          heartbeat.current = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ event: 'ping', data: {} }));
            }
          }, 25_000);
        };
        ws.onmessage = (event) => onFrame(String(event.data));
        ws.onclose = () => {
          window.clearInterval(heartbeat.current);
          if (closed) return;
          setState((s) => ({ ...s, socket: 'closed' }));
          retry = window.setTimeout(() => connect(true), 3000);
        };
      })().catch(() => undefined);
    };

    connect(false);

    return () => {
      closed = true;
      window.clearTimeout(retry);
      window.clearInterval(heartbeat.current);
      window.clearTimeout(revealTimer.current);
      window.clearTimeout(pendingTimer.current);
      window.clearTimeout(pickedTimer.current);
      socket.current?.close();
      socket.current = null;
    };
  }, [onFrame]);

  const answer = useCallback((option: string) => {
    const s = live.current;
    if (s.phase !== 'playing' || s.pending !== null || s.reveal !== null) return;
    if (s.intro === null || currentQuestion(s) === null) return;
    const sent = send('duel:answer', {
      duel_id: s.intro.duelId,
      position: positionOf(s),
      option,
    });
    if (!sent) return;
    setState((value) => ({ ...value, pending: option }));
    window.clearTimeout(pendingTimer.current);
    pendingTimer.current = window.setTimeout(() => {
      setState((value) => ({ ...value, pending: null }));
    }, PENDING_TIMEOUT_MS);
  }, [send]);

  const react = useCallback((kind: DuelReactionKind) => {
    const s = live.current;
    const inPlay = s.phase === 'playing' || s.phase === 'waiting';
    if (!inPlay || s.intro === null || reactionCoolingDown(s.reactedAt, new Date())) return;
    if (!send('duel:react', { duel_id: s.intro.duelId, kind })) return;
    reactionIds.current += 1;
    const id = reactionIds.current;
    setState((value) => ({
      ...value,
      reactedAt: new Date(),
      reaction: { kind, mine: true, id },
    }));
  }, [send]);

  const searchAgain = useCallback(() => {
    window.clearTimeout(revealTimer.current);
    window.clearTimeout(pickedTimer.current);
    setState((s) => ({ ...initialState(subject, subjectName), socket: s.socket }));
    joinQueue();
  }, [subject, subjectName, joinQueue]);

  return {
    ...state,
    answer,
    react,
    toggleReactions: () => setState((s) => ({ ...s, reactionsHidden: !s.reactionsHidden })),
    searchAgain,
    leaveQueue: () => { send('queue:leave'); },
  };
}
