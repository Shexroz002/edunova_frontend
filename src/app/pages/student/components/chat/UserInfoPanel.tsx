import { Bell, ChevronLeft, MoreVertical, PhoneCall, User } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatPreview } from '../../types/chat';

interface UserInfoPanelProps {
  open: boolean;
  chat?: ChatPreview | null;
  onClose: () => void;
}

export function UserInfoPanel({ open, chat, onClose }: UserInfoPanelProps) {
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
            User Info
          </h2>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
              <MoreVertical className="w-5 h-5" style={{ color: t.textSecondary }} />
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ background: t.bgButton }}>
              <ChevronLeft className="w-5 h-5" style={{ color: t.textSecondary }} />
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
              <p className="text-sm" style={{ color: chat.isOnline ? '#22C55E' : t.textMuted }}>
                {chat.isOnline ? 'Onlayn' : 'Oflayn'}
              </p>
            </div>
          </div>

          <div className="px-6 py-4 border-b space-y-2" style={{ borderColor: t.border }}>
            {[
              { icon: Bell, label: 'Notifications' },
              { icon: PhoneCall, label: 'Voice Call' },
              { icon: User, label: 'View Profile' },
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
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: t.textMuted }}>
              Quick Info
            </h4>
            <div className="space-y-2">
              <div className="p-3 rounded-xl" style={{ background: t.bgButton }}>
                <p className="text-sm font-medium" style={{ color: t.textPrimary }}>
                  Status
                </p>
                <p className="text-xs" style={{ color: t.textMuted }}>
                  {chat.isOnline ? 'Currently active' : 'Offline right now'}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: t.bgButton }}>
                <p className="text-sm font-medium" style={{ color: t.textPrimary }}>
                  Chat type
                </p>
                <p className="text-xs" style={{ color: t.textMuted }}>
                  {chat.type}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
