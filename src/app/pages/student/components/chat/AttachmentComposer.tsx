import { AlertCircle, FileText, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { PendingAttachment } from '../../types/chat';
import { formatDuration, formatFileSize } from '../../utils/attachments';

interface AttachmentComposerProps {
  attachments: PendingAttachment[];
  onRemove: (localId: string) => void;
  onRetry: (localId: string) => void;
}

export function AttachmentComposer({ attachments, onRemove, onRetry }: AttachmentComposerProps) {
  const { theme: t } = useTheme();
  if (!attachments.length) return null;

  return (
    <div className="mb-2 flex gap-2 overflow-x-auto pb-1 attachment-strip">
      {attachments.map((attachment) => {
        const isVisual = attachment.type === 'image' || attachment.type === 'video' || attachment.type === 'video_message';
        return (
          <div
            key={attachment.local_id}
            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg"
            style={{ background: t.bgInput, border: `1px solid ${t.border}` }}
          >
            {isVisual ? (
              attachment.type === 'image' ? (
                <img src={attachment.local_url} alt={attachment.file_name} className="h-full w-full object-cover" />
              ) : (
                <video src={attachment.local_url} muted className="h-full w-full object-cover" />
              )
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 px-2 text-center">
                <FileText className="h-7 w-7" style={{ color: '#6366F1' }} />
                <span className="w-full truncate text-[11px]" style={{ color: t.textPrimary }}>
                  {attachment.file_name}
                </span>
                <span className="text-[10px]" style={{ color: t.textMuted }}>
                  {formatFileSize(attachment.size)}
                  {attachment.duration ? ` / ${formatDuration(attachment.duration)}` : ''}
                </span>
              </div>
            )}

            {attachment.status !== 'success' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-white">
                {attachment.status === 'failed' ? (
                  <button
                    type="button"
                    onClick={() => onRetry(attachment.local_id)}
                    className="flex flex-col items-center gap-1"
                    title={attachment.error ?? 'Qayta yuklash'}
                  >
                    <AlertCircle className="h-6 w-6" />
                    <span className="text-[10px]">Qayta urinish</span>
                  </button>
                ) : (
                  <>
                    <LoaderCircle className="h-6 w-6 animate-spin" />
                    <span className="mt-1 text-xs font-medium">{attachment.progress}%</span>
                    <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-white/30">
                      <div className="h-full bg-white transition-all" style={{ width: `${attachment.progress}%` }} />
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onRemove(attachment.local_id)}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white"
              title="Olib tashlash"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            {attachment.status === 'failed' && (
              <RefreshCw className="absolute bottom-1 right-1 h-3.5 w-3.5 text-white" />
            )}
          </div>
        );
      })}
    </div>
  );
}
