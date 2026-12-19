import {
  CheckCircle,
  ChevronRight,
  Copy,
  Download,
  Edit2,
  Forward,
  Pin,
  Reply,
  Smile,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { Message } from '../../types/chat';

interface MessageActionsProps {
  message: Message;
  quickReactions: string[];
  isHovered: boolean;
  showActionMenu: boolean;
  showMessageActionsModal: boolean;
  onToggleReactionPicker: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  /** MessagesList xabarni yopilmaga allaqachon bog'lab yuboradi. */
  onForward: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCloseActionMenu: () => void;
  onCloseMessageActionsModal: () => void;
}

export function MessageActions({
  message,
  quickReactions,
  isHovered,
  showActionMenu,
  showMessageActionsModal,
  onToggleReactionPicker,
  onReact,
  onReply,
  onForward,
  onEdit,
  onDelete,
  onCloseActionMenu,
  onCloseMessageActionsModal,
}: MessageActionsProps) {
  const { theme: t } = useTheme();

  return (
    <>
      {isHovered && (
        <div
          className={`hidden lg:flex absolute ${message.isMine ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-1/2 -translate-y-1/2 items-center gap-1 px-2`}
          style={{ zIndex: 10 }}
        >
          {!message.deleted && (
            <button
              onClick={onToggleReactionPicker}
              className="p-1.5 rounded-lg hover:scale-110 transition-all"
              style={{
                background: 'var(--color-card)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
              }}
              title="React"
            >
              <Smile className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
            </button>
          )}
          {message.isMine && !message.deleted && (
            <>
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg hover:scale-110 transition-all"
                style={{
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
                title="Edit"
              >
                <Edit2 className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 rounded-lg hover:scale-110 transition-all"
                style={{
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--color-destructive)' }} />
              </button>
            </>
          )}
          {!message.deleted && (
            <>
              <button
                onClick={onForward}
                className="p-1.5 rounded-lg hover:scale-110 transition-all"
                style={{
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
                title="Forward"
              >
                <Forward className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
              </button>
              <button
                onClick={onReply}
                className="p-1.5 rounded-lg hover:scale-110 transition-all"
                style={{
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
                title="Reply"
              >
                <Reply className="w-3.5 h-3.5" style={{ color: 'var(--color-muted-foreground)' }} />
              </button>
            </>
          )}
        </div>
      )}

      {showActionMenu && (
        <>
          <div
            className="fixed inset-0 z-40 lg:hidden"
            style={{ background: 'rgba(0,0,0,0.5)' }}
            onClick={onCloseActionMenu}
          />
          <div
            className="fixed bottom-0 left-0 right-0 z-50 lg:hidden rounded-t-2xl shadow-xl"
            style={{
              background: 'var(--color-card)',
              borderTop: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
            }}
          >
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1 rounded-full" style={{ background: 'var(--color-border)' }} />
            </div>
            <div className="p-4 space-y-2 pb-6 safe-bottom">
              <button
                onClick={() => {
                  onToggleReactionPicker();
                  onCloseActionMenu();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                style={{ background: 'var(--color-muted)', borderRadius: 'var(--radius-lg)' }}
              >
                <Smile className="w-5 h-5" style={{ color: 'var(--color-foreground)' }} />
                <span style={{ color: 'var(--color-foreground)', fontWeight: 'var(--font-weight-medium)' }}>React</span>
              </button>
              {!message.deleted && (
                <>
                  <button
                    onClick={() => {
                      onCloseActionMenu();
                      onReply();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                    style={{ background: 'var(--color-muted)', borderRadius: 'var(--radius-lg)' }}
                  >
                    <Reply className="w-5 h-5" style={{ color: 'var(--color-foreground)' }} />
                    <span style={{ color: 'var(--color-foreground)', fontWeight: 'var(--font-weight-medium)' }}>Reply</span>
                  </button>
                  <button
                  onClick={() => {
                    onCloseActionMenu();
                    onForward();
                  }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                    style={{ background: 'var(--color-muted)', borderRadius: 'var(--radius-lg)' }}
                  >
                    <Forward className="w-5 h-5" style={{ color: 'var(--color-foreground)' }} />
                    <span style={{ color: 'var(--color-foreground)', fontWeight: 'var(--font-weight-medium)' }}>Forward</span>
                  </button>
                </>
              )}
              {message.isMine && !message.deleted && (
                <>
                  <button
                    onClick={() => {
                      onCloseActionMenu();
                      onEdit();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                    style={{ background: 'var(--color-muted)', borderRadius: 'var(--radius-lg)' }}
                  >
                    <Edit2 className="w-5 h-5" style={{ color: 'var(--color-foreground)' }} />
                    <span style={{ color: 'var(--color-foreground)', fontWeight: 'var(--font-weight-medium)' }}>Edit</span>
                  </button>
                  <button
                    onClick={() => {
                      onCloseActionMenu();
                      onDelete();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                    style={{ background: 'var(--color-muted)', borderRadius: 'var(--radius-lg)' }}
                  >
                    <Trash2 className="w-5 h-5" style={{ color: 'var(--color-destructive)' }} />
                    <span style={{ color: 'var(--color-destructive)', fontWeight: 'var(--font-weight-medium)' }}>Delete</span>
                  </button>
                </>
              )}
              <button
                onClick={onCloseActionMenu}
                className="w-full flex items-center justify-center px-4 py-3 rounded-xl transition-all mt-2"
                style={{ background: 'var(--color-secondary)', borderRadius: 'var(--radius-lg)' }}
              >
                <span style={{ color: 'var(--color-secondary-foreground)', fontWeight: 'var(--font-weight-medium)' }}>Cancel</span>
              </button>
            </div>
          </div>
        </>
      )}

      {showMessageActionsModal && (
        <>
          <div
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.5)' }}
            onClick={onCloseMessageActionsModal}
          />
          <div
            className="fixed z-50 p-3 shadow-2xl"
            style={{
              background: t.bgCard,
              border: `1px solid ${t.border}`,
              borderRadius: '1rem',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              minWidth: '280px',
              maxWidth: '90vw',
            }}
          >
            {!message.deleted && (
              <div className="flex justify-center gap-2 pb-3 mb-3 flex-wrap" style={{ borderBottom: `1px solid ${t.border}` }}>
                {quickReactions.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => {
                      onReact(emoji);
                      onCloseMessageActionsModal();
                    }}
                    className="w-10 h-10 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
                    style={{
                      background: t.isDark ? 'rgba(51,65,85,0.6)' : '#f3f4f6',
                      borderRadius: '0.5rem',
                    }}
                  >
                    <span className="text-xl">{emoji}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-0.5">
              <button
                onClick={() => {
                  onCloseMessageActionsModal();
                  onReply();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                style={{ background: 'transparent', borderRadius: '0.5rem' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <Reply className="w-5 h-5" style={{ color: t.textPrimary }} />
                <span style={{ color: t.textPrimary, fontWeight: '500' }}>Reply</span>
              </button>

              {!message.deleted && (message.type === 'image' || message.type === 'video') && (
                <button
                  onClick={onCloseMessageActionsModal}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Copy className="w-5 h-5" style={{ color: t.textPrimary }} />
                  <span style={{ color: t.textPrimary, fontWeight: '500' }}>Copy Media</span>
                </button>
              )}

              {!message.deleted && (
                <button
                  onClick={onCloseMessageActionsModal}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Download className="w-5 h-5" style={{ color: t.textPrimary }} />
                  <span style={{ color: t.textPrimary, fontWeight: '500' }}>Save As...</span>
                </button>
              )}

              {message.isMine && !message.deleted && (
                <button
                  onClick={() => {
                    onCloseMessageActionsModal();
                    onEdit();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Edit2 className="w-5 h-5" style={{ color: t.textPrimary }} />
                  <span style={{ color: t.textPrimary, fontWeight: '500' }}>Edit</span>
                </button>
              )}

              {!message.deleted && (
                <button
                  onClick={onCloseMessageActionsModal}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Pin className="w-5 h-5" style={{ color: t.textPrimary }} />
                  <span style={{ color: t.textPrimary, fontWeight: '500' }}>Pin</span>
                </button>
              )}

              {!message.deleted && (
                <button
                  onClick={() => {
                    onCloseMessageActionsModal();
                    onForward();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all justify-between"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Forward className="w-5 h-5" style={{ color: t.textPrimary }} />
                    <span style={{ color: t.textPrimary, fontWeight: '500' }}>Forward</span>
                  </div>
                  <ChevronRight className="w-5 h-5" style={{ color: t.textSecondary }} />
                </button>
              )}

              {!message.deleted && (
                <button
                  onClick={onCloseMessageActionsModal}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.4)' : '#f3f4f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <CheckCircle className="w-5 h-5" style={{ color: t.textPrimary }} />
                  <span style={{ color: t.textPrimary, fontWeight: '500' }}>Select</span>
                </button>
              )}

              {message.isMine && (
                <button
                  onClick={() => {
                    onCloseMessageActionsModal();
                    onDelete();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 active:scale-95 transition-all"
                  style={{ background: 'transparent', borderRadius: '0.5rem' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <Trash2 className="w-5 h-5" style={{ color: '#EF4444' }} />
                  <span style={{ color: '#EF4444', fontWeight: '500' }}>Delete</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
