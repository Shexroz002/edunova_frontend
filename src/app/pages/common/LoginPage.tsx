import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, CircleAlert, Eye, EyeOff, Lock, User } from 'lucide-react';
import { RegistonPage } from '../../components/registon';
import { getDefaultRouteForRole, persistAuthSession, type LoginResponse } from '../../lib/auth.ts';
import { clearCurrentUserCache } from '../../lib/currentUser';
import { AuthHero } from './AuthHero';

/**
 * Kirish — kanvasdagi `Kirish`, `KirishXato` va `KirishYuklanmoqda`
 * artbordlari.
 *
 * Tepada turkuaz hero va suzuvchi stikerlar, ostida ikkita maydon va za'faron
 * tugma, pastda ro'yxatdan o'tishga yo'l. Ranglar Registon tokenlaridan, shunda
 * qorong'i mavzu ham ishlaydi.
 *
 * So'rov o'zgarmagan: `POST /api/v1/auth/me/` ga `x-www-form-urlencoded`
 * shaklida `grant_type=password`.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

/**
 * Backend xatoni inglizcha qaytaradi ("Invalid credentials"), kanvasda esa
 * o'zbekcha matn turibdi. Tanilganlari o'giriladi, qolganlari o'z holicha
 * ko'rsatiladi — o'ylab topilgan xabar qo'yilmaydi.
 */
function translate(detail: string): string {
  const known: Record<string, string> = {
    'Invalid credentials': 'Foydalanuvchi nomi yoki parol noto‘g‘ri',
    'Incorrect username or password': 'Foydalanuvchi nomi yoki parol noto‘g‘ri',
    'User not found': 'Bunday foydalanuvchi topilmadi',
    'Inactive user': 'Hisobingiz faol emas',
  };
  return known[detail.trim()] ?? detail;
}

