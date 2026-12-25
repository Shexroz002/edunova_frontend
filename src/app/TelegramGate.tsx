import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorView, LoadingView, RegistonPage } from './components/registon';
import { ThemeProvider } from './components/ThemeContext';
import { startTelegramSession } from './lib/auth';
import { getTelegramApp, isTelegram, openTelegramFullscreen } from './lib/telegram';

/**
 * Telegram rejimida login sahifasining o'rnini bosadi: o'zi kiradi, rad
 * etilsa sababini va "Qayta urinish" ni ko'rsatadi.
 */
export function TelegramSignIn({ onReady }: { onReady: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const ready = useRef(onReady);
  ready.current = onReady;

  const start = useCallback(() => {
    setError(null);
    startTelegramSession()
      .then(() => ready.current())
      .catch((caught: unknown) => setError(
        // `fetch` ning tarmoq xatosi (`TypeError`) inglizcha keladi.
        caught instanceof Error && !(caught instanceof TypeError)
          ? caught.message
          : "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
      ));
  }, []);

  useEffect(start, [start]);

  return (
    <ThemeProvider defaultRole="schoolboy">
      <RegistonPage>
        <div className="flex-1 flex flex-col justify-center">
          {error === null
            ? <LoadingView />
            : <ErrorView title="Kirib bo'lmadi" message={error} onRetry={start} />}
        </div>
      </RegistonPage>
    </ThemeProvider>
  );
}

/**
 * Telegram ichida ilova sessiya tayyor bo'lgandan keyingina chiziladi.
 *
 * Marshrut himoyasi (`RequireRoleRoute`) sessiyani render paytida o'qiydi,
 * va saqlangan sessiya boshqa Telegram hisobiniki bo'lishi mumkin.
 * Brauzerda bu komponent hech narsa qilmaydi.
 */
export function TelegramGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => !isTelegram());

  // Birinchi chizilishdan keyin: Telegram o'z yuklanish ekranini olib
  // tashlaydi va oynani butun ekranga ochadi.
  useEffect(() => {
    getTelegramApp()?.ready();
    openTelegramFullscreen();
  }, []);

  return ready ? <>{children}</> : <TelegramSignIn onReady={() => setReady(true)} />;
}
