import { Check, CheckCheck, MoreVertical, Play, Smile } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import { getMessagePreviewText, type Message } from '../../types/chat';
import { MessageActions } from './MessageActions';
import { ReactionPicker } from './ReactionPicker';
import { AttachmentRenderer } from './attachments/AttachmentRenderer';

interface MessageBubbleProps {
  message: Message;
  replyMessage?: Message;
  quickReactions: string[];
  isHovered: boolean;
  isReactionPickerOpen: boolean;
  isActionMenuOpen: boolean;
  isMessageActionsModalOpen: boolean;
  onHoverChange: (messageId: string | null) => void;
  onToggleReactionPicker: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onForward: (message: Message) => void;
  onEdit: () => void;
  onDelete: () => void;
  onTouchStart: () => void;
  onTouchEnd: () => void;
  onCloseActionMenu: () => void;
  onOpenMessageActionsModal: () => void;
  onCloseMessageActionsModal: () => void;
  onScrollToReply: (messageId: string) => void;
}

export function MessageBubble({
  message,
  replyMessage,
  quickReactions,
  isHovered,
  isReactionPickerOpen,
  isActionMenuOpen,
  isMessageActionsModalOpen,
  onHoverChange,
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
}: MessageBubbleProps) {
  const { theme: t } = useTheme();

  const senderInitials = message.sender
    .split(' ')
    .map((name) => name[0])
    .join('')
    .substring(0, 2);

  const renderReplyPreview = (compact = false) => {
    const replyMeta = message.replyPreview ?? (replyMessage
      ? {
          sender: replyMessage.sender,
          text: getMessagePreviewText(replyMessage),
        }
      : null);

    if (!replyMeta) return null;

    return (
      <div
        className={`${compact ? 'pl-3 py-1.5' : 'mb-2 pl-3 py-2'} border-l-2 cursor-pointer hover:opacity-80 transition-opacity`}
        style={{
          borderColor: 'var(--color-primary)',
          background: message.isMine ? 'var(--color-muted)' : 'var(--color-accent)',
        }}
        onClick={() => {
          if (replyMessage) {
            onScrollToReply(replyMessage.id);
            return;
          }

          if (message.replyTo) {
            onScrollToReply(message.replyTo);
          }
        }}
      >
        <p
          style={{
            color: 'var(--color-primary)',
            fontSize: compact ? '12px' : '13px',
            fontWeight: 'var(--font-weight-medium)',
          }}
        >
          {replyMeta.sender}
        </p>
        <p
          className="truncate"
          style={{
            color: 'var(--color-muted-foreground)',
            fontSize: compact ? '12px' : '13px',
          }}
        >
          {replyMeta.text}
        </p>
      </div>
    );
  };

  const renderForwardedPreview = () => {
    if (!message.forwardedFrom) return null;

    const forwardedLabel = message.forwardedFrom.sender?.trim()
      ? `Forwarded from ${message.forwardedFrom.sender}`
      : 'Forwarded message';

    return (
      <div
        className="mb-2 pl-3 py-2 border-l-2 cursor-default"
        style={{
          borderColor: 'var(--color-muted-foreground)',
          background: message.isMine ? 'var(--color-muted)' : 'var(--color-accent)',
        }}
      >
        <p
          style={{
            color: 'var(--color-muted-foreground)',
            fontSize: '12px',
            fontWeight: 'var(--font-weight-medium)',
          }}
        >
          {forwardedLabel}
        </p>
        {message.forwardedFrom.text && (
          <p
            className="truncate"
            style={{
              color: 'var(--color-muted-foreground)',
              fontSize: '12px',
            }}
          >
            {message.forwardedFrom.text}
          </p>
        )}
      </div>
    );
  };

  const renderEditedBadge = () => {
    if (!message.edited) return null;

    return (
      <span className="text-[11px] italic ml-1" style={{ color: t.textMuted }}>
        tahrirlandi
      </span>
    );
  };

  const renderDeletedText = () => {
    return (
      <p className="text-sm italic leading-relaxed message-content pr-6 opacity-80" style={{ color: t.textMuted }}>
        Xabar o'chirildi
      </p>
    );
  };

  return (
    <div
      id={message.id}
      className={`flex gap-2 ${message.isMine ? 'justify-end' : 'justify-start'} group relative message-container`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      {!message.isMine && (
        <div className="shrink-0">
          {message.senderAvatarUrl ? (
            <img
              src={message.senderAvatarUrl}
              alt={message.sender}
              className="w-8 h-8 rounded-full object-cover"
              style={{ background: t.bgButton }}
            />
          ) : (
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-medium text-xs"
              style={{
                background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                color: '#fff',
              }}
            >
              {senderInitials}
            </div>
          )}
        </div>
      )}

      <div className={`max-w-[75%] lg:max-w-md ${message.isMine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        {!message.isMine && (
          <span className="text-xs px-2" style={{ color: 'var(--color-muted-foreground)', fontWeight: 'var(--font-weight-medium)' }}>
            {message.sender}
          </span>
        )}

        <div
          className="relative"
          onMouseEnter={() => onHoverChange(message.id)}
          onMouseLeave={() => onHoverChange(null)}
        >
          <MessageActions
            message={message}
            quickReactions={quickReactions}
            isHovered={isHovered}
            showActionMenu={isActionMenuOpen}
            showMessageActionsModal={isMessageActionsModalOpen}
            onToggleReactionPicker={onToggleReactionPicker}
            onReact={onReact}
            onReply={onReply}
            onForward={onForward}
            onEdit={onEdit}
            onDelete={onDelete}
            onCloseActionMenu={onCloseActionMenu}
            onCloseMessageActionsModal={onCloseMessageActionsModal}
          />

          {!message.deleted && (
            <ReactionPicker
              open={isReactionPickerOpen}
              isMine={message.isMine}
              quickReactions={quickReactions}
              onPickReaction={(emoji) => onReact(emoji)}
              onClose={onToggleReactionPicker}
            />
          )}

          {message.attachments?.length ? (
            <div
              className="relative max-w-[min(78vw,360px)] rounded-2xl p-1.5 group/message"
              style={{
                background: message.isMine
                  ? t.isDark
                    ? 'rgba(99,102,241,0.18)'
                    : 'rgba(99,102,241,0.1)'
                  : t.bgCard,
                border: `1px solid ${t.border}`,
              }}
            >
              <button
                onClick={onOpenMessageActionsModal}
                className="absolute right-2 top-2 z-20 rounded-full bg-black/55 p-1 text-white opacity-0 transition-opacity group-hover/message:opacity-100"
                title="More actions"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              <div className="px-1 pt-1">
                {renderForwardedPreview()}
                {renderReplyPreview()}
              </div>
              <AttachmentRenderer attachments={message.attachments} />
              {message.content && <p className="message-content px-2 pt-2 text-sm leading-relaxed">{message.content}</p>}
              <div className="flex items-center justify-end gap-1 px-2 pb-1 pt-1">
                <span className="text-[11px]" style={{ color: t.textMuted }}>
                  {message.timestamp}
                  {message.pending ? ' · yuborilmoqda' : ''}
                </span>
                {message.isMine &&
                  (message.isRead ? (
                    <CheckCheck className="h-3 w-3" style={{ color: '#6366F1' }} />
                  ) : (
                    <Check className="h-3 w-3" style={{ color: t.textMuted }} />
                  ))}
              </div>
            </div>
          ) : message.type === 'voice' ? (
            <div
              className="px-3 py-2.5 rounded-2xl flex flex-col gap-2 relative group/message"
              style={{
                background: message.isMine
                  ? t.isDark
                    ? 'rgba(99,102,241,0.15)'
                    : 'rgba(99,102,241,0.1)'
                  : t.bgCard,
                minWidth: '280px',
              }}
            >
              <button
                onClick={onOpenMessageActionsModal}
                className="absolute top-1 right-1 p-1 rounded-lg opacity-0 group-hover/message:opacity-100 lg:opacity-0 sm:opacity-100 transition-opacity z-10"
                style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }}
                title="More actions"
              >
                <MoreVertical className="w-3.5 h-3.5" style={{ color: 'var(--color-foreground)' }} />
              </button>

              {!message.deleted && renderForwardedPreview()}
              {!message.deleted && renderReplyPreview(true)}
              {message.deleted ? (
                <div className="mt-1">
                  {renderDeletedText()}
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-xs" style={{ color: t.textMuted }}>
                      {message.timestamp}
                    </span>
                    {message.isMine &&
                      (message.isRead ? (
                        <CheckCheck className="w-3 h-3" style={{ color: '#6366F1' }} />
                      ) : (
                        <Check className="w-3 h-3" style={{ color: t.textMuted }} />
                      ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center hover:scale-105 transition-all"
                    style={{
                      background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                    }}
                  >
                    <Play className="w-4 h-4 text-white fill-white" style={{ marginLeft: '2px' }} />
                  </button>

                  <div className="flex-1 flex items-center gap-0.5 h-8">
                    {[3, 8, 5, 12, 16, 10, 14, 18, 15, 11, 20, 17, 13, 9, 15, 12, 8, 14, 16, 11, 6, 13, 17, 14, 10, 15, 12, 9, 16, 13, 10, 7, 14, 11, 8, 15].map((height, i) => (
                      <div
                        key={i}
                        className="rounded-full transition-all"
                        style={{
                          width: '2px',
                          height: `${height}px`,
                          background: t.isDark ? 'rgba(148,163,184,0.4)' : 'rgba(100,116,139,0.4)',
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-xs" style={{ color: t.textMuted }}>
                      {message.duration}, {message.fileSize}
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-xs" style={{ color: t.textMuted }}>
                        {message.timestamp}
                      </span>
                      {message.isMine &&
                        (message.isRead ? (
                          <CheckCheck className="w-3 h-3" style={{ color: '#6366F1' }} />
                        ) : (
                          <Check className="w-3 h-3" style={{ color: t.textMuted }} />
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : message.type === 'video' ? (
            <div className="relative group/message">
              <button
                onClick={onOpenMessageActionsModal}
                className="absolute top-2 right-2 p-1.5 rounded-lg opacity-0 group-hover/message:opacity-100 lg:opacity-0 sm:opacity-100 transition-opacity z-10"
                style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }}
                title="More actions"
              >
                <MoreVertical className="w-4 h-4" style={{ color: 'var(--color-foreground)' }} />
              </button>

              {!message.deleted && renderForwardedPreview()}
              {!message.deleted && renderReplyPreview()}

              {message.deleted ? (
                <div className="px-4 py-2.5 rounded-2xl" style={{ background: message.isMine ? (t.isDark ? 'rgba(99,102,241,0.18)' : 'rgba(99,102,241,0.08)') : t.bgCard }}>
                  {renderDeletedText()}
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-xs" style={{ color: t.textMuted }}>
                      {message.timestamp}
                    </span>
                    {message.isMine &&
                      (message.isRead ? (
                        <CheckCheck className="w-3 h-3" style={{ color: '#6366F1' }} />
                      ) : (
                        <Check className="w-3 h-3" style={{ color: t.textMuted }} />
                      ))}
                  </div>
                </div>
              ) : (
                <button className="relative group active:scale-95 transition-transform">
                  <div
                    className="w-40 h-40 sm:w-48 sm:h-48 rounded-full overflow-hidden flex items-center justify-center"
                    style={{
                      background: t.isDark ? 'linear-gradient(135deg, #1F2937, #374151)' : 'linear-gradient(135deg, #E5E7EB, #D1D5DB)',
                    }}
                  >
                    <div
                      className="w-full h-full flex items-center justify-center text-3xl sm:text-4xl"
                      style={{
                        background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                        color: '#fff',
                        fontWeight: 'var(--font-weight-medium)',
                      }}
                    >
                      {message.videoThumbnail}
                    </div>
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center group-hover:scale-110 group-active:scale-95 transition-all"
                      style={{ background: 'rgba(255,255,255,0.9)', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}
                    >
                      <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-gray-900" style={{ color: '#111827', marginLeft: '2px' }} />
                    </div>
                  </div>

                  <div
                    className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 px-2 py-1 rounded-lg text-xs"
                    style={{
                      background: 'rgba(0,0,0,0.75)',
                      color: '#fff',
                      borderRadius: 'var(--radius-sm)',
                      fontWeight: 'var(--font-weight-medium)',
                    }}
                  >
                    {message.duration}
                  </div>

                  <div
                    className="absolute bottom-2 sm:bottom-3 right-2 sm:right-3 px-2 py-1 rounded-lg text-xs"
                    style={{
                      background: 'rgba(0,0,0,0.75)',
                      color: '#fff',
                      borderRadius: 'var(--radius-sm)',
                      fontWeight: 'var(--font-weight-medium)',
                    }}
                  >
                    {message.timestamp}
                  </div>
                </button>
              )}
            </div>
          ) : (
            <div
              className="px-4 py-2.5 rounded-2xl relative group/message"
              style={{
                background: message.isMine
                  ? t.isDark
                    ? 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(124,58,237,0.15))'
                    : 'rgba(99,102,241,0.1)'
                  : t.bgCard,
                color: t.textPrimary,
              }}
            >
              <button
                onClick={onOpenMessageActionsModal}
                className="absolute top-1 right-1 p-1 rounded-lg opacity-0 group-hover/message:opacity-100 lg:opacity-0 sm:opacity-100 transition-opacity"
                style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }}
                title="More actions"
              >
                <MoreVertical className="w-3.5 h-3.5" style={{ color: 'var(--color-foreground)' }} />
              </button>

              {!message.deleted && renderForwardedPreview()}
              {!message.deleted && renderReplyPreview()}

              {message.deleted ? renderDeletedText() : <p className="text-sm leading-relaxed message-content pr-6">{message.content}</p>}
              <div className="flex items-center justify-end gap-1 mt-1">
                <span className="text-xs" style={{ color: t.textMuted }}>
                  {message.timestamp}
                </span>
                {renderEditedBadge()}
                {message.isMine &&
                  (message.isRead ? (
                    <CheckCheck className="w-3 h-3" style={{ color: '#6366F1' }} />
                  ) : (
                    <Check className="w-3 h-3" style={{ color: t.textMuted }} />
                  ))}
              </div>
            </div>
          )}

          {!message.deleted && message.reactions && message.reactions.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 mt-1.5 px-1">
              {message.reactions.map((reaction, idx) => (
                <button
                  key={idx}
                  onClick={() => onReact(reaction.emoji)}
                  className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full flex items-center gap-1 hover:scale-105 active:scale-95 transition-all text-xs sm:text-sm"
                  style={{
                    background: reaction.reactedByMe ? 'var(--color-primary)' : 'var(--color-muted)',
                    color: reaction.reactedByMe ? 'var(--color-primary-foreground)' : 'var(--color-foreground)',
                    border: reaction.reactedByMe ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
                    minHeight: '28px',
                  }}
                  title={(reaction.users?.length ? reaction.users : reaction.userIds.map(String)).join(', ')}
                >
                  <span className="text-sm sm:text-base">{reaction.emoji}</span>
                  <span style={{ fontWeight: 'var(--font-weight-medium)' }}>{reaction.count}</span>
                </button>
              ))}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleReactionPicker();
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
                style={{
                  background: 'var(--color-muted)',
                  color: 'var(--color-muted-foreground)',
                  border: '1px solid var(--color-border)',
                }}
                title="Add reaction"
              >
                <Smile className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