export function LoginPage() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const ready = username.trim() !== '' && password.trim() !== '';

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) {
      setError('Iltimos, foydalanuvchi nomi va parolni kiriting.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const formData = new URLSearchParams({
        grant_type: 'password',
        username: username.trim(),
        password,
        scope: '',
        client_id: 'string',
        client_secret: 'string',
      });

      const response = await fetch(`${API_BASE_URL}/api/v1/auth/me/`, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        let message = 'Foydalanuvchi nomi yoki parol noto‘g‘ri';
        try {
          const errorData = await response.json();
          if (typeof errorData?.detail === 'string') {
            message = translate(errorData.detail);
          } else if (typeof errorData?.message === 'string') {
            message = translate(errorData.message);
          }
        } catch {
          message = `Kirishda xatolik: ${response.status}`;
        }
        throw new Error(message);
      }

      const data: LoginResponse = await response.json();
      persistAuthSession(data);
      clearCurrentUserCache();
      /*
        Parol menejeri faqat server qabul qilgan juftlikni saqlashni taklif
        qilsin. Brauzer buni forma `submit` bo'lib, so'ng sahifa almashganda
        qiladi; shuning uchun taklif shu yerda — javob 200 bo'lgandan keyin
        qoldiriladi. Mobilda ayni shu maqsadda `finishAutofillContext()`
        chaqiriladi (`PROGRESS.md`, 2026-12-20).
      */
      navigate(getDefaultRouteForRole(data.user?.role), { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Kirishni yakunlab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <RegistonPage>
      <div className="auth-shell">
        <div className="auth-side">
          <AuthHero
            title="Xush kelibsiz!"
            subtitle="O‘quvchilar uchun ilova — bilimingizni sinab ko‘ring"
          />
        </div>

        <div className="auth-form">
        <form
          onSubmit={handleLogin}
          className="flex-1 flex flex-col"
          style={{ gap: 14, padding: '22px 22px 0' }}
        >
          {error !== '' && (
            <div
              role="alert"
              className="auth-shake flex items-center"
              style={{
                gap: 10, padding: '11px 12px', borderRadius: 14,
                background: 'var(--r-err-tint)', color: 'var(--r-error)',
                fontSize: 13, fontWeight: 700,
              }}
            >
              <CircleAlert className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} />
              {error}
            </div>
          )}

          <Field label="Foydalanuvchi nomi">
            <span className="flex items-center" style={{
              gap: 12, height: 54, padding: '0 14px', borderRadius: 16,
              background: 'var(--r-surface)', boxSizing: 'border-box',
              border: `1.5px solid ${error !== '' ? 'var(--r-error)' : 'var(--r-border)'}`,
            }}>
              <User
                className="w-[19px] h-[19px] shrink-0"
                strokeWidth={2}
                style={{ color: error !== '' ? 'var(--r-error)' : username === '' ? 'var(--r-text2)' : 'var(--r-primary)' }}
              />
              <input
                type="text"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(''); }}
                placeholder="username"
                autoComplete="username"
                aria-label="Foydalanuvchi nomi"
                className="flex-1 min-w-0 outline-none"
                style={{
                  border: 0, background: 'transparent', color: 'var(--r-text)',
                  fontSize: 16, fontWeight: 600, fontFamily: 'var(--r-font-body)',
                }}
              />
            </span>
          </Field>

          <Field label="Parol">
            <span className="flex items-center" style={{
              gap: 12, height: 54, padding: '0 6px 0 14px', borderRadius: 16,
              background: 'var(--r-surface)', boxSizing: 'border-box',
              border: `1.5px solid ${error !== '' ? 'var(--r-error)' : 'var(--r-border)'}`,
            }}>
              <Lock
                className="w-[19px] h-[19px] shrink-0"
                strokeWidth={2}
                style={{ color: error !== '' ? 'var(--r-error)' : password === '' ? 'var(--r-text2)' : 'var(--r-primary)' }}
              />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder="Parolingiz"
                autoComplete="current-password"
                aria-label="Parol"
                className="flex-1 min-w-0 outline-none"
                style={{
                  border: 0, background: 'transparent', color: 'var(--r-text)',
                  fontSize: 16, fontWeight: 600, fontFamily: 'var(--r-font-body)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPass((on) => !on)}
                aria-label={showPass ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                className="flex items-center justify-center shrink-0"
                style={{
                  width: 42, height: 42, border: 0, borderRadius: 12,
                  background: showPass ? 'var(--r-tint)' : 'transparent',
                  color: 'var(--r-text2)',
                }}
              >
                {showPass
                  ? <EyeOff className="w-5 h-5" strokeWidth={2} />
                  : <Eye className="w-5 h-5" strokeWidth={2} />}
              </button>
            </span>
          </Field>

          <button
            type="submit"
            disabled={!ready || loading}
            className="flex items-center justify-center"
            style={{
              marginTop: 6, height: 56, borderRadius: 16,
              background: ready && !loading ? 'var(--r-accent)' : 'var(--r-tint)',
              color: ready && !loading ? 'var(--r-on-accent)' : 'var(--r-text2)',
              border: ready && !loading ? 0 : '1.5px dashed var(--r-outline)',
              fontSize: 17, fontWeight: 800, gap: 10,
            }}
          >
            {loading && (
              <span
                aria-hidden="true"
                className="make-spin-fast rounded-full"
                style={{ width: 18, height: 18, border: '2.5px solid currentColor', borderTopColor: 'transparent' }}
              />
            )}
            {loading ? 'Kirilmoqda…' : 'Kirish'}
            {!loading && <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.4} />}
          </button>

          <span className="text-center" style={{
            fontSize: 12, color: error !== '' ? 'var(--r-error)' : 'var(--r-text2)',
          }}>
            {error !== ''
              ? 'Katta-kichik harflarni tekshirib, qayta urinib ko‘ring'
              : ready ? '' : 'Ikkala maydonni to‘ldiring'}
          </span>

          {/* Telefonda pastki qatorni ekran oyog'iga suradi; keng ekranda
              forma markazda turgani uchun bu bo'shliq yopiladi. */}
          <div className="auth-spacer" style={{ flex: 1 }} />

          <div
            className="auth-foot flex flex-col items-center"
            style={{
              padding: '16px 22px 26px',
              borderTop: '1px solid var(--r-border)', background: 'var(--r-surface)',
              fontSize: 14, color: 'var(--r-text2)',
            }}
          >
            <div className="flex items-center justify-center" style={{ gap: 6 }}>
              Hisobingiz yo‘qmi?
              <Link
                to="/register"
                className="flex items-center justify-center"
                style={{
                  height: 40, padding: '0 14px', borderRadius: 12,
                  border: '1.5px solid var(--r-primary)', background: 'var(--r-surface)',
                  color: 'var(--r-primary)', fontSize: 14, fontWeight: 800,
                }}
              >
                Ro‘yxatdan o‘ting
              </Link>
            </div>

            {/* Google Play talab qiladigan ochiq sahifalar. */}
            <div className="flex items-center justify-center flex-wrap" style={{
              gap: 6, marginTop: 10, fontSize: 13, color: 'var(--r-text2)',
            }}>
              <Link to="/privacy" style={{ color: 'var(--r-text2)', textDecoration: 'underline' }}>
                Maxfiylik siyosati
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/delete-account" style={{ color: 'var(--r-text2)', textDecoration: 'underline' }}>
                Akkauntni o‘chirish
              </Link>
            </div>
          </div>
        </form>
        </div>
      </div>
    </RegistonPage>
  );
}

/** Maydon va uning ustidagi yozuv. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col" style={{ gap: 7 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--r-text2)' }}>{label}</span>
      {children}
    </label>
  );
}
