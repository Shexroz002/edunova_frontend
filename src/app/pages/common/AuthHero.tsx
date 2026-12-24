import { BookOpen, Check, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../components/ThemeContext';

/**
 * Kirish va ro'yxat ekranlarining tepasidagi turkuaz panel — kanvasdagi
 * `Kirish` artbordi.
 *
 * Pastki burchaklari yumaloq, ustida sekin suzuvchi o'quv stikerlari: formula
 * kartasi, "A+" plitkasi, kitob va "To'g'ri!" yorlig'i. O'ng yuqorida mavzu
 * almashtirgich, pastda salomlashuv.
 */

export function AuthHero({ title, subtitle }: { title: string; subtitle: string }) {
  const { toggleTheme, theme } = useTheme();

  return (
    <div
      className="auth-hero-panel relative overflow-hidden shrink-0"
      style={{
        // Keng ekranda panel butun balandlikka cho'ziladi va burchagi
        // to'g'rilanadi — qiymatlarni `registon.css` o'zgaruvchilar orqali
        // beradi.
        height: 'var(--auth-hero-h, 318px)',
        background: 'linear-gradient(160deg, var(--r-primary-fill) 0%, #0B4D4D 100%)',
        borderRadius: 'var(--auth-hero-r, 0 0 36px 36px)',
      }}
    >
      {/* Za'faron yorug'lik va ikkita halqa. */}
      <span aria-hidden="true" style={{
        position: 'absolute', right: -70, top: -60, width: 240, height: 240, borderRadius: 999,
        background: 'radial-gradient(circle, color-mix(in srgb, var(--r-accent) 28%, transparent), transparent 70%)',
      }} />
      <span aria-hidden="true" style={{
        position: 'absolute', left: -50, bottom: -80, width: 220, height: 220, borderRadius: 999,
        border: '1px solid rgba(255,255,255,0.12)',
      }} />
      <span aria-hidden="true" style={{
        position: 'absolute', left: -20, bottom: -50, width: 160, height: 160, borderRadius: 999,
        border: '1px solid rgba(255,255,255,0.10)',
      }} />

      <div className="auth-hero-top relative flex items-center justify-between">
        <span className="r-title" style={{
          fontSize: 24, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.01em',
        }}>
          edunova
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme.isDark ? 'Kunduzgi rejimni yoqish' : 'Tungi rejimni yoqish'}
          className="flex items-center justify-center"
          style={{
            width: 44, height: 44, borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'rgba(255,255,255,0.10)', color: '#FFFFFF',
          }}
        >
          {theme.isDark
            ? <Sun className="w-5 h-5" strokeWidth={2} />
            : <Moon className="w-5 h-5" strokeWidth={2} />}
        </button>
      </div>

      <span aria-hidden="true" className="auth-stickers">
        <Stickers />
      </span>

      <div className="auth-hero-foot" style={{
        display: 'flex', flexDirection: 'column', gap: 6, color: '#FFFFFF',
      }}>
        <h1 className="r-title auth-hero-title" style={{
          margin: 0, fontWeight: 700, lineHeight: 1.1,
        }}>
          {title}
        </h1>
        <p className="auth-hero-lead" style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/** To'rtta suzuvchi stiker — faqat bezak. */
function Stickers() {
  return (
    <>
      <span
        aria-hidden="true"
        className="auth-hover"
        style={{
          ['--tilt' as string]: '-8deg',
          position: 'absolute', left: 28, top: 92,
          padding: '8px 12px', borderRadius: 14, background: '#FFFFFF',
          boxShadow: '0 10px 22px rgba(0,0,0,0.18)',
          fontFamily: 'var(--r-font-title)', fontStyle: 'italic',
          fontSize: 20, color: 'var(--r-primary-fill)',
        }}
      >
        x² + y²
      </span>

      <span
        aria-hidden="true"
        className="auth-hover flex items-center justify-center"
        style={{
          ['--tilt' as string]: '7deg',
          position: 'absolute', right: 30, top: 96, width: 56, height: 56, borderRadius: 18,
          background: 'var(--r-accent)', color: 'var(--r-on-accent)',
          boxShadow: '0 10px 22px rgba(0,0,0,0.18)',
          fontSize: 22, fontWeight: 800, animationDuration: '4.6s', animationDelay: '0.6s',
        }}
      >
        A+
      </span>

      <span
        aria-hidden="true"
        className="auth-hover flex items-center justify-center"
        style={{
          position: 'absolute', left: '50%', marginLeft: -34, top: 80,
          width: 68, height: 68, borderRadius: 22,
          background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.28)',
          color: '#FFFFFF', animationDuration: '5s', animationDelay: '1.1s',
        }}
      >
        <BookOpen className="w-8 h-8" strokeWidth={1.8} />
      </span>

      <span
        aria-hidden="true"
        className="auth-hover auth-sticker-pill flex items-center"
        style={{
          ['--tilt' as string]: '-4deg',
          position: 'absolute', right: 64, top: 172,
          gap: 6, padding: '6px 10px', borderRadius: 999,
          background: 'color-mix(in srgb, var(--r-success) 16%, #FFFFFF)',
          color: 'var(--r-success)', fontSize: 12, fontWeight: 800,
          boxShadow: '0 8px 18px rgba(0,0,0,0.16)',
          animationDuration: '4.2s', animationDelay: '0.3s',
        }}
      >
        <Check className="w-3 h-3" strokeWidth={3.2} />
        To‘g‘ri!
      </span>
    </>
  );
}
