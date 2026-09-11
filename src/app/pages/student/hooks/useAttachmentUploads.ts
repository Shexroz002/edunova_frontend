import { useCallback, useEffect, useRef, useState } from 'react';
import { uploadAttachmentFile } from '../services/attachmentUpload';
import type { AttachmentType, MessageAttachment, PendingAttachment } from '../types/chat';
import { createPendingAttachment } from '../utils/attachments';

export function useAttachmentUploads() {
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const attachmentsRef = useRef<PendingAttachment[]>([]);
  const controllersRef = useRef(new Map<string, AbortController>());
  const uploadPromisesRef = useRef(new Map<string, Promise<MessageAttachment | null>>());

  const updateAttachment = useCallback((localId: string, update: Partial<PendingAttachment>) => {
    setAttachments((current) => {
      const next = current.map((attachment) =>
        attachment.local_id === localId ? { ...attachment, ...update } : attachment,
      );
      attachmentsRef.current = next;
      return next;
    });
  }, []);

  const upload = useCallback(async (attachment: PendingAttachment): Promise<MessageAttachment | null> => {
    if (!attachment.file) return null;
    const controller = new AbortController();
    controllersRef.current.set(attachment.local_id, controller);
    updateAttachment(attachment.local_id, { status: 'uploading', progress: 0, error: undefined });

    try {
      const uploaded = await uploadAttachmentFile(
        attachment.file,
        {
          type: attachment.type,
          file_id: attachment.file_id,
          mime_type: attachment.mime_type,
          duration: attachment.duration,
          width: attachment.width,
          height: attachment.height,
        },
        {
          signal: controller.signal,
          onProgress: (progress) => updateAttachment(attachment.local_id, { progress }),
        },
      );
      updateAttachment(attachment.local_id, {
        ...uploaded,
        progress: 100,
        status: 'success',
      });
      return uploaded;
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        updateAttachment(attachment.local_id, {
          status: 'failed',
          error: error instanceof Error ? error.message : 'Upload failed',
        });
      }
      return null;
    } finally {
      controllersRef.current.delete(attachment.local_id);
    }
  }, [updateAttachment]);

  const addFiles = useCallback(async (files: File[], preferredType?: AttachmentType) => {
    const results = await Promise.allSettled(
      files.map((file) => createPendingAttachment(file, preferredType)),
    );
    const pending = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    setAttachments((current) => {
      const next = [...current, ...pending];
      attachmentsRef.current = next;
      return next;
    });
    pending.forEach((attachment) => {
      const promise = upload(attachment);
      uploadPromisesRef.current.set(attachment.local_id, promise);
    });
    return results;
  }, [upload]);

  const removeAttachment = useCallback((localId: string) => {
    controllersRef.current.get(localId)?.abort();
    controllersRef.current.delete(localId);
    setAttachments((current) => {
      const target = current.find((attachment) => attachment.local_id === localId);
      if (target?.local_url) URL.revokeObjectURL(target.local_url);
      const next = current.filter((attachment) => attachment.local_id !== localId);
      attachmentsRef.current = next;
      return next;
    });
    uploadPromisesRef.current.delete(localId);
  }, []);

  const retryAttachment = useCallback((localId: string) => {
    const attachment = attachments.find((item) => item.local_id === localId);
    if (attachment) {
      const promise = upload(attachment);
      uploadPromisesRef.current.set(attachment.local_id, promise);
    }
  }, [attachments, upload]);

  const waitForUploads = useCallback(async () => {
    const snapshot = attachmentsRef.current;
    const results = await Promise.all(
      snapshot.map(async (attachment) => {
        if (attachment.status === 'success') return attachment as MessageAttachment;
        const pending = uploadPromisesRef.current.get(attachment.local_id);
        return pending ? pending : null;
      }),
    );
    return results.every((attachment): attachment is MessageAttachment => Boolean(attachment))
      ? results
      : null;
  }, []);

  const clearAttachments = useCallback(() => {
    controllersRef.current.forEach((controller) => controller.abort());
    controllersRef.current.clear();
    uploadPromisesRef.current.clear();
    setAttachments((current) => {
      current.forEach((attachment) => URL.revokeObjectURL(attachment.local_url));
      attachmentsRef.current = [];
      return [];
    });
  }, []);

  useEffect(() => clearAttachments, [clearAttachments]);

  return {
    attachments,
    addFiles,
    removeAttachment,
    retryAttachment,
    waitForUploads,
    clearAttachments,
    isUploading: attachments.some((attachment) => attachment.status === 'uploading' || attachment.status === 'queued'),
    hasFailedUploads: attachments.some((attachment) => attachment.status === 'failed'),
  };
}
