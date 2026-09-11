import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTheme } from '../../components/ThemeContext';
import { getValidAccessToken, refreshStoredAuthToken } from '../../lib/auth';
import {
  Bell,
  CheckCheck,
  Trophy,
  UserPlus,
  FileText,
  Target,
  Clock,
  Check,
  X,
  Users,
  TrendingUp,
  Award,
  Trash2,
  Filter,
  Eye,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type NotificationType = 'quiz_invite' | 'friend_request' | 'result' | 'competition_result' | 'achievement' | 'reminder' | 'system';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const NOTIFICATION_PAGE_SIZE = 50;

interface Notification {
  notification_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  description: string;
  sender_id?: string;
  sender_name?: string;
  sender_avatar?: string;
  related_id?: string;
  is_read: boolean;
  created_at: Date;
  metadata?: {
    // Quiz Invite
    session_id?: string;
    session_code?: string;
    participants_count?: number;
    expires_at?: Date;
    quiz_name?: string;
    
    // Friend Request
    mutual_friends?: number;
    
    // Quiz Result
    percentage?: number;
    rank?: number;
    weakest_topic?: string;
    total_participants?: number;
    quiz_title?: string;
    score?: number;
    total_questions?: number;
    score_percent?: number;
    wrong_answers?: number;
    spend_time_seconds?: number;
    
    // Achievement
    xp_gained?: number;
    badge_icon?: string;
    progress_to_next?: number;
    
    // Reminder
    countdown_minutes?: number;
  };
}

interface NotificationSenderApi {
  id: number | null;
  first_name: string | null;
  last_name: string | null;
  profile_image: string | null;
}

interface NotificationApiItem {
  id: number;
  type: string;
  action_type: string;
  title: string | null;
  message: string | null;
  payload: Record<string, unknown> | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  sender: NotificationSenderApi | null;
}

interface NotificationsApiResponse {
  items: NotificationApiItem[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

type FilterType = 'all' | 'tests' | 'friends' | 'system';

// ─────────────────────────────────────────────────────────────────────────────
// Helper Functions
// ─────────────────────────────────────────────────────────────────────────────
function normalizeText(value: string | null | undefined, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function getStringPayload(payload: Record<string, unknown> | null | undefined, key: string) {
  const value = payload?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function getNumberPayload(payload: Record<string, unknown> | null | undefined, key: string) {
  const value = payload?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function mapApiType(type: string | null | undefined, actionType: string | null | undefined): NotificationType {
  const rawType = normalizeText(type);

  switch (rawType) {
    case 'competition_result':
      return 'competition_result';
    case 'test_invite_notification':
    case 'quiz_invite':
      return 'quiz_invite';
    case 'friend_request':
      return 'friend_request';
    case 'result':
    case 'quiz_result':
      return 'result';
    case 'achievement':
      return 'achievement';
    case 'reminder':
      return 'reminder';
    default:
      return 'system';
  }
}

function mapApiNotification(item: NotificationApiItem): Notification {
  const firstName = normalizeText(item.sender?.first_name);
  const lastName = normalizeText(item.sender?.last_name);
  const senderName = `${firstName} ${lastName}`.trim() || undefined;
  const type = mapApiType(item.type, item.action_type);
  const sessionCode = getStringPayload(item.payload, 'session_code')?.toUpperCase();
  const sessionId = getNumberPayload(item.payload, 'session_id');

  return {
    notification_id: String(item.id),
    user_id: 'current_user',
    type,
    title: normalizeText(item.title, 'Bildirishnoma'),
    description: normalizeText(item.message, "Yangi bildirishnoma keldi."),
    sender_id: item.sender?.id ? String(item.sender.id) : undefined,
    sender_name: senderName,
    sender_avatar: normalizeText(item.sender?.profile_image, undefined),
    related_id: sessionCode ?? getStringPayload(item.payload, 'related_id'),
    is_read: item.is_read,
    created_at: new Date(item.created_at),
    metadata: {
      session_code: sessionCode,
      session_id: sessionId !== undefined ? String(sessionId) : sessionCode,
      mutual_friends: getNumberPayload(item.payload, 'mutual_friends'),
      percentage: getNumberPayload(item.payload, 'percentage'),
      rank: getNumberPayload(item.payload, 'rank'),
      weakest_topic: getStringPayload(item.payload, 'weakest_topic'),
      total_participants: getNumberPayload(item.payload, 'total_participants'),
      xp_gained: getNumberPayload(item.payload, 'xp_gained'),
      badge_icon: getStringPayload(item.payload, 'badge_icon'),
      progress_to_next: getNumberPayload(item.payload, 'progress_to_next'),
      countdown_minutes: getNumberPayload(item.payload, 'countdown_minutes'),
      quiz_title: getStringPayload(item.payload, 'quiz_title'),
      score: getNumberPayload(item.payload, 'score'),
      total_questions: getNumberPayload(item.payload, 'total_questions'),
      score_percent: getNumberPayload(item.payload, 'score_percent'),
      wrong_answers: getNumberPayload(item.payload, 'wrong_answers'),
      spend_time_seconds: getNumberPayload(item.payload, 'spend_time_seconds'),
    },
  };
}

async function fetchWithAuthRetry(url: string, init: RequestInit = {}) {
  let token = await getValidAccessToken();
  if (!token) {
    throw new Error('Sessiya topilmadi. Qayta kiring');
  }

  const makeRequest = (accessToken: string) => fetch(url, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.headers ?? {}),
      Authorization: `Bearer ${accessToken}`,
    },
  });

  let response = await makeRequest(token);

  if (response.status === 401) {
    const refreshed = await refreshStoredAuthToken();
    token = refreshed?.access_token ?? null;

    if (!token) {
      throw new Error('Sessiya tugagan. Qayta kiring');
    }

    response = await makeRequest(token);
  }

  return response;
}

async function fetchNotifications() {
  const params = new URLSearchParams({
    page: '1',
    size: String(NOTIFICATION_PAGE_SIZE),
  });

  const response = await fetchWithAuthRetry(`${API_BASE_URL}/api/v1/notifications/?${params.toString()}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`Bildirishnomalarni olishda xatolik: ${response.status}`);
  }

  return response.json() as Promise<NotificationsApiResponse>;
}

async function markNotificationAsRead(notificationId: string) {
  const response = await fetchWithAuthRetry(
    `${API_BASE_URL}/api/v1/notifications/${encodeURIComponent(notificationId)}/read/`,
    { method: 'PATCH' },
  );

  if (!response.ok) {
    throw new Error(`Bildirishnomani o'qilgan deb belgilashda xatolik: ${response.status}`);
  }

  return response.json() as Promise<{ id: number; is_read: boolean; read_at: string | null }>;
}

async function markAllNotificationsAsRead() {
  const response = await fetchWithAuthRetry(`${API_BASE_URL}/api/v1/notifications/read-all/`, {
    method: 'PATCH',
  });

  if (!response.ok) {
    throw new Error(`Barcha bildirishnomalarni o'qilgan deb belgilashda xatolik: ${response.status}`);
  }
}

async function joinMultiplayerSessionFromNotification(sessionCode: string) {
  const response = await fetchWithAuthRetry(`${API_BASE_URL}/api/v1/student/sessions/multiplayer/join/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      session_code: sessionCode,
    }),
  });

  if (!response.ok) {
    throw new Error(`Taklif qabul qilinmadi: ${response.status}`);
  }

  return response.json() as Promise<{ id: number }>;
}

async function createContact(userId: string) {
  const response = await fetchWithAuthRetry(`${API_BASE_URL}/api/v1/users/contact/create/${userId}`, {
    method: 'GET',
  });

  if (response.status !== 201) {
    throw new Error(`Do'st qo'shishda xatolik: ${response.status}`);
  }
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Hozir';
  if (diffMins < 60) return `${diffMins} daqiqa oldin`;
  if (diffHours < 24) return `${diffHours} soat oldin`;
  if (diffDays === 1) return 'Kecha';
  if (diffDays < 7) return `${diffDays} kun oldin`;
  return date.toLocaleDateString('uz-UZ');
}

function getDateGroup(date: Date): 'today' | 'yesterday' | 'earlier' {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const notifDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (notifDate.getTime() === today.getTime()) return 'today';
  if (notifDate.getTime() === yesterday.getTime()) return 'yesterday';
  return 'earlier';
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
export function StudentNotificationsPage() {
  const { theme: t } = useTheme();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    fetchNotifications()
      .then((data) => {
        if (cancelled) return;
        setNotifications(data.items.map(mapApiNotification));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Bildirishnomalarni olishda xatolik yuz berdi");
        setNotifications([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Calculate unread count
  const unreadCount = notifications.filter(n => !n.is_read).length;

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    if (selectedFilter === 'all') return notifications;
    
    const typeMap: Record<FilterType, NotificationType[]> = {
      all: [],
      tests: ['quiz_invite', 'result', 'competition_result', 'reminder'],
      friends: ['friend_request'],
      system: ['system', 'achievement'],
    };
    
    return notifications.filter(n => typeMap[selectedFilter].includes(n.type));
  }, [notifications, selectedFilter]);

  // Group notifications by date
  const groupedNotifications = useMemo(() => {
    const groups = {
      today: [] as Notification[],
      yesterday: [] as Notification[],
      earlier: [] as Notification[],
    };

    filteredNotifications.forEach(notif => {
      const group = getDateGroup(notif.created_at);
      groups[group].push(notif);
    });

    return groups;
  }, [filteredNotifications]);

  // Mark all as read
  async function markAllAsRead() {
    try {
      setActionLoadingId('__mark_all__');
      setError('');
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Barcha bildirishnomalarni o'qishda xatolik yuz berdi");
    } finally {
      setActionLoadingId(null);
    }
  }

  // Mark single as read
  async function markAsRead(id: string) {
    const notification = notifications.find((item) => item.notification_id === id);
    if (!notification || notification.is_read) return;

    try {
      setActionLoadingId(id);
      setError('');
      const data = await markNotificationAsRead(id);
      setNotifications(prev =>
        prev.map(n => (
          n.notification_id === id
            ? { ...n, is_read: data.is_read }
            : n
        ))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bildirishnomani o'qishda xatolik yuz berdi");
    } finally {
      setActionLoadingId(null);
    }
  }

  // Delete notification
  function deleteNotification(id: string) {
    setNotifications(prev => prev.filter(n => n.notification_id !== id));
  }

  // Accept quiz invite
  async function acceptQuizInvite(notifId: string, sessionId?: string) {
    if (!sessionId) {
      setError('Taklif sessiya kodi topilmadi');
      return;
    }

    try {
      setActionLoadingId(notifId);
      setError('');
      const data = await joinMultiplayerSessionFromNotification(sessionId);
      await markAsRead(notifId);
      navigate(`/student/waiting-room?session_id=${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Taklifni qabul qilishda xatolik yuz berdi');
    } finally {
      setActionLoadingId(null);
    }
  }

  // Decline quiz invite
  function declineQuizInvite(notifId: string) {
    deleteNotification(notifId);
  }

  // Accept friend request
  async function acceptFriendRequest(notifId: string, senderId?: string) {
    if (!senderId) {
      setError("Do'st so'rovi yuboruvchisi topilmadi");
      return;
    }

    try {
      setActionLoadingId(notifId);
      setError('');
      await createContact(senderId);
      await markAsRead(notifId);
      deleteNotification(notifId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Do'st so'rovini qabul qilishda xatolik yuz berdi");
    } finally {
      setActionLoadingId(null);
    }
  }

  // Decline friend request
  function declineFriendRequest(notifId: string) {
    deleteNotification(notifId);
  }

  function openCompetitionResult(notification: Notification) {
    const sessionId = notification.metadata?.session_id;
    if (!sessionId) {
      setError('Natija sessiyasi topilmadi');
      return;
    }

    void markAsRead(notification.notification_id);
    navigate(`/student/results?session_id=${encodeURIComponent(sessionId)}`);
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* 1. HEADER SECTION */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="mb-6">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h2 className="font-bold text-xl" style={{ color: t.textPrimary }}>
              Bildirishnomalar
            </h2>
            {unreadCount > 0 && (
              <p className="text-sm mt-1" style={{ color: t.isDark ? '#818CF8' : '#6366F1' }}>
                {unreadCount} ta yangi
              </p>
            )}
          </div>
          
          {unreadCount > 0 && (
            <button
              disabled={actionLoadingId === '__mark_all__'}
              onClick={() => {
                void markAllAsRead();
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-all"
              style={{
                background: t.isDark ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.08)',
                color: t.isDark ? '#818CF8' : '#6366F1',
                border: `1px solid ${t.isDark ? 'rgba(99,102,241,0.25)' : 'rgba(99,102,241,0.2)'}`,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = t.isDark
                  ? 'rgba(99,102,241,0.2)'
                  : 'rgba(99,102,241,0.15)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = t.isDark
                  ? 'rgba(99,102,241,0.12)'
                  : 'rgba(99,102,241,0.08)';
              }}
            >
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={2} />
              Barchasini o'qilgan qilish
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* 2. FILTERS */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="mb-5">
        <div className="relative">
          <Filter
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ width: 16, height: 16, color: t.textMuted }}
            strokeWidth={2}
          />
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value as FilterType)}
            className="w-full sm:w-64 pl-10 pr-10 py-3 rounded-xl text-sm font-medium appearance-none cursor-pointer focus:outline-none transition-all"
            style={{
              background: t.bgCard,
              border: `1.5px solid ${t.border}`,
              color: t.textPrimary,
              boxShadow: t.shadowCard,
            }}
            onFocus={(e) => {
              (e.target as HTMLElement).style.borderColor = '#6366F1';
              (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
            }}
            onBlur={(e) => {
              (e.target as HTMLElement).style.borderColor = t.border;
              (e.target as HTMLElement).style.boxShadow = t.shadowCard;
            }}
          >
            <option value="all">Barchasi</option>
            <option value="tests">Testlar</option>
            <option value="friends">Do'stlar</option>
            <option value="system">Tizim</option>
          </select>
          {/* Dropdown arrow */}
          <div
            className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: t.textMuted }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M3 4.5L6 7.5L9 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {error && (
        <div
          className="mb-5 rounded-xl px-4 py-3 text-sm font-medium"
          style={{
            background: t.isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
            color: '#EF4444',
            border: '1px solid rgba(239,68,68,0.25)',
          }}
        >
          {error}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* 3. NOTIFICATIONS LIST */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="space-y-6">
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-xl p-4"
                style={{
                  background: t.bgCard,
                  border: `1px solid ${t.border}`,
                  boxShadow: t.shadowCard,
                }}
              >
                <div className="flex gap-4">
                  <div
                    className="w-12 h-12 rounded-xl animate-pulse"
                    style={{ background: t.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)' }}
                  />
                  <div className="flex-1 space-y-2">
                    <div
                      className="h-4 rounded-md animate-pulse"
                      style={{ width: '45%', background: t.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)' }}
                    />
                    <div
                      className="h-3 rounded-md animate-pulse"
                      style={{ width: '75%', background: t.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Today */}
        {!loading && groupedNotifications.today.length > 0 && (
          <div>
            <h3 className="text-xs font-bold mb-3 px-1" style={{ color: t.textMuted }}>
              BUGUN
            </h3>
            <div className="space-y-2">
              {groupedNotifications.today.map(notif => (
                <NotificationItem
                  key={notif.notification_id}
                  notification={notif}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  onAcceptQuiz={acceptQuizInvite}
                  onDeclineQuiz={declineQuizInvite}
                  onAcceptFriend={acceptFriendRequest}
                  onDeclineFriend={declineFriendRequest}
                  onOpenCompetitionResult={openCompetitionResult}
                  actionLoadingId={actionLoadingId}
                  theme={t}
                />
              ))}
            </div>
          </div>
        )}

        {/* Yesterday */}
        {!loading && groupedNotifications.yesterday.length > 0 && (
          <div>
            <h3 className="text-xs font-bold mb-3 px-1" style={{ color: t.textMuted }}>
              KECHA
            </h3>
            <div className="space-y-2">
              {groupedNotifications.yesterday.map(notif => (
                <NotificationItem
                  key={notif.notification_id}
                  notification={notif}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  onAcceptQuiz={acceptQuizInvite}
                  onDeclineQuiz={declineQuizInvite}
                  onAcceptFriend={acceptFriendRequest}
                  onDeclineFriend={declineFriendRequest}
                  onOpenCompetitionResult={openCompetitionResult}
                  actionLoadingId={actionLoadingId}
                  theme={t}
                />
              ))}
            </div>
          </div>
        )}

        {/* Earlier */}
        {!loading && groupedNotifications.earlier.length > 0 && (
          <div>
            <h3 className="text-xs font-bold mb-3 px-1" style={{ color: t.textMuted }}>
              OLDINGI
            </h3>
            <div className="space-y-2">
              {groupedNotifications.earlier.map(notif => (
                <NotificationItem
                  key={notif.notification_id}
                  notification={notif}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  onAcceptQuiz={acceptQuizInvite}
                  onDeclineQuiz={declineQuizInvite}
                  onAcceptFriend={acceptFriendRequest}
                  onDeclineFriend={declineFriendRequest}
                  onOpenCompetitionResult={openCompetitionResult}
                  actionLoadingId={actionLoadingId}
                  theme={t}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredNotifications.length === 0 && (
          <div className="text-center py-16">
            <div
              className="w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{
                background: t.isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.07)',
                border: `1px solid ${t.isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.15)'}`,
              }}
            >
              <Bell
                style={{ width: 32, height: 32, color: t.isDark ? '#818CF8' : '#6366F1' }}
                strokeWidth={1.5}
              />
            </div>
            <p className="font-bold text-base mb-2" style={{ color: t.textPrimary }}>
              Bildirishnomalar yo'q
            </p>
            <p className="text-sm" style={{ color: t.textMuted }}>
              Yangi bildirishnomalar paydo bo'lganda bu yerda ko'rinadi
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Notification Item Component
// ─────────────────────────────────────────────────────────────────────────────
interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
  onAcceptQuiz: (id: string, sessionId?: string) => void;
  onDeclineQuiz: (id: string) => void;
  onAcceptFriend: (id: string, senderId?: string) => void;
  onDeclineFriend: (id: string) => void;
  onOpenCompetitionResult: (notification: Notification) => void;
  actionLoadingId: string | null;
  theme: any;
}

function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
  onAcceptQuiz,
  onDeclineQuiz,
  onAcceptFriend,
  onDeclineFriend,
  onOpenCompetitionResult,
  actionLoadingId,
  theme: t,
}: NotificationItemProps) {
  const isActionLoading = actionLoadingId === notification.notification_id;

  const getIcon = () => {
    switch (notification.type) {
      case 'quiz_invite':
        return <FileText className="w-5 h-5" style={{ color: '#6366F1' }} strokeWidth={2} />;
      case 'friend_request':
        return <UserPlus className="w-5 h-5" style={{ color: '#22C55E' }} strokeWidth={2} />;
      case 'result':
        return <TrendingUp className="w-5 h-5" style={{ color: '#FBBF24' }} strokeWidth={2} />;
      case 'competition_result':
        return <Trophy className="w-5 h-5" style={{ color: '#F59E0B' }} strokeWidth={2} />;
      case 'achievement':
        return <Award className="w-5 h-5" style={{ color: '#A855F7' }} strokeWidth={2} />;
      case 'reminder':
        return <Clock className="w-5 h-5" style={{ color: '#F59E0B' }} strokeWidth={2} />;
      case 'system':
        return <Target className="w-5 h-5" style={{ color: '#818CF8' }} strokeWidth={2} />;
      default:
        return <Bell className="w-5 h-5" style={{ color: t.textMuted }} strokeWidth={2} />;
    }
  };

  const getIconBg = () => {
    switch (notification.type) {
      case 'quiz_invite':
        return t.isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.1)';
      case 'friend_request':
        return t.isDark ? 'rgba(34,197,94,0.15)' : 'rgba(34,197,94,0.1)';
      case 'competition_result':
        return t.isDark ? 'rgba(245,158,11,0.16)' : 'rgba(245,158,11,0.1)';
      case 'result':
        return t.isDark ? 'rgba(251,191,36,0.15)' : 'rgba(251,191,36,0.1)';
      case 'achievement':
        return t.isDark ? 'rgba(168,85,247,0.15)' : 'rgba(168,85,247,0.1)';
      case 'reminder':
        return t.isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.1)';
      default:
        return t.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
    }
  };

  return (
    <div
      className="rounded-xl p-4 transition-all cursor-pointer relative"
      style={{
        background: notification.is_read
          ? t.bgCard
          : t.isDark
          ? 'rgba(99,102,241,0.06)'
          : 'rgba(99,102,241,0.03)',
        border: `1px solid ${notification.is_read ? t.border : 'rgba(99,102,241,0.2)'}`,
        boxShadow: t.shadowCard,
      }}
      onClick={() => !notification.is_read && onMarkAsRead(notification.notification_id)}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.3)';
        (e.currentTarget as HTMLElement).style.transform = 'translateX(2px)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = notification.is_read
          ? t.border
          : 'rgba(99,102,241,0.2)';
        (e.currentTarget as HTMLElement).style.transform = 'translateX(0)';
      }}
    >
      {/* Unread indicator */}
      {!notification.is_read && (
        <div
          className="absolute top-4 right-4 w-2 h-2 rounded-full"
          style={{ background: '#6366F1' }}
        />
      )}

      <div className="flex gap-3 sm:gap-4">
        {/* Icon */}
        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: getIconBg(),
            border: `1px solid ${t.border}`,
          }}
        >
          {getIcon()}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Sender info for social notifications */}
          {notification.type !== 'competition_result' && notification.sender_name && notification.sender_avatar && (
            <div className="flex items-center gap-2 mb-2">
              <img
                src={notification.sender_avatar}
                alt={notification.sender_name}
                className="w-6 h-6 rounded-full object-cover"
                style={{ border: `1.5px solid ${t.border}` }}
              />
              <span className="text-xs font-semibold" style={{ color: t.textSecondary }}>
                {notification.sender_name}
              </span>
            </div>
          )}

          {/* Title */}
          <h4
            className="font-bold text-sm sm:text-base mb-1"
            style={{ color: t.textPrimary }}
          >
            {notification.type === 'competition_result' ? 'Musobaqa natijasi' : notification.title}
          </h4>

          {/* Description */}
          {notification.type === 'competition_result' ? (
            <div
              className="mb-3 rounded-xl px-3.5 py-3"
              style={{
                background: t.isDark
                  ? 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(99,102,241,0.08))'
                  : 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(99,102,241,0.05))',
                border: `1px solid ${t.isDark ? 'rgba(245,158,11,0.24)' : 'rgba(245,158,11,0.2)'}`,
              }}
            >
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: t.textSecondary }}>
                {notification.metadata?.rank && notification.metadata?.quiz_title ? (
                  <>
                    Tabriklaymiz! Siz{' '}
                    <span className="font-bold" style={{ color: t.textPrimary }}>
                      “{notification.metadata.quiz_title}”
                    </span>{' '}
                    musobaqasida{' '}
                    <span className="font-bold" style={{ color: '#F59E0B' }}>
                      {notification.metadata.rank}-o‘rin
                    </span>{'ni egalladingiz.'}
                  </>
                ) : (
                  'Musobaqa natijangiz tayyor. Natijangiz va reytingni ko‘rish uchun quyidagi tugmani bosing.'
                )}
              </p>
            </div>
          ) : (
            <p className="text-xs sm:text-sm mb-2" style={{ color: t.textSecondary }}>
              {notification.description}
            </p>
          )}

          {/* Metadata & Actions by Type */}
          {notification.type === 'quiz_invite' && (
            <div className="space-y-2">
              {/* Metadata */}
              <div className="flex items-center gap-3 flex-wrap text-xs" style={{ color: t.textMuted }}>
                {notification.metadata?.participants_count && (
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3" strokeWidth={2} />
                    <span>{notification.metadata.participants_count} ishtirokchi</span>
                  </div>
                )}
                {notification.metadata?.session_code && (
                  <div className="flex items-center gap-1">
                    <FileText className="w-3 h-3" strokeWidth={2} />
                    <span>Kod: {notification.metadata.session_code}</span>
                  </div>
                )}
                {notification.metadata?.expires_at && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" strokeWidth={2} />
                    <span>
                      {Math.floor(
                        (notification.metadata.expires_at.getTime() - Date.now()) / 60000
                      )}{' '}
                      daqiqa qoldi
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  disabled={isActionLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAcceptQuiz(notification.notification_id, notification.metadata?.session_id);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                    color: '#fff',
                    boxShadow: '0 2px 6px rgba(99,102,241,0.3)',
                    opacity: isActionLoading ? 0.7 : 1,
                    cursor: isActionLoading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  {isActionLoading ? 'Kutilmoqda...' : 'Qabul qilish'}
                </button>
                <button
                  disabled={isActionLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeclineQuiz(notification.notification_id);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: t.isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                    color: '#EF4444',
                    border: '1px solid rgba(239,68,68,0.25)',
                    opacity: isActionLoading ? 0.7 : 1,
                    cursor: isActionLoading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2} />
                  Rad etish
                </button>
              </div>
            </div>
          )}

          {notification.type === 'friend_request' && (
            <div className="space-y-2">
              {/* Metadata */}
              {notification.metadata?.mutual_friends && (
                <div className="flex items-center gap-1.5 text-xs" style={{ color: t.textMuted }}>
                  <Users className="w-3 h-3" strokeWidth={2} />
                  <span>{notification.metadata.mutual_friends} umumiy do'st</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  disabled={isActionLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAcceptFriend(notification.notification_id, notification.sender_id);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #22C55E, #16A34A)',
                    color: '#fff',
                    boxShadow: '0 2px 6px rgba(34,197,94,0.3)',
                    opacity: isActionLoading ? 0.7 : 1,
                    cursor: isActionLoading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  {isActionLoading ? 'Kutilmoqda...' : 'Qabul qilish'}
                </button>
                <button
                  disabled={isActionLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeclineFriend(notification.notification_id);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: t.isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                    color: '#EF4444',
                    border: '1px solid rgba(239,68,68,0.25)',
                    opacity: isActionLoading ? 0.7 : 1,
                    cursor: isActionLoading ? 'not-allowed' : 'pointer',
                  }}
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2} />
                  Rad etish
                </button>
              </div>
            </div>
          )}

          {notification.type === 'result' && (
            <div className="space-y-2">
              {/* Metadata */}
              <div className="flex items-center gap-3 flex-wrap">
                {notification.metadata?.percentage && (
                  <div
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: t.isDark ? 'rgba(34,197,94,0.15)' : 'rgba(34,197,94,0.1)',
                      color: '#22C55E',
                      border: '1px solid rgba(34,197,94,0.25)',
                    }}
                  >
                    {notification.metadata.percentage}% to'g'ri
                  </div>
                )}

                {notification.metadata?.rank && (
                  <div className="flex items-center gap-1.5 text-xs" style={{ color: t.textMuted }}>
                    <Trophy className="w-3.5 h-3.5" style={{ color: '#FBBF24' }} strokeWidth={2} />
                    <span>
                      {notification.metadata.rank}-o'rin ({notification.metadata.total_participants} ta)
                    </span>
                  </div>
                )}
              </div>

              {/* Weakest topic */}
              {notification.metadata?.weakest_topic && (
                <div className="text-xs" style={{ color: t.textMuted }}>
                  Zaif mavzu: <span style={{ color: t.textSecondary }}>{notification.metadata.weakest_topic}</span>
                </div>
              )}

              {/* Action */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAsRead(notification.notification_id);
                  // Navigate to result page
                }}
                className="text-xs font-semibold"
                style={{ color: t.isDark ? '#818CF8' : '#6366F1' }}
              >
                Batafsil ko'rish →
              </button>
            </div>
          )}

          {notification.type === 'competition_result' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {notification.metadata?.rank && notification.metadata.rank <= 3 && (
                  <div
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: notification.metadata.rank === 1
                        ? 'linear-gradient(135deg, rgba(251,191,36,0.24), rgba(245,158,11,0.12))'
                        : notification.metadata.rank === 2
                        ? 'linear-gradient(135deg, rgba(203,213,225,0.28), rgba(148,163,184,0.12))'
                        : 'linear-gradient(135deg, rgba(251,146,60,0.24), rgba(234,88,12,0.12))',
                      color: notification.metadata.rank === 1 ? '#F59E0B' : notification.metadata.rank === 2 ? '#94A3B8' : '#F97316',
                      border: `1px solid ${notification.metadata.rank === 1 ? 'rgba(245,158,11,0.35)' : notification.metadata.rank === 2 ? 'rgba(148,163,184,0.35)' : 'rgba(249,115,22,0.35)'}`,
                    }}
                  >
                    <span className="text-base" aria-hidden="true">
                      {notification.metadata.rank === 1 ? '🥇' : notification.metadata.rank === 2 ? '🥈' : '🥉'}
                    </span>
                    {notification.metadata.rank}-o'rin medali
                  </div>
                )}
                {notification.metadata?.score_percent !== undefined && (
                  <span
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: t.isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.1)',
                      color: t.isDark ? '#A5B4FC' : '#4F46E5',
                      border: '1px solid rgba(99,102,241,0.25)',
                    }}
                  >
                    {notification.metadata.score_percent}% natija
                  </span>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCompetitionResult(notification);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                  color: '#fff',
                  boxShadow: '0 2px 6px rgba(99,102,241,0.3)',
                }}
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={2} />
                Ko'rish
              </button>
            </div>
          )}

          {notification.type === 'achievement' && (
            <div className="space-y-2">
              {/* Badge & XP */}
              <div className="flex items-center gap-3 flex-wrap">
                {notification.metadata?.badge_icon && (
                  <span className="text-2xl">{notification.metadata.badge_icon}</span>
                )}
                {notification.metadata?.xp_gained && (
                  <div
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      background: t.isDark ? 'rgba(168,85,247,0.15)' : 'rgba(168,85,247,0.1)',
                      color: '#A855F7',
                      border: '1px solid rgba(168,85,247,0.25)',
                    }}
                  >
                    +{notification.metadata.xp_gained} XP
                  </div>
                )}
              </div>

              {/* Progress */}
              {notification.metadata?.progress_to_next !== undefined && (
                <div className="text-xs" style={{ color: t.textMuted }}>
                  Keyingi darajaga: {notification.metadata.progress_to_next}%
                </div>
              )}
            </div>
          )}

          {notification.type === 'reminder' && (
            <div className="space-y-2">
              {/* Countdown */}
              {notification.metadata?.countdown_minutes && (
                <div className="flex items-center gap-1.5 text-xs" style={{ color: '#F59E0B' }}>
                  <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                  <span className="font-semibold">
                    {notification.metadata.countdown_minutes} daqiqa qoldi
                  </span>
                </div>
              )}

              {/* Action */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAsRead(notification.notification_id);
                  // Navigate to quiz
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: 'linear-gradient(135deg, #F59E0B, #D97706)',
                  color: '#fff',
                  boxShadow: '0 2px 6px rgba(245,158,11,0.3)',
                }}
              >
                Testga kirish
              </button>
            </div>
          )}

          {/* Timestamp */}
          <div className="flex items-center justify-between mt-3 pt-2" style={{ borderTop: `1px solid ${t.borderSubtle}` }}>
            <span className="text-xs" style={{ color: t.textMuted }}>
              {formatTimestamp(notification.created_at)}
            </span>

            {/* Delete button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(notification.notification_id);
              }}
              className="p-1 rounded-lg transition-all"
              style={{ color: t.textMuted }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = t.isDark
                  ? 'rgba(239,68,68,0.15)'
                  : 'rgba(239,68,68,0.1)';
                (e.currentTarget as HTMLElement).style.color = '#EF4444';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color = t.textMuted;
              }}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
