import { Bell, Bookmark, File, FileAudio, FileImage, Image as ImageIcon, Link2, MoreVertical, UserPlus, Users, Video, X } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatPreview, GroupMember } from '../../types/chat';

interface GroupInfoPanelProps {
  open: boolean;
  chat?: ChatPreview | null;
  members: GroupMember[];
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  onClose: () => void;
}

export function GroupInfoPanel({
  open,
  chat,
  members,
  notificationsEnabled,
  onToggleNotifications,
  onClose,
}: GroupInfoPanelProps) {
  const { theme: t } = useTheme();

  if (!open || !chat) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden"
        style={{ background: t.bgCard, maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 flex items-center justify-between border-b" style={{ borderColor: t.border }}>
          <h2 className="text-lg font-semibold" style={{ color: t.textPrimary }}>
            Guruh ma'lumoti
          </h2>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
              <MoreVertical className="w-5 h-5" style={{ color: t.textSecondary }} />
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
              <X className="w-5 h-5" style={{ color: t.textSecondary }} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          <div className="p-6 flex items-center gap-4 border-b" style={{ borderColor: t.border }}>
            {chat.avatarUrl ? (
              <img
                src={chat.avatarUrl}
                alt={chat.name}
                className="w-16 h-16 rounded-full object-cover shrink-0"
                style={{ background: t.bgButton }}
              />
            ) : (
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl shrink-0"
                style={{
                  background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                  color: '#fff',
                }}
              >
                {chat.avatar}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg mb-1" style={{ color: t.textPrimary }}>
                {chat.name}
              </h3>
              <p className="text-sm" style={{ color: t.textMuted }}>
                {chat.memberCount ?? 0} a'zo
              </p>
            </div>
          </div>

          <div className="px-6 py-4 border-b" style={{ borderColor: t.border }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5" style={{ color: t.textSecondary }} />
                <span className="text-sm font-medium" style={{ color: t.textPrimary }}>
                  Bildirishnomalar
                </span>
              </div>
              <button
                onClick={onToggleNotifications}
                className="relative w-12 h-6 rounded-full transition-all"
                style={{ background: notificationsEnabled ? '#6366F1' : t.bgButton }}
              >
                <div
                  className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
                  style={{ left: notificationsEnabled ? '28px' : '4px' }}
                />
              </button>
            </div>
          </div>

          <div className="px-6 py-4 border-b space-y-2" style={{ borderColor: t.border }}>
            {[
              { icon: Bookmark, label: '1 saqlangan xabar' },
              { icon: ImageIcon, label: '279 rasm' },
              { icon: Video, label: '98 video' },
              { icon: File, label: '41 fayl' },
              { icon: Link2, label: '293 ulashilgan havolalar' },
              { icon: FileAudio, label: '95 ovozli xabar' },
              { icon: FileImage, label: '389 GIF' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.label} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
                  <Icon className="w-5 h-5" style={{ color: t.textSecondary }} />
                  <span className="text-sm" style={{ color: t.textPrimary }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: t.textMuted }}>
                {chat.memberCount} A'ZO
              </h4>
              <button className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
                <UserPlus className="w-4 h-4" style={{ color: t.textSecondary }} />
              </button>
            </div>
            <div className="space-y-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 p-2 rounded-lg">
                  <div className="relative">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm"
                      style={{
                        background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                        color: '#fff',
                      }}
                    >
                      {member.avatar}
                    </div>
                    {member.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2" style={{ background: '#22C55E', borderColor: t.bgCard }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: t.textPrimary }}>
                      {member.name}
                    </p>
                    <p className="text-xs" style={{ color: t.textMuted }}>
                      {member.status}
                    </p>
                  </div>
                  {member.role && (
                    <span
                      className="text-xs font-medium px-2 py-1 rounded-lg"
                      style={{
                        color: member.role === 'owner' ? '#F59E0B' : '#6366F1',
                        background: member.role === 'owner' ? (t.isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.1)') : (t.isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.1)'),
                      }}
                    >
                      {member.role}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
