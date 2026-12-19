import { ClipboardCheck, Crown, Shield, Swords, Trophy } from 'lucide-react';
import { useState } from 'react';
import { initialsOf } from '../../../components/registon';
import { displayName, shortName, type DuelPlayer, type DuelResult } from './api';
import { STAGE } from './stage';

/**
 * Bellashuvning oxiri — mobil `duel_result_view.dart`, kanvasdagi
 * `BattleNatija`.
 *
 * Nurlar ustidagi nishon (g'alabada konfetti), kim yutgani so'z bilan,
 * g'olibning toji va har tomonning ulushi bo'lingan chiziq, so'ng "Yangi
 * raqib", xatolar va chiqish.
 */

/** Konfetti bo'laklari: o'rin, o'lcham, rang, davomiylik. */
const CONFETTI = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${-((i * 53) % 120)}px`,
  width: 6 + (i % 3) * 2,
  height: 10 + (i % 2) * 4,
  color: [STAGE.rival, STAGE.me, STAGE.rivalCoral, STAGE.meDeep, STAGE.trophyDeep][i % 5],
  duration: `${3.2 + (i % 4) * 0.6}s`,
  delay: `${-(i * 0.4)}s`,
}));

export function ResultView({
  result, me, opponent, questionCount, onReview, onAgain, onClose,
}: {
  result: DuelResult;
  me: DuelPlayer;
  opponent: DuelPlayer;
  questionCount: number;
  onReview: () => void;
  onAgain: () => void;
  onClose: () => void;
}) {
  const win = result.outcome === 'win';
  const loss = result.outcome === 'loss';
  const name = shortName(opponent);
  const diff = Math.abs(result.myScore - result.opponentScore);

  const [title, titleColor] = win
    ? ['G‘alaba!', 'var(--r-warn)']
    : loss ? [`Bu safar ${name}`, 'var(--r-text)'] : ['Durang', 'var(--r-text)'];

  /*
    Teng hisobda ham g'alaba bo'lishi mumkin — kim oldin yetgani hal qiladi.
    Mobil bu holatda "0 ta savol ko'proq topdingiz" deb yozadi, bu esa
    ma'nosiz; mag'lubiyat tomonidagi to'g'ri gapning oynasi qo'yilgan.
  */
  const line = win
    ? (diff === 0
      ? 'Teng hisob, lekin siz oldinroq yetdingiz!'
      : `${name}dan ${diff} ta savol ko‘proq topdingiz`)
    : loss
      ? (diff === 0
        ? 'Teng hisob, lekin u oldinroq yetdi — keyingisida tezroq bo‘ling!'
        : `${diff <= 3 ? 'Atigi ' : ''}${diff} ta savol farq — keyingi bellashuvda qasos oling!`)
      : 'Ikkingiz ham bir xil natija';

  const reason = result.reason === 'timeout' ? 'Vaqt tugadi'
    : result.reason === 'abandoned' ? 'Raqib qaytmadi'
      : result.reason === 'interrupted'
        ? 'Bellashuv uzilib qoldi — saqlangan javoblar hisoblandi'
        : null;

  const mistakes = questionCount - result.myScore;
  const glow = win ? `${STAGE.rival}4D` : `${STAGE.me}2E`;

  return (
    <div className="relative flex-1 flex flex-col" style={{ padding: '0 18px 30px' }}>
      <span aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{
        background: `radial-gradient(90% 40% at 50% 18%, ${glow}, transparent 70%)`,
      }} />

      {win && (
        <div aria-hidden="true" className="absolute overflow-hidden pointer-events-none" style={{
          left: 0, right: 0, top: 0, height: 420,
        }}>
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              className="absolute duel-confetti"
              style={{
                left: piece.left, top: piece.top,
                width: piece.width, height: piece.height, borderRadius: 2,
                background: piece.color,
                animationDuration: piece.duration,
                animationDelay: piece.delay,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative flex flex-col items-center" style={{ paddingTop: 40, marginTop: 'auto' }}>
        <Badge win={win} />

        <h1 className="r-title text-center" style={{
          fontSize: 34, fontWeight: 700, color: titleColor, margin: '12px 0 0',
        }}>
          {title}
        </h1>
        <p className="text-center" style={{
          fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)', padding: '8px 6px 0',
        }}>
          {line}
        </p>
        {reason !== null && (
          <p className="text-center" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 4 }}>
            {reason}
          </p>
        )}
      </div>

      <div className="relative" style={{ marginTop: 28 }}>
        <Scoreboard
          result={result}
          me={me}
          opponent={opponent}
          questionCount={questionCount}
        />
      </div>

      {result.myBestStreak > 1 && (
        <p className="relative text-center" style={{
          fontSize: 13, fontWeight: 600, color: 'var(--r-primary)', marginTop: 10,
        }}>
          Ketma-ket {result.myBestStreak} ta to‘g‘ri{result.newRecord ? ' · yangi rekord!' : ''}
        </p>
      )}

      <div className="relative flex flex-col" style={{ gap: 10, marginTop: 'auto', paddingTop: 24 }}>
        <button
          type="button"
          onClick={onAgain}
          className="flex items-center justify-center"
          style={{
            gap: 10, height: 56, borderRadius: 16, border: 0,
            background: 'var(--r-accent)', color: 'var(--r-on-accent)',
            fontSize: 17, fontWeight: 700,
          }}
        >
          <Swords className="w-5 h-5" strokeWidth={2} />
          Yangi raqib
        </button>

        {mistakes > 0 && (
          <button
            type="button"
            onClick={onReview}
            className="flex items-center justify-center"
            style={{
              gap: 8, height: 52, borderRadius: 16,
              background: 'var(--r-surface)', border: '1.5px solid var(--r-outline)',
              color: 'var(--r-text)', fontSize: 15, fontWeight: 700,
            }}
          >
            <ClipboardCheck className="w-[18px] h-[18px]" strokeWidth={2} />
            {mistakes} ta xatoni ko‘rish
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{
            height: 44, border: 0, background: 'transparent',
            color: 'var(--r-text2)', fontSize: 15, fontWeight: 600,
          }}
        >
          Chiqish
        </button>
      </div>
    </div>
  );
}

/**
 * Natijaning tepasidagi katta nishon: g'alabada tilla kubok, aks holda
 * turkuaz qalqon, sekin aylanayotgan nurlar ustida chiqib keladi.
 */
function Badge({ win }: { win: boolean }) {
  const ray = win ? `${STAGE.rival}59` : `${STAGE.me}2E`;
  return (
    <div className="relative" style={{ width: 136, height: 136 }}>
      <span
        aria-hidden="true"
        className="absolute duel-rays"
        style={{
          left: '50%', top: '50%', width: 272, height: 272, marginLeft: -136, marginTop: -136,
          borderRadius: 999,
          background: `repeating-conic-gradient(${ray} 0deg 8deg, transparent 8deg 24deg)`,
          WebkitMask: 'radial-gradient(circle, #000 30%, transparent 70%)',
          mask: 'radial-gradient(circle, #000 30%, transparent 70%)',
        }}
      />
      <span className="relative flex items-center justify-center duel-pop" style={{
        width: 136, height: 136, borderRadius: 40,
        background: win
          ? `linear-gradient(145deg, ${STAGE.trophyLight}, ${STAGE.trophyDeep})`
          : `linear-gradient(145deg, ${STAGE.meFace}, #0B3D3A)`,
        boxShadow: win
          ? `0 0 0 6px ${STAGE.rival}38, 0 12px 40px ${STAGE.rival}73`
          : `0 0 0 6px ${STAGE.me}29, 0 12px 40px rgba(0,0,0,0.3)`,
      }}>
        {win
          ? <Trophy className="w-[60px] h-[60px]" strokeWidth={1.7} style={{ color: STAGE.trophyInk }} />
          : <Shield className="w-14 h-14" strokeWidth={1.8} style={{ color: STAGE.meInk }} />}
      </span>
    </div>
  );
}

