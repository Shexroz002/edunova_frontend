import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Flag, MessageCircle, Sparkles, ThumbsUp, TrendingUp,
} from 'lucide-react';
import { Content, EmptyState, ErrorBanner, LoadingView } from '../../../components/registon';
import { subjectName } from '../../../lib/subject';
import { StartTestSheet } from '../tests/StartTestSheet';
import { AdviceBlock } from './AdviceBlock';
import { StatsHero } from './StatsHero';
import { SubjectCards } from './SubjectCards';
import { WeeklyChart, weeklySummary } from './WeeklyChart';
import {
  EMPTY_OVERALL, fetchOverall, fetchRecommendation, fetchSubjectStats, fetchWeeklyActivity,
  mergedSubjects, recommendationIsEmpty,
  type DailyActivity, type OverallStats, type Recommendation, type SubjectStats,
} from './api';

/**
 * O'quvchi statistikasi — mobil `statistics/statistics_screen.dart`.
 *
 * Turkuaz panelda umumiy natija, oxirgi yetti kun, fanlar eng kuchsizidan
 * boshlab va tavsiyalar.
 *
 * Webning ikki raqami o'ylab topilgan edi: `Jami XP` = `sessiyalar × 39`,
 * haftalik grafik esa qattiq yozilgan `[4,7,3,8,5,2,6]`. XP kartasi olib
 * tashlandi, grafik esa sessiya tarixidan hisoblanadi (`CLAUDE.md` 1 va
 * 3-qarorlari). Har bir fan kartasi va fan nomini aytgan har tavsiya o'sha
 * fanda test boshlaydi.
 */

/** Qatorlar imlolar bo'yicha birlashtiriladi va eng kuchsizidan tartiblanadi. */
function orderedSubjects(rows: SubjectStats[]): SubjectStats[] {
  return mergedSubjects(rows).sort((a, b) => a.percent - b.percent);
}

