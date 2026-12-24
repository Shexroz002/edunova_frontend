import { Home, RotateCw, SearchX, TriangleAlert } from 'lucide-react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';
import { Button, RegistonPage } from '../../components/registon';
import { useTheme } from '../../components/ThemeContext';
import { getDefaultRouteForRole, getStoredAuthSession, getStoredUserRole } from '../../lib/auth';
import { isTelegram } from '../../lib/telegram';

function describe(error: unknown, notFound: boolean) {
  if (notFound || (isRouteErrorResponse(error) && error.status === 404)) {
    return {
      code: '404',
      title: 'Sahifa topilmadi',
      description: "Siz izlagan sahifa mavjud emas yoki manzili o'zgargan.",
      Icon: SearchX,
      canRetry: false,
    };
  }

  if (isRouteErrorResponse(error)) {
    return {
      code: String(error.status),
      title: error.statusText || 'Xatolik yuz berdi',
      description: "So'rovni bajarib bo'lmadi. Birozdan so'ng qayta urinib ko'ring.",
      Icon: TriangleAlert,
      canRetry: true,
    };
  }

  return {
    code: '',
    title: 'Kutilmagan xatolik',
    description: "Sahifani ko'rsatishda xatolik yuz berdi. Qayta yuklab ko'ring.",
    Icon: TriangleAlert,
    canRetry: true,
  };
}

function ErrorPageView({ error, notFound }: { error: unknown; notFound: boolean }) {
  const { theme: t } = useTheme();
  const navigate = useNavigate();

  const { code, title, description, Icon, canRetry } = describe(error, notFound);

  const session = getStoredAuthSession();
  const role = getStoredUserRole();
  // Telegramda kirish sahifasi yo'q: bosh sahifaning himoyasi o'zi kiradi.
  const signedOutPath = isTelegram() ? '/student' : '/login';
  const homePath = session?.access_token ? getDefaultRouteForRole(role) : signedOutPath;
  const homeLabel = session?.access_token || isTelegram() ? 'Bosh sahifaga' : 'Kirish sahifasiga';

  // Mobilda xato ekrani umuman yo'q, shuning uchun sahifa Registon dizayn
  // tizimida qayta chiziladi (topshiriqning 4-qoidasi). O'qituvchi roli
  // avvalgi ko'rinishda qoladi — ularning sahifalariga tegilmaydi.
  if (role !== 'teacher') {
    return (
      <RegistonPage>
        <div className="min-h-screen flex items-center justify-center" style={{ padding: 24 }}>
          <div className="w-full text-center" style={{
            maxWidth: 420, padding: 28, borderRadius: 'var(--r-radius-block)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          }}>
            <span className="flex items-center justify-center mx-auto" style={{
              width: 64, height: 64, borderRadius: 'var(--r-radius-block)',
              background: 'var(--r-tint)', color: 'var(--r-primary)',
            }}>
              <Icon className="w-8 h-8" strokeWidth={1.8} />
            </span>

            {code && (
              <p className="r-title tabular-nums" style={{
                fontSize: 40, fontWeight: 700, color: 'var(--r-text)', marginTop: 18,
              }}>
                {code}
              </p>
            )}

            <h1 className="r-title" style={{
              fontSize: 20, fontWeight: 700, color: 'var(--r-text)', marginTop: code ? 4 : 18,
            }}>
              {title}
            </h1>

            <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--r-text2)', marginTop: 8 }}>
              {description}
            </p>

            <div className="flex flex-col sm:flex-row" style={{ gap: 10, marginTop: 24 }}>
              <div className="flex-1">
                <Button
                  block
                  icon={<Home className="w-5 h-5" strokeWidth={2} />}
                  onClick={() => navigate(homePath, { replace: true })}
                >
                  {homeLabel}
                </Button>
              </div>
              {canRetry && (
                <div className="flex-1">
                  <Button
                    block
                    variant="outline"
                    icon={<RotateCw className="w-5 h-5" strokeWidth={2} />}
                    onClick={() => window.location.reload()}
                  >
                    Qayta yuklash
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </RegistonPage>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: t.bgBase }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 sm:p-8 text-center"
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          boxShadow: t.shadowCard,
        }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5"
          style={{ background: 'rgba(99,102,241,0.1)', border: '1.5px solid rgba(99,102,241,0.25)' }}
        >
          <Icon className="w-6 h-6" style={{ color: '#6366F1' }} strokeWidth={1.75} />
        </div>

        {code && (
          <p className="text-4xl font-bold mb-2 tabular-nums" style={{ color: t.textPrimary }}>
            {code}
          </p>
        )}

        <h1 className="text-lg font-bold mb-2" style={{ color: t.textPrimary }}>
          {title}
        </h1>

        <p className="text-sm mb-6" style={{ color: t.textSecondary }}>
          {description}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch justify-center gap-2">
          <button
            onClick={() => navigate(homePath, { replace: true })}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{ background: '#6366F1', color: '#fff' }}
          >
            <Home className="w-4 h-4" strokeWidth={1.75} />
            {homeLabel}
          </button>

          {canRetry && (
            <button
              onClick={() => window.location.reload()}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{ background: t.bgButton, border: `1px solid ${t.border}`, color: t.textSecondary }}
            >
              <RotateCw className="w-4 h-4" strokeWidth={1.75} />
              Qayta yuklash
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Mos route topilmaganda (catch-all). `useRouteError()` bu yerda chaqirilmaydi. */
export function NotFoundPage() {
  return <ErrorPageView error={null} notFound />;
}

/** Route render paytida xato tashlanganda ishlaydigan chegara. */
export function RouteErrorBoundary() {
  const error = useRouteError();
  return <ErrorPageView error={error} notFound={false} />;
}
