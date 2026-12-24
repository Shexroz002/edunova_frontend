import {
  ArrowLeft, Check, CircleAlert, Eye, EyeOff, GraduationCap, Info, Lock, Moon, Sun, X,
} from 'lucide-react';
import { useTheme } from '../../components/ThemeContext';
import { subjectStyle } from '../../lib/subject';

/**
 * Ro'yxatdan o'tishning bo'laklari — kanvasdagi `Royxat` va `RoyxatFanlar`
 * artbordlari.
 *
 * Kanvasda ikki qadam bor va rol tanlash yo'q (u faqat o'quvchi uchun
 * chizilgan). Ilovada o'qituvchi ham ro'yxatdan o'tadi, shuning uchun rol
 * qadami saqlandi va kanvas uslubiga moslandi — qadamlar uchta.
 */

export type Role = 'schoolboy' | 'teacher' | null;

const STEPS = ['Ma’lumot', 'Rol', 'Fanlar'];

/** Turkuaz panel: sarlavha, orqaga tugmasi va uch qadamli chiziq. */
export function RegisterHero({ step, progress, title, subtitle, onBack }: {
  step: 1 | 2 | 3;
  /** 0–1: birinchi qadamdagi maydonlar qanchasi to'lgani (mobil `progress`). */
  progress: number;
  title: string;
  subtitle: string;
  onBack?: () => void;
}) {
  const { toggleTheme, theme } = useTheme();

  return (
    <div
      className="auth-hero-panel auth-hero-pad relative overflow-hidden shrink-0 flex flex-col"
      style={{
        gap: 14, color: '#FFFFFF',
        background: 'linear-gradient(160deg, var(--r-primary-fill) 0%, #0B4D4D 100%)',
        // Keng ekranda panel chapda butun balandlikni egallaydi va mazmuni
        // markazga yig'iladi (`registon.css`).
        height: 'var(--auth-hero-h, auto)',
        borderRadius: 'var(--auth-hero-r, 0 0 32px 32px)',
        justifyContent: 'var(--auth-hero-justify, flex-start)',
      }}
    >
      <span aria-hidden="true" style={{
        position: 'absolute', right: -70, top: -70, width: 230, height: 230, borderRadius: 999,
        background: 'radial-gradient(circle, color-mix(in srgb, var(--r-accent) 26%, transparent), transparent 70%)',
      }} />
      <span
        aria-hidden="true"
        className="auth-hover flex items-center justify-center"
        style={{
          ['--tilt' as string]: '8deg',
          position: 'absolute', right: 'var(--auth-cap-right, 24px)', top: 'var(--auth-cap-top, 80px)',
          width: 46, height: 46, borderRadius: 15,
          background: 'var(--r-accent)', color: 'var(--r-on-accent)',
          boxShadow: '0 10px 20px rgba(0,0,0,0.2)', animationDuration: '4.4s',
        }}
      >
        <GraduationCap className="w-[22px] h-[22px]" strokeWidth={2.2} />
      </span>

      <div className="relative flex items-center" style={{ gap: 12 }}>
        {onBack !== undefined && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Orqaga"
            className="flex items-center justify-center shrink-0"
            style={{
              width: 42, height: 42, borderRadius: 14, color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.10)',
            }}
          >
            <ArrowLeft className="w-[19px] h-[19px]" strokeWidth={2.2} />
          </button>
        )}
        <span className="r-title flex-1" style={{ fontSize: 22, fontWeight: 700 }}>edunova</span>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme.isDark ? 'Kunduzgi rejimni yoqish' : 'Tungi rejimni yoqish'}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 42, height: 42, borderRadius: 14, color: '#FFFFFF',
            border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.10)',
          }}
        >
          {theme.isDark
            ? <Sun className="w-[19px] h-[19px]" strokeWidth={2} />
            : <Moon className="w-[19px] h-[19px]" strokeWidth={2} />}
        </button>
      </div>

      <div className="auth-hero-head relative flex flex-col" style={{ gap: 4 }}>
        <h1 className="r-title auth-hero-h2" style={{ margin: 0, fontWeight: 700, lineHeight: 1.1 }}>
          {title}
        </h1>
        <p className="auth-hero-lead2" style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>
          {subtitle}
        </p>
      </div>

      <div
        aria-label={`Qadam ${step} dan ${STEPS.length}`}
        className="relative flex items-center"
        style={{ gap: 6, padding: '8px 10px', borderRadius: 14, background: 'rgba(255,255,255,0.10)' }}
      >
        {STEPS.map((label, index) => {
          const number = index + 1;
          const done = number < step;
          const now = number === step;
          return (
            <span key={label} className="flex items-center" style={{ gap: 6, flex: now ? '0 0 auto' : '0 0 auto' }}>
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="block overflow-hidden"
                  style={{
                    width: 14, height: 3, borderRadius: 2,
                    background: 'rgba(255,255,255,0.18)',
                  }}
                >
                  {/* Birinchi bo'g'in maydonlar to'lgan sari to'ladi. */}
                  <span style={{
                    display: 'block', height: 3, borderRadius: 2,
                    width: number <= step
                      ? '100%'
                      : index === 1 ? `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` : '0%',
                    background: 'var(--r-accent)',
                    transition: 'width 400ms ease-out',
                  }} />
                </span>
              )}
              <span className="flex items-center" style={{
                gap: 5, fontSize: 11.5, fontWeight: now || done ? 800 : 700,
                color: now ? '#FFFFFF' : 'rgba(255,255,255,0.7)',
              }}>
                <span className="flex items-center justify-center shrink-0" style={{
                  width: 22, height: 22, borderRadius: 999, fontSize: 11, boxSizing: 'border-box',
                  background: done ? 'var(--r-success)' : now ? 'var(--r-accent)' : 'transparent',
                  color: done ? '#FFFFFF' : now ? 'var(--r-on-accent)' : 'rgba(255,255,255,0.8)',
                  border: done || now ? 0 : '1.5px solid rgba(255,255,255,0.45)',
                }}>
                  {done ? <Check className="w-3 h-3" strokeWidth={3.4} /> : number}
                </span>
                {label}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Maydon va uning ustidagi yozuv, ostida xato. */
export function Field({ label, error, children }: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col" style={{ gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--r-text2)' }}>{label}</span>
      {children}
      {error !== undefined && error !== '' && (
        <span className="flex items-center" style={{
          gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--r-error)',
        }}>
          <CircleAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          {error}
        </span>
      )}
    </label>
  );
}

