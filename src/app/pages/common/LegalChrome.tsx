import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Moon, Sun } from 'lucide-react';
import { Content, RegistonPage } from '../../components/registon';
import { useTheme } from '../../components/ThemeContext';

/**
 * Ochiq huquqiy sahifalarning umumiy ramkasi — maxfiylik siyosati va
 * akkauntni o'chirish.
 *
 * Bu sahifalar Google Play talabi uchun kerak va **kirmagan odam ham**
 * ochadi: shuning uchun ularda ilovaning yon menyusi ham, pastki menyusi ham
 * yo'q. Faqat nom, mavzu tugmasi va matn.
 */

export function LegalPage({ title, lead, children }: {
  title: string;
  /** Sarlavha ostidagi bir qator izoh. */
  lead?: string;
  children: ReactNode;
}) {
  const { toggleTheme, theme } = useTheme();

  return (
    <RegistonPage>
      <Content width="text" className="py-4 pb-12">
        <div className="flex items-center" style={{ gap: 12, minHeight: 48 }}>
          <Link
            to="/"
            className="r-title flex-1 min-w-0 truncate"
            style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-primary)', letterSpacing: '-0.01em' }}
          >
            edunova
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme.isDark ? 'Kunduzgi rejimni yoqish' : 'Tungi rejimni yoqish'}
            className="flex items-center justify-center shrink-0"
            style={{
              width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
              background: 'var(--r-surface)', border: '1px solid var(--r-border)',
              color: 'var(--r-text)',
            }}
          >
            {theme.isDark
              ? <Sun className="w-5 h-5" strokeWidth={2} />
              : <Moon className="w-5 h-5" strokeWidth={2} />}
          </button>
        </div>

        <h1 className="r-title" style={{
          fontSize: 28, fontWeight: 700, lineHeight: 1.2, color: 'var(--r-text)', marginTop: 18,
        }}>
          {title}
        </h1>
        {lead !== undefined && (
          <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--r-text2)', marginTop: 8 }}>
            {lead}
          </p>
        )}

        <div style={{ marginTop: 10 }}>{children}</div>
      </Content>
    </RegistonPage>
  );
}

/** Bo'lim sarlavhasi — `SectionHeading` dan farqi: o'ngda havola yo'q. */
export function LegalHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="r-title" style={{
      fontSize: 19, fontWeight: 700, color: 'var(--r-text)', margin: '24px 0 8px',
    }}>
      {children}
    </h2>
  );
}

/** Oddiy xatboshi. */
export function LegalText({ children }: { children: ReactNode }) {
  return (
    <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--r-text2)', marginTop: 8 }}>
      {children}
    </p>
  );
}

/** Nuqtali ro'yxat. */
export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex flex-col" style={{ gap: 7, marginTop: 10 }}>
      {items.map((item, index) => (
        <li key={index} className="flex" style={{ gap: 10 }}>
          <span aria-hidden="true" className="shrink-0" style={{
            width: 6, height: 6, borderRadius: 999, marginTop: 9, background: 'var(--r-primary)',
          }} />
          <span style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--r-text2)' }}>{item}</span>
        </li>
      ))}
    </ul>
  );
}
