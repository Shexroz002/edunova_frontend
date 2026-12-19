import type { ReactNode } from 'react';
import { Button } from './Button';

/**
 * Yuklanish, bo'sh va xato holatlari.
 *
 * Manba: `../edunova_mobile/lib/core/widgets/state_views.dart` va
 * `registon.dart` — `RegistonEmpty`. `CLAUDE.md`: har bir ekranda
 * loading, empty va qayta urinish tugmali error holati bo'lishi shart.
 */

/** Forma ostidagi qizil xabar — mobil `ErrorBanner`. */
export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      style={{
        padding: '12px 14px',
        borderRadius: 'var(--r-radius-btn)',
        background: 'var(--r-err-tint)',
        border: '1px solid var(--r-error)',
        color: 'var(--r-error)',
        fontSize: 14,
      }}
    >
      {children}
    </div>
  );
}

/** To'liq ekran yuklanishi — mobil `LoadingView`. */
export function LoadingView({ label = 'Yuklanmoqda...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3" style={{ padding: '80px 0' }} role="status">
      <span
        className="rounded-full animate-spin"
        style={{ width: 32, height: 32, border: '3px solid var(--r-border)', borderTopColor: 'var(--r-primary)' }}
      />
      <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>{label}</span>
    </div>
  );
}

/** Xato va qayta urinish — mobil `ErrorView`. */
export function ErrorView({
  title = 'Xatolik yuz berdi', message, onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center text-center" style={{ padding: '40px 12px' }}>
      <span
        className="flex items-center justify-center"
        style={{ width: 64, height: 64, borderRadius: 'var(--r-radius-block)', background: 'var(--r-err-tint)' }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--r-error)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16h.01" />
        </svg>
      </span>
      <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, marginTop: 14, color: 'var(--r-text)' }}>{title}</h2>
      <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 6 }}>{message}</p>
      {onRetry && (
        <div style={{ marginTop: 18 }}>
          <Button onClick={onRetry}>Qayta urinish</Button>
        </div>
      )}
    </div>
  );
}

/**
 * Hali hech narsa yo'q: nima bo'lishi va buning uchun qilinadigan bitta ish.
 * Manba: `RegistonEmpty` — 64×64 ikonka maydoni, 18 px radius, 20 px sarlavha.
 */
export function EmptyState({
  icon, title, message, action,
}: {
  icon: ReactNode;
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center text-center" style={{ padding: '40px 12px' }}>
      <span
        className="flex items-center justify-center"
        style={{ width: 64, height: 64, borderRadius: 'var(--r-radius-block)', background: 'var(--r-tint)', color: 'var(--r-primary)' }}
      >
        {icon}
      </span>
      <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, marginTop: 14, color: 'var(--r-text)' }}>{title}</h2>
      <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 6 }}>{message}</p>
      {action && (
        <div style={{ marginTop: 18 }}>
          <Button onClick={action.onClick}>{action.label}</Button>
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton — web qulayligi (mobilda spinner ishlatiladi).
 * `prefers-reduced-motion` da pulsatsiya `registon.css` orqali to'xtaydi.
 */
export function Skeleton({
  width = '100%', height = 16, radius = 8,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="block animate-pulse"
      style={{ width, height, borderRadius: radius, background: 'var(--r-border)' }}
    />
  );
}
