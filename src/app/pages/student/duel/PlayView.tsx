import { useEffect, useState } from 'react';
import {
  AlertCircle, Crown, Eye, EyeOff, Flame, Heart, PartyPopper, Sparkles, WifiOff, X,
} from 'lucide-react';
import { Frown } from 'lucide-react';
import { MathText, initialsOf } from '../../../components/registon';
import { subjectName } from '../../../lib/subject';
import {
  REACTION_LABELS, displayName, shortName,
  type DuelIntro, type DuelPlayer, type DuelReactionKind,
} from './api';
import {
  REACTION_COOLDOWN_MS, currentQuestion, opponentPositionOf, positionOf, reactionCoolingDown,
  type DuelNoticeKind, type DuelState,
} from './useDuel';
import { STAGE, useNow } from './stage';

/**
 * Poyga — mobil `duel_play_view.dart` va uning `battle/` bo'laklari.
 *
 * Hisob kartasi, savol raqami va vaqt halqasi, savol va javob kartalari,
 * endigina nima bo'lganini aytadigan qator, pastda qadalgan stiker paneli.
 *
 * Javob kartasi server hukm qilguncha "tekshirilmoqda" deydi, so'ng kalit
 * bir lahza ko'rinadi — hukm faqat rangda emas, so'zda ham.
 */

/** Vaqt halqasi qizil bo'ladigan chegara. */
const LOW_AT_SECONDS = 15;

const REACTION_ICONS: Record<DuelReactionKind, typeof Flame> = {
  clap: PartyPopper,
  fire: Flame,
  wow: Sparkles,
  oops: Frown,
  fair: Heart,
};

/** Stiker tugmasining ostidagi so'z — mobil `caption`. */
const REACTION_CAPTIONS: Record<DuelReactionKind, string> = {
  clap: 'Tabrik',
  fire: 'Olov',
  wow: 'Zo‘r',
  oops: 'Afsus',
  fair: 'Hurmat',
};

const REACTION_TONES: Record<DuelReactionKind, string> = {
  clap: 'var(--r-warn)',
  fire: 'var(--r-error)',
  wow: 'var(--r-primary)',
  oops: 'var(--r-warn)',
  fair: 'var(--r-success)',
};

const NOTICE_TEXTS: Record<DuelNoticeKind, (opponent: string) => [string, string]> = {
  opponentAhead: (o) => [`${o} oldinga o‘tdi`, 'Bitta to‘g‘ri javob tenglashtiradi'],
  youAhead: () => ['Siz oldindasiz', 'Tezlikni yo‘qotmang'],
  comeback: () => ['Qaytib keldingiz!', 'Hisob teng — endi hammasi sizning qo‘lingizda'],
  opponentLeft: () => ['Raqib chiqib ketdi', 'Bir daqiqa kutamiz — siz davom eting'],
  opponentBack: (o) => [`${o} qaytdi`, 'Bellashuv davom etadi'],
};

