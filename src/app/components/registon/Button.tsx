import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Registon tugmalari.
 *
 * Manba: `../edunova_mobile/lib/core/widgets/registon.dart` — `MainButton`.
 * Sahifadagi **yagona** asosiy harakat za'faron rangda bo'ladi; qolgani
 * ikkilamchi. Balandlik 52, radius 12 (`BorderRadius.circular(12)`),
 * matn 16/600 Plex.
 */

type Variant = 'main' | 'secondary' | 'outline' | 'ghost';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: Variant;
  /** Butun kenglikni egallaydi (mobilda `MainButton` doim shunday). */
  block?: boolean;
  /** Ikonka o'rniga aylanma ko'rsatadi va bosishni to'xtatadi. */
  loading?: boolean;
  icon?: ReactNode;
  /** Matndan keyingi kichik son, masalan nechta savol. */
  badge?: string | number;
  children: ReactNode;
}

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string }> = {
  main: { bg: 'var(--r-accent)', fg: 'var(--r-on-accent)', border: 'transparent' },
  secondary: { bg: 'var(--r-tint)', fg: 'var(--r-primary)', border: 'transparent' },
  outline: { bg: 'var(--r-surface)', fg: 'var(--r-text)', border: 'var(--r-outline)' },
  ghost: { bg: 'transparent', fg: 'var(--r-primary)', border: 'transparent' },
};

export function Button({
  variant = 'main',
  block = false,
  loading = false,
  icon,
  badge,
  children,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const off = disabled || loading;
  const v = VARIANTS[variant];

  return (
    <button
      type="button"
      disabled={off}
      className="inline-flex items-center justify-center gap-2.5 transition-colors"
      style={{
        minHeight: 52,
        width: block ? '100%' : undefined,
        padding: '0 24px',
        borderRadius: 'var(--r-radius-btn)',
        // O'chirilgan holat mobildagidek: och turkuaz fon, ikkinchi darajali matn.
        background: off ? 'var(--r-tint)' : v.bg,
        color: off ? 'var(--r-text2)' : v.fg,
        border: `1px solid ${off ? 'transparent' : v.border}`,
        fontFamily: 'var(--r-font-body)',
        fontSize: 16,
        fontWeight: 600,
        cursor: off ? 'not-allowed' : 'pointer',
        ...style,
      }}
      {...rest}
    >
      {loading ? (
        <span
          className="rounded-full animate-spin shrink-0"
          style={{ width: 18, height: 18, border: '2px solid currentColor', borderTopColor: 'transparent' }}
        />
      ) : icon}
      <span className="truncate">{children}</span>
      {badge !== undefined && (
        <span
          className="shrink-0 tabular-nums"
          style={{
            padding: '2px 9px',
            borderRadius: 'var(--r-radius-pill)',
            // Mobil: onAccent 12% shaffoflik bilan.
            background: 'color-mix(in srgb, var(--r-on-accent) 12%, transparent)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

/**
 * Header'dagi 44×44 kvadrat tugma — mobil `HeaderButton` va `_BoxedBack`.
 * `label` ekranda ko'rinmaydi, faqat `aria-label` bo'ladi.
 */
export function IconButton({
  label, icon, tinted = false, style, ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'aria-label'> & {
  label: string;
  icon: ReactNode;
  /** Turkuaz fon (mobilda Do'stlar tugmasi shunday). */
  tinted?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center shrink-0"
      style={{
        width: 44,
        height: 44,
        borderRadius: 'var(--r-radius-btn)',
        background: tinted ? 'var(--r-tint)' : 'var(--r-surface)',
        border: `1px solid ${tinted ? 'var(--r-tint)' : 'var(--r-border)'}`,
        color: tinted ? 'var(--r-primary)' : 'var(--r-text)',
        ...style,
      }}
      {...rest}
    >
      {icon}
    </button>
  );
}
