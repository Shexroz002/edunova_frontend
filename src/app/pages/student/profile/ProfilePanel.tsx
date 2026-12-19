import { Camera } from 'lucide-react';
import { useState } from 'react';
import { initialsOf, resolveMediaUrl } from '../../../components/registon';
import type { CurrentUser } from '../../../lib/currentUser';

/**
 * Profil va uni tahrirlash sahifasining boshidagi turkuaz panel — mobil
 * `profile/presentation/widgets/profile_panel.dart`.
 */

export function fullNameOf(user: CurrentUser): string {
  const name = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
  return name === '' ? (user.username ?? 'Foydalanuvchi') : name;
}

export function ProfilePanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden" style={{
      borderRadius: 26, background: 'var(--r-panel)', color: 'var(--r-on-panel)', padding: 18,
    }}>
      {/* Burchakdagi ikki xira sakkiz burchakli yulduz. */}
      <svg
        aria-hidden="true"
        width="180" height="180" viewBox="0 0 100 100"
        className="absolute pointer-events-none"
        style={{ right: -55, top: -65, color: 'var(--r-on-panel)', opacity: 0.1 }}
      >
        {[1, 0.61].map((scale) => (
          <polygon
            key={scale}
            fill="none"
            stroke="currentColor"
            strokeWidth={2 / scale}
            points={[
              [50, 4], [61, 39], [96, 50], [61, 61], [50, 96], [39, 61], [4, 50], [39, 39],
            ].map(([x, y]) => `${50 + (x - 50) * scale},${50 + (y - 50) * scale}`).join(' ')}
          />
        ))}
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/**
 * O'quvchi rasmi oq halqada, za'faron kamera nishoni bilan; bosilsa rasm
 * almashadi.
 *
 * [localUrl] — endigina yuklangan rasm, `/auth/me/` uni qaytarguncha
 * ko'rsatiladi; [busy] yuklash davomida rasm ustini yopadi.
 */
export function ProfilePhoto({
  user, onPick, localUrl, busy = false,
}: {
  user: CurrentUser;
  /** Null bosishni o'chiradi, masalan yuklash ketayotganda. */
  onPick?: () => void;
  localUrl?: string | null;
  busy?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const size = 76;
  const url = localUrl ?? resolveMediaUrl(user.profile_image);
  const name = fullNameOf(user);

  const Tag = onPick ? 'button' : 'div';

  return (
    <Tag
      {...(onPick ? { type: 'button' as const, onClick: onPick } : {})}
      aria-label="Rasmni almashtirish"
      className="relative shrink-0"
      style={{ width: size, height: size, background: 'transparent', border: 0, padding: 0 }}
    >
      <span className="relative flex items-center justify-center overflow-hidden" style={{
        width: size, height: size, borderRadius: 999,
        border: '3px solid rgba(255,255,255,0.85)',
        // Mobildagi radial gradient: tilladan to'q za'faronga.
        background: 'radial-gradient(circle at 35% 30%, #FFD36B, #B36B00)',
      }}>
        {url !== null && !failed ? (
          <img
            src={url}
            alt=""
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="r-title" style={{ fontSize: 27, fontWeight: 700, color: '#FFFFFF' }}>
            {initialsOf(name)}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center" style={{
            background: 'rgba(0,0,0,0.4)',
          }}>
            <span className="animate-spin" style={{
              width: 22, height: 22, borderRadius: 999,
              border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#FFFFFF',
            }} />
          </span>
        )}
      </span>
      <span className="absolute flex items-center justify-center" style={{
        right: -4, bottom: -2, width: 30, height: 30, borderRadius: 999,
        background: '#F2B12B', color: '#14262A', border: '2px solid var(--r-panel)',
      }}>
        <Camera className="w-[15px] h-[15px]" strokeWidth={2} />
      </span>
    </Tag>
  );
}

/** Profil bo'limining Literata sarlavhasi, yonida ixtiyoriy havola. */
export function ProfileHeading({ children, action }: {
  children: React.ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex items-center" style={{ gap: 8, margin: '22px 0 10px' }}>
      <h2 className="r-title flex-1 min-w-0" style={{
        fontSize: 21, fontWeight: 700, color: 'var(--r-text)',
      }}>
        {children}
      </h2>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0"
          style={{
            minWidth: 48, minHeight: 40, padding: '0 6px', border: 0, background: 'transparent',
            color: 'var(--r-primary)', fontSize: 14, fontWeight: 700,
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/** Qatorlarni ushlab turadigan oq karta. */
export function ProfileListCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden" style={{
      borderRadius: 20, background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      {children}
    </div>
  );
}