export function PlayView({ state, intro, onAnswer, onReact, onToggleReactions, onLeave }: {
  state: DuelState;
  intro: DuelIntro;
  onAnswer: (option: string) => void;
  onReact: (kind: DuelReactionKind) => void;
  onToggleReactions: () => void;
  onLeave: () => void;
}) {
  const now = useNow(true, 250);
  const leftSeconds = Math.max(0, Math.floor((intro.endsAt.getTime() - now) / 1000));
  const totalMs = Math.max(1, intro.endsAt.getTime() - intro.startsAt.getTime());
  const question = currentQuestion(state);
  const waiting = state.phase === 'waiting' || question === null;
  const position = waiting ? intro.questionCount + 1 : positionOf(state);
  const low = !waiting && leftSeconds <= LOW_AT_SECONDS;

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1" style={{ padding: '12px 16px 24px' }}>
        <Toast notice={state.notice} opponent={shortName(intro.opponent)} />

        <BattleHeader
          me={intro.me}
          opponent={intro.opponent}
          myScore={state.myScore}
          opponentScore={state.opponentScore}
          myDone={state.myResults.length}
          opponentDone={state.opponentResults.length}
          myPosition={position}
          opponentPosition={opponentPositionOf(state)}
          questionCount={intro.questionCount}
          opponentOnline={state.opponentOnline}
        />

        <div style={{ marginTop: 12 }}>
          <BattleClock
            position={waiting ? intro.questionCount : position}
            total={intro.questionCount}
            leftSeconds={leftSeconds}
            fraction={Math.max(0.02, (intro.endsAt.getTime() - now) / totalMs)}
            finished={waiting}
            low={low}
            onLeave={onLeave}
          />
        </div>

        {low && (
          <div className="flex items-center" style={{
            gap: 8, padding: '8px 12px', borderRadius: 12, marginTop: 8,
            background: 'var(--r-err-tint)', color: 'var(--r-error)',
          }} aria-live="polite">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span style={{ fontSize: 13, fontWeight: 600 }}>Vaqt tugayapti — javobni tanlang!</span>
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          {waiting ? (
            <WaitingCard
              opponent={shortName(intro.opponent)}
              position={opponentPositionOf(state)}
              total={intro.questionCount}
            />
          ) : (
            <Question
              state={state}
              question={question}
              onAnswer={onAnswer}
            />
          )}
        </div>
      </div>

      <ReactionBar
        reactedAt={state.reactedAt}
        hidden={state.reactionsHidden}
        reaction={state.reaction}
        opponent={shortName(intro.opponent)}
        onReact={onReact}
        onToggle={onToggleReactions}
      />
    </div>
  );
}

/**
 * Poyga sarlavhasi: ikkala o'yinchi, hisob (yetakchining yarmi to'ldirilgan),
 * kim oldinda ekani so'z bilan, va har biri nechta savolga javob berganini
 * ko'rsatadigan yo'lak. Yetakchi toj va gradient halqa ham kiyadi.
 */
function BattleHeader({
  me, opponent, myScore, opponentScore, myDone, opponentDone,
  myPosition, opponentPosition, questionCount, opponentOnline,
}: {
  me: DuelPlayer;
  opponent: DuelPlayer;
  myScore: number;
  opponentScore: number;
  myDone: number;
  opponentDone: number;
  myPosition: number;
  opponentPosition: number;
  questionCount: number;
  opponentOnline: boolean;
}) {
  const lead = Math.sign(myScore - opponentScore);
  const name = shortName(opponent);
  const [leadText, leadColor] = lead > 0
    ? ['Siz oldindasiz', 'var(--r-primary)']
    : lead < 0 ? [`${name} oldinda`, 'var(--r-warn)'] : ['Hisob teng', 'var(--r-text2)'];
  const place = (position: number) => (position > questionCount ? 'Tugatdi' : `${position}-savolda`);

  return (
    <div
      aria-label={`Siz ${myScore}, ${name} ${opponentScore}. ${leadText}`}
      style={{
        padding: '14px 12px 12px', borderRadius: 24,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        boxShadow: '0 8px 24px color-mix(in srgb, var(--r-primary) 7%, transparent)',
      }}
    >
      <div className="flex items-center">
        <HeaderPlayer player={me} name="Siz" note={place(myPosition)} me leads={lead > 0} />

        <div className="flex flex-col items-center shrink-0" style={{ margin: '0 4px' }}>
          <div className="flex items-center" style={{
            padding: '4px 5px', borderRadius: 16, background: 'var(--r-bg)',
          }}>
            <Score value={myScore} me leads={lead > 0} />
            <span style={{
              padding: '0 4px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
              color: 'var(--r-text2)',
            }}>
              VS
            </span>
            <Score value={opponentScore} me={false} leads={lead < 0} />
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: leadColor, marginTop: 4 }}>
            {leadText}
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 0, opacity: opponentOnline ? 1 : 0.5 }}>
          <HeaderPlayer
            player={opponent}
            name={name}
            note={opponentOnline ? place(opponentPosition) : 'Ulanmagan'}
            me={false}
            leads={lead < 0}
          />
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <Track label="Siz" done={myDone} total={questionCount} me />
      </div>
      <div style={{ marginTop: 8 }}>
        <Track label={name} done={opponentDone} total={questionCount} me={false} />
      </div>
    </div>
  );
}

