import { Mic, Paperclip, Send, Smile, X } from 'lucide-react';
import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { useTheme } from '../../../../components/ThemeContext';
import type { AttachmentType, Message, PendingAttachment } from '../../types/chat';
import { AttachmentOptions } from './AttachmentOptions';
import { AttachmentComposer } from './AttachmentComposer';
import { EmojiPicker } from './EmojiPicker';
import { MediaRecorderPanel } from './MediaRecorderPanel';

interface MessageInputProps {
  message: string;
  editingMessage: Message | null;
  replyToMessage: Message | null;
  showAttachmentOptions: boolean;
  showEmojiPicker: boolean;
  attachments: PendingAttachment[];
  isUploadingAttachments: boolean;
  hasFailedAttachments: boolean;
  recorder: {
    kind: 'voice' | 'video_message' | null;
    isRecording: boolean;
    duration: number;
    previewUrl: string | null;
    stream: MediaStream | null;
    error: string | null;
  };
  onMessageChange: (value: string) => void;
  onSendMessage: () => void;
  onAddFiles: (files: File[], type?: AttachmentType) => void;
  onRemoveAttachment: (localId: string) => void;
  onRetryAttachment: (localId: string) => void;
  onStartRecording: (kind: 'voice' | 'video_message') => void;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  onUseRecording: () => void;
  onToggleAttachmentOptions: () => void;
  onToggleEmojiPicker: () => void;
  onCloseAttachmentOptions: () => void;
  onCloseEmojiPicker: () => void;
  onClearReply: () => void;
  onCancelEdit: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

export function MessageInput({
  message,
  editingMessage,
  replyToMessage,
  showAttachmentOptions,
  showEmojiPicker,
  attachments,
  isUploadingAttachments,
  hasFailedAttachments,
  recorder,
  onMessageChange,
  onSendMessage,
  onAddFiles,
  onRemoveAttachment,
  onRetryAttachment,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
  onUseRecording,
  onToggleAttachmentOptions,
  onToggleEmojiPicker,
  onCloseAttachmentOptions,
  onCloseEmojiPicker,
  onClearReply,
  onCancelEdit,
  onKeyDown,
}: MessageInputProps) {
  const { theme: t } = useTheme();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingFileTypeRef = useRef<AttachmentType | undefined>(undefined);

  const openFilePicker = (accept: string, type?: AttachmentType) => {
    pendingFileTypeRef.current = type;
    if (!fileInputRef.current) return;
    fileInputRef.current.accept = accept;
    fileInputRef.current.click();
  };

  return (
    <div
      className="p-3 lg:p-4 border-t relative safe-bottom"
      style={{ background: t.bgCard, borderColor: t.border }}
    >
      <EmojiPicker
        open={showEmojiPicker}
        message={message}
        onSelectEmoji={(emoji) => onMessageChange(message + emoji)}
        onClose={onCloseEmojiPicker}
      />

      <AttachmentOptions
        open={showAttachmentOptions}
        onClose={onCloseAttachmentOptions}
        onSelectFiles={openFilePicker}
        onRecordVideoMessage={() => onStartRecording('video_message')}
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) onAddFiles(files, pendingFileTypeRef.current);
          event.target.value = '';
        }}
      />

      <AttachmentComposer
        attachments={attachments}
        onRemove={onRemoveAttachment}
        onRetry={onRetryAttachment}
      />

      {recorder.kind && (
        <MediaRecorderPanel
          kind={recorder.kind}
          isRecording={recorder.isRecording}
          duration={recorder.duration}
          previewUrl={recorder.previewUrl}
          stream={recorder.stream}
          error={recorder.error}
          onStop={onStopRecording}
          onCancel={onCancelRecording}
          onUse={onUseRecording}
        />
      )}

      {editingMessage && (
        <div
          className="px-4 py-3 flex items-center gap-3 border-l-4"
          style={{
            background: 'var(--color-muted)',
            borderColor: 'var(--color-primary)',
          }}
        >
          <div className="flex-1 min-w-0">
            <p
              style={{
                color: 'var(--color-primary)',
                fontSize: '14px',
                fontWeight: 'var(--font-weight-medium)',
              }}
            >
              Xabarni tahrirlash
            </p>
            <p
              className="truncate"
              style={{
                color: 'var(--color-muted-foreground)',
                fontSize: '14px',
              }}
            >
              {editingMessage.content}
            </p>
          </div>
          <button onClick={onCancelEdit} className="p-1 hover:scale-110 transition-all" style={{ color: 'var(--color-muted-foreground)' }}>
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {replyToMessage && (
        <div
          className="px-4 py-3 flex items-center gap-3 border-l-4"
          style={{
            background: 'var(--color-muted)',
            borderColor: 'var(--color-primary)',
          }}
        >
          <div className="flex-1 min-w-0">
            <p
              style={{
                color: 'var(--color-primary)',
                fontSize: '14px',
                fontWeight: 'var(--font-weight-medium)',
              }}
            >
              {replyToMessage.sender}
            </p>
            <p
              className="truncate"
              style={{
                color: 'var(--color-muted-foreground)',
                fontSize: '14px',
              }}
            >
              {replyToMessage.type === 'text'
                ? replyToMessage.content
                : replyToMessage.type === 'image'
                  ? '📷 Photo'
                  : replyToMessage.type === 'video'
                    ? '🎥 Video'
                    : replyToMessage.type === 'voice'
                      ? '🎤 Voice message'
                      : '📎 File'}
            </p>
          </div>
          <button onClick={onClearReply} className="p-1 hover:scale-110 transition-all" style={{ color: 'var(--color-muted-foreground)' }}>
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 mt-3">
        <button
          onClick={() => {
            onToggleAttachmentOptions();
            onCloseEmojiPicker();
          }}
          className="p-3 shrink-0 hover:scale-105 active:scale-95 transition-all"
          style={{
            background: showAttachmentOptions
              ? t.isDark
                ? 'linear-gradient(135deg, #7C3AED, #6366F1)'
                : 'linear-gradient(135deg, #6366F1, #4F46E5)'
              : t.isDark
                ? 'rgba(51,65,85,0.6)'
                : '#f3f4f6',
            borderRadius: '0.625rem',
          }}
        >
          <Paperclip className="w-5 h-5" style={{ color: showAttachmentOptions ? '#fff' : t.textPrimary }} />
        </button>

        <div
          className="flex-1 flex items-end gap-2 px-4 py-3"
          style={{
            background: t.bgInput,
            borderRadius: '0.625rem',
            border: `1px solid ${t.border}`,
          }}
          onClick={onCloseAttachmentOptions}
        >
          <textarea
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder={editingMessage ? 'Xabarni tahrirlash...' : 'Xabar yozing...'}
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none"
            style={{
              color: t.textPrimary,
              fontSize: '15px',
              maxHeight: '120px',
              lineHeight: '1.5',
              fontWeight: '400',
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${target.scrollHeight}px`;
            }}
            onKeyDown={onKeyDown}
          />
          <button
            onClick={() => {
              onToggleEmojiPicker();
              onCloseAttachmentOptions();
            }}
            className="p-1 shrink-0 hover:scale-110 active:scale-95 transition-all"
            style={{
              color: showEmojiPicker
                ? t.isDark
                  ? '#818CF8'
                  : '#6366F1'
                : t.textMuted,
            }}
          >
            <Smile className="w-5 h-5" />
          </button>
        </div>

        {message.trim() || editingMessage || attachments.length ? (
          <button
            onClick={onSendMessage}
            disabled={hasFailedAttachments}
            className="p-3 shrink-0 hover:scale-105 active:scale-95 transition-all"
            style={{
              background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
              borderRadius: '0.625rem',
              opacity: hasFailedAttachments ? 0.55 : 1,
            }}
            title={
              hasFailedAttachments
                ? 'Xatolikdagi faylni qayta yuklang'
                : isUploadingAttachments
                  ? 'Upload tugagach yuboriladi'
                  : 'Yuborish'
            }
          >
            <Send className="w-5 h-5 text-white" />
          </button>
        ) : (
          <button
            onClick={() => {
              onCloseEmojiPicker();
              onStartRecording('voice');
            }}
            className="p-3 shrink-0 hover:scale-105 active:scale-95 transition-all"
            style={{ background: t.isDark ? 'rgba(51,65,85,0.6)' : '#f3f4f6', borderRadius: '0.625rem' }}
          >
            <Mic className="w-5 h-5" style={{ color: t.textPrimary }} />
          </button>
        )}
      </div>
    </div>
  );
}
