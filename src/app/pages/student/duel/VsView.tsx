import { DUEL_RECORDS_SHOWN } from '../../../lib/features';
import { displayName, shortName, type DuelIntro, type DuelPlayer } from './api';
import { STAGE, StageAvatar, VsBackground, VsBadge, useNow } from './stage';

/**
 * "Raqib topildi" — mobil `duel_vs_view.dart`, kanvasdagi `BattleIntro`.
 *
 * Sahna: o'quvchi chapdan, raqib o'ngdan sirg'alib kiradi, orasiga "VS"
 * zarb bilan tushadi — to'lqin va chaqnash bilan — so'ng server boshlaydigan
 * lahzagacha sanoq. Kirish 2.7 soniya, serverning olti soniyalik sanog'i
 * ichida; harakat kamaytirilgan bo'lsa hammasi joyida turadi.
 */

export function VsView({ intro }: { intro: DuelIntro }) {
  const now = useNow(true, 100);
  const leftMs = Math.max(0, intro.startsAt.getTime() - now);
  const seconds = Math.ceil(leftMs / 1000);
  // Halqa ko'ringanida qolgan vaqt bo'yicha bo'shaydi.
  const total = Math.max(1000, intro.endsAt.getTime() - intro.startsAt.getTime() > 0
    ? intro.startsAt.getTime() - (intro.startsAt.getTime() - 6000)
    : 6000);
  const fraction = Math.min(1, Math.max(0, leftMs / total));

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden" style={{ padding: '6px 22px 24px' }}>
      <VsBackground />

      {/* Sahnani kesib o'tuvchi yorug' chiziq. */}
      <span aria-hidden="true" className="absolute duel-strike" style={{
        left: -40, right: -40, top: '47%', height: 2,
        transform: 'rotate(-24deg)',
        background: `linear-gradient(90deg, ${STAGE.me}00, ${STAGE.me} 30%, ${STAGE.meDeep} 50%, ${STAGE.rival} 70%, ${STAGE.rival}00)`,
        boxShadow: `0 0 14px ${STAGE.meDeep}59`,
      }} />
      {/* Zarbdagi chaqnash. */}
      <span aria-hidden="true" className="absolute inset-0 duel-flash pointer-events-none" style={{
        background: STAGE.rival, opacity: 0,
      }} />

      <div className="relative flex flex-col items-center" style={{ gap: 10, paddingTop: 8 }}>
        <span style={{
          padding: '6px 12px', borderRadius: 999,
          background: 'var(--r-acc-tint)',
          border: `1px solid color-mix(in srgb, ${STAGE.rival} 60%, transparent)`,
          color: 'var(--r-warn)', fontSize: 11, fontWeight: 700, letterSpacing: 2.4,
        }}>
          1V1 QUIZ BATTLE
        </span>
        <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>Bilimlar bellashuvi</span>
      </div>

      {/* Ikki o'yinchi diagonal: o'quvchi tepa-chapda, raqib past-o'ngda. */}
      <div
        className="relative flex-1"
        aria-label={`${displayName(intro.me)} va ${displayName(intro.opponent)} — bellashuv boshlanmoqda`}
        style={{ minHeight: 400, marginTop: 16 }}
      >
        <div className="absolute" style={{ left: 0, top: 0, maxWidth: '62%' }}>
          <Player player={intro.me} me />
        </div>

        <div className="absolute flex items-center justify-center" style={{
          left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        }}>
          {/* Zarbdan tarqaladigan to'lqin. */}
          <span aria-hidden="true" className="absolute rounded-full duel-shock" style={{
            width: 120, height: 120,
            border: `2px solid color-mix(in srgb, ${STAGE.meDeep} 60%, transparent)`,
          }} />
          <span className="duel-strike">
            <VsBadge size={96} />
          </span>
        </div>

        <div className="absolute" style={{ right: 0, bottom: 0, maxWidth: '62%' }}>
          <Player player={intro.opponent} me={false} />
        </div>
      </div>

      {/* Serverning boshlanishiga sanoq. */}
      <div className="relative flex flex-col items-center duel-bottom" style={{ gap: 12, marginTop: 16 }}>
        <span style={{
          fontSize: 13, fontWeight: 600, letterSpacing: 2.6, color: 'var(--r-text)',
        }}>
          BELLASHUV BOSHLANMOQDA
        </span>

        <Dial fraction={fraction} seconds={seconds} />

        <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>Omad tilaymiz!</span>
      </div>
    </div>
  );
}

/**
 * Sahnaning bir tomoni: nurli avatar halqasi, "PLAYER 01", katta harflardagi
 * ism va ostida haqiqiy hisob.
 */
function Player({ player, me }: { player: DuelPlayer; me: boolean }) {
  // "42-maktab · 3 g'alaba", birinchisidan oldin "birinchi bellashuv".
  // Statistika yashirilganda faqat maktab qoladi (mobil `vs_player.dart`).
  const record = [
    player.schoolName?.trim() ? player.schoolName.trim() : null,
    DUEL_RECORDS_SHOWN
      ? (player.games === 0 ? 'birinchi bellashuv' : `${player.wins} g‘alaba`)
      : null,
  ].filter(Boolean).join(' · ');

  const labels = (
    <div
      className="flex flex-col duel-names"
      style={{ gap: 4, alignItems: me ? 'flex-start' : 'flex-end', padding: me ? '0 0 0 4px' : '0 4px 0 0' }}
    >
      <span style={{
        fontSize: 10, fontWeight: 600, letterSpacing: 2,
        color: me ? 'var(--r-primary)' : 'var(--r-warn)',
      }}>
        {me ? 'PLAYER 01' : 'PLAYER 02'}
      </span>
      <span className="r-title truncate" style={{
        fontSize: 26, fontWeight: 700, lineHeight: 1.05, letterSpacing: 0.5, color: 'var(--r-text)',
      }}>
        {shortName(player).toUpperCase()}
      </span>
      <span className="truncate" style={{ fontSize: 12, color: 'var(--r-text2)' }}>{record}</span>
    </div>
  );

  const avatar = (
    <span className={me ? 'duel-in-left' : 'duel-in-right'} style={{ display: 'inline-block' }}>
      <StageAvatar
        name={displayName(player)}
        imageUrl={player.profileImage}
        me={me}
        size={132}
      />
    </span>
  );

  return (
    <div className="flex flex-col" style={{ gap: 14, alignItems: me ? 'flex-start' : 'flex-end' }}>
      {me ? labels : avatar}
      {me ? avatar : labels}
    </div>
  );
}

/** Za'faron sanoq halqasi, ichida soniyalar (nolda "START!"). */
function Dial({ fraction, seconds }: { fraction: number; seconds: number }) {
  const size = 92;
  const stroke = (size * 5) / 104;
  const radius = (size - (size * 16) / 104) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="relative"
      aria-live="polite"
      aria-label={seconds > 0 ? `Boshlanishiga ${seconds} soniya` : 'Boshlandi'}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="var(--r-surface)"
          stroke="var(--r-border)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={STAGE.rival} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 100ms linear' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center r-title" style={{
        fontSize: seconds > 0 ? size * 0.43 : 15,
        fontWeight: 700,
        color: seconds > 0 ? 'var(--r-text)' : 'var(--r-warn)',
      }}>
        {seconds > 0 ? seconds : 'START!'}
      </span>
    </div>
  );
}