function HeaderPlayer({ player, name, note, me, leads }: {
  player: DuelPlayer;
  name: string;
  note: string;
  me: boolean;
  leads: boolean;
}) {
  const words = (
    <span className="flex-1 min-w-0 flex flex-col" style={{ alignItems: me ? 'flex-start' : 'flex-end' }}>
      <span className="truncate w-full" style={{
        fontSize: 14, fontWeight: 700, color: 'var(--r-text)', textAlign: me ? 'left' : 'right',
      }}>
        {name}
      </span>
      <span className="truncate w-full" style={{
        fontSize: 11.5, color: 'var(--r-text2)', textAlign: me ? 'left' : 'right',
      }}>
        {note}
      </span>
    </span>
  );
  const avatar = <RingAvatar player={player} me={me} leads={leads} />;

  return (
    <span className="flex-1 min-w-0 flex items-center" style={{
      gap: 8, justifyContent: me ? 'flex-start' : 'flex-end',
    }}>
      {me ? avatar : words}
      {me ? words : avatar}
    </span>
  );
}

function RingAvatar({ player, me, leads }: { player: DuelPlayer; me: boolean; leads: boolean }) {
  const [failed, setFailed] = useState(false);
  const fill = me ? 'var(--r-primary-fill)' : STAGE.rivalDeep;
  const ring = leads
    ? `linear-gradient(135deg, ${STAGE.rival}, ${me ? 'var(--r-primary-fill)' : STAGE.rivalDeep})`
    : undefined;

  return (
    <span className="relative shrink-0" style={{ width: 44, height: 44 }}>
      <span className="flex items-center justify-center w-full h-full" style={{
        borderRadius: 999, padding: 3,
        background: ring ?? (me ? 'var(--r-avatar)' : `${STAGE.rival}66`),
      }}>
        <span className="flex items-center justify-center w-full h-full overflow-hidden" style={{
          borderRadius: 999, background: fill, border: '2px solid var(--r-surface)',
        }}>
          {player.profileImage !== null && !failed ? (
            <img
              src={player.profileImage}
              alt=""
              onError={() => setFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>
              {initialsOf(displayName(player))}
            </span>
          )}
        </span>
      </span>
      {leads && (
        <span className="absolute" style={{ top: -11, left: 11, color: STAGE.rival }}>
          <Crown className="w-[22px] h-[22px]" fill="currentColor" strokeWidth={1.5}
            style={{ filter: 'drop-shadow(0 0 0 var(--r-surface))' }} />
        </span>
      )}
    </span>
  );
}

/** Hisobning bir yarmi: o'sha tomon oldinda bo'lsa to'ldiriladi. */
function Score({ value, me, leads }: { value: number; me: boolean; leads: boolean }) {
  const tone = me ? 'var(--r-primary-fill)' : STAGE.rivalDeep;
  return (
    <span className="flex items-center justify-center tabular-nums" style={{
      minWidth: 34, height: 40, padding: '0 6px', borderRadius: 12,
      background: leads ? tone : 'var(--r-surface)',
      color: leads ? '#FFFFFF' : (me ? 'var(--r-primary)' : 'var(--r-warn)'),
      fontSize: 24, fontWeight: 700,
      transition: 'background 200ms ease-out, color 200ms ease-out',
    }}>
      {value}
    </span>
  );
}

/** "Siz ——●—— 4/20": o'yinchi nechta savolga javob bergani. */
function Track({ label, done, total, me }: {
  label: string;
  done: number;
  total: number;
  me: boolean;
}) {
  const tone = me ? 'var(--r-primary)' : STAGE.rivalDeep;
  const fraction = total === 0 ? 0 : Math.min(1, done / total);

  return (
    <div className="flex items-center" style={{ gap: 8 }}>
      <span className="truncate" style={{
        width: 52, fontSize: 11, fontWeight: 600,
        color: me ? 'var(--r-primary)' : 'var(--r-warn)',
      }}>
        {label}
      </span>
      <span className="relative flex-1" style={{ height: 14 }}>
        <span className="absolute" style={{
          left: 0, right: 0, top: 4, height: 6, borderRadius: 3,
          background: me ? 'var(--r-tint)' : 'var(--r-acc-tint)',
        }} />
        <span className="absolute" style={{
          left: 0, top: 4, width: `${fraction * 100}%`, height: 6, borderRadius: 3,
          background: tone, transition: 'width 250ms ease-out',
        }} />
        <span className="absolute" style={{
          left: `calc(${fraction * 100}% - 7px)`, top: 0, width: 14, height: 14,
          borderRadius: 999, background: 'var(--r-surface)', border: `3px solid ${tone}`,
          transition: 'left 250ms ease-out',
        }} />
      </span>
      <span className="tabular-nums text-right" style={{
        width: 36, fontSize: 11, fontWeight: 600, color: 'var(--r-text2)',
      }}>
        {done}/{total}
      </span>
    </div>
  );
}

/**
 * "Savol 4 / 20" har savolga bitta bo'lak ustida, o'ngda vaqt halqasi va
 * chapda chiqish yo'li.
 */
function BattleClock({ position, total, leftSeconds, fraction, finished, low, onLeave }: {
  position: number;
  total: number;
  leftSeconds: number;
  fraction: number;
  finished: boolean;
  low: boolean;
  onLeave: () => void;
}) {
  const clock = `${Math.floor(leftSeconds / 60)}:${String(leftSeconds % 60).padStart(2, '0')}`;
  const done = finished ? total : position - 1;
  const size = 64;
  const stroke = 5;
  const radius = (size - (size * 10) / 64) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex items-center" style={{ gap: 12 }}>
      <button
        type="button"
        aria-label="Chiqish"
        onClick={onLeave}
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44, height: 44, borderRadius: 'var(--r-radius-btn)', border: 0,
          background: 'transparent', color: 'var(--r-text2)',
        }}
      >
        <X className="w-5 h-5" strokeWidth={2.2} />
      </button>

      <div className="flex-1 min-w-0">
        <p className="r-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
          {finished ? 'Hammasini yechdingiz' : (
            <>
              Savol <span style={{ color: 'var(--r-primary)' }}>{position}</span>
              <span style={{ color: 'var(--r-text2)' }}> / {total}</span>
            </>
          )}
        </p>
        {/* Har savolga bitta bo'lak. */}
        <div className="flex" style={{ gap: 3, marginTop: 7 }}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className="flex-1"
              style={{
                height: 5, borderRadius: 3,
                background: i < done ? 'var(--r-primary)'
                  : i === done ? 'color-mix(in srgb, var(--r-primary) 45%, transparent)'
                    : 'var(--r-border)',
              }}
            />
          ))}
        </div>
      </div>

      <div
        className={`relative shrink-0${low ? ' duel-beat' : ''}`}
        aria-label={`Qolgan vaqt ${Math.floor(leftSeconds / 60)} daqiqa ${leftSeconds % 60} soniya`}
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={radius}
            fill={low ? 'var(--r-err-tint)' : 'var(--r-surface)'}
            stroke="var(--r-border)" strokeWidth={stroke} />
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={low ? 'var(--r-error)' : 'var(--r-primary)'}
            strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.min(1, Math.max(0, fraction)))}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center tabular-nums" style={{
          fontSize: 13, fontWeight: 700, color: low ? 'var(--r-error)' : 'var(--r-text)',
        }}>
          {clock}
        </span>
      </div>
    </div>
  );
}

