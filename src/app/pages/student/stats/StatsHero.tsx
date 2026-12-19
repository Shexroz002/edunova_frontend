import { BookOpen, CheckCircle2, LayoutGrid } from 'lucide-react';
import { formatPercent } from '../../../lib/format';
import { gradeOf } from '../../../lib/registon';

/**
 * Umumiy natija turkuaz panelda — mobil `statistics/widgets/stats_hero.dart`.
 *
 * O'rtacha ball za'faron halqada, bahosi, nechta savol to'g'ri yechilgani,
 * darajalar shkalasi (keyingisiga yetish uchun nima kerakligi bilan) va
 * sessiya, javob hamda fan sanoqlari.
 */

/** Musobaqa sahnasining za'faroni — mobil `DuelStageColors`. */
const RIVAL = '#F2B12B';
const RIVAL_CORAL = '#FF8A7A';
const ME = '#3FD1C2';
const ME_LIGHT = '#A8F0E6';
const ON_ACCENT = '#14262A';

/** Har bir baho qayerdan boshlanadi, so'zi bilan. */
export const STEPS: Array<[number, string]> = [
  [0, 'Kuchsiz'], [40, 'Qoniqarli'], [60, 'Yaxshi'], [80, "A'lo"],
];

/** [percent] dan yuqoridagi baho, eng tepada bo'lsa null. */
export function nextStep(percent: number): [number, string] | null {
  return STEPS.find(([start]) => start > percent) ?? null;
}

/**
 * [correct]/[answered] ni [target]% ga ko'taradigan ketma-ket to'g'ri
 * javoblar soni.
 */
export function toReach(target: number, correct: number, answered: number): number {
  const t = target / 100;
  if (answered === 0 || correct >= t * answered) return 0;
  return Math.ceil((t * answered - correct) / (1 - t));
}

export function StatsHero({
  average, correct, answered, sessions, correctAnswers, subjects, loading = false,
}: {
  /** `analytics/overall/cards` o'rtachasi, 0..100. */
  average: number;
  /** Fanlar bo'yicha yig'ilgan to'g'ri javoblar va berilgan javoblar. */
  correct: number;
  answered: number;
  /** Pastdagi uchta sanoq. */
  sessions: number;
  correctAnswers: number;
  subjects: number;
  loading?: boolean;
}) {
  const percent = loading ? 0 : average;
  const next = nextStep(percent);
  const grade = gradeOf(average).label;
  const need = next === null ? 0 : toReach(next[0], correct, answered);

  return (
    <div
      className="relative overflow-hidden"
      aria-label={loading
        ? "O'rtacha ball yuklanmoqda"
        : `O'rtacha ball ${formatPercent(average)}, ${grade}. ${answered} ta savoldan ${correct} tasi to'g'ri. ${sessions} ta sessiya, ${correctAnswers} ta to'g'ri javob, ${subjects} ta fan`}
      style={{
        borderRadius: 26, background: 'var(--r-panel)', color: 'var(--r-on-panel)', padding: 18,
      }}
    >
      <svg
        aria-hidden="true"
        width="170" height="170" viewBox="0 0 170 170"
        className="absolute pointer-events-none"
        style={{ right: -50, top: -60, color: 'var(--r-on-panel)', opacity: 0.1 }}
      >
        <circle cx="85" cy="85" r="78.2" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="85" cy="85" r="51" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>

      <div className="relative flex items-center" style={{ gap: 16 }}>
        <Ring percent={percent} mark={next?.[0] ?? null} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center" style={{ gap: '4px 8px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: RIVAL }}>O‘rtacha ball</span>
            {!loading && <GradePill percent={average} label={grade} />}
          </div>
          <p style={{ fontSize: 16, lineHeight: 1.35, fontWeight: 700, marginTop: 8 }}>
            {loading ? ' '
              : answered === 0 ? 'Hali savol yechilmagan'
                : `${answered} ta savoldan ${correct} tasi to‘g‘ri`}
          </p>
        </div>
      </div>

      <Scale percent={percent} next={next} need={need} />
      <Counts sessions={sessions} correct={correctAnswers} subjects={subjects} />
    </div>
  );
}

/** O'rtacha za'faron halqada, keyingi baho boshlanadigan joyda oq belgi. */
function Ring({ percent, mark }: { percent: number; mark: number | null }) {
  const size = 96;
  const stroke = 10;
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.min(100, Math.max(0, percent)) / 100;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="var(--r-on-panel)" strokeOpacity={0.16} strokeWidth={stroke}
        />
        {percent > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={RIVAL} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - value)}
          />
        )}
        {mark !== null && (
          // Keyingi daraja boshlanadigan nuqtadagi qisqa chiziqcha.
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke="var(--r-on-panel)" strokeOpacity={0.55} strokeWidth={stroke}
            strokeDasharray={`${circumference * 0.01} ${circumference}`}
            strokeDashoffset={-circumference * (mark / 100) + circumference * 0.005}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="r-title tabular-nums" style={{
          fontSize: 27, fontWeight: 700, lineHeight: 1, color: 'var(--r-on-panel)',
        }}>
          {formatPercent(percent)}
        </span>
        <span style={{ fontSize: 11, color: 'var(--r-on-panel2)', marginTop: 2 }}>o‘rtacha</span>
      </div>
    </div>
  );
}

