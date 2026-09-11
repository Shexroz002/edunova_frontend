import { Check, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatPreview, Message } from '../../types/chat';

interface ForwardModalProps {
  open: boolean;
  chats: ChatPreview[];
  searchQuery: string;
  selectedChatIds: string[];
  forwardingMessage: Message | null;
  onSearchChange: (value: string) => void;
  onToggleChat: (chatId: string) => void;
  onConfirmForward: () => void;
  onClose: () => void;
}

export function ForwardModal({
  open,
  chats,
  searchQuery,
  selectedChatIds,
  forwardingMessage,
  onSearchChange,
  onToggleChat,
  onConfirmForward,
  onClose,
}: ForwardModalProps) {
  const { theme: t } = useTheme();

  const filteredChats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return chats.filter((chat) => chat.name.toLowerCase().includes(query));
  }, [chats, searchQuery]);

  if (!open) return null;

  const canForward = selectedChatIds.length > 0 && Boolean(forwardingMessage);

  return (
    <>
      <div className="fixed inset-0 z-50" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      <div
        className="fixed z-50 flex flex-col"
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          borderRadius: '1rem',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(440px, 92vw)',
          maxHeight: 'min(680px, 84vh)',
        }}
      >
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: t.border }}>
          <div className="min-w-0">
            <h3 className="truncate" style={{ color: t.textPrimary, fontWeight: '600', fontSize: '18px' }}>
              Forward to
            </h3>
            {forwardingMessage && (
              <p className="truncate text-xs mt-1" style={{ color: t.textMuted }}>
                {forwardingMessage.content}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-opacity-80 transition-all"
            style={{ background: t.isDark ? 'rgba(51,65,85,0.6)' : '#f3f4f6', borderRadius: '0.5rem' }}
          >
            <X className="w-5 h-5" style={{ color: t.textPrimary }} />
          </button>
        </div>

        <div className="p-4 border-b" style={{ borderColor: t.border }}>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: t.textMuted }} />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg outline-none transition-all"
              style={{
                background: t.bgInput,
                border: `1px solid ${t.border}`,
                borderRadius: '0.5rem',
                color: t.textPrimary,
                fontSize: '15px',
                fontWeight: '400',
              }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: `${t.textMuted} transparent` }}>
          {filteredChats.map((chat, index) => {
            const isSelected = selectedChatIds.includes(chat.id);

            return (
              <button
                key={chat.id}
                onClick={() => onToggleChat(chat.id)}
                className="w-full px-4 py-3 flex items-center gap-3 transition-all"
                style={{
                  background: isSelected ? (t.isDark ? 'rgba(99,102,241,0.16)' : 'rgba(99,102,241,0.08)') : 'transparent',
                  borderBottom: index < filteredChats.length - 1 ? `1px solid ${t.border}` : 'none',
                }}
                onMouseEnter={(e) => {
                  if (isSelected) return;
                  e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.3)' : '#f9fafb';
                }}
                onMouseLeave={(e) => {
                  if (isSelected) return;
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <div className="relative shrink-0">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center"
                    style={{
                      background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                      color: '#fff',
                      fontWeight: '500',
                      fontSize: '14px',
                    }}
                  >
                    {chat.avatar}
                  </div>
                  {chat.isOnline && (
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2" style={{ background: '#22C55E', borderColor: t.bgCard }} />
                  )}
                </div>

                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="truncate" style={{ color: t.textPrimary, fontWeight: '500', fontSize: '15px' }}>
                      {chat.name}
                    </span>
                    {isSelected && (
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: t.isDark ? '#818CF8' : '#6366F1' }}
                      >
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: t.textMuted }}>
                    {chat.type === 'group' ? `${chat.memberCount ?? 0} members` : chat.lastMessage}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t flex items-center gap-3" style={{ borderColor: t.border }}>
          <button
            onClick={onClose}
            className="flex-1 rounded-xl px-4 py-3 text-sm font-medium transition-all"
            style={{ background: t.bgInput, color: t.textPrimary, border: `1px solid ${t.border}` }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirmForward}
            disabled={!canForward}
            className="flex-1 rounded-xl px-4 py-3 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: canForward ? 'linear-gradient(135deg, #6366F1, #4F46E5)' : t.bgInput,
              color: canForward ? '#fff' : t.textMuted,
            }}
          >
            Forward
          </button>
        </div>
      </div>
    </>
  );
}