/** Oddiy matn maydoni — ramkasi holatga qarab rang oladi. */
export function TextBox({ value, onChange, placeholder, label, invalid, valid, icon, height = 50 }: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  label: string;
  invalid?: boolean;
  valid?: boolean;
  icon?: React.ReactNode;
  height?: number;
}) {
  return (
    <span className="flex items-center" style={{
      gap: 10, height, padding: '0 14px', borderRadius: 15, boxSizing: 'border-box',
      background: 'var(--r-surface)',
      border: invalid === true ? '2px solid var(--r-error)'
        : valid === true ? '2px solid var(--r-success)'
          : '1.5px solid var(--r-border)',
    }}>
      {icon}
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="flex-1 min-w-0 outline-none"
        style={{
          border: 0, background: 'transparent', color: 'var(--r-text)',
          fontSize: 15, fontWeight: 600, fontFamily: 'var(--r-font-body)',
        }}
      />
      {valid === true && (
        <Check className="w-5 h-5 shrink-0" strokeWidth={3} style={{ color: 'var(--r-success)' }} />
      )}
    </span>
  );
}

/** Parol maydoni: qulf belgisi va ko'z tugmasi. */
export function PasswordBox({ value, onChange, placeholder, label, shown, onToggle, invalid, valid }: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  label: string;
  shown: boolean;
  onToggle: () => void;
  invalid?: boolean;
  valid?: boolean;
}) {
  return (
    <span className="flex items-center" style={{
      gap: 10, height: 52, padding: '0 6px 0 14px', borderRadius: 15, boxSizing: 'border-box',
      background: 'var(--r-surface)',
      border: invalid === true ? '2px solid var(--r-error)'
        : valid === true ? '2px solid var(--r-success)'
          : '1.5px solid var(--r-border)',
    }}>
      <Lock
        className="w-[18px] h-[18px] shrink-0"
        strokeWidth={2}
        style={{ color: invalid === true ? 'var(--r-error)' : valid === true ? 'var(--r-success)' : 'var(--r-text2)' }}
      />
      <input
        type={shown ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
        aria-label={label}
        className="flex-1 min-w-0 outline-none"
        style={{
          border: 0, background: 'transparent', color: 'var(--r-text)',
          fontSize: 15, fontWeight: 600, fontFamily: 'var(--r-font-body)',
        }}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
        className="flex items-center justify-center shrink-0"
        style={{
          width: 40, height: 40, border: 0, borderRadius: 12,
          background: shown ? 'var(--r-tint)' : 'transparent', color: 'var(--r-text2)',
        }}
      >
        {shown ? <EyeOff className="w-[19px] h-[19px]" strokeWidth={2} /> : <Eye className="w-[19px] h-[19px]" strokeWidth={2} />}
      </button>
    </span>
  );
}

/**
 * Parol uzunligi: sakkizta ustuncha va sanoq.
 *
 * Sakkiz — `validateStep1` dagi haqiqiy chegara, shuning uchun ustunchalar
 * o'ylab topilgan "kuch" emas, aynan shu qoidani ko'rsatadi.
 */
export function PasswordMeter({ length }: { length: number }) {
  const enough = length >= 8;
  const filled = Math.min(length, 8);
  return (
    <span className="flex items-center" style={{ gap: 10 }}>
      <span className="flex-1 grid" style={{ gridTemplateColumns: 'repeat(8, 1fr)', gap: 3 }}>
        {Array.from({ length: 8 }, (_, index) => (
          <span
            key={index}
            style={{
              height: 5, borderRadius: 3,
              background: index < filled
                ? (enough ? 'var(--r-success)' : 'var(--r-accent)')
                : 'var(--r-border)',
            }}
          />
        ))}
      </span>
      <span className="tabular-nums" style={{
        fontSize: 12, fontWeight: 800,
        color: enough ? 'var(--r-success)' : length > 0 ? 'var(--r-warn)' : 'var(--r-text2)',
      }}>
        {filled}/8
      </span>
    </span>
  );
}

/** Foydalanuvchi nomi uchun qoida yorlig'i. */
export function RuleChip({ state, children }: {
  state: 'ok' | 'bad' | 'idle';
  children: React.ReactNode;
}) {
  const tone = state === 'ok'
    ? { bg: 'color-mix(in srgb, var(--r-success) 12%, transparent)', fg: 'var(--r-success)' }
    : state === 'bad'
      ? { bg: 'var(--r-err-tint)', fg: 'var(--r-error)' }
      : { bg: 'var(--r-tint)', fg: 'var(--r-text2)' };

  return (
    <span className="flex items-center" style={{
      gap: 4, height: 24, padding: '0 8px', borderRadius: 999,
      background: tone.bg, color: tone.fg, fontSize: 11, fontWeight: 700,
    }}>
      {state === 'ok' ? <Check className="w-2.5 h-2.5" strokeWidth={3.4} />
        : state === 'bad' ? <X className="w-2.5 h-2.5" strokeWidth={3.4} />
          : <span style={{ width: 4, height: 4, borderRadius: 999, background: 'currentColor' }} />}
      {children}
    </span>
  );
}

/** Fanlar panjarasi — tanlanganida belgisi chiqadi. */
export function SubjectGrid({ subjects, selected, onToggle }: {
  subjects: Array<{ id: number; label: string }>;
  selected: number[];
  onToggle: (id: number) => void;
}) {
  return (
    <div role="group" aria-label="Fanlar" className="grid" style={{
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10,
    }}>
      {subjects.map((subject) => {
        const { icon: Icon, color } = subjectStyle(subject.label);
        const on = selected.includes(subject.id);
        return (
          <button
            key={subject.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => onToggle(subject.id)}
            className="relative flex items-center text-left"
            style={{
              gap: 10, height: 66, padding: '0 12px 0 10px', borderRadius: 18,
              background: on ? `color-mix(in srgb, ${color} 14%, var(--r-surface))` : 'var(--r-surface)',
              border: on ? `2px solid ${color}` : '1.5px solid var(--r-border)',
              boxShadow: on ? '0 6px 14px color-mix(in srgb, var(--r-primary) 10%, transparent)' : 'none',
              color: 'var(--r-text)',
            }}
          >
            <span className="flex items-center justify-center shrink-0" style={{
              width: 40, height: 40, borderRadius: 13,
              background: on ? 'var(--r-surface)' : `color-mix(in srgb, ${color} 16%, transparent)`,
              color,
            }}>
              <Icon className="w-5 h-5" strokeWidth={2} />
            </span>
            <span className="flex-1 min-w-0" style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>
              {subject.label}
            </span>
            {on && (
              <span
                aria-hidden="true"
                className="flex items-center justify-center"
                style={{
                  position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 999,
                  background: 'var(--r-primary-fill)', color: '#FFFFFF',
                  border: '2px solid var(--r-surface)',
                }}
              >
                <Check className="w-3 h-3" strokeWidth={3.4} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Nechta fan tanlangani: ikkita chiziqcha, yozuv va tozalash. */
export function SubjectCounter({ count, required, onClear }: {
  count: number;
  required: number;
  onClear: () => void;
}) {
  const enough = count >= required;
  return (
    <div className="flex items-center" style={{ gap: 10 }}>
      <span aria-hidden="true" className="flex" style={{ gap: 4 }}>
        {Array.from({ length: required }, (_, index) => (
          <span
            key={index}
            style={{
              width: 26, height: 6, borderRadius: 3,
              background: count > index ? 'var(--r-primary)' : 'var(--r-border)',
            }}
          />
        ))}
      </span>
      <span aria-live="polite" className="flex-1" style={{
        fontSize: 13, fontWeight: 800,
        color: enough ? 'var(--r-success)' : 'var(--r-text2)',
      }}>
        {count === 0 ? `Hali tanlanmadi · kamida ${required} ta`
          : enough ? `${count} ta tanlandi — zo‘r!`
            : `${count} ta tanlandi · yana ${required - count} ta`}
      </span>
      {count > 0 && (
        <button
          type="button"
          onClick={onClear}
          style={{
            height: 30, padding: '0 10px', border: 0, borderRadius: 10,
            background: 'var(--r-tint)', color: 'var(--r-text2)', fontSize: 12, fontWeight: 700,
          }}
        >
          Tozalash
        </button>
      )}
    </div>
  );
}

/** Kulrang izoh qatori. */
export function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center" style={{
      gap: 8, fontSize: 12, color: 'var(--r-text2)', margin: 0,
    }}>
      <Info className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
      {children}
    </p>
  );
}