/** Savol kartasi va javob kartalari. */
function Question({ state, question, onAnswer }: {
  state: DuelState;
  question: NonNullable<ReturnType<typeof currentQuestion>>;
  onAnswer: (option: string) => void;
}) {
  const { reveal, pending } = state;
  const locked = reveal !== null || pending !== null;
  const subject = question.subject?.trim() ? question.subject : state.subjectName;
  const topic = question.topic?.trim();

  return (
    <div className="flex flex-col" style={{ gap: 12 }}>
      <div style={{
        padding: 18, borderRadius: 24,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        boxShadow: '0 1px 2px color-mix(in srgb, var(--r-text) 5%, transparent)',
      }}>
        <div className="flex flex-wrap" style={{ gap: 6 }}>
          <Tag background="var(--r-tint)" color="var(--r-primary)">{subjectName(subject)}</Tag>
          {topic && <Tag background="var(--r-acc-tint)" color="var(--r-warn)">{topic}</Tag>}
        </div>
        <div style={{ marginTop: 12 }}>
          <MathText
            text={question.text}
            style={{ fontSize: 19, lineHeight: 1.5, fontWeight: 600, color: 'var(--r-text)' }}
          />
        </div>
        {question.tableMarkdown?.trim() && (
          <pre className="overflow-x-auto" style={{
            margin: '12px 0 0', padding: '12px 14px', borderRadius: 'var(--r-radius-card)',
            background: 'var(--r-bg)', color: 'var(--r-text2)',
            fontFamily: 'ui-monospace, monospace', fontSize: 12.5, lineHeight: 1.7,
          }}>
            {question.tableMarkdown}
          </pre>
        )}
        {question.imageUrls.map((url) => (
          <img
            key={url}
            src={url}
            alt=""
            className="w-full object-contain"
            style={{
              marginTop: 12, borderRadius: 'var(--r-radius-card)',
              border: '1px solid var(--r-border)', maxHeight: 280,
            }}
          />
        ))}
      </div>

      {question.options.map((option, index) => {
        const mine = option.label === (reveal?.selected ?? pending);
        const optionState = reveal !== null
          ? (option.label === reveal.correctOption ? 'correct'
            : option.label === reveal.selected ? 'wrong' : 'faded')
          : pending !== null
            ? (option.label === pending ? 'sent' : 'faded')
            : 'idle';
        return (
          <BattleOption
            key={`${option.label}-${index}`}
            index={index}
            label={option.label}
            text={option.text}
            state={optionState}
            mine={mine}
            onClick={locked ? undefined : () => onAnswer(option.label)}
          />
        );
      })}

      <Feedback state={state} />
    </div>
  );
}

