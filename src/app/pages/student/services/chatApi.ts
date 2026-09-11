import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';
import type { ApiMessage, ChatDetail } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

async function fetchWithAuthRetry(url: string, init: RequestInit = {}) {
  let token = await getValidAccessToken();
  if (!token) {
    throw new Error('Tizimga qayta kiring');
  }

  const makeRequest = (accessToken: string) =>
    fetch(url, {
      ...init,
      headers: {
        accept: 'application/json',
        ...(init.headers ?? {}),
        Authorization: `Bearer ${accessToken}`,
      },
    });

  let response = await makeRequest(token);

  if (response.status === 401) {
    const refreshed = await refreshStoredAuthToken();
    token = refreshed?.access_token ?? null;
    if (!token) {
      throw new Error('Sessiya tugagan. Qayta kiring');
    }
    response = await makeRequest(token);
  }

  return response;
}

export async function getChatDetail(chatId: number | string): Promise<ChatDetail> {
  const response = await fetchWithAuthRetry(`${API_BASE_URL}/chats/${chatId}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`Chat detail olishda xatolik: ${response.status}`);
  }

  return response.json() as Promise<ChatDetail>;
}

export async function getChatMessages(chatId: number | string, limit = 60): Promise<ApiMessage[]> {
  const response = await fetchWithAuthRetry(`${API_BASE_URL}/messages/chat/${chatId}?limit=${limit}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`Chat messages olishda xatolik: ${response.status}`);
  }

  return response.json() as Promise<ApiMessage[]>;
}

