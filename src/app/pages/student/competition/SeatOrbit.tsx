import { Check, Clock, Crown, Plus } from 'lucide-react';
import { initialsOf, resolveMediaUrl } from '../../../components/registon';
import { avatarHue } from '../../../lib/registon';
import { displayNameOf, type SessionParticipant } from './api';

/**
 * Xonadagilar tayyorlik halqasi atrofida — mobil
 * `competition/presentation/widgets/lobby/seat_orbit.dart`.
 *
 * Bor odamlarning hammasi orbitada o'tiradi; yashil halqa va belgi ulangan
 * ("Tayyor" — xona socketiga ulanishning o'zi o'quvchini tayyor qiladi),
 * kulrangi hali emas. Xona egasi toj kiyadi va unga punktirli "Taklif
 * qilish" o'rindig'i tegadi. [MAX_SEATS] dan ortig'i "+N" bo'lib yig'iladi.
 */

/** Orbitada chiziladigan o'rinlar, taklif o'rindig'i bilan birga. */
export const MAX_SEATS = 8;

export function SeatOrbit({ present, currentUserId, onInvite }: {
  /** Hali xonadagi qatnashchilar. */
  present: SessionParticipant[];
  currentUserId: number | null;
  /** Faqat xona egasi: bo'sh o'rindiq taklif varag'ini ochadi. */
  onInvite?: () => void;
}) {
  const ready = present.filter((p) => p.status === 'ready').length;
  const invite = Boolean(onInvite);
  const room = MAX_SEATS - (invite ? 1 : 0);
  const crowded = present.length > room;
  const shown = crowded ? present.slice(0, room - 1) : present;

  const seats: React.ReactNode[] = [
    ...shown.map((p) => (
      <Seat key={`seat-${p.userId}`} participant={p} me={p.userId === currentUserId} />
    )),
    ...(crowded ? [<More key="more" count={present.length - shown.length} />] : []),
    ...(invite ? [<InviteSeat key="invite" onClick={onInvite!} />] : []),
  ];

  const side = 300;
  const radius = side * 0.393;

  return (
    <div
      className="relative mx-auto"
      aria-label={`Ishtirokchilar: ${ready} kishi tayyor, jami ${present.length}`}
      style={{ width: side, height: side, maxWidth: '100%' }}
    >
      {/* Tashqi halqa va punktirli ichki halqa. */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${side} ${side}`}
        className="absolute inset-0 pointer-events-none"
        style={{ color: 'var(--r-primary)' }}
      >
        <circle
          cx={side / 2} cy={side / 2} r={side / 2 - 1}
          fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth="1"
        />
        <circle
          cx={side / 2} cy={side / 2} r={side * 0.35}
          fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth="1"
          strokeDasharray="6 6"
        />
      </svg>

      <div className="absolute" style={{
        left: side / 2 - side * 0.197, top: side / 2 - side * 0.197,
      }}>
        <ReadyRing ready={ready} total={present.length} size={side * 0.393} />
      </div>

      {seats.map((seat, index) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(seats.length, 2);
        const width = 84;
        return (
          <div
            key={index}
            className="absolute flex flex-col items-center"
            style={{
              left: side / 2 + radius * Math.cos(angle) - width / 2,
              top: side / 2 + radius * Math.sin(angle) - 52 / 2 - 8,
              width,
            }}
          >
            {seat}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Tayyorlar ulushi bilan to'ladigan halqa ichida "5/6 tayyor": kimdir
 * yetishmasa za'faron, hamma kirgach yashil.
 */
function ReadyRing({ ready, total, size }: { ready: number; total: number; size: number }) {
  const all = total > 0 && ready === total;
  const stroke = (size * 8) / 118;
  const radius = (size - stroke) / 2 - (size * 5) / 118;
  const circumference = 2 * Math.PI * radius;
  const value = total === 0 ? 0 : ready / total;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="var(--r-surface)" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="var(--r-border)" strokeWidth={stroke}
        />
        {value > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={all ? 'var(--r-success)' : '#F2B12B'}
            strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.min(1, value))}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="r-title tabular-nums" style={{
          fontSize: size * 0.2, fontWeight: 700, color: 'var(--r-primary)',
        }}>
          {ready}
          <span style={{ fontSize: size * 0.12, color: 'var(--r-text2)' }}>/{total}</span>
        </span>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--r-text2)' }}>tayyor</span>
      </div>
    </div>
  );
}

/**
 * Bitta odam: rasmi tayyorlik halqasida, xona egasida toj, burchagida belgi
 * yoki soat, ostida ismi va qayerdaligi.
 */
function Seat({ participant: p, me }: { participant: SessionParticipant; me: boolean }) {
  const avatar = 52;
  const ready = p.status === 'ready';
  const name = me ? 'Siz' : (p.firstName?.trim() ? p.firstName.trim() : displayNameOf(p));
  const [state, stateColor] = p.isHost
    ? ['Xona egasi', 'var(--r-warn)']
    : ready ? ['Tayyor', 'var(--r-success)'] : ['Kutilmoqda…', 'var(--r-text2)'];
  const url = resolveMediaUrl(p.profileImage);

  return (
    <div className="flex flex-col items-center" aria-label={`${name}, ${state}`}>
      <span className="relative" style={{ width: avatar, height: avatar }}>
        <span className="flex items-center justify-center w-full h-full" style={{
          borderRadius: 999, padding: 3, background: ready ? 'var(--r-success)' : 'var(--r-border)',
        }}>
          <span className="flex items-center justify-center w-full h-full overflow-hidden" style={{
            borderRadius: 999,
            background: me ? 'var(--r-primary-fill)' : avatarHue(displayNameOf(p)),
            border: '3px solid var(--r-bg)',
          }}>
            {url === null ? (
              <span style={{
                fontSize: avatar * 0.28, fontWeight: 700, color: '#FFFFFF',
              }}>
                {initialsOf(displayNameOf(p))}
              </span>
            ) : (
              <img src={url} alt="" className="w-full h-full object-cover" />
            )}
          </span>
        </span>

        {p.isHost && (
          <span className="absolute flex items-center justify-center" style={{
            top: -12, left: avatar / 2 - 11, width: 22, height: 22,
            color: '#F2B12B',
          }}>
            <Crown className="w-[18px] h-[18px]" fill="currentColor" strokeWidth={1.5} />
          </span>
        )}

        <span className="absolute flex items-center justify-center" style={{
          right: -2, bottom: -2, width: 22, height: 22, borderRadius: 999,
          background: ready ? 'var(--r-success)' : 'var(--r-text2)',
          color: 'var(--r-surface)', border: '2px solid var(--r-bg)',
        }}>
          {ready
            ? <Check className="w-3 h-3" strokeWidth={3} />
            : <Clock className="w-3 h-3" strokeWidth={2.4} />}
        </span>
      </span>

      <span className="truncate w-full text-center" style={{
        fontSize: 12, fontWeight: 700, color: 'var(--r-text)', marginTop: 5,
      }}>
        {name}
      </span>
      <span className="truncate w-full text-center" style={{
        fontSize: 10, fontWeight: 600, color: stateColor,
      }}>
        {state}
      </span>
    </div>
  );
}

/** "+3": orbitaga sig'magan odamlar. */
function More({ count }: { count: number }) {
  const avatar = 52;
  return (
    <div className="flex flex-col items-center" aria-label={`Yana ${count} kishi`}>
      <span className="flex items-center justify-center r-title" style={{
        width: avatar, height: avatar, borderRadius: 999,
        background: 'var(--r-tint)', color: 'var(--r-primary)',
        fontSize: avatar * 0.3, fontWeight: 700,
      }}>
        +{count}
      </span>
      <span style={{ fontSize: 11, color: 'var(--r-text2)', marginTop: 5 }}>yana</span>
    </div>
  );
}

/** Xona egasining bo'sh o'rindig'i: punktirli doira va plyus. */
function InviteSeat({ onClick }: { onClick: () => void }) {
  const avatar = 52;
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={onClick}
        aria-label="Do‘stni taklif qilish"
        className="flex items-center justify-center"
        style={{
          width: avatar, height: avatar, borderRadius: 999,
          background: 'var(--r-surface)', border: '1.5px dashed var(--r-outline)',
          color: 'var(--r-primary)',
        }}
      >
        <Plus className="w-[22px] h-[22px]" strokeWidth={2.2} />
      </button>
      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--r-primary)', marginTop: 5 }}>
        Taklif qilish
      </span>
    </div>
  );
}
