import { useState } from 'react';

/**
 * Foydalanuvchi avatari — mobil `core/widgets/brand.dart` dagi `UserAvatar`.
 *
 * Rasm bo'lmasa (yoki yuklanmasa) ism bosh harflari oltita rangdan birida
 * chiziladi. DIQQAT: mobil rangni Dart'ning `String.hashCode` idan oladi —
 * u JS da takrorlanmaydi, shuning uchun bu yerda `registon_colors.dart` dagi
 * `codeUnits` hashi ishlatiladi. Ranglar to'plami o'sha, lekin bir ism ikki
 * ilovada boshqa rang olishi mumkin.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

const PALETTE = ['#6366F1', '#22C55E', '#F59E0B', '#3B82F6', '#EC4899', '#14B8A6'];

export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0x7fffffff;
  }
  return PALETTE[hash % PALETTE.length];
}

/** Ismdan ikkitagacha bosh harf: "Shehroz Toshpo'latov" → "ST". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const second = parts.length > 1 ? parts[1][0] : '';
  return (parts[0][0] + second).toUpperCase();
}

/** Nisbiy yo'lni backend manziliga ulaydi; bo'sh bo'lsa null. */
export function resolveMediaUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (/^https?:\/\//.test(value)) return value;
  return `${API_BASE_URL}${value.startsWith('/') ? '' : '/'}${value}`;
}

export function UserAvatar({
  name, imageUrl, size = 40,
}: {
  name: string;
  imageUrl?: string | null;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const color = avatarColor(name);
  const url = resolveMediaUrl(imageUrl);

  if (!url || failed) {
    return (
      <span
        aria-hidden="true"
        className="flex items-center justify-center shrink-0"
        style={{
          width: size, height: size, borderRadius: 999,
          background: `color-mix(in srgb, ${color} 20%, transparent)`,
          color, fontWeight: 700, fontSize: size * 0.36,
        }}
      >
        {initialsOf(name)}
      </span>
    );
  }

  return (
    <img
      src={url}
      alt=""
      onError={() => setFailed(true)}
      className="shrink-0 object-cover"
      style={{ width: size, height: size, borderRadius: 999 }}
    />
  );
}
