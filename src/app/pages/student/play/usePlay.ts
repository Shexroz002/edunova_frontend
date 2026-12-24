import { useCallback, useEffect, useRef, useState } from 'react';
import { getStoredAuthSession, getValidAccessToken } from '../../../lib/auth';
import { markRoomDone, type PlayOrigin } from '../../../lib/botLink';
import {
  fetchInfo, fetchQuestions, fetchSavedAnswers, finish, finishBotRoom, isMultiplayer, reportQuestionOrder,
  saveAnswer, sendResultToBot, type FinishResult, type QuestionContent, type SessionInfo,
} from './api';

/**
 * Ishlanayotgan sessiyaning holati — mobil `play_controller.dart` ko'chirmasi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

export interface PlayState {
  loading: boolean;
  loadError: string | null;
  info: SessionInfo | null;
  questions: QuestionContent[];
  answers: Map<number, string>;
  index: number;
  remainingSeconds: number | null;
  submitting: boolean;
  submitError: string | null;
  /** Host sessiyani tugatdi — javoblar yuborilmoqda. */
  finishedByHost: boolean;
  result: FinishResult | null;
}

export interface PlayActions {
  select: (label: string) => void;
  goTo: (target: number) => void;
  next: () => void;
  previous: () => void;
  submit: (automatic?: boolean) => Promise<void>;
  reload: () => void;
}

interface Progress {
  answers: Record<string, string>;
  index: number;
}

function storageKey(sessionId: number) {
  return `play_progress_${sessionId}`;
}

/** Muddat: savollardan, bo'lmasa info'dan, bo'lmasa boshlanish + davomiylik. */
function deadlineFrom(
  questionsDeadline: Date | null, info: SessionInfo, startedAt: Date | null,
): Date | null {
  if (questionsDeadline) return questionsDeadline;
  if (info.deadlineAt) return info.deadlineAt;
  const start = startedAt ?? info.startedAt;
  const minutes = info.durationMinutes;
  if (!start || !minutes || minutes <= 0) return null;
  return new Date(start.getTime() + minutes * 60_000);
}

