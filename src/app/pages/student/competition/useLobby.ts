import { useCallback, useEffect, useRef, useState } from 'react';
import { getValidAccessToken } from '../../../lib/auth';
import {
  chatFromEvent, fetchInfo, fetchParticipants, invite as sendInvite, isPresent, leaveSession,
  parseRoomEvent, participantFromEvent, startSession,
  type RoomChatMessage, type RoomInfo, type SessionParticipant,
} from './api';

/**
 * Kutish xonasi — mobil `competition/presentation/lobby_controller.dart`.
 *
 * `/ws/quiz/sessions/{id}` ga ulanishning o'zi o'quvchini serverda "tayyor"
 * deb belgilaydi, shuning uchun ataylab tayyorlik tugmasi yo'q. Xona chati
 * o'sha socketda yuradi: server `chat_message` ni hammaga, yuboruvchiga ham
 * uzatadi va hech narsa saqlamaydi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

export type SocketStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'closed';

export interface LobbyState {
  loading: boolean;
  loadError: string | null;
  info: RoomInfo | null;
  participants: SessionParticipant[];
  socketStatus: SocketStatus;
  /** Sessiya boshlangach o'rnatiladi, shunda ekran o'yinga o'tadi. */
  started: boolean;
  /** Host yoki muddat sessiyani boshlanishidan oldin tugatganda. */
  finishedMessage: string | null;
  /** O'quvchi kirganidan beri xona chati, eskisidan boshlab. */
  messages: RoomChatMessage[];
  /** Chat yopiq paytda kelgan boshqalarning xabarlari. */
  unread: number;
}

export interface LobbyActions {
  reload: () => void;
  start: () => Promise<void>;
  leave: () => Promise<void>;
  invite: (userId: number) => Promise<void>;
  /** Xabar (yoki emoji sifatida ketadigan reaksiya) yuboradi. */
  sendChat: (text: string) => boolean;
  /** Chatni ochadi/yopadi; ochilishi hammasini o'qilgan qiladi. */
  setChatOpen: (open: boolean) => void;
}

/** Xonada hali turganlar (backend chiqib ketganlarning qatorini saqlaydi). */
export function presentOf(state: LobbyState): SessionParticipant[] {
  return state.participants.filter((p) => isPresent(p.status));
}

/** Shu yerdagilardan nechtasi tayyor deb belgilangan. */
export function readyCountOf(state: LobbyState): number {
  return presentOf(state).filter((p) => p.status === 'ready').length;
}

