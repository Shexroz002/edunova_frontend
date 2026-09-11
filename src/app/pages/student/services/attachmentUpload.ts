import { getValidAccessToken } from '../../../lib/auth';
import type { MessageAttachment } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

interface UploadResponse {
  file_name: string;
  file_url: string;
  size: number;
}

export interface UploadAttachmentOptions {
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
}

export async function uploadAttachmentFile(
  file: File,
  metadata: Omit<MessageAttachment, 'file_name' | 'file_url' | 'size'>,
  options: UploadAttachmentOptions = {},
): Promise<MessageAttachment> {
  const token = await getValidAccessToken();
  if (!token) {
    throw new Error('Tizimga qayta kiring');
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);

    xhr.open('POST', `${API_BASE_URL}/messages/files/upload`);
    xhr.setRequestHeader('accept', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.addEventListener('progress', (event) => {
      if (!event.lengthComputable) return;
      options.onProgress?.(Math.round((event.loaded / event.total) * 100));
    });

    xhr.addEventListener('load', () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Faylni yuklashda xatolik: ${xhr.status}`));
        return;
      }

      try {
        const response = JSON.parse(xhr.responseText) as UploadResponse;
        resolve({
          ...metadata,
          file_name: response.file_name || file.name,
          file_url: response.file_url,
          size: response.size ?? file.size,
        });
      } catch {
        reject(new Error("Upload javobi noto'g'ri formatda"));
      }
    });

    xhr.addEventListener('error', () => reject(new Error("Faylni yuklab bo'lmadi")));
    xhr.addEventListener('abort', () => reject(new DOMException('Upload cancelled', 'AbortError')));

    options.signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(formData);
  });
}