/** Baho so'zi rangi u bilan birga ko'tariladigan yorliqda. */
function GradePill({ percent, label }: { percent: number; label: string }) {
  const color = percent < 40 ? RIVAL_CORAL : percent < 60 ? RIVAL : ME;
  return (
    <span style={{
      padding: '3px 9px', borderRadius: 999, background: color,
      color: ON_ACCENT, fontSize: 12, fontWeight: 700,
    }}>
      {label}
    </span>
  );
}

/**
 * "Keyingi daraja: Qoniqarli · 40%" har bahoda belgilangan chiziq ustida;
 * keyingisigacha qolgan masofa shtrixlangan.
 */
function Scale({ percent, next, need }: {
  percent: number;
  next: [number, string] | null;
  /** O'sha yerga yetish uchun ketma-ket to'g'ri javoblar. */
  need: number;
}) {
  const at = (value: number) => `${Math.min(100, Math.max(0, value))}%`;

  return (
    <div className="relative" style={{ marginTop: 14 }}>
      {/* Wrap: ikkinchi yarmi "Qoniqarli · 40%" ni ikki qatorga siqish
          o'rniga birinchisining ostiga tushadi. */}
      <div className="flex flex-wrap items-baseline justify-between" style={{ gap: '2px 12px' }}>
        <span style={{ fontSize: 12, color: 'var(--r-on-panel2)' }}>
          {next === null ? 'Eng yuqori daraja' : (
            <>
              Keyingi daraja:{' '}
              <span style={{ fontWeight: 700, color: 'var(--r-on-panel)' }}>
                {next[1]} · {next[0]}%
              </span>
            </>
          )}
        </span>
        {need > 0 && (
          <span style={{ fontSize: 12, fontWeight: 700, color: RIVAL }}>
            ketma-ket ~{need} ta to‘g‘ri
          </span>
        )}
      </div>

      <div className="relative" style={{ height: 16, marginTop: 10 }}>
        <div className="absolute inset-x-0" style={{
          top: 3, height: 10, borderRadius: 5,
          background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
        }} />
        {next !== null && (
          <div className="absolute" style={{
            top: 3, height: 10, left: at(percent),
            width: `calc(${at(next[0])} - ${at(percent)})`,
            // Qolgan masofa za'faron shtrixlar bilan.
            backgroundImage: `repeating-linear-gradient(45deg, ${RIVAL}73 0 2px, transparent 2px 6px)`,
          }} />
        )}
        <div className="absolute" style={{
          top: 3, left: 0, width: at(percent), height: 10,
          background: RIVAL, borderRadius: 5,
        }} />
        {STEPS.slice(1).map(([start]) => {
          const isNext = start === next?.[0];
          return (
            <span
              key={start}
              className="absolute"
              style={{
                left: `calc(${at(start)} - 1px)`, width: 2,
                top: isNext ? 1 : 4, bottom: isNext ? 1 : 4,
                background: 'var(--r-on-panel)', opacity: isNext ? 1 : 0.5, borderRadius: 1,
              }}
            />
          );
        })}
        <span className="absolute" style={{
          left: `calc(${at(percent)} - 8px)`, top: 0, width: 16, height: 16, borderRadius: 999,
          background: '#FFFFFF', border: `3px solid ${RIVAL}`,
        }} />
      </div>

      <div className="relative" style={{ height: 16, marginTop: 6 }}>
        {STEPS.map(([start, word]) => (
          <span
            key={word}
            className="absolute"
            style={{
              left: start === 0 ? 0 : `calc(${at(start)} - 40px)`,
              width: start === 0 ? undefined : 80,
              textAlign: start === 0 ? 'left' : 'center',
              fontSize: 11, color: 'var(--r-on-panel2)',
            }}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Sessiyalar, to'g'ri javoblar va fanlar — uchtasi bitta chiziqda. */
function Counts({ sessions, correct, subjects }: {
  sessions: number;
  correct: number;
  subjects: number;
}) {
  const divider = (
    <span style={{
      width: 1, alignSelf: 'stretch',
      background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
    }} />
  );
  return (
    <div className="relative flex items-stretch" style={{
      padding: '10px 4px', borderRadius: 16, marginTop: 14,
      background: 'color-mix(in srgb, var(--r-on-panel) 10%, transparent)',
    }}>
      <Count icon={<BookOpen className="w-4 h-4" strokeWidth={2} />} tone={RIVAL} value={sessions} label="Sessiya" />
      {divider}
      <Count icon={<CheckCircle2 className="w-4 h-4" strokeWidth={2} />} tone={ME} value={correct} label="To‘g‘ri javob" />
      {divider}
      <Count icon={<LayoutGrid className="w-4 h-4" strokeWidth={2} />} tone={ME_LIGHT} value={subjects} label="Fan" />
    </div>
  );
}

function Count({ icon, tone, value, label }: {
  icon: React.ReactNode;
  tone: string;
  value: number;
  label: string;
}) {
  return (
    <span className="flex-1 min-w-0 flex items-center justify-center" style={{ gap: 7 }}>
      <span className="shrink-0" style={{ color: tone }}>{icon}</span>
      <span className="min-w-0 flex flex-col">
        <span className="r-title tabular-nums" style={{
          fontSize: 18, fontWeight: 700, lineHeight: 1.1, color: 'var(--r-on-panel)',
        }}>
          {value}
        </span>
        <span className="truncate" style={{ fontSize: 11, color: 'var(--r-on-panel2)' }}>{label}</span>
      </span>
    </span>
  );
}
