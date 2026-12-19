import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { formatMinutes } from '../../../lib/format';
import { subjectStyle } from '../../../lib/subject';
import type { RoomInfo } from './api';

/**
 * Kutish xonasining boshidagi turkuaz karta — mobil
 * `competition/presentation/widgets/lobby/room_card.dart`.
 *
 * Test va uning ma'lumotlari, "Musobaqa" yorlig'i, so'ng punktirli qutidagi
 * kod va nusxa tugmasi, yonida za'faron ulashish tugmasi.
 */

/** Web ulashish varag'idagi matnning o'zi. */
export function shareText(info: RoomInfo): string {
  return `Musobaqa kodingiz: ${info.joinCode}\n`
    + `Men sizni "${info.quizName ?? 'Test'}" testiga taklif qilaman!`;
}

/** "Fizika · 5 ta savol · 30 daqiqa", sessiyada yo'g'ini tashlab. */
export function roomFacts(info: RoomInfo): string {
  return [
    info.subjectName?.trim() ? info.subjectName : null,
    `${info.questionsCount} ta savol`,
    info.durationMinutes === null ? null : formatMinutes(info.durationMinutes),
  ].filter(Boolean).join(' · ');
}

export function RoomCard({ info }: { info: RoomInfo }) {
  const [copied, setCopied] = useState(false);
  const reset = useRef<number | undefined>(undefined);
  const Icon = subjectStyle(info.subjectName).icon;

  useEffect(() => () => window.clearTimeout(reset.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(info.joinCode);
    } catch {
      // Clipboard yopiq bo'lsa kod ko'rinib turibdi — qo'lda ko'chiriladi.
      return;
    }
    setCopied(true);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const share = async () => {
    const text = shareText(info);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Foydalanuvchi bekor qildi yoki ulashish yo'q — nusxaga tushamiz.
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(reset.current);
      reset.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Hech biri ishlamasa ham kod ekranda turibdi.
    }
  };

  return (
    <div className="relative overflow-hidden" style={{
      borderRadius: 24, background: 'var(--r-panel)', color: 'var(--r-on-panel)', padding: 16,
    }}>
      {/* Burchakdagi ikki xira sakkiz burchakli Registon yulduzi. */}
      <svg
        aria-hidden="true"
        width="150" height="150" viewBox="0 0 100 100"
        className="absolute pointer-events-none"
        style={{ right: -40, top: -50, color: 'var(--r-on-panel)', opacity: 0.12 }}
      >
        {[1, 0.61].map((scale) => (
          <polygon
            key={scale}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8 / scale}
            points={[
              [50, 4], [61, 39], [96, 50], [61, 61], [50, 96], [39, 61], [4, 50], [39, 39],
            ].map(([x, y]) => `${50 + (x - 50) * scale},${50 + (y - 50) * scale}`).join(' ')}
          />
        ))}
      </svg>

      <div className="relative flex items-start" style={{ gap: 12 }}>
        <span className="flex items-center justify-center shrink-0" style={{
          width: 46, height: 46, borderRadius: 14,
          background: 'color-mix(in srgb, var(--r-on-panel) 16%, transparent)', color: '#F2B12B',
        }}>
          <Icon className="w-[22px] h-[22px]" strokeWidth={2} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="line-clamp-2" style={{ fontSize: 16, lineHeight: 1.25, fontWeight: 700 }}>
            {info.quizName ?? 'Test'}
          </p>
          <p style={{ fontSize: 12, color: 'var(--r-on-panel2)', marginTop: 3 }}>{roomFacts(info)}</p>
        </div>
        <span className="shrink-0" style={{
          padding: '4px 9px', borderRadius: 999,
          background: '#F2B12B', color: 'var(--r-on-accent)', fontSize: 11, fontWeight: 700,
        }}>
          Musobaqa
        </span>
      </div>

      <div className="relative flex items-center" style={{ gap: 8, marginTop: 12 }}>
        <div className="flex-1 min-w-0 flex items-center" style={{
          height: 46, padding: '0 6px 0 12px', borderRadius: 14,
          background: 'color-mix(in srgb, var(--r-on-panel) 12%, transparent)',
          border: '1.5px dashed color-mix(in srgb, var(--r-on-panel) 40%, transparent)',
        }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--r-on-panel2)' }}>KOD</span>
          <span
            className="r-title flex-1 min-w-0 truncate"
            aria-label={`Kod ${info.joinCode.split('').join(' ')}`}
            style={{ fontSize: 18, fontWeight: 700, letterSpacing: 3, marginLeft: 10 }}
          >
            {info.joinCode}
          </span>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Kod nusxalandi' : 'Kodni nusxalash'}
            className="flex items-center shrink-0"
            style={{
              gap: 5, minHeight: 34, minWidth: 44, padding: '0 10px', borderRadius: 10, border: 0,
              background: 'var(--r-surface)', color: 'var(--r-primary)',
              fontSize: 12, fontWeight: 700,
            }}
          >
            {copied
              ? <Check className="w-[14px] h-[14px]" strokeWidth={2.6} />
              : <Copy className="w-[14px] h-[14px]" strokeWidth={2} />}
            {copied ? 'Nusxalandi' : 'Nusxa'}
          </button>
        </div>

        <button
          type="button"
          onClick={share}
          aria-label="Taklif havolasini ulashish"
          className="flex items-center justify-center shrink-0"
          style={{
            width: 46, height: 46, borderRadius: 14, border: 0,
            background: '#F2B12B', color: 'var(--r-on-accent)',
          }}
        >
          <Share2 className="w-5 h-5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
