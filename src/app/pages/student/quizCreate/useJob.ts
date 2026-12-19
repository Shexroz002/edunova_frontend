import { useEffect, useRef, useState } from 'react';
import { getValidAccessToken } from '../../../lib/auth';
import { fetchJob, isFinal, mergeJob, parseJob, type QuizJob } from './api';

/**
 * Bitta generatsiya ishini oxirigacha kuzatadi.
 *
 * Manba: mobil `job_controller.dart`. Socket — tez yo'l, 3 soniyalik so'rov —
 * zaxira (`docs/api-notes.md` §11): worker Redis'ga yozadi, shuning uchun
 * uzilgan socket ekranni muzlatib qo'yishi mumkin edi. Qaysi manba birinchi
 * yakuniy holatni aytsa, o'sha g'olib.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

/**
 * Hech narsa o'zgarmasa shuncha vaqtdan keyin kutish to'xtatiladi. Backend
 * AI'ni uch marta qayta uradi va o'z muddatiga ega emas, ya'ni ish abadiy
 * osilib qolishi mumkin (`docs/BACKEND_ISSUES.md`).
 */
const STALL_TIMEOUT_MS = 6 * 60 * 1000;
const POLL_INTERVAL_MS = 3000;

export interface JobState {
  job: QuizJob;
  /** Ish [STALL_TIMEOUT_MS] davomida qimirlamadi. */
  timedOut: boolean;
}

export function useJob(started: QuizJob | null): JobState | null {
  const [state, setState] = useState<JobState | null>(started ? { job: started, timedOut: false } : null);
  const jobRef = useRef<QuizJob | null>(started);

  useEffect(() => {
    if (!started) {
      setState(null);
      jobRef.current = null;
      return undefined;
    }

    jobRef.current = started;
    setState({ job: started, timedOut: false });
    if (isFinal(started)) return undefined;

    let stopped = false;
    let socket: WebSocket | null = null;
    let poll: number | undefined;
    let stall: number | undefined;

    const stop = () => {
      stopped = true;
      window.clearInterval(poll);
      window.clearTimeout(stall);
      socket?.close();
    };

    const restartStall = () => {
      window.clearTimeout(stall);
      stall = window.setTimeout(() => {
        setState((current) => (current ? { ...current, timedOut: true } : current));
        stop();
      }, STALL_TIMEOUT_MS);
    };

    const apply = (update: QuizJob) => {
      if (stopped) return;
      const previous = jobRef.current;
      if (!previous) return;
      const merged = mergeJob(previous, update);
      const changed = merged.status !== previous.status || merged.progress !== previous.progress;
      jobRef.current = merged;
      setState((current) => (current ? { ...current, job: merged } : { job: merged, timedOut: false }));
      if (changed) restartStall();
      if (isFinal(merged)) stop();
    };

    (async () => {
      const token = await getValidAccessToken();
      if (!token || stopped) return;
      // Oxiridagi slash shart: usiz upgrade 404 qaytaradi.
      const wsBase = API_BASE_URL.replace(/^http/, 'ws').replace(/\/+$/, '');
      socket = new WebSocket(`${wsBase}/ws/jobs/${started.id}/?token=${encodeURIComponent(token)}`);
      socket.onmessage = (event) => {
        try {
          apply(parseJob(JSON.parse(String(event.data)), started.id));
        } catch {
          // Noma'lum freym — e'tiborsiz.
        }
      };
    })().catch(() => undefined);

    poll = window.setInterval(() => {
      fetchJob(started.id)
        .then(apply)
        // O'tkinchi xato ko'rsatilmaydi: keyingi urinish qayta so'raydi,
        // tiklanmasa stall taymeri kutishni tugatadi.
        .catch(() => undefined);
    }, POLL_INTERVAL_MS);

    restartStall();

    return stop;
  }, [started]);

  return state;
}
