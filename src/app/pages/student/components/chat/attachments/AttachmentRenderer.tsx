import { Download, File, FileText, Music, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../../../../../components/ThemeContext';
import type { MessageAttachment, PendingAttachment } from '../../../types/chat';
import { formatDuration, formatFileSize, resolveMediaUrl } from '../../../utils/attachments';

interface AttachmentRendererProps {
  attachments: Array<MessageAttachment | PendingAttachment>;
}

function isPending(attachment: MessageAttachment | PendingAttachment): attachment is PendingAttachment {
  return 'status' in attachment;
}

function attachmentUrl(attachment: MessageAttachment | PendingAttachment) {
  return isPending(attachment) && attachment.local_url
    ? attachment.local_url
    : resolveMediaUrl(attachment.file_url);
}

function UploadOverlay({ attachment }: { attachment: PendingAttachment }) {
  if (attachment.status === 'success') return null;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-white">
      {attachment.status === 'failed' ? <RotateCcw className="h-6 w-6" /> : <span className="text-sm font-semibold">{attachment.progress}%</span>}
      <div className="mt-2 h-1 w-16 overflow-hidden rounded-full bg-white/30">
        <div className="h-full bg-white transition-all" style={{ width: `${attachment.progress}%` }} />
      </div>
    </div>
  );
}

function AudioPlayer({ attachment, voice = false }: { attachment: MessageAttachment | PendingAttachment; voice?: boolean }) {
  const { theme: t } = useTheme();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const duration = attachment.duration || audioRef.current?.duration || 0;
  const bars = useMemo(() => Array.from({ length: 36 }, (_, index) => 5 + ((index * 13) % 20)), []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => setCurrentTime(audio.currentTime);
    const stop = () => setPlaying(false);
    audio.addEventListener('timeupdate', update);
    audio.addEventListener('ended', stop);
    return () => {
      audio.removeEventListener('timeupdate', update);
      audio.removeEventListener('ended', stop);
    };
  }, []);

  const progress = duration ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex min-w-[250px] items-center gap-3 py-1">
      <audio ref={audioRef} src={attachmentUrl(attachment)} preload="metadata" />
      <button
        type="button"
        onClick={() => {
          const audio = audioRef.current;
          if (!audio) return;
          if (playing) audio.pause();
          else void audio.play();
          setPlaying(!playing);
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-white"
      >
        {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
      </button>
      <div className="min-w-0 flex-1">
        {!voice && <p className="truncate text-sm font-medium" style={{ color: t.textPrimary }}>{attachment.file_name}</p>}
        <div className="relative mt-1 flex h-7 items-center gap-[2px]">
          {bars.map((height, index) => (
            <span
              key={index}
              className="w-[2px] rounded-full"
              style={{
                height,
                background: index / bars.length * 100 <= progress ? '#6366F1' : t.textMuted,
                opacity: index / bars.length * 100 <= progress ? 1 : 0.35,
              }}
            />
          ))}
        </div>
        <span className="text-[11px]" style={{ color: t.textMuted }}>
          {formatDuration(currentTime || duration)} / {formatFileSize(attachment.size)}
        </span>
      </div>
    </div>
  );
}

export function AttachmentRenderer({ attachments }: AttachmentRendererProps) {
  const { theme: t } = useTheme();
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const imageAttachments = attachments.filter((attachment) => attachment.type === 'image');

  return (
    <>
      <div className={`grid gap-1.5 ${imageAttachments.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {attachments.map((attachment, attachmentIndex) => {
          const url = attachmentUrl(attachment);
          const pending = isPending(attachment) ? attachment : null;
          const attachmentKey = attachment.file_id || attachment.file_url || `${attachment.file_name}-${attachmentIndex}`;

          if (attachment.type === 'image') {
            const imageIndex = imageAttachments.indexOf(attachment);
            return (
              <button key={attachmentKey} type="button" className="relative overflow-hidden rounded-lg" onClick={() => setGalleryIndex(imageIndex)}>
                <img src={url} alt={attachment.file_name} className="max-h-80 min-h-32 w-full object-cover" />
                {pending && <UploadOverlay attachment={pending} />}
              </button>
            );
          }

          if (attachment.type === 'video') {
            return (
              <div key={attachmentKey} className="relative overflow-hidden rounded-lg bg-black">
                <video src={url} controls playsInline className="max-h-80 w-full" />
                <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
                  {formatDuration(attachment.duration)}
                </span>
                {pending && <UploadOverlay attachment={pending} />}
              </div>
            );
          }

          if (attachment.type === 'video_message') {
            return (
              <div key={attachmentKey} className="relative h-48 w-48 overflow-hidden rounded-full bg-black shadow-lg">
                <video src={url} controls playsInline className="h-full w-full object-cover" />
                {pending && <UploadOverlay attachment={pending} />}
              </div>
            );
          }

          if (attachment.type === 'voice' || attachment.type === 'audio') {
            return <AudioPlayer key={attachmentKey} attachment={attachment} voice={attachment.type === 'voice'} />;
          }

          const isPdf = attachment.type === 'pdf';
          return (
            <a
              key={attachmentKey}
              href={url}
              target="_blank"
              rel="noreferrer"
              download={attachment.file_name}
              className="flex min-w-[240px] items-center gap-3 rounded-lg p-2.5"
              style={{ background: t.bgInput, border: `1px solid ${t.border}` }}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15">
                {isPdf ? <FileText className="h-5 w-5 text-red-500" /> : attachment.mime_type.startsWith('audio/') ? <Music className="h-5 w-5 text-indigo-500" /> : <File className="h-5 w-5 text-indigo-500" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" style={{ color: t.textPrimary }}>{attachment.file_name}</p>
                <p className="text-xs" style={{ color: t.textMuted }}>{formatFileSize(attachment.size)}</p>
              </div>
              <Download className="h-4 w-4 shrink-0" style={{ color: t.textMuted }} />
            </a>
          );
        })}
      </div>

      {galleryIndex != null && imageAttachments[galleryIndex] && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setGalleryIndex(null)}>
          <img
            src={attachmentUrl(imageAttachments[galleryIndex])}
            alt={imageAttachments[galleryIndex].file_name}
            className="max-h-full max-w-full object-contain"
          />
          <span className="absolute bottom-5 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
            {galleryIndex + 1} / {imageAttachments.length}
          </span>
        </div>
      )}
    </>
  );
}
