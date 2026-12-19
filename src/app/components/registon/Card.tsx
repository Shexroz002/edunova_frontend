import type { CSSProperties, ReactNode } from 'react';

/**
 * Registon guruhlari o'tiradigan oq karta: surface, ingichka chegara,
 * 14 px burchak. Manba: `registon.dart` — `RegistonCard`.
 */
export function Card({
  children, padding = 12, style,
}: {
  children: ReactNode;
  padding?: number | string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: 'var(--r-surface)',
        border: '1px solid var(--r-border)',
        borderRadius: 'var(--r-radius-card)',
        padding,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Guruh sarlavhasi Literata'da, ixtiyoriy tavsif va o'ngdagi havola bilan.
 * Manba: `registon.dart` — `SectionHeading` (18 px sarlavha, 13 px tavsif).
 */
export function SectionHeading({
  children, subtitle, action,
}: {
  children: ReactNode;
  subtitle?: string;
  /** O'ngdagi havola: yozuvi va nima ochishi. */
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex items-start gap-3" style={{ paddingTop: 18, paddingBottom: 8 }}>
      <div className="flex-1 min-w-0">
        <h2 className="r-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
          {children}
        </h2>
        {subtitle && (
          <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>{subtitle}</p>
        )}
      </div>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0"
          style={{
            minHeight: 40,
            padding: '0 6px',
            background: 'none',
            border: 0,
            color: 'var(--r-primary)',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Kontent kengligi chegarasi (brief): matnli ekranlar ~720 px, dashboardlar
 * ~1280 px, markazda.
 */
export function Content({
  children, width = 'content', maxWidth, className = '',
}: {
  children: ReactNode;
  /**
   * `text` — matnli ekranlar (720), `content` — bitta ustunli sahifalar
   * (960, mobil `Breakpoints.contentMaxWidth`), `dash` — kengaytirilgan
   * dashboardlar (1280).
   */
  width?: 'text' | 'content' | 'dash';
  /** Mobil `ContentConstraint(maxWidth: …)` kabi aniq kenglik. */
  maxWidth?: number;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto w-full px-4 md:px-6 ${className}`}
      style={{ maxWidth: maxWidth ?? `var(--r-width-${width})` }}
    >
      {children}
    </div>
  );
}
