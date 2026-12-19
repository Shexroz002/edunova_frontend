import { useEffect, useRef, useState } from 'react';
import { initialsOf } from '../../../components/registon';

/**
 * Bellashuv sahnasining umumiy qismlari — mobil `duel/presentation/widgets/`
 * ichidagi `vs/vs_player.dart`, `search_radar.dart` va `vs/vs_background.dart`.
 */

/** Musobaqa sahnasining ranglari — mobil `DuelStageColors`. */
export const STAGE = {
  me: '#3FD1C2',
  meDeep: '#0F6B6B',
  meLight: '#A8F0E6',
  meFace: '#145C57',
  meFaceDark: '#082826',
  meInk: '#E3FBF7',
  rival: '#F2B12B',
  rivalCoral: '#FF8A7A',
  rivalDeep: '#B36B00',
  rivalFace: '#6B4A12',
  rivalFaceDark: '#2A1C06',
  rivalInk: '#FFF3D9',
  trophyLight: '#FFD36B',
  trophyDeep: '#E0A11B',
  trophyCup: '#FFE3A3',
  trophyInk: '#1B1A12',
  onAccent: '#14262A',
} as const;

/**
 * O'yinchining qorong'i sahnadagi rasmi: nur, turkuaz (o'quvchi) yoki
 * za'faron (raqib) halqa va surat yoki bosh harflar.
 */
export function StageAvatar({ name, imageUrl, me, size }: {
  name: string;
  imageUrl: string | null;
  me: boolean;
  size: number;
}) {
  const [failed, setFailed] = useState(false);
  const glow = me ? STAGE.me : STAGE.rival;
  const ring = me
    ? `conic-gradient(from 200deg, ${STAGE.me}, ${STAGE.meDeep}, ${STAGE.meLight}, ${STAGE.me})`
    : `conic-gradient(from 20deg, ${STAGE.rival}, ${STAGE.rivalCoral}, ${STAGE.rivalDeep}, ${STAGE.rival})`;
  const face = me
    ? `radial-gradient(circle at 35% 30%, ${STAGE.meFace}, ${STAGE.meFaceDark} 70%)`
    : `radial-gradient(circle at 35% 30%, ${STAGE.rivalFace}, ${STAGE.rivalFaceDark} 70%)`;

  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {/* Atrofdagi nur. */}
      <span className="absolute pointer-events-none" style={{
        inset: -18, borderRadius: 999,
        background: `radial-gradient(circle, ${glow}${me ? '73' : '80'} 0%, ${glow}00 70%)`,
      }} />
      <span className="relative flex items-center justify-center w-full h-full" style={{
        borderRadius: 999, padding: 4, background: ring,
      }}>
        <span className="flex items-center justify-center w-full h-full overflow-hidden" style={{
          borderRadius: 999, background: face,
          border: '4px solid var(--r-bg)',
        }}>
          {imageUrl !== null && !failed ? (
            <img
              src={imageUrl}
              alt=""
              onError={() => setFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="r-title" style={{
              fontSize: size * 0.27, fontWeight: 700,
              color: me ? STAGE.meInk : STAGE.rivalInk,
            }}>
              {initialsOf(name)}
            </span>
          )}
        </span>
      </span>
    </span>
  );
}

/** "VS" burilgan oq kvadratda, turkuazdan za'faronga o'tuvchi chekka bilan. */
export function VsBadge({ size }: { size: number }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{
      width: size, height: size,
    }}>
      <span className="absolute" style={{
        width: size * 0.72, height: size * 0.72,
        transform: 'rotate(45deg)',
        borderRadius: size * 0.29,
        padding: 5,
        background: `linear-gradient(135deg, ${STAGE.me}, var(--r-surface), ${STAGE.rival})`,
        boxShadow: `0 0 40px ${STAGE.rival}8C`,
      }}>
        <span className="block w-full h-full" style={{
          background: 'var(--r-surface)', borderRadius: size * 0.25,
        }} />
      </span>
      <span className="relative r-title" style={{
        fontSize: size * 0.35, fontWeight: 700, color: 'var(--r-primary)',
        textShadow: `0 0 14px ${STAGE.rival}99`,
      }}>
        VS
      </span>
    </span>
  );
}

/**
 * Hamma narsa ortidagi VS sahnasi: chapdan turkuaz, o'ngdan za'faron nur va
 * sekin ko'tariladigan nuqtalar.
 */