export function usePlay(sessionId: number, origin: PlayOrigin = null): PlayState & PlayActions {
  const [state, setState] = useState<PlayState>({
    loading: true,
    loadError: null,
    info: null,
    questions: [],
    answers: new Map(),
    index: 0,
    remainingSeconds: null,
    submitting: false,
    submitError: null,
    finishedByHost: false,
    result: null,
  });

  const deadline = useRef<Date | null>(null);
  const live = useRef({ answers: new Map<number, string>(), index: 0, result: false, submitting: false });
  const socket = useRef<WebSocket | null>(null);
  const retry = useRef<number | undefined>(undefined);
  const [nonce, setNonce] = useState(0);

  const saveProgress = useCallback(() => {
    const data: Progress = {
      answers: Object.fromEntries([...live.current.answers].map(([k, v]) => [String(k), v])),
      index: live.current.index,
    };
    try {
      localStorage.setItem(storageKey(sessionId), JSON.stringify(data));
    } catch {
      // Xotira yopiq bo'lsa ham o'yin davom etaveradi.
    }
  }, [sessionId]);

  // ── Yuklash ────────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, loadError: null }));

    (async () => {
      try {
        const [info, data] = await Promise.all([fetchInfo(sessionId), fetchQuestions(sessionId)]);
        if (cancelled) return;

        deadline.current = deadlineFrom(data.deadlineAt, info, data.startedAt);

        // Qurilmadagi nusxani tiklaymiz.
        const answers = new Map<number, string>();
        let index = 0;
        const valid = new Set(data.questions.map((q) => q.id));
        try {
          const raw = localStorage.getItem(storageKey(sessionId));
          if (raw) {
            const saved = JSON.parse(raw) as Progress;
            for (const [key, value] of Object.entries(saved.answers ?? {})) {
              const id = Number(key);
              if (valid.has(id) && typeof value === 'string') answers.set(id, value);
            }
            if (Number.isInteger(saved.index) && saved.index >= 0 && saved.index < data.questions.length) {
              index = saved.index;
            }
          }
        } catch {
          localStorage.removeItem(storageKey(sessionId));
        }

        // Serverdagi nusxa ustun: u yagona joy bo'lib, hamma qurilmani ko'radi.
        // Server bilmagan javob oflayn berilgan — saqlanadi va yuboriladi.
        try {
          const stored = await fetchSavedAnswers(sessionId);
          if (!cancelled) {
            const unsent = new Map<number, string>();
            for (const [id, label] of answers) if (!stored.has(id)) unsent.set(id, label);
            for (const [id, label] of stored) if (valid.has(id)) answers.set(id, label);
            for (const [id, label] of unsent) {
              saveAnswer(sessionId, id, label).catch(() => undefined);
            }
          }
        } catch {
          // Oflayn: qurilmadagi nusxa bilan davom etaveramiz.
        }

        if (cancelled) return;
        live.current.answers = answers;
        live.current.index = index;
        setState((s) => ({ ...s, loading: false, info, questions: data.questions, answers: new Map(answers), index }));
        saveProgress();
      } catch (err: unknown) {
        if (cancelled) return;
        setState((s) => ({
          ...s, loading: false,
          loadError: err instanceof Error ? err.message : "Sessiyani yuklab bo'lmadi",
        }));
      }
    })();

    return () => { cancelled = true; };
  }, [sessionId, nonce, saveProgress]);

  // ── Yuborish ───────────────────────────────────────────────────────────────
  const submit = useCallback(async (automatic = false) => {
    if (live.current.submitting || live.current.result) return;
    live.current.submitting = true;
    setState((s) => ({ ...s, submitting: true, submitError: null }));

    try {
      const result = origin === 'bot-room'
        ? await finishBotRoom(sessionId, live.current.answers)
        : await finish(sessionId, live.current.answers);
      if (origin === 'bot-room') markRoomDone(sessionId, getStoredAuthSession()?.user?.id);
      // Natija ilovada baribir ko'rinadi, shuning uchun xatosi kutilmaydi.
      if (origin === 'bot') sendResultToBot(sessionId).catch(() => undefined);
      live.current.result = true;
      localStorage.removeItem(storageKey(sessionId));
      setState((s) => ({ ...s, submitting: false, result }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Javoblarni yuborib bo'lmadi";
      setState((s) => ({ ...s, submitting: false, submitError: message }));
      // Vaqt tugadi yoki host yakunladi: orqa fonda urinishda davom etamiz.
      if (automatic) {
        window.clearTimeout(retry.current);
        retry.current = window.setTimeout(() => { void submit(true); }, 5000);
      }
    } finally {
      live.current.submitting = false;
    }
  }, [sessionId, origin]);

  // ── Taymer ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (state.loading || state.loadError || state.result) return undefined;
    if (!deadline.current) {
      setState((s) => (s.remainingSeconds === null ? s : { ...s, remainingSeconds: null }));
      return undefined;
    }

    const tick = () => {
      const end = deadline.current;
      if (!end || live.current.result) return;
      const left = Math.max(0, Math.round((end.getTime() - Date.now()) / 1000));
      setState((s) => (s.remainingSeconds === left ? s : { ...s, remainingSeconds: left }));
      if (left === 0 && !live.current.submitting) void submit(true);
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [state.loading, state.loadError, state.result, submit]);

  // ── Multiplayer: xona socketi ──────────────────────────────────────────────
  useEffect(() => {
    if (state.loading || !isMultiplayer(state.info)) return undefined;

    let closed = false;
    let heartbeat: number | undefined;

    (async () => {
      const token = await getValidAccessToken();
      if (!token || closed) return;
      const wsBase = API_BASE_URL.replace(/^http/, 'ws').replace(/\/+$/, '');
      const ws = new WebSocket(`${wsBase}/ws/quiz/sessions/${sessionId}?token=${encodeURIComponent(token)}`);
      socket.current = ws;

      ws.onopen = () => {
        heartbeat = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event: 'ping' }));
        }, 25_000);
      };

      ws.onmessage = (event) => {
        try {
          const frame = JSON.parse(String(event.data)) as { event?: string };
          if (frame.event === 'session_finished' && !live.current.result) {
            setState((s) => ({ ...s, finishedByHost: true }));
            window.setTimeout(() => { if (!closed) void submit(true); }, 1600);
          }
        } catch {
          // Noma'lum freym — e'tiborsiz. Backend issue #13: har `ping` ga
          // `pong` dan tashqari ortiqcha `error` ham keladi.
        }
      };
    })().catch(() => undefined);

    return () => {
      closed = true;
      window.clearInterval(heartbeat);
      socket.current?.close();
      socket.current = null;
    };
  }, [state.loading, state.info, sessionId, submit]);

  useEffect(() => () => window.clearTimeout(retry.current), []);

  // ── Harakatlar ─────────────────────────────────────────────────────────────
  const reportOrder = useCallback((index: number) => {
    const participantId = state.info?.currentParticipantId;
    if (participantId == null || !isMultiplayer(state.info)) return;
    reportQuestionOrder(sessionId, participantId, index + 1).catch(() => undefined);
  }, [state.info, sessionId]);

  const select = useCallback((label: string) => {
    const question = state.questions[live.current.index];
    if (!question || live.current.result || live.current.submitting) return;

    live.current.answers.set(question.id, label);
    setState((s) => ({ ...s, answers: new Map(live.current.answers) }));
    saveProgress();
    // Serverga ham yozamiz: shu sabab test boshqa qurilmada ham o'z joyidan
    // davom etadi. Yuborilmay qolsa qurilmadagi nusxa saqlanib qoladi.
    saveAnswer(sessionId, question.id, label).catch(() => undefined);
  }, [state.questions, sessionId, saveProgress]);

  const goTo = useCallback((target: number) => {
    if (target < 0 || target >= state.questions.length || target === live.current.index) return;
    live.current.index = target;
    setState((s) => ({ ...s, index: target }));
    saveProgress();
    reportOrder(target);
  }, [state.questions.length, saveProgress, reportOrder]);

  return {
    ...state,
    select,
    goTo,
    next: () => goTo(live.current.index + 1),
    previous: () => goTo(live.current.index - 1),
    submit,
    reload: () => setNonce((n) => n + 1),
  };
}
