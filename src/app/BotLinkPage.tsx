import { useCallback, useEffect, useState } from 'react';
import { Button, ErrorView, LoadingView, RegistonPage } from './components/registon';
import { ThemeProvider } from './components/ThemeContext';
import { getStoredAuthSession } from './lib/auth';
import { isRoomDone, type BotLink } from './lib/botLink';
import { fetchBotRoomStatus, fetchInfo } from './pages/student/play/api';
import { startSinglePlayer } from './pages/student/tests/startTestApi';

/**
 * Vaqtli testga server qaytarmaydi — har "Boshlash" yangi sessiya ochadi.
 * Botdagi tugma ikkinchi marta bosilsa, soati ketayotgan testga qaytish uchun
 * sessiya raqami shu yerda eslab qolinadi (eski Mini App ham shunday qilgan).
 */
async function openQuiz(quizId: number, minutes: number): Promise<number> {
  const key = `bot_quiz_session_${getStoredAuthSession()?.user?.id ?? 0}_${quizId}_${minutes}`;

  const saved = Number(localStorage.getItem(key));
  if (Number.isSafeInteger(saved) && saved > 0) {
    const info = await fetchInfo(saved).catch(() => null);
    if (info?.status === 'running') return saved;
  }

  const { sessionId } = await startSinglePlayer(quizId, minutes);
  localStorage.setItem(key, String(sessionId));
  return sessionId;
}

async function pathFor(link: BotLink): Promise<string> {
  switch (link.kind) {
    case 'open':
      return link.path;
    case 'invalid':
      throw new Error('Havola yaroqsiz. Botdan qayta oching.');
    case 'quiz':
      return `/student/test-taking/${await openQuiz(link.quizId, link.minutes)}?from=bot`;
    case 'room': {
      const { sessionId } = link;
      const result = `/student/test-results/${sessionId}`;
      if (isRoomDone(sessionId, getStoredAuthSession()?.user?.id)) return result;

      const status = await fetchBotRoomStatus(sessionId);
      if (status === 'finished') return result;
      if (status !== 'running') throw new Error('Xona egasi testni hali boshlamagan.');
      return `/student/test-taking/${sessionId}?from=bot-room`;
    }
  }
}

/** Bot havolasini ilova sahifasiga aylantirguncha turadigan ekran. */
export function BotLinkPage({ link, onOpen }: { link: BotLink; onOpen: (path: string) => void }) {
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(() => {
    setError(null);
    pathFor(link).then(onOpen).catch((caught: unknown) => setError(
      // `fetch` ning tarmoq xatosi (`TypeError`) inglizcha keladi.
      caught instanceof Error && !(caught instanceof TypeError)
        ? caught.message
        : "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
    ));
  }, [link, onOpen]);

  useEffect(open, [open]);

  return (
    <ThemeProvider defaultRole="schoolboy">
      <RegistonPage>
        <div className="flex-1 flex flex-col justify-center">
          {error === null ? <LoadingView /> : (
            <>
              <ErrorView
                title="Ochib bo'lmadi"
                message={error}
                onRetry={link.kind === 'invalid' ? undefined : open}
              />
              <div className="flex justify-center">
                <Button variant="ghost" onClick={() => onOpen('/student')}>Bosh sahifaga</Button>
              </div>
            </>
          )}
        </div>
      </RegistonPage>
    </ThemeProvider>
  );
}
