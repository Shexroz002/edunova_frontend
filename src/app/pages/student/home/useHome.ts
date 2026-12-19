import { useCallback, useEffect, useState } from 'react';
import {
  fetchAttempts,
  fetchDuelOverview,
  fetchMistakes,
  fetchSubjects,
  fetchUnfinished,
  orderedSubjects,
  type DuelOverview,
  type MistakeOverview,
  type SubjectStats,
  type UnfinishedSession,
} from './api';

/**
 * Asosiy sahifaning beshta manbasi.
 *
 * Mobil `HomeScreen` da ular beshta alohida provider; bu yerda bitta hook,
 * lekin xatti-harakati bir xil: har biri mustaqil yuklanadi va **mustaqil
 * yiqiladi**. Fanlar kelmasa sahifa xato ko'rsatadi; xatolar banki yoki
 * urinishlar soni kelmasa — o'sha qator shunchaki chiqmaydi, chunki mobil
 * ularni `valueOrNull` bilan o'qiydi.
 *
 * `reload()` — mobil `RefreshIndicator` ning ekvivalenti: hammasini qayta
 * o'qiydi.
 */

export interface HomeData {
  /** Eng past natijadan boshlab saralangan, yozilishlari birlashtirilgan. */
  subjects: SubjectStats[];
  subjectsLoading: boolean;
  subjectsError: string | null;

  /** Eng oxirgi davom ettirish mumkin bo'lgan test, bo'lmasa `null`. */
  unfinished: UnfinishedSession | null;
  mistakes: MistakeOverview | null;
  attempts: number | null;
  duel: DuelOverview | null;

  reload: () => void;
}

export function useHome(): HomeData {
  const [subjects, setSubjects] = useState<SubjectStats[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState<string | null>(null);
  const [unfinished, setUnfinished] = useState<UnfinishedSession | null>(null);
  const [mistakes, setMistakes] = useState<MistakeOverview | null>(null);
  const [attempts, setAttempts] = useState<number | null>(null);
  const [duel, setDuel] = useState<DuelOverview | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    setSubjectsLoading(true);
    setSubjectsError(null);

    fetchSubjects()
      .then((rows) => {
        if (cancelled) return;
        setSubjects(orderedSubjects(rows));
        setSubjectsError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSubjectsError(err instanceof Error ? err.message : "Natijalarni yuklab bo'lmadi");
      })
      .finally(() => {
        if (!cancelled) setSubjectsLoading(false);
      });

    // Qolgan uchtasining xatosi foydalanuvchiga ko'rsatilmaydi — mobilda ham
    // ular `valueOrNull`, ya'ni kelmasa o'sha bo'lak chizilmaydi.
    fetchUnfinished()
      .then((items) => { if (!cancelled) setUnfinished(items[0] ?? null); })
      .catch(() => undefined);

    fetchMistakes()
      .then((data) => { if (!cancelled) setMistakes(data); })
      .catch(() => undefined);

    fetchAttempts()
      .then((count) => { if (!cancelled) setAttempts(count); })
      .catch(() => undefined);

    fetchDuelOverview()
      .then((data) => { if (!cancelled) setDuel(data); })
      .catch(() => undefined);

    return () => { cancelled = true; };
  }, [nonce]);

  return {
    subjects,
    subjectsLoading,
    subjectsError,
    unfinished,
    mistakes,
    attempts,
    duel,
    reload,
  };
}