function Tag({ background, color, children }: {
  background: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <span style={{
      padding: '4px 10px', borderRadius: 999, background, color, fontSize: 12, fontWeight: 600,
    }}>
      {children}
    </span>
  );
}

type OptionState = 'idle' | 'sent' | 'correct' | 'wrong' | 'faded';

/**
 * Bellashuvning bitta javobi: rangli kvadratdagi harf, variant matni va
 * hukm qilingach so'z bilan belgi — hech qachon faqat rang bilan emas.
 */
function BattleOption({ index, label, text, state, mine, onClick }: {
  /** 0 dan boshlangan o'rin — harfning rangini shu tanlaydi. */
  index: number;
  label: string;
  text: string;
  state: OptionState;
  mine: boolean;
  onClick?: () => void;
}) {
  const tints: Array<[string, string]> = [
    ['var(--r-tint)', 'var(--r-primary)'],
    ['var(--r-acc-tint)', 'var(--r-warn)'],
    ['var(--r-err-tint)', 'var(--r-error)'],
    ['color-mix(in srgb, var(--r-success) 12%, transparent)', 'var(--r-success)'],
  ];
  const [letterBg, letterFg] = tints[index % tints.length];

  const look = {
    sent: {
      border: 'var(--r-primary)', width: 2, bg: 'var(--r-tint)',
      square: 'var(--r-primary-fill)', squareText: '#FFFFFF',
    },
    correct: {
      border: 'var(--r-success)', width: 2,
      bg: 'color-mix(in srgb, var(--r-success) 10%, transparent)',
      square: 'var(--r-success)', squareText: 'var(--r-surface)',
    },
    wrong: {
      border: 'var(--r-error)', width: 2, bg: 'var(--r-err-tint)',
      square: 'var(--r-error)', squareText: 'var(--r-surface)',
    },
    idle: {
      border: 'var(--r-border)', width: 1.5, bg: 'var(--r-surface)',
      square: letterBg, squareText: letterFg,
    },
    faded: {
      border: 'var(--r-border)', width: 1.5, bg: 'var(--r-surface)',
      square: letterBg, squareText: letterFg,
    },
  }[state];

  const mark = state === 'correct'
    ? (mine ? 'To‘g‘ri · +1' : 'To‘g‘ri javob')
    : state === 'wrong' ? 'Sizniki' : null;
  const markColor = state === 'correct' ? 'var(--r-success)' : 'var(--r-error)';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      aria-label={`${label} variant${mark === null ? '' : `, ${mark}`}`}
      className="w-full flex items-center text-left"
      style={{
        gap: 14, minHeight: 58, padding: '8px 14px 8px 8px', borderRadius: 18,
        background: look.bg, border: `${look.width}px solid ${look.border}`,
        opacity: state === 'faded' ? 0.45 : 1,
        boxShadow: state === 'sent'
          ? '0 6px 16px color-mix(in srgb, var(--r-primary) 18%, transparent)'
          : 'none',
        transition: 'background 200ms ease-out, border-color 200ms ease-out, opacity 200ms ease-out',
      }}
    >
      <span className="flex items-center justify-center shrink-0" style={{
        width: 42, height: 42, borderRadius: 13,
        background: look.square, color: look.squareText, fontSize: 16, fontWeight: 700,
        transition: 'background 200ms ease-out',
      }}>
        {label}
      </span>
      <span className="flex-1 min-w-0" style={{
        fontSize: 17, lineHeight: 1.35, fontWeight: 500, color: 'var(--r-text)',
      }}>
        <MathText text={text} />
      </span>
      {state === 'sent' && (
        <span className="shrink-0 animate-spin" style={{
          width: 20, height: 20, borderRadius: 999,
          border: '3px solid color-mix(in srgb, var(--r-primary) 25%, transparent)',
          borderTopColor: 'var(--r-primary)',
        }} />
      )}
      {mark !== null && (
        <span className="shrink-0" style={{ fontSize: 12, fontWeight: 700, color: markColor }}>
          {mark}
        </span>
      )}
    </Tag>
  );
}

