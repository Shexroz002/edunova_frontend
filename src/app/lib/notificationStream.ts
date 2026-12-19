import { getValidAccessToken } from './auth';
import { mapNotification, type AppNotification } from '../pages/student/notifications/api';

/**
 * Tizimga kirgan o'quvchining jonli bildirishnoma oqimi — mobil
 * `notifications_controller.dart` dagi `NotificationStream`.
 *
 * `/ws/notifications/{userId}` freymlari `{type, data}` ko'rinishida:
 * * har qanday bildirishnoma turi — butun bildirishnoma obyekti;
 * * `notification_count_update` — qo'ng'iroq nishoni uchun `{count}`.
 *
 * Socket sessiyaga bir marta ochiladi va nishon bilan ro'yxat uni baham
 * ko'radi: ro'yxat kelganlarini tepaga qo'shadi, nishon esa sanaydi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

type ArrivalListener = (notification: AppNotification) => void;
type CountListener = (count: number) => void;

let socket: WebSocket | null = null;
let connectedUserId: number | null = null;
const arrivals = new Set<ArrivalListener>();
const counts = new Set<CountListener>();

function handle(raw: string) {
  let frame: { type?: unknown; data?: unknown };
  try {
    frame = JSON.parse(raw) as { type?: unknown; data?: unknown };
  } catch {
    // Noma'lum freym — e'tiborsiz.
    return;
  }

  const type = typeof frame.type === 'string' ? frame.type : null;
  const data = (frame.data && typeof frame.data === 'object')
    ? frame.data as Record<string, unknown>
    : {};

  if (type === 'notification_count_update') {
    const count = data.count;
    if (typeof count === 'number') for (const listener of counts) listener(count);
    return;
  }
  if (Object.keys(data).length === 0) return;
  // Qolgani bildirishnoma obyekti; uning o'z `type` maydoni hal qiluvchi.
  const notification = mapNotification(data);
  for (const listener of arrivals) listener(notification);
}

function ensureSocket(userId: number) {
  if (socket && connectedUserId === userId
    && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  socket?.close();
  connectedUserId = userId;

  void (async () => {
    const token = await getValidAccessToken();
    if (!token || connectedUserId !== userId) return;
    const wsBase = API_BASE_URL.replace(/^http/, 'ws').replace(/\/+$/, '');
    const next = new WebSocket(
      `${wsBase}/ws/notifications/${userId}?token=${encodeURIComponent(token)}`,
    );
    next.onmessage = (event) => handle(String(event.data));
    next.onclose = () => { if (socket === next) socket = null; };
    socket = next;
  })().catch(() => undefined);
}

function release() {
  if (arrivals.size > 0 || counts.size > 0) return;
  socket?.close();
  socket = null;
  connectedUserId = null;
}

/** Kelgan bildirishnomalarni tinglaydi; qaytgan funksiya obunani bekor qiladi. */
export function onNotification(userId: number, listener: ArrivalListener): () => void {
  arrivals.add(listener);
  ensureSocket(userId);
  return () => {
    arrivals.delete(listener);
    release();
  };
}

/** `notification_count_update` sonlarini tinglaydi. */
export function onUnreadCount(userId: number, listener: CountListener): () => void {
  counts.add(listener);
  ensureSocket(userId);
  return () => {
    counts.delete(listener);
    release();
  };
}
