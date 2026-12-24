import { useState } from 'react';
import { Link } from 'react-router';
import { CircleCheck, Lock, Smartphone, TriangleAlert, User } from 'lucide-react';
import { Button, Card, ErrorBanner } from '../../components/registon';
import {
  clearStoredAuthSession, getStoredAuthSession, getValidAccessToken,
} from '../../lib/auth';
import { LegalHeading, LegalPage, LegalText } from './LegalChrome';

/**
 * Akkauntni o'chirish — ochiq sahifa (`/delete-account`), Google Play talabi.
 *
 * Ikki yo'l tushuntiriladi: mobil ilovadagi tugma va shu sahifadagi forma.
 * Forma web'da kirgan odam uchun saqlangan tokenni ishlatadi, qolganidan esa
 * login va parol so'raydi.
 *
 * Parol faqat shu sahifaning holatida turadi: hech qayerga saqlanmaydi va
 * log qilinmaydi. O'chirish muvaffaqiyatli bo'lgach saqlangan sessiya ham
 * tozalanadi.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

/** O'chiriladigan shaxsiy ma'lumotlar. */
const ERASED = [
  'ism va familiya',
  'foydalanuvchi nomi (login)',
  'telefon raqami',
  'email',
  'maktab va sinf',
  'profil rasmi',
  'tanlangan fanlar',
  'do‘stlar ro‘yxati',
  'xatolar banki',
  'bildirishnomalar uchun qurilma tokenlari',
];

