import { Check, CircleAlert, CircleCheck, Sparkles } from 'lucide-react';

/**
 * Test yaratish oqimining takrorlanadigan bo'laklari — kanvasdagi
 * `PdfYuklash` va `MavzudanTest` artbordlarining yuqori va quyi chetlari.
 */

/** "1 Fayl — 2 AI test tuzadi" qadam chizig'i. */
export function StepDots({ first, second, step }: {
  first: string;
  second: string;
  /** 1 — birinchi qadamda, 2 — ikkinchisida, 'done' — ikkisi ham o'tgan. */
  step: 1 | 2 | 'done';
}) {
  const secondOn = step !== 1;
  return (
    <div
      aria-label={`Qadam ${step === 1 ? 1 : 2} dan 2`}
      className="flex items-center"
      style={{ gap: 8 }}
    >
      <span className="flex items-center" style={{
        gap: 6, fontSize: 12, fontWeight: 800, color: 'var(--r-primary)',
      }}>
        <span className="flex items-center justify-center" style={{
          width: 22, height: 22, borderRadius: 999,
          background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 11,
        }}>
          {secondOn ? <Check className="w-3 h-3" strokeWidth={3.4} /> : '1'}
        </span>
        {first}
      </span>

      <span style={{
        flex: 1, height: 2, borderRadius: 1,
        background: secondOn ? 'var(--r-primary-fill)' : 'var(--r-border)',
      }} />

      <span className="flex items-center" style={{
        gap: 6, fontSize: 12, fontWeight: secondOn ? 800 : 700,
        color: step === 2 ? 'var(--r-warn)'
          : step === 'done' ? 'var(--r-primary)' : 'var(--r-text2)',
      }}>
        <span className="flex items-center justify-center" style={{
          width: 22, height: 22, borderRadius: 999, fontSize: 11,
          background: step === 2 ? 'var(--r-accent)'
            : step === 'done' ? 'var(--r-primary-fill)' : 'var(--r-tint)',
          color: step === 2 ? 'var(--r-on-accent)'
            : step === 'done' ? '#FFFFFF' : 'var(--r-text2)',
        }}>
          2
        </span>
        {second}
      </span>
    </div>
  );
}

/** Sahifaning sarlavhasi va ostidagi bir qator izoh. */
export function StepTitle({ title, subtitle, badge }: {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex items-start" style={{ gap: 12 }}>
      <div className="flex-1 min-w-0 flex flex-col" style={{ gap: 6 }}>
        <h1 className="r-title" style={{
          fontSize: 28, fontWeight: 700, lineHeight: 1.15, color: 'var(--r-text)', margin: 0,
        }}>
          {title}
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)', margin: 0 }}>
          {subtitle}
        </p>
      </div>
      {badge}
    </div>
  );
}

/** Mavzu sahifasidagi qiya za'faron yulduzcha. */
export function SparkBadge() {
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center shrink-0"
      style={{
        width: 58, height: 58, borderRadius: 18,
        background: 'var(--r-primary-fill)', transform: 'rotate(6deg)',
        boxShadow: '0 8px 18px color-mix(in srgb, var(--r-primary) 22%, transparent)',
      }}
    >
      <Sparkles className="w-7 h-7" fill="var(--r-accent)" stroke="var(--r-accent)" strokeWidth={1} />
    </span>
  );
}

/**
 * Pastda qadalgan yakuniy tugma va uning ustidagi bir qator maslahat.
 *
 * Tugma o'chiq turganda uzuq ramkali bo'ladi — kanvasdagidek, bosib
 * bo'lmasligi rangdan tashqari shakl bilan ham ko'rinadi.
 */
export function BottomBar({ hint, tone, disabled, loading, onSubmit, label = 'Test yaratish' }: {
  hint: string;
  tone: 'muted' | 'ok' | 'error';
  disabled: boolean;
  loading: boolean;
  onSubmit: () => void;
  label?: string;
}) {
  const hintColor = tone === 'ok' ? 'var(--r-success)'
    : tone === 'error' ? 'var(--r-error)' : 'var(--r-text2)';
  const off = disabled || loading;

  return (
    <div className="make-bar" style={{
      background: 'var(--r-surface)', borderTop: '1px solid var(--r-border)',
      padding: '12px 0 20px',
    }}>
      <p
        aria-live="polite"
        className="flex items-center justify-center"
        style={{ gap: 6, fontSize: 13, fontWeight: 600, color: hintColor, margin: 0 }}
      >
        {tone === 'ok'
          ? <CircleCheck className="w-[15px] h-[15px] shrink-0" strokeWidth={2.2} />
          : <CircleAlert className="w-[15px] h-[15px] shrink-0" strokeWidth={2.2} />}
        {hint}
      </p>

      <button
        type="button"
        disabled={off}
        onClick={onSubmit}
        className="w-full flex items-center justify-center"
        style={{
          gap: 10, height: 56, marginTop: 10, borderRadius: 16,
          background: off ? 'var(--r-tint)' : 'var(--r-accent)',
          color: off ? 'var(--r-text2)' : 'var(--r-on-accent)',
          border: off ? '1.5px dashed var(--r-outline)' : 0,
          fontSize: 17, fontWeight: 800,
        }}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="make-spin-fast rounded-full"
            style={{ width: 20, height: 20, border: '2.5px solid currentColor', borderTopColor: 'transparent' }}
          />
        ) : (
          <Sparkles className="w-5 h-5" fill="currentColor" strokeWidth={1} />
        )}
        {label}
      </button>
    </div>
  );
}
