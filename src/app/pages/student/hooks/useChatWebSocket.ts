import { useCallback, useEffect, useRef, useState } from 'react';
import type { MessageAttachment } from '../types/chat';

const HTTP_API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const WS_API_BASE_URL = import.meta.env.VITE_WS_BASE_URL ?? HTTP_API_BASE_URL;

export type ChatWsEventType =
  | 'message:new'
  | 'message:forward'
  | 'typing:update'
  | 'message:edited'
  | 'message:deleted'
  | 'message:read'
  | 'message:reaction_add';

export interface ChatWsPreviewPayload {
  chat_id: number;
  last_message_text: string;
  last_message_at: string;
  last_message_id?: string | null;
}

export interface ChatWsForwardedFromPayload {
  message_id?: string | null;
  chat_id?: number | null;
  sender_id?: number | null;
  sender_name?: string | null;
  original_created_at?: string | null;
}

export interface ChatWsMessagePayload {
  id?: number | null;
  sender_id: number;
  sender_name: string | null;
  reply_to_message_id?: string | null;
  content: string;
  message_id: string;
  created_at: string;
  attachments?: MessageAttachment[];
  forwarded_from?: ChatWsForwardedFromPayload | null;
}

export interface ChatWsNewMessageEvent {
  type: 'message:new' | 'message:forward';
  chat_id: number;
  message: ChatWsMessagePayload;
  chat_preview?: ChatWsPreviewPayload | null;
}

export interface ChatWsTypingEvent {
  type: 'typing:update';
  chat_id: number | string;
  sender_id: number;
  is_typing: boolean;
}

export interface ChatWsEditedMessageEvent {
  type: 'message:edited';
  chat_id: number;
  message: {
    id: string;
    sender_id: number;
    new_content: string;
    edited_at: string;
    affects_chat_preview?: boolean;
    reply_to_message_id?: string | null;
  };
  chat_preview?: ChatWsPreviewPayload | null;
}

export type MessageForwardOutgoingEvent = {
  type: 'message:forward';
  chat_id: number | string;
  original_message_id: string;
  sender_name: string;
};

export type MessageForwardIncomingEvent = {
  type: 'message:forward';
  chat_id: number | string;
  message: {
    id: string | null;
    sender_id: number;
    sender_name?: string;
    content: string;
    message_id: string;
    created_at: string;
    forwarded_from?: {
      message_id: string;
      chat_id: number | string;
      sender_id: number;
      sender_name?: string;
      original_created_at?: string;
    };
  };
  chat_preview?: {
    chat_id: number | string;
    last_message_text: string;
    last_message_at: string;
  };
};

export type MessageEditedIncomingEvent = {
  type: 'message:edited';
  chat_id: number | string;
  message: {
    id: string;
    sender_id: number;
    new_content: string;
    edited_at: string;
    affects_chat_preview: boolean;
    reply_to_message_id?: string | null;
  };
};

export interface ChatWsDeletedMessageEvent {
  type: 'message:deleted';
  chat_id: number;
  message: {
    id: string;
    sender_id: number;
    deleted_at: string;
    affects_chat_preview?: boolean;
  };
  chat_preview?: ChatWsPreviewPayload | null;
}

export interface ChatWsReadEvent {
  type: 'message:read';
  chat_id: number;
  message_ids: string | string[];
  reader_id: number;
  read_at: string;
}

export interface ChatWsReactionAddEvent {
  type: 'message:reaction_add';
  chat_id: number;
  message: {
    message_id: string;
    emoji: string;
    added: boolean;
    sender_id: number;
  };
}

export type ChatWsIncomingEvent =
  | ChatWsNewMessageEvent
  | MessageForwardIncomingEvent
  | ChatWsTypingEvent
  | ChatWsEditedMessageEvent
  | ChatWsDeletedMessageEvent
  | ChatWsReadEvent
  | ChatWsReactionAddEvent;

export interface ChatWsSendMessageNewEvent {
  type: 'message:new';
  chat_id: number;
  text: string;
  reply_to_message_id?: string | null;
  forwarded_from: string;
  attachments: MessageAttachment[];
  mentions: string[];
}

export interface ChatWsSendForwardEvent {
  type: 'message:forward';
  chat_id: number;
  original_message_id: string;
  sender_name: string;
}

export interface ChatWsSendTypingEvent {
  type: 'typing:update';
  chat_id: number;
}

export interface ChatWsSendEditedEvent {
  type: 'message:edited';
  chat_id: number;
  message_id: string;
  new_text: string;
}

export type MessageEditedOutgoingEvent = {
  type: 'message:edited';
  chat_id: number | string;
  message_id: string;
  new_text: string;
};

export type MessageDeletedOutgoingEvent = {
  type: 'message:deleted';
  chat_id: number | string;
  message_id: string;
};

export type MessageDeletedIncomingEvent = {
  type: 'message:deleted';
  chat_id: number | string;
  message: {
    id: string;
    sender_id: number;
    deleted_at: string;
    affects_chat_preview: boolean;
  };
  chat_preview?: ChatWsPreviewPayload | null;
};

export interface ChatWsSendDeletedEvent {
  type: 'message:deleted';
  chat_id: number;
  message_id: string;
}

export interface ChatWsSendReadEvent {
  type: 'message:read';
  chat_id: number;
  message_id: string;
}

export interface ChatWsSendReactionAddEvent {
  type: 'message:reaction_add';
  chat_id: number;
  message_id: string;
  emoji: string;
}

export type ChatWsOutgoingEvent =
  | ChatWsSendMessageNewEvent
  | ChatWsSendForwardEvent
  | ChatWsSendTypingEvent
  | ChatWsSendEditedEvent
  | ChatWsSendDeletedEvent
  | ChatWsSendReadEvent
  | ChatWsSendReactionAddEvent;