/** Endigina nima bo'lgani, so'z bilan: yuborildi, to'g'ri (kim oldinda), xato. */
function Feedback({ state }: { state: DuelState }) {
  const { reveal, pending } = state;

  if (reveal === null) {
    if (pending === null) return null;
    return (
      <Line background="var(--r-tint)" color="var(--r-primary)">
        Javob yuborildi — tekshirilmoqda…
      </Line>
    );
  }

  if (reveal.selected === reveal.correctOption) {
    const diff = Math.sign(state.myScore - state.opponentScore);
    const lead = diff > 0 ? ' — siz oldindasiz.' : diff === 0 ? ' — hisob teng.' : '';
    return (
      <Line
        background="color-mix(in srgb, var(--r-success) 12%, transparent)"
        color="var(--r-success)"
      >
        Barakalla! +1 ball{lead}
      </Line>
    );
  }

  return (
    <Line background="var(--r-err-tint)" color="var(--r-error)">
      Bu safar xato. To‘g‘ri javob: {reveal.correctOption}. Keyingisida olasiz!
    </Line>
  );
}

function Line({ background, color, children }: {
  background: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div aria-live="polite" style={{
      padding: '10px 12px', borderRadius: 14, background, color,
      fontSize: 13, fontWeight: 600,
    }}>
      {children}
    </div>
  );
}