/**
 * Ikkala o'yinchi, yirik raqamlardagi hisob "20 savoldan" ustida, g'olibning
 * toji va har tomonning to'g'ri javoblardagi ulushiga bo'lingan chiziq.
 */
function Scoreboard({ result, me, opponent, questionCount }: {
  result: DuelResult;
  me: DuelPlayer;
  opponent: DuelPlayer;
  questionCount: number;
}) {
  const mine = result.myScore;
  const theirs = result.opponentScore;
  const total = mine + theirs;
  const share = total === 0 ? 0.5 : mine / total;

  return (
    <div
      aria-label={`Siz ${mine}, ${shortName(opponent)} ${theirs}, ${questionCount} savoldan`}
      style={{
        padding: 16, borderRadius: 24,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}
    >
      <div className="flex items-center justify-between">
        <Side player={me} label="Siz" me crown={result.outcome === 'win'} />

        <div className="flex flex-col items-center">
          <span className="r-title tabular-nums whitespace-nowrap" style={{
            fontSize: 36, fontWeight: 700,
          }}>
            <span style={{ color: result.outcome === 'win' ? 'var(--r-primary)' : 'var(--r-text)' }}>
              {mine}
            </span>
            <span style={{ color: 'var(--r-text2)', padding: '0 6px' }}>:</span>
            <span style={{ color: result.outcome === 'loss' ? 'var(--r-warn)' : 'var(--r-text)' }}>
              {theirs}
            </span>
          </span>
          <span style={{ fontSize: 12, color: 'var(--r-text2)', marginTop: 2 }}>
            {questionCount} savoldan
          </span>
        </div>

        <Side
          player={opponent}
          label={shortName(opponent)}
          me={false}
          crown={result.outcome === 'loss'}
        />
      </div>

      {/* Arqon tortish chizig'i: har tomonning ulushi. */}
      <div aria-hidden="true" className="flex overflow-hidden" style={{
        gap: 3, height: 10, borderRadius: 5, marginTop: 14,
      }}>
        <span style={{ width: `${share * 100}%`, background: STAGE.me }} />
        <span style={{ flex: 1, background: STAGE.rival }} />
      </div>
    </div>
  );
}

function Side({ player, label, me, crown }: {
  player: DuelPlayer;
  label: string;
  me: boolean;
  crown: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-col items-center" style={{ gap: 6, width: 64 }}>
      <span className="relative flex items-center justify-center overflow-visible" style={{
        width: 48, height: 48, borderRadius: 999,
        background: me ? STAGE.meDeep : STAGE.rivalFace,
        border: `2px solid ${me ? STAGE.me : STAGE.rival}`,
      }}>
        {player.profileImage !== null && !failed ? (
          <img
            src={player.profileImage}
            alt=""
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
            style={{ borderRadius: 999 }}
          />
        ) : (
          <span className="r-title" style={{ fontSize: 17, fontWeight: 700, color: '#FFFFFF' }}>
            {initialsOf(displayName(player))}
          </span>
        )}
        {crown && (
          <Crown
            className="absolute w-[22px] h-[22px]"
            style={{ top: -14, left: 13, color: STAGE.rival }}
            fill="currentColor"
            strokeWidth={1.5}
          />
        )}
      </span>
      <span className="truncate w-full text-center" style={{
        fontSize: 13, fontWeight: 700, color: 'var(--r-text)',
      }}>
        {label}
      </span>
    </div>
  );
}
