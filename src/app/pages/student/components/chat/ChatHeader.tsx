import { ChevronLeft, Check } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatPreview } from '../../types/chat';

interface ChatHeaderProps {
  chat?: ChatPreview | null;
  onBack: () => void;
  onOpenInfo: () => void;
  statusText?: string | null;
}

export function ChatHeader({ chat, onBack, onOpenInfo, statusText }: ChatHeaderProps) {
  const { theme: t } = useTheme();

  if (!chat) return null;

  return (
    <div
      className="px-4 lg:px-6 py-3 flex items-center justify-between border-b safe-top"
      style={{ background: t.bgCard, borderColor: t.border }}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          onClick={onBack}
          className="lg:hidden p-2 -ml-2 rounded-lg hover:scale-105 active:scale-95 transition-all"
          style={{ color: t.textPrimary }}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button onClick={onOpenInfo} className="flex items-center gap-3 hover:opacity-90 transition-opacity min-w-0">
          {chat.avatarUrl ? (
            <img
              src={chat.avatarUrl}
              alt={chat.name}
              className="w-11 h-11 rounded-full object-cover shrink-0"
              style={{ background: t.bgButton }}
            />
          ) : (
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: t.isDark
                  ? 'linear-gradient(135deg, #7C3AED, #6366F1)'
                  : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                color: '#fff',
                fontWeight: '500',
              }}
            >
              {chat.avatar}
            </div>
          )}
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <h3
                className="truncate"
                style={{ color: t.textPrimary, fontWeight: '500', fontSize: '15px' }}
              >
                {chat.name}
              </h3>
              {chat.isVerified && (
                <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ background: t.isDark ? '#818CF8' : '#6366F1' }}>
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
              )}
            </div>
            <p className="text-xs truncate" style={{ color: statusText ? (t.isDark ? '#818CF8' : '#6366F1') : t.textMuted, marginTop: '2px' }}>
              {statusText ??
                (chat.type === 'group' || chat.type === 'channel'
                  ? `${chat.memberCount ?? 0} a'zo`
                  : chat.isOnline
                    ? 'Onlayn'
                    : 'Oflayn')}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