export interface UseChatWebSocketOptions {
  enabled?: boolean;
  getToken: () => Promise<string | null> | string | null;
  onEvent?: (event: ChatWsIncomingEvent) => void;
}

export interface UseChatWebSocketState {
  connected: boolean;
  reconnecting: boolean;
  lastError: string | null;
  lastEvent: ChatWsIncomingEvent | null;
  sendEvent: (event: ChatWsOutgoingEvent) => void;
}

function buildWsUrl(token: string) {
  const normalizedBase = WS_API_BASE_URL.replace(/\/+$/, '');

  if (normalizedBase.startsWith('ws://') || normalizedBase.startsWith('wss://')) {
    return `${normalizedBase}/ws/chat?token=${encodeURIComponent(token)}`;
  }

  const wsBase = normalizedBase.startsWith('https://')
    ? normalizedBase.replace(/^https:\/\//, 'wss://')
    : normalizedBase.replace(/^http:\/\//, 'ws://');

  return `${wsBase}/ws/chat?token=${encodeURIComponent(token)}`;
}

export function useChatWebSocket({
  enabled = true,
  getToken,
  onEvent,
}: UseChatWebSocketOptions): UseChatWebSocketState {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(true);
  const connectAttemptRef = useRef(0);
  const connectVersionRef = useRef(0);
  const pendingMessagesRef = useRef<string[]>([]);
  const onEventRef = useRef(onEvent);
  const isConnectingRef = useRef(false);
  const connectionStableTimerRef = useRef<number | null>(null);

  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState<ChatWsIncomingEvent | null>(null);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const clearStableTimer = useCallback(() => {
    if (connectionStableTimerRef.current !== null) {
      window.clearTimeout(connectionStableTimerRef.current);
      connectionStableTimerRef.current = null;
    }
  }, []);

  const cleanupSocket = useCallback(() => {
    clearReconnectTimer();
    clearStableTimer();
    isConnectingRef.current = false;

    const socket = socketRef.current;
    socketRef.current = null;

    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      try {
        socket.close(1000, 'cleanup');
      } catch {
        // ignore cleanup close failures
      }
    }
  }, [clearReconnectTimer]);

  const connect = useCallback(async () => {
    if (!enabled) return;
    if (isConnectingRef.current) return;
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) return;

    isConnectingRef.current = true;
    const version = ++connectVersionRef.current;
    const token = await getToken();

    if (version !== connectVersionRef.current) return;

    if (!token) {
      setLastError('WebSocket token topilmadi');
      setConnected(false);
      isConnectingRef.current = false;
      return;
    }

    cleanupSocket();

    shouldReconnectRef.current = true;

    try {
      const socket = new WebSocket(buildWsUrl(token));
      socketRef.current = socket;

      socket.onopen = () => {
        if (version !== connectVersionRef.current) return;

        setConnected(true);
        setReconnecting(false);
        setLastError(null);
        connectAttemptRef.current = 0;
        isConnectingRef.current = false;
        clearStableTimer();
        connectionStableTimerRef.current = window.setTimeout(() => {
          connectAttemptRef.current = 0;
          connectionStableTimerRef.current = null;
        }, 5000);

        const pendingMessages = pendingMessagesRef.current.splice(0);
        pendingMessages.forEach((payload) => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(payload);
          }
        });
      };

      socket.onmessage = (event) => {
        if (typeof event.data !== 'string') return;

        try {
          const parsed = JSON.parse(event.data) as ChatWsIncomingEvent;
          setLastEvent(parsed);
          onEventRef.current?.(parsed);
        } catch {
          // ignore malformed payloads
        }
      };

      socket.onerror = () => {
        setLastError('WebSocket xatoligi');
      };

      socket.onclose = (event) => {
        if (version !== connectVersionRef.current) return;

        setConnected(false);
        isConnectingRef.current = false;
        clearStableTimer();

        if (!shouldReconnectRef.current || !enabled || event.code === 1000) {
          setReconnecting(false);
          return;
        }

        if (connectAttemptRef.current >= 3) {
          setReconnecting(false);
          setLastError('WebSocket ulanmadi');
          return;
        }

        setReconnecting(true);

        const attempt = connectAttemptRef.current + 1;
        connectAttemptRef.current = attempt;
        const delay = Math.min(1000 * 2 ** Math.min(attempt - 1, 4), 10_000);

        clearReconnectTimer();
        reconnectTimerRef.current = window.setTimeout(() => {
          void connect();
        }, delay);
      };
    } catch (error) {
      setConnected(false);
      isConnectingRef.current = false;
      setLastError(error instanceof Error ? error.message : 'WebSocket ulanmadi');
    }
  }, [cleanupSocket, clearReconnectTimer, clearStableTimer, enabled, getToken]);

  useEffect(() => {
    shouldReconnectRef.current = enabled;

    if (!enabled) {
      cleanupSocket();
      setConnected(false);
      setReconnecting(false);
      return;
    }

    void connect();

    return () => {
      shouldReconnectRef.current = false;
      connectVersionRef.current += 1;
      cleanupSocket();
    };
  }, [cleanupSocket, connect, enabled]);

  const sendEvent = useCallback((event: ChatWsOutgoingEvent) => {
    const payload = JSON.stringify(event);
    const socket = socketRef.current;

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(payload);
      return;
    }

    pendingMessagesRef.current.push(payload);
  }, []);

  return {
    connected,
    reconnecting,
    lastError,
    lastEvent,
    sendEvent,
  };
}
