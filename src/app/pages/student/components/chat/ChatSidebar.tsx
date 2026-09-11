import { Archive, Menu, Search } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { ChatFilter, ChatPreview } from '../../types/chat';
import { ChatListItem } from './ChatListItem';

interface ChatSidebarProps {
  chats: ChatPreview[];
  selectedChatId: string | null;
  searchQuery: string;
  chatFilter: ChatFilter;
  showChatList: boolean;
  onSearchChange: (value: string) => void;
  onChatFilterChange: (filter: ChatFilter) => void;
  onSelectChat: (chatId: string) => void;
  onOpenSideMenu: () => void;
}

export function ChatSidebar({
  chats,
  selectedChatId,
  searchQuery,
  chatFilter,
  showChatList,
  onSearchChange,
  onChatFilterChange,
  onSelectChat,
  onOpenSideMenu,
}: ChatSidebarProps) {
  const { theme: t } = useTheme();

  return (
    <div
      className={`${showChatList ? 'flex' : 'hidden'} lg:flex w-full lg:w-96 flex-col border-r`}
      style={{ background: t.bgCard, borderColor: t.border }}
    >
      <div className="p-4 border-b safe-top" style={{ borderColor: t.border }}>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onOpenSideMenu}
            className="p-2 -ml-2 rounded-lg hover:bg-opacity-50 transition-all"
            style={{ color: t.textSecondary }}
          >
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold flex-1 text-center" style={{ color: t.textPrimary }}>
            Chatlar
          </h2>
          <button className="p-2 -mr-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ color: t.textSecondary }}>
            <Archive className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: t.bgButton }}>
          <Search className="w-4 h-4" style={{ color: t.textMuted }} />
          <input
            type="text"
            placeholder="Qidirish..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="flex-1 bg-transparent outline-none text-sm"
            style={{ color: t.textPrimary }}
          />
        </div>
      </div>

      <div className="px-4 py-3 border-b" style={{ borderColor: t.border }}>
        <div className="flex gap-2">
          {([
            ['all', 'Hammasi'],
            ['groups', 'Guruhlar'],
            ['personal', 'Shaxsiy'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              onClick={() => onChatFilterChange(value)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
              style={
                chatFilter === value
                  ? {
                      background: t.isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)',
                      color: t.isDark ? '#818CF8' : '#6366F1',
                    }
                  : { background: 'transparent', color: t.textSecondary }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="flex-1 overflow-y-auto chat-list-scroll no-bounce smooth-scroll"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: `${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'} transparent`,
        }}
      >
        {chats.map((chat, index) => (
          <div key={chat.id} style={{ borderBottom: index < chats.length - 1 ? `1px solid ${t.border}` : 'none' }}>
            <ChatListItem chat={chat} selected={selectedChatId === chat.id} onSelect={onSelectChat} />
          </div>
        ))}
      </div>
    </div>
  );
}