export function VsBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <span className="absolute inset-0" style={{ background: 'var(--r-bg)' }} />
      <span className="absolute inset-0" style={{
        background: `radial-gradient(circle at 0% 38%, ${STAGE.me}4D 0%, ${STAGE.me}00 60%)`,
      }} />
      <span className="absolute inset-0" style={{
        background: `radial-gradient(circle at 100% 62%, ${STAGE.rival}52 0%, ${STAGE.rival}00 60%)`,
      }} />
      {DOTS.map(([x, y, size], index) => (
        <span
          key={index}
          className="absolute rounded-full duel-drift"
          style={{
            left: `${x}%`, top: `${y}%`, width: size, height: size,
            background: index % 2 === 0 ? `${STAGE.me}66` : `${STAGE.rival}66`,
            animationDuration: `${5 + (index % 4)}s`,
            animationDelay: `${index * 0.4}s`,
          }}
        />
      ))}
    </div>
  );
}

/** O'n to'rtta nuqta: x va y foizda, o'lchami. */
const DOTS: Array<[number, number, number]> = [
  [8, 12, 4], [22, 30, 3], [84, 18, 5], [70, 9, 3], [12, 64, 3],
  [90, 48, 4], [48, 22, 2], [34, 80, 4], [60, 88, 3], [94, 76, 3],
  [6, 42, 2], [52, 58, 3], [76, 66, 2], [28, 50, 2],
];

/** Qidiruv sahnasining orqa foni: tosh rang va radar ortidagi turkuaz nur. */
export function SearchBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
      <span className="absolute inset-0" style={{ background: 'var(--r-bg)' }} />
      <span className="absolute inset-0" style={{
        background: `radial-gradient(circle at 50% 34%, ${STAGE.me}38 0%, ${STAGE.me}00 70%)`,
      }} />
    </div>
  );
}

/** Navbatdagi boshqalarning "?" belgilari qayerda turishi (markazdan radiusda). */
const BLIPS: Array<[number, number]> = [[-0.75, -0.55], [0.7, 0.45], [0.55, -0.7], [-0.6, 0.65]];

/**
 * O'quvchi aylanayotgan radar markazida, navbatdagi har bir boshqa o'quvchi
 * uchun za'faron "?" bilan (to'rttagacha) — mobil `search_radar.dart`.
 */
export function SearchRadar({ name, imageUrl, others, side }: {
  name: string;
  imageUrl: string | null;
  others: number;
  side: number;
}) {
  const avatar = Math.min(104, Math.max(56, side * 0.35));
  const blip = Math.min(40, Math.max(28, side * 0.13));
  const radius = side / 2;

  return (
    <div className="relative" style={{ width: side, height: side }}>
      {/* Aylanadigan nur: faqat shu qatlam harakatlanadi. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full duel-sweep"
        style={{
          background: `conic-gradient(from -90deg, ${STAGE.me}00 0%, ${STAGE.me}00 80%, ${STAGE.me}59 99.4%, var(--r-primary)99 100%)`,
        }}
      />
      {/* Uchta halqa. */}
      {[1, 0.707, 0.44].map((f, i) => (
        <span
          key={f}
          aria-hidden="true"
          className="absolute rounded-full"
          style={{
            left: radius - (radius * f), top: radius - (radius * f),
            width: radius * f * 2, height: radius * f * 2,
            border: `1px solid color-mix(in srgb, var(--r-primary) ${[16, 22, 30][i]}%, transparent)`,
          }}
        />
      ))}
      {/* Markazdan chiqadigan ikki to'lqin. */}
      {[0, 1].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute rounded-full duel-pulse"
          style={{
            left: 0, top: 0, width: side, height: side,
            border: '2px solid color-mix(in srgb, var(--r-primary) 35%, transparent)',
            animationDelay: `${i * 1.3}s`,
          }}
        />
      ))}

      {BLIPS.slice(0, Math.max(0, others)).map(([dx, dy], i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute flex items-center justify-center r-title duel-blip"
          style={{
            left: radius + dx * radius - blip / 2,
            top: radius + dy * radius - blip / 2,
            width: blip, height: blip, borderRadius: 999,
            background: 'var(--r-acc-tint)', border: `2px solid ${STAGE.rival}`,
            color: 'var(--r-warn)', fontSize: blip * 0.36, fontWeight: 700,
            animationDelay: `${i * 0.42 * 2.6}s`,
          }}
        >
          ?
        </span>
      ))}

      <span className="absolute" style={{
        left: radius - avatar / 2, top: radius - avatar / 2,
      }}>
        <StageAvatar name={name} imageUrl={imageUrl} me size={avatar} />
      </span>
    </div>
  );
}

/** Soniyada bir necha marta qayta chizish uchun oddiy soat. */
export function useNow(active: boolean, everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!active) return undefined;
    timer.current = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer.current);
  }, [active, everyMs]);

  return now;
}
