import { useEffect, useState } from 'react';
import { onNotification, onUnreadCount } from './notificationStream';
import { fetchNotifications } from '../pages/student/notifications/api';

/**
 * O'qilmagan bildirishnomalar soni — mobil `UnreadCountController`.
 *
 * Son REST ro'yxatidan urug'lantiriladi, so'ng `/ws/notifications/{userId}`
 * dagi `notification_count_update` uni yangilab turadi. Eski web'dagi doimiy
 * qizil nuqta soxta edi (`CLAUDE.md`: "Do not port mock or fake UI").
 *
 * Yuklash yoki socket xatosi foydalanuvchiga ko'rsatilmaydi — qo'ng'iroq
 * shunchaki sonsiz qoladi (mobil: "A failed badge refresh must never surface
 * as an error to the user").
 */

let current = 0;
const listeners = new Set<(value: number) => void>();

function publish(value: number) {
  current = value < 0 ? 0 : value;
  for (const listener of listeners) listener(current);
}

/**
 * Serverni qayta so'ramay sonni o'rnatadi.
 *
 * Bildirishnomalar sahifasi ro'yxatni allaqachon olgan, shuning uchun
 * nishonga o'sha 100 qatorni qaytadan so'ratishning hojati yo'q.
 */
export function setUnreadCount(value: number) {
  publish(value);
}

/** Serverdan qayta sanaydi (ro'yxat ochilgandan yoki o'qilgan qilingandan keyin). */
export async function refreshUnreadCount(): Promise<void> {
  try {
    const items = await fetchNotifications(1, 100);
    publish(items.filter((item) => !item.isRead).length);
  } catch {
    // Nishonning yiqilgan yangilanishi hech qachon xato bo'lib chiqmaydi.
  }
}

export function useUnreadCount(userId: number | null): number {
  const [count, setCount] = useState(current);

  useEffect(() => {
    listeners.add(setCount);
    setCount(current);
    return () => { listeners.delete(setCount); };
  }, []);

  useEffect(() => {
    void refreshUnreadCount();
  }, []);

  useEffect(() => {
    if (userId === null) return undefined;
    const offCount = onUnreadCount(userId, publish);
    // Push server yangi sonni yuborgunicha kelib qolishi mumkin.
    const offArrival = onNotification(userId, () => publish(current + 1));
    return () => { offCount(); offArrival(); };
  }, [userId]);

  return count;
}
