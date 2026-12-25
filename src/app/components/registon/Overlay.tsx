import { useEffect, useRef, type ReactNode } from 'react';
import { useTelegramBack } from '../../lib/telegramBack';
import { IconButton } from './Button';

/**
 * Qoplamalar: Modal, Drawer va Toast.
 *
 * Mobilda bular pastki oynalar (`showModalBottomSheet`) — brief 3-qoidasi
 * bo'yicha web'da modal yoki o'ng paneldan foydalaniladi. Telefon kengligida
 * `Modal` pastdan chiqadi, ya'ni mobildagidek his qoldiradi.
 */

/** Escape yoki Telegramning "Orqaga" si bosilganda yopadi va fokusni qoplamaga olib kiradi. */
function useDismiss(open: boolean, onClose: () => void, ref: React.RefObject<HTMLDivElement | null>) {
  useTelegramBack(onClose, open);

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, onClose, ref]);
}

function Scrim({ onClose }: { onClose: () => void }) {
  return (
    <div
      aria-hidden="true"
      onClick={onClose}
      className="absolute inset-0"
      style={{ background: 'rgba(20,38,42,0.45)' }}
    />
  );
}

/** To'liq ekranli Telegramda oyna soat va Telegram tugmalari ostiga chiqmaydi. */
const SHEET_HEIGHT = 'min(90vh, 100vh - var(--r-safe-top) - 8px)';

export function Modal({
  open, title, onClose, children, footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(open, onClose, panel);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <Scrim onClose={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full sm:max-w-lg outline-none r-modal overflow-hidden"
        style={{ background: 'var(--r-surface)', maxHeight: SHEET_HEIGHT, paddingBottom: 'var(--r-safe-bottom)' }}
      >
        <div className="flex flex-col" style={{ maxHeight: `calc(${SHEET_HEIGHT} - var(--r-safe-bottom))` }}>
          <div className="flex items-center gap-3 shrink-0" style={{ padding: '14px 16px', borderBottom: '1px solid var(--r-border)' }}>
            <h2 className="r-title flex-1 min-w-0 truncate" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
              {title}
            </h2>
            <IconButton
              label="Yopish"
              onClick={onClose}
              icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>}
            />
          </div>
          <div className="overflow-auto flex-1" style={{ padding: 16 }}>{children}</div>
          {footer && (
            <div className="shrink-0" style={{ padding: 16, borderTop: '1px solid var(--r-border)' }}>{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/** O'ngdan chiqadigan panel — ro'yxat + tafsilot joylashuvi uchun. */
export function Drawer({
  open, title, onClose, children, width = 420,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(open, onClose, panel);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <Scrim onClose={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="absolute top-0 right-0 bottom-0 flex flex-col outline-none max-w-full"
        style={{
          width, background: 'var(--r-surface)', borderLeft: '1px solid var(--r-border)',
          padding: 'var(--r-safe-top) var(--r-safe-right) var(--r-safe-bottom) 0',
        }}
      >
        <div className="flex items-center gap-3 shrink-0" style={{ padding: '14px 16px', borderBottom: '1px solid var(--r-border)' }}>
          <h2 className="r-title flex-1 min-w-0 truncate" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
            {title}
          </h2>
          <IconButton
            label="Yopish"
            onClick={onClose}
            icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>}
          />
        </div>
        <div className="overflow-auto flex-1" style={{ padding: 16 }}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Qisqa xabar — mobil `SnackBar` ning o'rni.
 * Holat faqat rang bilan emas, belgi va matn bilan ham ko'rsatiladi.
 */
export function Toast({
  open, kind = 'info', children, onClose,
}: {
  open: boolean;
  kind?: 'info' | 'success' | 'error';
  children: ReactNode;
  onClose?: () => void;
}) {
  useEffect(() => {
    if (!open || !onClose) return undefined;
    const timer = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  const tone = {
    info: { bg: 'var(--r-tint)', fg: 'var(--r-primary)', sign: 'i' },
    success: { bg: 'color-mix(in srgb, var(--r-success) 12%, transparent)', fg: 'var(--r-success)', sign: '✓' },
    error: { bg: 'var(--r-err-tint)', fg: 'var(--r-error)', sign: '!' },
  }[kind];

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className="fixed left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + var(--r-safe-bottom) + 76px)',
        maxWidth: 'calc(100vw - 32px)',
        padding: '12px 16px',
        borderRadius: 'var(--r-radius-btn)',
        background: tone.bg,
        border: `1px solid ${tone.fg}`,
        color: 'var(--r-text)',
        fontSize: 14,
      }}
    >
      <span
        className="flex items-center justify-center shrink-0"
        style={{ width: 20, height: 20, borderRadius: '50%', background: tone.fg, color: 'var(--r-surface)', fontSize: 12, fontWeight: 700 }}
      >
        {tone.sign}
      </span>
      {children}
    </div>
  );
}
