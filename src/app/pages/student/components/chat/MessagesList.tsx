import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useTheme } from '../../../../components/ThemeContext';
import { type Message } from '../../types/chat';
import { MessageBubble } from './MessageBubble';

interface MessagesListProps {
  messages: Message[];
  quickReactions: string[];
  loading: boolean;
  error: string | null;
  hoveredMessageId: string | null;
  reactionPickerMessageId: string | null;
  actionMenuMessageId: string | null;
  messageActionsModalId: string | null;
  unreadDividerMessageId: string | null;
  autoScrollKey: string | null;
  typingIndicatorText?: string | null;
  onHoverMessage: (messageId: string | null) => void;
  onToggleReactionPicker: (messageId: string) => void;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onEdit: (message: Message) => void;
  onDelete: (message: Message) => void;
  onTouchStart: (messageId: string) => void;
  onTouchEnd: () => void;
  onCloseActionMenu: () => void;
  onOpenMessageActionsModal: (messageId: string) => void;
  onCloseMessageActionsModal: () => void;
  onScrollToReply: (messageId: string) => void;
}

export function MessagesList({
  messages,
  quickReactions,
  loading,
  error,
  hoveredMessageId,
  reactionPickerMessageId,
  actionMenuMessageId,
  messageActionsModalId,
  unreadDividerMessageId,
  autoScrollKey,
  typingIndicatorText,
  onHoverMessage,
  onToggleReactionPicker,
  onReact,
  onReply,
  onForward,
  onEdit,
  onDelete,
  onTouchStart,
  onTouchEnd,
  onCloseActionMenu,
  onOpenMessageActionsModal,
  onCloseMessageActionsModal,
  onScrollToReply,
}: MessagesListProps) {
  const { theme: t } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const firstUnreadMessageRef = useRef<HTMLDivElement | null>(null);
  const initialScrollKeyRef = useRef<string | null>(null);
  const isNearBottomRef = useRef(true);
  const lastMessageIdRef = useRef<string | null>(null);

  const messagesById = useMemo(() => {
    return Object.fromEntries(messages.map((message) => [message.id, message]));
  }, [messages]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    const handleScroll = () => {
      isNearBottomRef.current = isNearBottom(container);
    };

    handleScroll();
    container.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [autoScrollKey]);

  useLayoutEffect(() => {
    if (loading || messages.length === 0) return;

    const currentLastMessageId = messages[messages.length - 1]?.id ?? null;
    const isInitialScrollForChat = initialScrollKeyRef.current !== autoScrollKey;
    const shouldFollowBottom = !isInitialScrollForChat && currentLastMessageId !== lastMessageIdRef.current && isNearBottomRef.current;

    const scheduleScroll = (callback: () => void) => {
      requestAnimationFrame(() => {
        callback();
      });
    };

    if (isInitialScrollForChat) {
      scheduleScroll(() => {
        if (unreadDividerMessageId && firstUnreadMessageRef.current) {
          firstUnreadMessageRef.current.scrollIntoView({
            behavior: 'auto',
            block: 'center',
          });
        } else {
          bottomRef.current?.scrollIntoView({
            behavior: 'auto',
            block: 'end',
          });
        }
      });

      initialScrollKeyRef.current = autoScrollKey;
      lastMessageIdRef.current = currentLastMessageId;
      return;
    }

    if (shouldFollowBottom) {
      scheduleScroll(() => {
        bottomRef.current?.scrollIntoView({
          behavior: 'auto',
          block: 'end',
        });
      });
    }

    lastMessageIdRef.current = currentLastMessageId;
  }, [autoScrollKey, loading, messages, unreadDividerMessageId]);

  function isNearBottom(container: HTMLElement, threshold = 120) {
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-3 messages-scroll no-bounce smooth-scroll"
      style={{
        scrollbarWidth: 'thin',
        scrollbarColor: `${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'} transparent`,
      }}
    >
      {loading && (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="text-center">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ background: t.bgButton }}
            >
              <div className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: t.textMuted, borderTopColor: 'transparent' }} />
            </div>
            <p className="text-sm" style={{ color: t.textMuted }}>
              Xabarlar yuklanmoqda...
            </p>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="text-center max-w-sm">
            <p className="text-sm font-medium" style={{ color: '#EF4444' }}>
              {error}
            </p>
          </div>
        </div>
      )}

      {!loading && !error && messages.length === 0 && (
        <div className="flex-1 flex items-center justify-center py-20">
          <p className="text-sm" style={{ color: t.textMuted }}>
            Xabarlar yo'q
          </p>
        </div>
      )}

      {!loading &&
        !error &&
        messages.map((message) => (
          <div
            key={message.id}
            ref={unreadDividerMessageId === message.id ? firstUnreadMessageRef : undefined}
          >
            {unreadDividerMessageId === message.id && (
              <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px" style={{ background: t.border }} />
                <span
                  className="text-[11px] uppercase tracking-[0.2em] px-3 py-1 rounded-full"
                  style={{
                    color: t.isDark ? '#818CF8' : '#6366F1',
                    background: t.isDark ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.08)',
                  }}
                >
                  O'qilmagan xabarlar
                </span>
                <div className="flex-1 h-px" style={{ background: t.border }} />
              </div>
            )}

            <MessageBubble
              message={message}
              replyMessage={message.replyTo ? messagesById[message.replyTo] : undefined}
              quickReactions={quickReactions}
              isHovered={hoveredMessageId === message.id}
              isReactionPickerOpen={reactionPickerMessageId === message.id}
              isActionMenuOpen={actionMenuMessageId === message.id}
              isMessageActionsModalOpen={messageActionsModalId === message.id}
              onHoverChange={onHoverMessage}
              onToggleReactionPicker={() => onToggleReactionPicker(message.id)}
              onReact={(emoji) => onReact(message.id, emoji)}
              onReply={() => onReply(message)}
              onForward={() => onForward(message)}
              onEdit={() => onEdit(message)}
              onDelete={() => onDelete(message)}
              onTouchStart={() => onTouchStart(message.id)}
              onTouchEnd={onTouchEnd}
              onCloseActionMenu={onCloseActionMenu}
              onOpenMessageActionsModal={() => onOpenMessageActionsModal(message.id)}
              onCloseMessageActionsModal={onCloseMessageActionsModal}
              onScrollToReply={onScrollToReply}
            />
          </div>
        ))}

      {!loading && !error && typingIndicatorText && (
        <div className="flex items-start gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-medium shrink-0"
            style={{
              background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
              color: '#fff',
            }}
          >
            ...
          </div>
          <div
            className="px-4 py-2.5 rounded-2xl"
            style={{
              background: t.bgCard,
              color: t.textPrimary,
              border: `1px solid ${t.border}`,
            }}
          >
            <p className="text-sm" style={{ color: t.textMuted }}>
              {typingIndicatorText}
            </p>
          </div>
        </div>
      )}

      {!loading && !error && <div ref={bottomRef} className="h-1" />}
    </div>
  );
}