export function useLobby(sessionId: number, myUserId: number | null): LobbyState & LobbyActions {
  const [state, setState] = useState<LobbyState>({
    loading: true,
    loadError: null,
    info: null,
    participants: [],
    socketStatus: 'idle',
    started: false,
    finishedMessage: null,
    messages: [],
    unread: 0,
  });

  const socket = useRef<WebSocket | null>(null);
  const heartbeat = useRef<number | undefined>(undefined);
  const chatOpen = useRef(false);
  const nextMessageId = useRef(0);
  /**
   * Shu brauzerdan yuborilgan, aks-sadosi hali qaytmagan matnlar. Aks-sado
   * foydalanuvchi id'sini olib yurmaydi, shuning uchun matn va ism bo'yicha
   * tanib olinadi.
   */
  const sent = useRef<string[]>([]);
  const myName = useRef<string | null>(null);
  const [nonce, setNonce] = useState(0);

  // ── Yuklash ────────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, loadError: null }));

    (async () => {
      try {
        const info = await fetchInfo(sessionId);
        const participants = await fetchParticipants(sessionId);
        if (cancelled) return;
        setState((s) => ({
          ...s,
          loading: false,
          info,
          participants,
          // Allaqachon ketayotgan sessiya o'quvchini to'g'ri ichkariga yuboradi.
          started: info.status === 'running',
        }));
      } catch (err: unknown) {
        if (cancelled) return;
        setState((s) => ({
          ...s,
          loading: false,
          loadError: err instanceof Error ? err.message : "Xonani yuklab bo'lmadi",
        }));
      }
    })();

    return () => { cancelled = true; };
  }, [sessionId, nonce]);

  const applyStatus = useCallback((
    data: Record<string, unknown>, status: SessionParticipant['status'],
  ) => {
    const userId = typeof data.user_id === 'number' ? data.user_id : null;
    if (userId === null) return;
    setState((s) => ({
      ...s,
      participants: s.participants.map((p) => (p.userId === userId ? { ...p, status } : p)),
    }));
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

    switch (parseRoomEvent(typeof frame.event === 'string' ? frame.event : null)) {
      case 'participantJoined': {
        const incoming = participantFromEvent(data);
        setState((s) => {
          const index = s.participants.findIndex((p) => p.userId === incoming.userId);
          const participants = index < 0
            ? [...s.participants, incoming]
            : s.participants.map((p, i) => (i === index ? incoming : p));
          return { ...s, participants };
        });
        break;
      }
      case 'participantReady':
      case 'participantReconnected':
        applyStatus(data, 'ready');
        break;
      case 'participantDisconnected':
        applyStatus(data, 'disconnected');
        break;
      case 'sessionStarted':
        setState((s) => ({ ...s, started: true }));
        break;
      case 'sessionFinished':
        setState((s) => ({ ...s, finishedMessage: 'Sessiya yakunlandi.' }));
        break;
      case 'chatMessage': {
        let message = chatFromEvent(data, nextMessageId.current, new Date());
        if (!message) break;
        nextMessageId.current += 1;
        const index = sent.current.indexOf(message.text);
        const me = myName.current?.trim() ?? '';
        if (index >= 0 && (me === '' || me === message.sender)) {
          sent.current.splice(index, 1);
          message = { ...message, mine: true };
        }
        const arrived = message;
        setState((s) => ({
          ...s,
          messages: [...s.messages, arrived],
          unread: arrived.mine || chatOpen.current ? s.unread : s.unread + 1,
        }));
        break;
      }
      case 'unknown':
        // Har `ping` javobiga qo'shib ortiqcha `error` freymi keladi
        // (backend issue 13) — e'tiborsiz qoldiriladi.
        break;
    }
  }, [applyStatus]);

  // ── Xona socketi ───────────────────────────────────────────────────────────
  useEffect(() => {
    let closed = false;
    let retry: number | undefined;

    const connect = (reconnecting: boolean) => {
      if (closed) return;
      setState((s) => ({ ...s, socketStatus: reconnecting ? 'reconnecting' : 'connecting' }));

      void (async () => {
        const token = await getValidAccessToken();
        if (!token || closed) return;
        const wsBase = API_BASE_URL.replace(/^http/, 'ws').replace(/\/+$/, '');
        const ws = new WebSocket(
          `${wsBase}/ws/quiz/sessions/${sessionId}?token=${encodeURIComponent(token)}`,
        );
        socket.current = ws;

        ws.onopen = () => {
          if (closed) return;
          setState((s) => ({ ...s, socketStatus: 'connected' }));
          heartbeat.current = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event: 'ping' }));
          }, 25_000);
        };
        ws.onmessage = (event) => onFrame(String(event.data));
        ws.onclose = () => {
          window.clearInterval(heartbeat.current);
          if (closed) return;
          setState((s) => ({ ...s, socketStatus: 'closed' }));
          retry = window.setTimeout(() => connect(true), 3000);
        };
      })().catch(() => undefined);
    };

    connect(false);

    return () => {
      closed = true;
      window.clearTimeout(retry);
      window.clearInterval(heartbeat.current);
      socket.current?.close();
      socket.current = null;
    };
  }, [sessionId, onFrame]);

  // Brauzer yorlig'i qaytganda qayta ulanadi va ro'yxatni yangilaydi.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (socket.current?.readyState !== WebSocket.OPEN) setNonce((n) => n + 1);
      fetchParticipants(sessionId)
        .then((participants) => setState((s) => ({ ...s, participants })))
        .catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [sessionId]);

  const sendChat = useCallback((text: string) => {
    const trimmed = text.trim();
    if (trimmed === '') return false;
    const ws = socket.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify({ event: 'chat_message', message: trimmed }));
    sent.current.push(trimmed);
    return true;
  }, []);

  const setChatOpen = useCallback((open: boolean) => {
    chatOpen.current = open;
    if (open) setState((s) => (s.unread === 0 ? s : { ...s, unread: 0 }));
  }, []);

  const start = useCallback(async () => {
    await startSession(sessionId);
    // `session_started` socketdan ham keladi; shu yerda qo'yish freym
    // yo'qolsa ham hostni harakatda ushlab turadi.
    setState((s) => ({ ...s, started: true }));
  }, [sessionId]);

  const leave = useCallback(async () => {
    const participantId = state.info?.currentParticipantId;
    if (participantId == null) return;
    await leaveSession(sessionId, participantId);
  }, [sessionId, state.info]);

  const invite = useCallback(async (userId: number) => {
    const info = state.info;
    if (!info) return;
    await sendInvite({ sessionId, joinCode: info.joinCode, recipientId: userId });
  }, [sessionId, state.info]);

  // Aks-sadoni tanib olish uchun o'z ismimiz kerak.
  useEffect(() => {
    if (myUserId === null) return;
    const me = state.participants.find((p) => p.userId === myUserId);
    if (me) myName.current = [me.firstName, me.lastName].filter(Boolean).join(' ').trim();
  }, [state.participants, myUserId]);

  return {
    ...state,
    reload: () => setNonce((n) => n + 1),
    start,
    leave,
    invite,
    sendChat,
    setChatOpen,
  };
}
