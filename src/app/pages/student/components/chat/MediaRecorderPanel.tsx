import { Check, Circle, Square, Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTheme } from '../../../../components/ThemeContext';
import { formatDuration } from '../../utils/attachments';

interface MediaRecorderPanelProps {
  kind: 'voice' | 'video_message';
  isRecording: boolean;
  duration: number;
  previewUrl: string | null;
  stream: MediaStream | null;
  error: string | null;
  onStop: () => void;
  onCancel: () => void;
  onUse: () => void;
}

export function MediaRecorderPanel({
  kind,
  isRecording,
  duration,
  previewUrl,
  stream,
  error,
  onStop,
  onCancel,
  onUse,
}: MediaRecorderPanelProps) {
  const { theme: t } = useTheme();
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (liveVideoRef.current && stream) liveVideoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="mb-3 rounded-lg p-3" style={{ background: t.bgInput, border: `1px solid ${t.border}` }}>
      {error ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm" style={{ color: '#EF4444' }}>{error}</span>
          <button type="button" onClick={onCancel}><X className="h-5 w-5" /></button>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          {kind === 'video_message' ? (
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full bg-black">
              {previewUrl ? (
                <video src={previewUrl} controls playsInline className="h-full w-full object-cover" />
              ) : (
                <video ref={liveVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
              )}
            </div>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500/15">
              <Circle className={`h-5 w-5 fill-red-500 text-red-500 ${isRecording ? 'animate-pulse' : ''}`} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium" style={{ color: t.textPrimary }}>
              {previewUrl ? 'Yuborishdan oldin tinglang' : kind === 'voice' ? 'Ovoz yozilmoqda' : 'Video xabar yozilmoqda'}
            </p>
            <p className="mt-1 font-mono text-lg" style={{ color: isRecording ? '#EF4444' : t.textMuted }}>
              {formatDuration(duration)}
            </p>
            {kind === 'voice' && previewUrl && <audio src={previewUrl} controls className="mt-2 h-8 max-w-full" />}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onCancel} className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: t.bgButton }}>
              <Trash2 className="h-4 w-4" style={{ color: '#EF4444' }} />
            </button>
            {isRecording ? (
              <button type="button" onClick={onStop} className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500 text-white">
                <Square className="h-4 w-4 fill-white" />
              </button>
            ) : (
              <button type="button" onClick={onUse} className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-white">
                <Check className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