/** Parolni serverga yuboradi va access token oladi. */
async function signIn(username: string, password: string): Promise<string> {
  const body = new URLSearchParams({
    grant_type: 'password',
    username: username.trim().toLowerCase(),
    password,
  });

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/me/`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (response.status === 401) throw new Error('Login yoki parol noto‘g‘ri');
  if (!response.ok) throw new Error(`Kirishda xatolik: ${response.status}`);

  const data = await response.json() as { access_token?: unknown };
  if (typeof data.access_token !== 'string' || data.access_token === '') {
    throw new Error('Server javobida token yo‘q');
  }
  return data.access_token;
}

export function DeleteAccountPage() {
  // Sahifa ochilgandagi sessiya. O'chirilgandan keyin uni qayta o'qimaymiz,
  // aks holda "siz ... sifatida kirgansiz" qatori yo'qolib, forma qaytadi.
  const [signedIn, setSignedIn] = useState(() => {
    const session = getStoredAuthSession();
    return session?.access_token ? session.user?.username ?? null : null;
  });
  const [hasSession, setHasSession] = useState(() => (
    getStoredAuthSession()?.access_token !== undefined
  ));

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const needsCredentials = !hasSession;
  const ready = agreed && (!needsCredentials || (username.trim() !== '' && password !== ''));

  async function handleDelete() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);

    try {
      let token: string | null = null;

      if (needsCredentials) {
        token = await signIn(username, password);
      } else {
        token = await getValidAccessToken();
        if (token === null) {
          // Saqlangan sessiya yaroqsiz bo'lib qolgan: login so'raymiz.
          setHasSession(false);
          setSignedIn(null);
          throw new Error('Sessiya muddati tugagan. Login va parolingizni kiriting.');
        }
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/users/me/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401 || response.status === 403) {
        setHasSession(false);
        setSignedIn(null);
        throw new Error('Akkauntni tasdiqlab bo‘lmadi. Login va parolingizni kiriting.');
      }
      if (response.status !== 204 && !response.ok) {
        throw new Error(`O‘chirishda xatolik: ${response.status}`);
      }

      // Parol endi kerak emas — holatdan ham o'chiriladi.
      setPassword('');
      clearStoredAuthSession();
      setDone(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'O‘chirib bo‘lmadi');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <LegalPage title="Akkauntingiz o‘chirildi">
        <Card padding="20px 18px" style={{ marginTop: 14 }}>
          <div className="flex items-start" style={{ gap: 14 }}>
            <span className="flex items-center justify-center shrink-0" style={{
              width: 48, height: 48, borderRadius: 14,
              background: 'color-mix(in srgb, var(--r-success) 14%, transparent)',
              color: 'var(--r-success)',
            }}>
              <CircleCheck className="w-6 h-6" strokeWidth={2.2} />
            </span>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--r-text)' }}>
                Shaxsiy ma’lumotlaringiz o‘chirildi
              </p>
              <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--r-text2)', marginTop: 6 }}>
                Endi bu login bilan kira olmaysiz. Test va musobaqa natijalaringiz
                “O‘chirilgan foydalanuvchi” nomi bilan anonim holda qoldi.
              </p>
            </div>
          </div>
        </Card>

        <LegalText>
          Agar ilova telefoningizda ochiq turgan bo‘lsa, uni yopib qayta oching.
        </LegalText>

        <div style={{ marginTop: 24 }}>
          <Link
            to="/privacy"
            className="flex items-center justify-center"
            style={{
              minHeight: 52, padding: '0 20px', borderRadius: 'var(--r-radius-btn)',
              border: '1.5px solid var(--r-outline)', color: 'var(--r-text)',
              fontSize: 15, fontWeight: 600,
            }}
          >
            Maxfiylik siyosati
          </Link>
        </div>
      </LegalPage>
    );
  }

  return (
    <LegalPage
      title="Akkauntni o‘chirish"
      lead="Akkauntni ikki yo‘l bilan o‘chirish mumkin."
    >
      <Card padding="14px 16px" style={{ marginTop: 14 }}>
        <div className="flex items-start" style={{ gap: 12 }}>
          <span className="flex items-center justify-center shrink-0" style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'var(--r-tint)', color: 'var(--r-primary)',
          }}>
            <Smartphone className="w-5 h-5" strokeWidth={2} />
          </span>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--r-text)' }}>
              1. Mobil ilovada
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--r-text2)', marginTop: 4 }}>
              Profil → “Akkauntni o‘chirish”.
            </p>
          </div>
        </div>
      </Card>

      <LegalText>
        <b style={{ color: 'var(--r-text)' }}>2. Shu sahifada</b> — quyidagi forma orqali.
      </LegalText>

      <LegalHeading>O‘chiriladi</LegalHeading>
      <div className="flex flex-wrap" style={{ gap: 7, marginTop: 10 }}>
        {ERASED.map((item) => (
          <span key={item} style={{
            padding: '5px 11px', borderRadius: 999,
            background: 'var(--r-err-tint)', color: 'var(--r-error)',
            fontSize: 13, fontWeight: 600,
          }}>
            {item}
          </span>
        ))}
      </div>

      <LegalHeading>Qoladi</LegalHeading>
      <LegalText>
        Test, musobaqa va Bellashuv natijalaringiz <b style={{ color: 'var(--r-text)' }}>
        “O‘chirilgan foydalanuvchi”</b> nomi bilan qoladi. Ular o‘chirilsa, siz bilan birga
        qatnashgan boshqalarning reytingi va guruh natijalari buzilib ketardi.
      </LegalText>

      <div className="flex items-start" style={{
        gap: 12, marginTop: 20, padding: '14px 16px', borderRadius: 16,
        background: 'var(--r-err-tint)',
        border: '1px solid color-mix(in srgb, var(--r-error) 35%, transparent)',
      }}>
        <TriangleAlert className="shrink-0" style={{ width: 22, height: 22, color: 'var(--r-error)', marginTop: 1 }} strokeWidth={2.2} />
        <p style={{ fontSize: 15, lineHeight: 1.5, fontWeight: 700, color: 'var(--r-error)' }}>
          Bu amalni qaytarib bo‘lmaydi.
        </p>
      </div>

      <LegalHeading>Tasdiqlash</LegalHeading>

      {signedIn !== null && (
        <LegalText>
          Siz <b style={{ color: 'var(--r-text)' }}>{signedIn}</b> sifatida kirgansiz —
          aynan shu akkaunt o‘chiriladi.
        </LegalText>
      )}

      {needsCredentials && (
        <>
          <LegalText>
            O‘chirish uchun o‘sha akkauntning login va parolini kiriting.
          </LegalText>

          <div className="flex flex-col" style={{ gap: 12, marginTop: 14 }}>
            <label className="flex flex-col" style={{ gap: 7 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--r-text2)' }}>
                Foydalanuvchi nomi
              </span>
              <span className="flex items-center" style={{
                gap: 12, height: 54, padding: '0 14px', borderRadius: 16, boxSizing: 'border-box',
                background: 'var(--r-surface)', border: '1.5px solid var(--r-border)',
              }}>
                <User className="shrink-0" style={{ width: 19, height: 19, color: 'var(--r-text2)' }} strokeWidth={2} />
                <input
                  type="text"
                  value={username}
                  onChange={(event) => { setUsername(event.target.value); setError(null); }}
                  placeholder="username"
                  autoComplete="username"
                  className="flex-1 min-w-0 outline-none"
                  style={{
                    border: 0, background: 'transparent', color: 'var(--r-text)',
                    fontSize: 16, fontWeight: 600, fontFamily: 'var(--r-font-body)',
                  }}
                />
              </span>
            </label>

            <label className="flex flex-col" style={{ gap: 7 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--r-text2)' }}>Parol</span>
              <span className="flex items-center" style={{
                gap: 12, height: 54, padding: '0 14px', borderRadius: 16, boxSizing: 'border-box',
                background: 'var(--r-surface)', border: '1.5px solid var(--r-border)',
              }}>
                <Lock className="shrink-0" style={{ width: 19, height: 19, color: 'var(--r-text2)' }} strokeWidth={2} />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setError(null); }}
                  placeholder="Parolingiz"
                  autoComplete="current-password"
                  className="flex-1 min-w-0 outline-none"
                  style={{
                    border: 0, background: 'transparent', color: 'var(--r-text)',
                    fontSize: 16, fontWeight: 600, fontFamily: 'var(--r-font-body)',
                  }}
                />
              </span>
            </label>
          </div>
        </>
      )}

      <label className="flex items-start" style={{ gap: 12, marginTop: 18, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="shrink-0"
          style={{ width: 22, height: 22, marginTop: 1, accentColor: 'var(--r-error)' }}
        />
        <span style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--r-text)' }}>
          Tushundim, akkauntim butunlay o‘chiriladi
        </span>
      </label>

      {error !== null && (
        <div style={{ marginTop: 14 }}><ErrorBanner>{error}</ErrorBanner></div>
      )}

      <div style={{ marginTop: 18 }}>
        <Button
          block
          loading={busy}
          disabled={!ready}
          onClick={() => void handleDelete()}
          style={ready && !busy
            ? { background: 'var(--r-error)', color: '#FFFFFF', border: 0 }
            : undefined}
        >
          Akkauntni butunlay o‘chirish
        </Button>
      </div>

      <div style={{ marginTop: 24 }}>
        <Link to="/privacy" style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-primary)' }}>
          Maxfiylik siyosati
        </Link>
      </div>
    </LegalPage>
  );
}