/** O'quvchi hammasini yechib bo'lgach ko'rsatiladi. */
function WaitingCard({ opponent, position, total }: {
  opponent: string;
  position: number;
  total: number;
}) {
  return (
    <div className="flex flex-col items-center text-center" style={{
      padding: '28px 16px', borderRadius: 24,
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      <span className="flex items-center justify-center" style={{
        width: 36, height: 36, color: 'var(--r-primary)',
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 22h14M5 2h14M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
        </svg>
      </span>
      <p className="r-title" style={{
        fontSize: 18, fontWeight: 700, color: 'var(--r-text)', marginTop: 10,
      }}>
        Siz tugatdingiz
      </p>
      <p style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 4 }}>
        {position > total
          ? `${opponent} ham tugatdi — natija hisoblanmoqda`
          : `${opponent} hozir ${position}-savolda. Natija u tugatganda chiqadi.`}
      </p>
    </div>
  );
}

/** Yetakchilik qo'ldan qo'lga o'tganda chiqadigan qisqa xabar. */
function Toast({ notice, opponent }: {
  notice: { kind: DuelNoticeKind; id: number } | null;
  opponent: string;
}) {
  const [shown, setShown] = useState<{ kind: DuelNoticeKind; id: number } | null>(null);

  useEffect(() => {
    if (notice === null) return undefined;
    setShown(notice);
    const timer = window.setTimeout(() => setShown(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (shown === null) return null;
  const [title, line] = NOTICE_TEXTS[shown.kind](opponent);

  return (
    <div aria-live="polite" className="duel-bubble" style={{
      padding: '10px 14px', borderRadius: 14, marginBottom: 12,
      background: 'var(--r-acc-tint)',
      border: '1px solid color-mix(in srgb, var(--r-warn) 25%, transparent)',
    }}>
      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--r-warn)' }}>{title}</p>
      <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>{line}</p>
    </div>
  );
}

/**
 * "RAQIBGA REAKSIYA": beshta stiker o'z so'zi bilan va ularni yashiradigan
 * tugma, poyga ostida qadalgan.
 *
 * Yuborilgandan keyin o'sha stiker "Yuborildi" bo'lib turadi va sovish
 * tugaguncha hech narsa ketmaydi — serverning o'zi tashlab yuborardi.
 */
function ReactionBar({ reactedAt, hidden, reaction, opponent, onReact, onToggle }: {
  reactedAt: Date | null;
  hidden: boolean;
  reaction: { kind: DuelReactionKind; mine: boolean; id: number } | null;
  opponent: string;
  onReact: (kind: DuelReactionKind) => void;
  onToggle: () => void;
}) {
  const now = useNow(true, 250);
  const cooling = reactionCoolingDown(reactedAt, new Date(now));
  const wait = reactedAt === null ? 0
    : Math.max(0, Math.ceil((REACTION_COOLDOWN_MS - (now - reactedAt.getTime())) / 1000));
  const [sent, setSent] = useState<DuelReactionKind | null>(null);

  return (
    <div className="sticky bottom-0" style={{
      padding: '10px 12px 12px', background: 'var(--r-surface)',
      borderTop: '1px solid var(--r-border)',
    }}>
      {/* Eng so'nggi stiker, yuboruvchisi tomonida. */}
      {reaction !== null && !hidden && (
        <div
          key={reaction.id}
          className="flex duel-bubble"
          style={{ justifyContent: reaction.mine ? 'flex-start' : 'flex-end', marginBottom: 8 }}
        >
          <span className="flex items-center" style={{
            gap: 6, padding: '6px 12px', borderRadius: 999,
            background: 'var(--r-bg)', border: '1px solid var(--r-border)',
            color: REACTION_TONES[reaction.kind], fontSize: 13, fontWeight: 600,
          }}>
            {(() => {
              const Icon = REACTION_ICONS[reaction.kind];
              return <Icon className="w-4 h-4" strokeWidth={2} />;
            })()}
            {reaction.mine ? 'Siz' : opponent}: {REACTION_LABELS[reaction.kind]}
          </span>
        </div>
      )}

      <div className="flex items-center" style={{ gap: 8, padding: '0 4px' }}>
        <span style={{
          fontSize: 11, fontWeight: 600, letterSpacing: 0.4, color: 'var(--r-text2)',
        }}>
          RAQIBGA REAKSIYA
        </span>
        {!hidden && (
          <span className="flex-1 truncate text-right" style={{
            fontSize: 11, color: 'var(--r-text2)',
          }}>
            {cooling ? `Keyingisi ${wait} soniyadan so‘ng` : 'Bir bosishda yuboriladi'}
          </span>
        )}
      </div>

      <div className="flex items-stretch" style={{ gap: 6, height: 54, marginTop: 6 }}>
        {hidden ? (
          <span className="flex-1 flex items-center" style={{
            paddingLeft: 6, fontSize: 13, color: 'var(--r-text2)',
          }}>
            Reaksiyalar yashirilgan — diqqat savolda
          </span>
        ) : (
          (Object.keys(REACTION_LABELS) as DuelReactionKind[]).map((kind) => {
            const Icon = REACTION_ICONS[kind];
            const justSent = cooling && kind === sent;
            const tone = REACTION_TONES[kind];
            return (
              <button
                key={kind}
                type="button"
                disabled={cooling}
                aria-label={justSent
                  ? `${REACTION_CAPTIONS[kind]}: yuborildi`
                  : `${REACTION_CAPTIONS[kind]} reaksiyasini yuborish`}
                onClick={() => { setSent(kind); onReact(kind); }}
                className="flex-1 flex flex-col items-center justify-center"
                style={{
                  gap: 3, borderRadius: 14,
                  background: justSent ? 'var(--r-tint)' : `color-mix(in srgb, ${tone} 12%, transparent)`,
                  border: `1px solid ${justSent ? 'var(--r-border)' : 'transparent'}`,
                  color: justSent ? 'var(--r-text2)' : tone,
                  opacity: justSent ? 0.45 : cooling ? 0.5 : 1,
                }}
              >
                <Icon className="w-5 h-5" strokeWidth={2} />
                <span className="truncate" style={{ fontSize: 10, fontWeight: 700 }}>
                  {justSent ? 'Yuborildi' : REACTION_CAPTIONS[kind]}
                </span>
              </button>
            );
          })
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-pressed={hidden}
          aria-label={hidden ? 'Reaksiyalarni ko‘rsatish' : 'Reaksiyalarni yashirish'}
          className="flex flex-col items-center justify-center shrink-0"
          style={{
            width: 54, gap: 3, borderRadius: 14,
            background: 'var(--r-bg)', border: '1px solid var(--r-border)',
            color: 'var(--r-text2)',
          }}
        >
          {hidden
            ? <EyeOff className="w-5 h-5" strokeWidth={2} />
            : <Eye className="w-5 h-5" strokeWidth={2} />}
          <span style={{ fontSize: 10, fontWeight: 700 }}>{hidden ? 'Ko‘rsat' : 'Yashir'}</span>
        </button>
      </div>
    </div>
  );
}

/** Socket uzilgan; kontroller allaqachon qayta ulanmoqda. */
export function OfflinePill() {
  return (
    <span className="flex items-center shrink-0" style={{
      gap: 6, height: 28, padding: '0 10px', borderRadius: 999,
      background: 'color-mix(in srgb, var(--r-warn) 12%, transparent)',
      border: '1px solid color-mix(in srgb, var(--r-warn) 30%, transparent)',
      color: 'var(--r-warn)', fontSize: 11.5, fontWeight: 700,
    }}>
      <WifiOff className="w-[13px] h-[13px]" strokeWidth={2.2} />
      Qayta ulanmoqda
    </span>
  );
}
