import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { BellOff, CheckCheck, Loader2 } from 'lucide-react';
import { Content, EmptyState, ErrorView, LoadingView, Toast } from '../../../components/registon';
import { useCurrentUser } from '../../../lib/currentUser';
import { onNotification } from '../../../lib/notificationStream';
import { setUnreadCount } from '../../../lib/useUnreadCount';
import { NotificationTile } from './NotificationTile';
import {
  FILTER_LABELS, acceptFriend, fetchNotifications, filterMatches, friendIdOf, joinByCode,
  markAllRead, markRead, resultSessionIdOf, sessionCodeOf,
  type AppNotification, type NotificationFilter,
} from './api';

/**
 * Bildirishnomalar ro'yxati — mobil
 * `notifications/presentation/notifications_screen.dart`.
 *
 * Sarlavha yonida o'qilmaganlar soni, to'rtta bo'lim va har bildirishnomaga
 * bitta karta, yangisi birinchi. Sahifa ochiq turganda yangilari jonli
 * keladi.
 */

const FILTERS: NotificationFilter[] = ['all', 'invites', 'competitions', 'reminders'];

export function StudentNotificationsPage() {
  const navigate = useNavigate();
  const { user } = useCurrentUser();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  /** O'quvchi harakat qilgan id'lar — tugmalar yo'qoladi (rad etish endpointi yo'q). */
  const [acted, setActed] = useState<Set<number>>(new Set());
  /** Ro'yxatdan mahalliy olib tashlanganlar (backendda o'chirish endpointi yo'q). */
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());

  const live = useRef<AppNotification[]>([]);
  live.current = items;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchNotifications(1, 100)
      .then((rows) => {
        setItems(rows);
        // Ro'yxat allaqachon shu yerda, shuning uchun nishonga sonni beramiz
        // — o'sha 100 qatorni qaytadan so'ratish o'rniga.
        setUnreadCount(rows.filter((row) => !row.isRead).length);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Bildirishnomalarni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Sahifa ochiq turganda push qilinganlari tepaga qo'shiladi.
  useEffect(() => {
    if (user?.id == null) return undefined;
    return onNotification(user.id, (notification) => {
      setItems((rows) => [notification, ...rows.filter((row) => row.id !== notification.id)]);
    });
  }, [user?.id]);

  const replace = (updated: AppNotification) => {
    setItems((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
  };

  const read = useCallback(async (notification: AppNotification) => {
    if (notification.isRead) return;
    replace({ ...notification, isRead: true });
    try {
      await markRead(notification.id);
      setUnreadCount(live.current.filter((row) => !row.isRead).length);
    } catch {
      // Server rad etsa o'qilmagan nishoni qaytariladi.
      replace(notification);
    }
  }, []);

  const readAll = async () => {
    setMarkingAll(true);
    try {
      await markAllRead();
      setItems((rows) => rows.map((row) => ({ ...row, isRead: true })));
      setUnreadCount(0);
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : "O'qilgan qilib bo'lmadi");
    } finally {
      setMarkingAll(false);
    }
  };

  const accept = async (notification: AppNotification) => {
    setBusyId(notification.id);
    try {
      if (notification.kind === 'testInvite') {
        const code = sessionCodeOf(notification);
        if (code === null) return;
        const sessionId = await joinByCode(code);
        await read(notification);
        navigate(`/student/waiting-room/${sessionId}`);
        return;
      }
      if (notification.kind === 'friendRequest') {
        const friendId = friendIdOf(notification);
        if (friendId === null) return;
        await acceptFriend(friendId);
        await read(notification);
        setToast("Do'st qo'shildi");
      }
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : 'Bajarilmadi');
    } finally {
      setBusyId(null);
      setActed((ids) => new Set(ids).add(notification.id));
    }
  };

  /**
   * Musobaqa natijasidagi "Ko'rish" Natijalarni ochadi va o'sha sahifa
   * sessiyaning reytingini ko'rsatadi — o'quvchi natija turgan joyga tushadi,
   * ro'yxat ustiga varaq qalashtirish o'rniga. Eslatma esa xatolar bankini
   * ochadi.
   */
  const open = async (notification: AppNotification) => {
    if (notification.kind === 'reminder') {
      await read(notification);
      navigate('/student/mistakes');
      return;
    }
    const sessionId = resultSessionIdOf(notification);
    if (sessionId === null) return;
    await read(notification);
    navigate(`/student/results?session=${sessionId}`);
  };

  const decline = (notification: AppNotification) => {
    setActed((ids) => new Set(ids).add(notification.id));
    void read(notification);
  };

  /** Qatorni mahalliy olib tashlaydi — webdagi axlat tugmasi kabi. */
  const dismiss = (notification: AppNotification) => {
    setDismissed((ids) => new Set(ids).add(notification.id));
    if (!notification.isRead) void read(notification);
  };

  const visible = useMemo(
    () => items.filter((row) => !dismissed.has(row.id) && filterMatches(filter, row.kind)),
    [items, dismissed, filter],
  );
  const unread = items.filter((row) => !dismissed.has(row.id) && !row.isRead).length;

  return (
    <Content className="py-4 pb-10">
      <div className="flex items-center" style={{ gap: 10, minHeight: 48, marginBottom: 12 }}>
        {unread > 0 && (
          <span
            aria-label={`${unread} ta o‘qilmagan`}
            className="flex items-center justify-center shrink-0 tabular-nums"
            style={{
              minWidth: 28, height: 28, padding: '0 7px', borderRadius: 999,
              background: 'var(--r-error)', color: 'var(--r-surface)',
              fontSize: 14, fontWeight: 600,
            }}
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
        {/*
          Mobilda to'liq ekranli sahifaning sarlavhasi 19 px; web'da sahifa
          sarlavhalari 22 px, chunki bu yerda ilova paneli emas, sahifaning
          o'z sarlavhasi. 24 px da esa "Bildirishnomalar" 330 px li ekranda
          sanoq va tugma bilan birga sig'may kesilardi.
        */}
        <h1 className="r-title flex-1 min-w-0 truncate" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Bildirishnomalar
        </h1>
        <button
          type="button"
          aria-label="Barchasini o‘qilgan qilish"
          onClick={readAll}
          disabled={markingAll || unread === 0}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)', border: 0,
            background: 'var(--r-tint)',
            color: unread === 0 ? 'var(--r-outline)' : 'var(--r-primary)',
          }}
        >
          {markingAll
            ? <Loader2 className="w-[22px] h-[22px] animate-spin" strokeWidth={2} />
            : <CheckCheck className="w-[22px] h-[22px]" strokeWidth={2} />}
        </button>
      </div>

      <div className="flex" style={{
        gap: 4, padding: 4, borderRadius: 16, background: 'var(--r-tint)', marginBottom: 12,
      }}>
        {FILTERS.map((option) => {
          const selected = option === filter;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => setFilter(option)}
              className="flex-1 flex items-center justify-center min-w-0"
              style={{
                height: 44, borderRadius: 12, border: 0,
                background: selected ? 'var(--r-surface)' : 'transparent',
                boxShadow: selected ? '0 1px 2px color-mix(in srgb, var(--r-text) 20%, transparent)' : 'none',
              }}
            >
              {/* Mobilda yozuv 14 px va sig'masa `FittedBox` kichraytiradi;
                  web'da o'lcham oldindan 12.5 px, shunda to'rtta bo'lim
                  330 px da ham butun qoladi. */}
              <span className="truncate" style={{
                padding: '0 2px', fontSize: 12.5, fontWeight: 600,
                color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
              }}>
                {FILTER_LABELS[option]}
              </span>
            </button>
          );
        })}
      </div>

      {loading && items.length === 0 ? (
        <LoadingView />
      ) : error !== null && items.length === 0 ? (
        <ErrorView message={error} onRetry={load} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<BellOff className="w-8 h-8" strokeWidth={1.8} />}
          title="Bildirishnomalar yo‘q"
          message={filter === 'all'
            ? 'Yangi bildirishnomalar paydo bo‘lganda shu yerda ko‘rinadi.'
            : 'Bu bo‘limda hozircha hech narsa yo‘q.'}
        />
      ) : (
        <div className="flex flex-col" style={{ gap: 12 }}>
          {visible.map((notification) => (
            <NotificationTile
              key={notification.id}
              notification={notification}
              busy={busyId === notification.id}
              actionsHidden={acted.has(notification.id)}
              onOpen={() => void open(notification)}
              onAccept={() => void accept(notification)}
              onDecline={() => decline(notification)}
              onDismiss={() => dismiss(notification)}
            />
          ))}
        </div>
      )}

      <Toast open={toast !== null} onClose={() => setToast(null)}>{toast}</Toast>
    </Content>
  );
}