export function StudentStatisticsPage() {
  const [overall, setOverall] = useState<OverallStats | null>(null);
  const [subjects, setSubjects] = useState<SubjectStats[] | null>(null);
  const [subjectsError, setSubjectsError] = useState<string | null>(null);
  const [week, setWeek] = useState<DailyActivity[] | null>(null);
  const [weekError, setWeekError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<Recommendation | null>(null);
  const [hint, setHint] = useState(false);
  const [practise, setPractise] = useState<string | null>(null);

  const load = useCallback(() => {
    setSubjectsError(null);
    setWeekError(null);
    fetchSubjectStats().then(setSubjects).catch((err: unknown) => {
      setSubjects([]);
      setSubjectsError(err instanceof Error ? err.message : "Fanlarni yuklab bo'lmadi");
    });
    // Panel va tavsiyalar jim yiqiladi: ularsiz ham sahifa o'qiladi.
    fetchOverall().then(setOverall).catch(() => setOverall(EMPTY_OVERALL));
    fetchWeeklyActivity().then(setWeek).catch((err: unknown) => {
      setWeekError(err instanceof Error ? err.message : "Faollikni yuklab bo'lmadi");
    });
    fetchRecommendation().then(setAdvice).catch(() => setAdvice(null));
  }, []);

  useEffect(load, [load]);

  const rows = useMemo(() => orderedSubjects(subjects ?? []), [subjects]);
  const blank = subjects !== null && rows.length === 0 && subjectsError === null;

  // Hali hech narsa yechilmagan — sahifaning har bloki bo'sh chiqardi.
  if (blank) {
    return (
      <Content maxWidth={760} className="py-6">
        <EmptyState
          icon={<BarChart3 className="w-8 h-8" strokeWidth={1.8} />}
          title="Statistika hali bo‘sh"
          message="Birinchi testni ishlang — haftalik faolligingiz, fanlar bo‘yicha natijalar va tavsiyalar shundan keyin paydo bo‘ladi."
          action={{ label: 'Test ishlash', onClick: () => setPractise('') }}
        />
        <StartTestSheet
          open={practise !== null}
          subject={practise || null}
          onClose={() => setPractise(null)}
        />
      </Content>
    );
  }

  const weakest = rows.length === 0 ? null : rows[0].subject;

  return (
    <Content maxWidth={760} className="py-4 pb-10">
      <h1 className="r-title" style={{
        fontSize: 24, fontWeight: 700, color: 'var(--r-text)', minHeight: 48, marginBottom: 4,
      }}>
        Statistika
      </h1>

      <StatsHero
        loading={overall === null}
        average={overall?.averagePercent ?? 0}
        correct={rows.reduce((sum, row) => sum + row.correct, 0)}
        answered={rows.reduce((sum, row) => sum + row.total, 0)}
        sessions={overall?.totalSessions ?? 0}
        correctAnswers={overall?.correctAnswers ?? 0}
        subjects={rows.length}
      />

      <Heading
        text="Haftalik faollik"
        subtitle={week === null ? undefined : weeklySummary(week)}
        trailing={(
          <>
            <span style={{
              padding: '5px 10px', borderRadius: 999, background: 'var(--r-tint)',
              color: 'var(--r-primary)', fontSize: 12, fontWeight: 700,
            }}>
              7 kun
            </span>
            {week !== null && (
              <button
                type="button"
                aria-label="Haftalik maslahat"
                aria-expanded={hint}
                onClick={() => setHint((value) => !value)}
                className="relative flex items-center justify-center shrink-0"
                style={{
                  width: 44, height: 44, borderRadius: 14, border: 0,
                  background: hint ? 'var(--r-accent)' : 'var(--r-acc-tint)',
                  color: hint ? 'var(--r-on-accent)' : 'var(--r-warn)',
                }}
              >
                <Flag className="w-5 h-5" strokeWidth={2} />
                {!hint && (
                  <span className="absolute" style={{
                    top: 8, right: 8, width: 8, height: 8, borderRadius: 999,
                    background: 'var(--r-error)', border: '2px solid var(--r-acc-tint)',
                  }} />
                )}
              </button>
            )}
          </>
        )}
      />

      <div style={{
        padding: 14, borderRadius: 22,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        {weekError ? (
          <ErrorBanner>{weekError}</ErrorBanner>
        ) : week === null ? (
          <div style={{ height: 200 }}><LoadingView /></div>
        ) : (
          <WeeklyChart days={week} showHint={hint} />
        )}
      </div>

      <Heading text="Fanlar bo‘yicha" subtitle="Eng past natijadan boshlab" />
      {subjectsError ? (
        <ErrorBanner>{subjectsError}</ErrorBanner>
      ) : subjects === null ? (
        <LoadingView />
      ) : (
        <SubjectCards subjects={rows} onPractise={setPractise} />
      )}

      {advice && !recommendationIsEmpty(advice) && (
        <Advice advice={advice} weakest={weakest} onPractise={setPractise} />
      )}

      <StartTestSheet
        open={practise !== null}
        subject={practise || null}
        onClose={() => setPractise(null)}
      />
    </Content>
  );
}

/** Literata sarlavha, ikkinchi qatori va yonidagi narsalar. */
function Heading({ text, subtitle, leading, trailing }: {
  text: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-end" style={{ gap: 10, margin: '22px 0 12px' }}>
      {leading}
      <div className="flex-1 min-w-0">
        <h2 className="r-title" style={{ fontSize: 21, fontWeight: 700, color: 'var(--r-text)' }}>
          {text}
        </h2>
        {subtitle && (
          <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 3 }}>{subtitle}</p>
        )}
      </div>
      {trailing && <div className="flex items-center shrink-0" style={{ gap: 8 }}>{trailing}</div>}
    </div>
  );
}

/** AI nishoni ostidagi tavsiyalar; "yaxshilash" bloki o'zi ochiq turadi. */
function Advice({ advice, weakest, onPractise }: {
  advice: Recommendation;
  /** "Yaxshilash" va "keyingi maqsad" bloklari gapirayotgan fan. */
  weakest: string | null;
  onPractise: (subject: string) => void;
}) {
  const start = weakest === null ? undefined : () => onPractise(weakest);
  const name = subjectName(weakest);

  return (
    <>
      <Heading
        text={advice.title}
        subtitle={advice.subtitle || undefined}
        leading={<AiBadge />}
      />

      <div className="flex flex-col" style={{ gap: 10 }}>
        {advice.strongSides && (
          <AdviceBlock
            block={advice.strongSides}
            tone="var(--r-success)"
            fill="color-mix(in srgb, var(--r-success) 8%, transparent)"
            icon={<ThumbsUp className="w-[18px] h-[18px]" strokeWidth={2} />}
          />
        )}
        {advice.improvement && (
          <AdviceBlock
            block={advice.improvement}
            tone="var(--r-warn)"
            fill="var(--r-acc-tint)"
            icon={<TrendingUp className="w-[18px] h-[18px]" strokeWidth={2} />}
            initiallyOpen
            // Tavsiya fan nomini aytadi; o'quvchini butun test ro'yxatiga
            // yuborish uni qaytadan izlashga majbur qilardi.
            actionLabel={start ? `${name} bo‘yicha mashq` : undefined}
            onAction={start}
            actionFill="var(--r-accent)"
            actionInk="var(--r-on-accent)"
          />
        )}
        {advice.nextGoal && (
          <AdviceBlock
            block={advice.nextGoal}
            tone="var(--r-primary)"
            fill="var(--r-tint)"
            icon={<Flag className="w-[18px] h-[18px]" strokeWidth={2} />}
            actionLabel={start ? 'Testni boshlash' : undefined}
            onAction={start}
            actionFill="var(--r-primary-fill)"
            actionInk="#FFFFFF"
          />
        )}
      </div>
    </>
  );
}

/** Suhbat pufagi va za'faron uchqunli turkuaz plita. */
function AiBadge() {
  return (
    <span className="relative flex items-center justify-center shrink-0" style={{
      width: 44, height: 44, borderRadius: 14, background: 'var(--r-primary-fill)',
      boxShadow: '0 6px 16px color-mix(in srgb, var(--r-primary) 25%, transparent)',
    }}>
      <MessageCircle className="w-6 h-6" strokeWidth={2} style={{ color: '#FFFFFF' }} />
      <Sparkles className="absolute w-[10px] h-[10px]" strokeWidth={2.4} style={{ top: 13, color: '#F2B12B' }} />
    </span>
  );
}
