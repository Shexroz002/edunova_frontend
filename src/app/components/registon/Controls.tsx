import type { ReactNode } from 'react';

/**
 * Chip / Tag — mobil `filter_chips.dart`.
 * Yumaloq (999), 13/600; `compact` da 12 px va tor padding, shunda telefonda
 * bir qatorga uchtasi sig'adi.
 */
export function Chip({
  children, selected = false, compact = false, onClick, icon,
}: {
  children: ReactNode;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
  icon?: ReactNode;
}) {
  const style = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    padding: `9px ${compact ? 8 : 14}px`,
    borderRadius: 'var(--r-radius-pill)',
    background: selected ? 'var(--r-tint)' : 'var(--r-surface)',
    color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
    border: `1px solid ${selected ? 'var(--r-primary)' : 'var(--r-border)'}`,
    fontSize: compact ? 12 : 13,
    fontWeight: 600,
  } as const;

  if (!onClick) return <span style={style}>{icon}{children}</span>;

  return (
    <button type="button" aria-pressed={selected} onClick={onClick} style={{ ...style, cursor: 'pointer' }}>
      {icon}{children}
    </button>
  );
}

/**
 * Segmentli boshqaruv — "Tahrirlash | Ko'rinishi" kabi.
 * Manba: `question_edit_screen.dart` dagi `_Tabs` (kulrang yo'lak, 40 px
 * tugma, tanlangani surface + soya).
 */
export function SegmentedControl<T extends string>({
  value, options, onChange, label,
}: {
  value: T;
  options: Array<{ value: T; label: string; icon?: ReactNode }>;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        gap: 4,
        padding: 4,
        borderRadius: 16,
        background: 'var(--r-bg)',
        border: '1px solid var(--r-border)',
      }}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(option.value)}
            className="flex items-center justify-center gap-1.5"
            style={{
              height: 40,
              border: 0,
              borderRadius: 'var(--r-radius-btn)',
              background: on ? 'var(--r-surface)' : 'transparent',
              color: on ? 'var(--r-primary)' : 'var(--r-text2)',
              boxShadow: on ? '0 2px 6px rgba(20,38,42,0.08)' : 'none',
              fontSize: 14,
              fontWeight: on ? 700 : 600,
              cursor: 'pointer',
            }}
          >
            {option.icon}{option.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Son tanlash (+/−).
 *
 * Mobilda bunday boshqaruv yo'q — bu web uchun qo'shildi (topshiriqda
 * so'ralgan). Cheklovlar `quiz_job.dart` dagi `CreateLimits` dan:
 * savollar 5–50, standart 20.
 */
export function Stepper({
  value, min, max, step = 1, onChange, label, suffix,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  label: string;
  /** Sondan keyingi so'z, masalan "ta savol". */
  suffix?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  const side = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? `${label}: kamaytirish` : `${label}: oshirish`}
      disabled={dir < 0 ? value <= min : value >= max}
      onClick={() => onChange(clamp(value + dir * step))}
      className="flex items-center justify-center shrink-0 disabled:opacity-40"
      style={{
        width: 44,
        height: 44,
        borderRadius: 'var(--r-radius-btn)',
        background: 'var(--r-surface)',
        border: '1px solid var(--r-outline)',
        color: 'var(--r-text)',
        fontSize: 20,
        fontWeight: 600,
      }}
    >
      {dir < 0 ? '−' : '+'}
    </button>
  );

  return (
    <div className="flex items-center gap-3">
      {side(-1)}
      <label className="flex items-baseline gap-1.5 flex-1 justify-center">
        <span className="sr-only">{label}</span>
        <input
          type="number"
          inputMode="numeric"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (Number.isFinite(next)) onChange(clamp(next));
          }}
          className="bg-transparent outline-none text-center"
          style={{
            width: '3ch',
            border: 0,
            color: 'var(--r-text)',
            fontFamily: 'var(--r-font-title)',
            fontSize: 28,
            fontWeight: 700,
          }}
        />
        {suffix && <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>{suffix}</span>}
      </label>
      {side(1)}
    </div>
  );
}

/**
 * Doiraviy progress. Rang foizga qarab `gradeOf()` dan olinadi, shuning uchun
 * web va mobil bir xil natijaga bir xil rang beradi.
 */
export function ProgressRing({
  percent, size = 92, stroke = 8, color, children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const safe = Math.min(100, Math.max(0, percent));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} role="img" aria-label={`${Math.round(safe)}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--r-border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? 'var(--r-primary)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - safe / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}
