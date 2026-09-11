import type { AttachmentType, MessageAttachment, PendingAttachment } from '../types/chat';

export const MAX_ATTACHMENT_SIZE = 100 * 1024 * 1024;

export function createLocalId() {
  return crypto.randomUUID?.() ?? `attachment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function resolveMediaUrl(url: string) {
  if (!url || url.startsWith('blob:') || url.startsWith('data:') || /^https?:\/\//.test(url)) {
    return url;
  }

  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
  return `${baseUrl.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
}

export function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function formatDuration(seconds = 0) {
  const rounded = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(rounded / 60);
  return `${minutes}:${String(rounded % 60).padStart(2, '0')}`;
}

export function inferAttachmentType(file: File, preferredType?: AttachmentType): AttachmentType {
  if (preferredType) return preferredType;
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) return 'pdf';
  return 'file';
}

function readMediaMetadata(file: File, kind: 'audio' | 'video') {
  return new Promise<{ duration?: number; width?: number; height?: number }>((resolve) => {
    const element = document.createElement(kind);
    const url = URL.createObjectURL(file);
    element.preload = 'metadata';
    element.onloadedmetadata = () => {
      resolve({
        duration: Number.isFinite(element.duration) ? element.duration : undefined,
        width: kind === 'video' ? (element as HTMLVideoElement).videoWidth : undefined,
        height: kind === 'video' ? (element as HTMLVideoElement).videoHeight : undefined,
      });
      URL.revokeObjectURL(url);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    element.src = url;
  });
}

export async function createPendingAttachment(
  file: File,
  preferredType?: AttachmentType,
): Promise<PendingAttachment> {
  if (file.size > MAX_ATTACHMENT_SIZE) {
    throw new Error(`${file.name}: maksimal hajm 100 MB`);
  }

  const type = inferAttachmentType(file, preferredType);
  const metadata =
    type === 'video' || type === 'video_message'
      ? await readMediaMetadata(file, 'video')
      : type === 'voice' || type === 'audio'
        ? await readMediaMetadata(file, 'audio')
        : {};

  return {
    type,
    file_id: createLocalId(),
    file_name: file.name || `${type}-${Date.now()}`,
    file_url: '',
    mime_type: file.type || 'application/octet-stream',
    size: file.size,
    duration: metadata.duration,
    width: metadata.width,
    height: metadata.height,
    local_id: createLocalId(),
    local_url: URL.createObjectURL(file),
    progress: 0,
    status: 'queued',
    file,
  };
}

export function toSocketAttachment(attachment: MessageAttachment): MessageAttachment {
  return {
    type: attachment.type,
    file_id: attachment.file_id,
    file_name: attachment.file_name,
    file_url: attachment.file_url,
    mime_type: attachment.mime_type,
    size: attachment.size,
    ...(attachment.duration != null ? { duration: Math.round(attachment.duration) } : {}),
    ...(attachment.width != null ? { width: attachment.width } : {}),
    ...(attachment.height != null ? { height: attachment.height } : {}),
    ...(attachment.thumbnail_url ? { thumbnail_url: attachment.thumbnail_url } : {}),
  };
}

