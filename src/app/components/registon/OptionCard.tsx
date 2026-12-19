import type { ReactNode } from 'react';

/**
 * Javob varianti.
 *
 * Manba: `../edunova_mobile/lib/core/widgets/quiz/option_tile.dart` —
 * `OptionTile` ning Registon ko'rinishi va `OptionLetter`.
 *
 * O'lchamlar o'sha fayldan: min balandlik 64, radius 16, chegara `idle` da
 * 1 px, qolganida 1.8 px; harf plitasi 44×44, radius 12, matn 17/600;
 * variant matni 17 px, qator balandligi 1.4.
 */

/** Variantning ko'rinishi — mobil `OptionState`. */
export type OptionState =
  /** Tanlanmagan (test paytida) yoki neytral (ko'rib chiqishda). */
  | 'idle'
  /** O'quvchi tanlagan. */
  | 'selected'
  /** To'g'ri javob (ko'rib chiqishda). */
  | 'correct'
  /** O'quvchining noto'g'ri tanlovi (ko'rib chiqishda). */
  | 'wrong';

interface Look {
  edge: string;
  fill: string;
  mark: string;
  letterFill: string;
  letterInk: string;
}

const LOOKS: Record<OptionState, Look> = {
  idle: {
    edge: 'var(--r-border)',
    fill: 'var(--r-surface)',
    mark: 'var(--r-outline)',
    letterFill: 'var(--r-bg)',
    letterInk: 'var(--r-text)',
  },
  selected: {
    edge: 'var(--r-primary)',
    fill: 'var(--r-tint)',
    mark: 'var(--r-primary)',
    letterFill: 'var(--r-primary-fill)',
    letterInk: '#FFFFFF',
  },
  correct: {
    edge: 'var(--r-success)',
    // Mobil: `r.success.withValues(alpha: 0.1)`
    fill: 'color-mix(in srgb, var(--r-success) 10%, transparent)',
    mark: 'var(--r-success)',
    letterFill: 'var(--r-success)',
    letterInk: 'var(--r-surface)',
  },
  wrong: {
    edge: 'var(--r-error)',
    fill: 'var(--r-err-tint)',
    mark: 'var(--r-error)',
    letterFill: 'var(--r-error)',
    letterInk: 'var(--r-surface)',
  },
};

/** O'ng tomondagi belgi — mobildagi ikonkalarning ekvivalenti. */
function Mark({ state, color }: { state: OptionState; color: string }) {
  if (state === 'correct') {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="10" fill={color} />
        <path d="m7.5 12.5 3 3 6-6.5" fill="none" stroke="var(--r-surface)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === 'wrong') {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
        <circle cx="12" cy="12" r="10" fill={color} />
        <path d="m8.5 8.5 7 7M15.5 8.5l-7 7" fill="none" stroke="var(--r-surface)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth="2" />
      {state === 'selected' && <circle cx="12" cy="12" r="5" fill={color} />}
    </svg>
  );
}

export function OptionCard({
  label, state = 'idle', caption, onClick, disabled, children,
}: {
  /** Harf: A, B, C, D. */
  label: string;
  state?: OptionState;
  /** Belgi rangida yoziladigan kichik izoh, masalan "To'g'ri javob". */
  caption?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Variant matni — odatda `<MathText>`. */
  children: ReactNode;
}) {
  const look = LOOKS[state];
  const interactive = Boolean(onClick) && !disabled;

  const body = (
    <>
      <span
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44,
          height: 44,
          borderRadius: 'var(--r-radius-btn)',
          background: look.letterFill,
          color: look.letterInk,
          fontSize: 17,
          fontWeight: 600,
        }}
      >
        {label}
      </span>
      <span className="flex-1 min-w-0 flex flex-col items-start" style={{ gap: 2 }}>
        <span style={{ fontSize: 17, lineHeight: 1.4, color: 'var(--r-text)' }}>{children}</span>
        {caption && (
          <span style={{ fontSize: 13, fontWeight: 600, color: look.mark }}>{caption}</span>
        )}
      </span>
      <Mark state={state} color={look.mark} />
    </>
  );

  const style = {
    minHeight: 64,
    width: '100%',
    gap: 14,
    padding: '10px 14px 10px 10px',
    borderRadius: 16,
    background: look.fill,
    border: `${state === 'idle' ? 1 : 1.8}px solid ${look.edge}`,
    textAlign: 'left' as const,
    opacity: disabled ? 0.6 : 1,
  };

  if (!interactive) {
    return <div className="flex items-center" style={style}>{body}</div>;
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === 'selected'}
      onClick={onClick}
      className="flex items-center transition-colors"
      style={{ ...style, cursor: 'pointer' }}
    >
      {body}
    </button>
  );
}
