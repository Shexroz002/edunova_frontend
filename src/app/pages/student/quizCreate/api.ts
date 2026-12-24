import { getValidAccessToken, refreshStoredAuthToken } from '../../../lib/auth';

/**
 * Test generatsiyasi — mobil `quiz_create_repository.dart` va `quiz_job.dart`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
const BASE = '/api/v1/quiz-generator';

/** Cheklovlar — mobil `CreateLimits`. */
export const LIMITS = {
  /** `settings.MAX_PDF_SIZE` = 5 MB. Web'dagi "Maksimal: 10 MB" noto'g'ri edi. */
  maxPdfBytes: 5 * 1024 * 1024,
  /** Backend chegara qo'ymaydi; forma 5–50 ga ruxsat beradi va AI prompti shunga yozilgan. */
  minQuestions: 5,
  maxQuestions: 50,
  defaultQuestions: 20,
} as const;

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface QuizJob {
  id: string;
  status: JobStatus;
  /** 0–100. **Yiqilganda ham 100** bo'ladi, shuning uchun undan muvaffaqiyat chiqarilmaydi. */
  progress: number;
  /**
   * Backend yozgan o'zbekcha matn. Ekranda **ko'rsatilmaydi**: unda AI
   * xizmatining nomi bor ("PDF Mistral serveriga yuklanmoqda", "AI provider
   * tayyorlanmoqda: gemini"). Undan faqat qayta urinish bo'layotgani
   * o'qiladi — mobil `job_stage.dart`.
   */
  message: string | null;
  /** Faqat `completed` bo'lganda to'ladi. */
  quizId: number | null;
  questionCount: number | null;
  /**
   * Xom xato, inglizcha, ko'pincha AI provayderining so'zlari — loglanadi,
   * lekin foydalanuvchiga **ko'rsatilmaydi** (`docs/BACKEND_ISSUES.md`).
   */
  error: string | null;
}

export function isFinal(job: QuizJob): boolean {
  return job.status === 'completed' || job.status === 'failed';
}

export function isDone(job: QuizJob): boolean {
  return job.status === 'completed' && job.quizId !== null;
}

interface JobApi {
  job_id?: string;
  status?: string;
  progress?: number;
  message?: string | null;
  quiz_id?: number | null;
  question_count?: number | null;
  error?: string | null;
}

export function parseJob(data: JobApi, fallbackId = ''): QuizJob {
  const status = (data.status ?? '').toLowerCase().trim();
  return {
    id: data.job_id ?? fallbackId,
    status: status === 'processing' || status === 'completed' || status === 'failed'
      ? status
      : 'queued',
    progress: Math.min(100, Math.max(0, data.progress ?? 0)),
    message: data.message ?? null,
    quizId: data.quiz_id ?? null,
    questionCount: data.question_count ?? null,
    error: data.error ?? null,
  };
}

/** Yangisi eskisini to'ldiradi — `QuizJob.mergedWith`. */
export function mergeJob(current: QuizJob, update: QuizJob): QuizJob {
  return {
    id: update.id === '' ? current.id : update.id,
    status: update.status,
    progress: update.progress,
    message: update.message ?? current.message,
    quizId: update.quizId ?? current.quizId,
    questionCount: update.questionCount ?? current.questionCount,
    error: update.error ?? current.error,
  };
}

async function authed(path: string, init: RequestInit = {}): Promise<unknown> {
  let token = await getValidAccessToken();
  if (!token) throw new Error('Tizimga qayta kiring');

  const call = (accessToken: string) => fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { accept: 'application/json', ...(init.headers ?? {}), Authorization: `Bearer ${accessToken}` },
  });

  let response = await call(token);
  if (response.status === 401) {
    token = (await refreshStoredAuthToken())?.access_token ?? null;
    if (!token) throw new Error('Sessiya tugagan. Qayta kiring');
    response = await call(token);
  }

  if (!response.ok) {
    let detail: string | null = null;
    try {
      const body = await response.json() as { detail?: unknown };
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {
      detail = null;
    }
    throw new Error(detail ?? `So'rov bajarilmadi: ${response.status}`);
  }

  return response.json();
}

/**
 * PDF ni yuklab, ishni navbatga qo'yadi. Multipart maydon nomi — `file`.
 *
 * Backend `*.pdf` bo'lmagan va `application/pdf` sifatida yuborilmagan
 * faylni rad etadi, 5 MB dan kattasida esa jimgina yiqiladi — shuning uchun
 * ikkalasi ham shu yerda oldindan tekshiriladi.
 */
export async function startPdfJob(file: File): Promise<QuizJob> {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Faqat PDF fayl yuklash mumkin');
  }
  if (file.size > LIMITS.maxPdfBytes) {
    throw new Error("Fayl hajmi 5 MB dan oshmasligi kerak");
  }

  const form = new FormData();
  form.append('file', file, file.name);

  const data = await authed(`${BASE}/pdf-jobs`, { method: 'POST', body: form });
  return parseJob(data as JobApi);
}

/**
 * AI ishini navbatga qo'yadi. Hamma parametr **query** da ketadi —
 * endpoint body olmaydi, `subject` esa fanning raqamli id'si.
 */
export async function startAiJob({
  subjectId, description, questionCount,
}: {
  subjectId: number;
  description: string;
  questionCount: number;
}): Promise<QuizJob> {
  const params = new URLSearchParams({
    subject: String(subjectId),
    description: description.trim(),
    question_count: String(questionCount),
  });
  const data = await authed(`${BASE}/quiz/generate?${params}`, { method: 'POST' });
  return parseJob(data as JobApi);
}

/** Ishning joriy holati. Yo'q yoki begona ish uchun `404 "Job topilmadi"`. */
export async function fetchJob(jobId: string): Promise<QuizJob> {
  const data = await authed(`${BASE}/jobs/${jobId}`);
  return parseJob(data as JobApi, jobId);
}

export interface Subject {
  id: number;
  name: string;
}

export async function fetchSubjects(): Promise<Subject[]> {
  const data = await authed('/api/v1/subject/list/') as Array<{ id?: number; name?: string }>;
  return (Array.isArray(data) ? data : [])
    .map((row) => ({ id: row.id ?? 0, name: row.name ?? 'Fan' }))
    .filter((row) => row.id > 0);
}

/** `1,2 MB` ko'rinishida — mobil `PdfPicker.formatSize`. */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
