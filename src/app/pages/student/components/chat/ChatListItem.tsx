import { Bell, Check, CheckCheck, Pin } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatPreview } from '../../types/chat';

interface ChatListItemProps {
  chat: ChatPreview;
  selected: boolean;
  onSelect: (chatId: string) => void;
}

export function ChatListItem({ chat, selected, onSelect }: ChatListItemProps) {
  const { theme: t } = useTheme();

  return (
    <button
      onClick={() => onSelect(chat.id)}
      className="w-full px-3 py-2.5 flex items-center gap-3 hover:bg-opacity-50 transition-all relative"
      style={{
        background: selected ? (t.isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.05)') : 'transparent',
      }}
    >
      <div className="relative shrink-0">
        {chat.avatarUrl ? (
          <img
            src={chat.avatarUrl}
            alt={chat.name}
            className="w-11 h-11 rounded-full object-cover"
            style={{ background: t.bgButton }}
          />
        ) : (
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center font-medium text-sm"
            style={{
              background: t.isDark
                ? 'linear-gradient(135deg, #7C3AED, #6366F1)'
                : 'linear-gradient(135deg, #6366F1, #4F46E5)',
              color: '#fff',
            }}
          >
            {chat.avatar}
          </div>
        )}
        {chat.isOnline && (
          <div
            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
            style={{ background: '#22C55E', borderColor: t.bgCard }}
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span
              className="text-[15px] truncate"
              style={{
                color: t.textPrimary,
                fontWeight: chat.unreadCount > 0 ? 600 : 400,
              }}
            >
              {chat.name}
            </span>
            {chat.isVerified && (
              <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ background: '#6366F1' }}>
                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {chat.isPinned && <Pin className="w-3.5 h-3.5" style={{ color: t.textMuted }} fill={t.textMuted} />}
            <span
              className="text-[13px]"
              style={{
                color: chat.unreadCount > 0 ? '#6366F1' : t.textMuted,
                fontWeight: chat.unreadCount > 0 ? 500 : 400,
              }}
            >
              {chat.timestamp}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            {chat.isSentByMe && !chat.typingText && (
              <>
                {chat.isRead ? (
                  <CheckCheck className="w-4 h-4 shrink-0" style={{ color: '#6366F1' }} />
                ) : (
                  <Check className="w-4 h-4 shrink-0" style={{ color: t.textMuted }} />
                )}
              </>
            )}
            {chat.isMuted && <Bell className="w-3.5 h-3.5 shrink-0" style={{ color: t.textMuted }} />}
            <p
              className="text-[14px] truncate"
              style={{
                color: chat.typingText ? (t.isDark ? '#818CF8' : '#6366F1') : chat.unreadCount > 0 ? t.textPrimary : t.textSecondary,
                fontWeight: chat.unreadCount > 0 ? 500 : 400,
              }}
            >
              {chat.typingText ?? chat.lastMessage}
            </p>
          </div>
          {chat.unreadCount > 0 && (
            <span
              className="px-2 py-0.5 rounded-full text-[12px] font-semibold shrink-0 min-w-[20px] text-center"
              style={{ background: chat.isMuted ? t.textMuted : '#6366F1', color: '#fff' }}
            >
              {chat.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
