import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ClipboardCheck, RefreshCw } from 'lucide-react';
import { Button, Content, ErrorView, LoadingView } from '../../../components/registon';
import { formatPercent, formatSeconds } from '../../../lib/format';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { useTelegramBack } from '../../../lib/telegramBack';
import {
  fetchReview, resultFromReview, skippedOf, toReviewCount, topicPercent,
  type FinishResult, type TopicStat,
} from './api';
import { ScorePanel, adviceFor } from './ScorePanel';

/**
 * Testdan keyingi hisob — mobil `session/presentation/result_screen.dart`.
 *
 * Natija marshrut orqali uzatiladi; bo'lmasa (havola, tarix) tahlil
 * endpointidan qayta yig'iladi.
 */

type TopicFilter = 'all' | 'weak';

export function StudentTestResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);

  // Test ishlash sahifasi natijani shu yerda uzatadi.
  const passed = (location.state as { result?: FinishResult } | null)?.result ?? null;

  const [loaded, setLoaded] = useState<FinishResult | null>(null);
  const [loading, setLoading] = useState(passed === null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (passed !== null || !Number.isFinite(sessionId)) return;
    setLoading(true);
    setError(null);
    fetchReview(sessionId)
      .then((items) => setLoaded(resultFromReview(sessionId, items)))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Natijani yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [passed, sessionId]);

  useEffect(load, [load]);

  const back = () => navigate('/student/results');
  useTelegramBack(back);

  const result = passed ?? loaded;
  const subject = subjectName(result?.subject);
  const SubjectIcon = subjectStyle(result?.subject).icon;

  return (
    <Content width="content" className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={back}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Test natijasi
        </h1>
        {subject && (
          <span className="flex items-center shrink-0" style={{
            gap: 6, padding: '7px 12px', borderRadius: 999, background: 'var(--r-tint)',
            border: '1px solid color-mix(in srgb, var(--r-primary) 25%, transparent)',
            color: 'var(--r-primary)', fontSize: 13, fontWeight: 600,
          }}>
            <SubjectIcon className="w-4 h-4" strokeWidth={2} />
            {subject}
          </span>
        )}
      </div>

      {loading ? (
        <LoadingView />
      ) : error || !result ? (
        <ErrorView message={error ?? 'Natija topilmadi'} onRetry={load} />
      ) : (
        <ResultBody result={result} />
      )}
    </Content>
  );
}

function ResultBody({ result }: { result: FinishResult }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<TopicFilter>('all');

  const topics = useMemo(
    () => [...result.topics].sort((a, b) => topicPercent(a) - topicPercent(b)),
    [result.topics],
  );
  const weak = topics.filter((topic) => topicPercent(topic) < 50);
  const shown = filter === 'weak' ? weak : topics;

  // Bitta mavzu hisobni takrorlashdan boshqa narsa aytmaydi: unda hamma savol
  // bor, ya'ni foizi — umumiy natijaning o'zi. Bo'lim ikki mavzudan boshlab
  // o'z o'rniga ega bo'ladi.
  const hasTopics = topics.length >= 2;
  const toReview = toReviewCount(result);

  const summary = (
    <ScorePanel
      total={result.totalQuestions}
      correct={result.correctAnswers}
      wrong={result.wrongAnswers}
      skipped={skippedOf(result)}
      time={formatSeconds(result.spendSeconds)}
      advice={adviceFor(result.totalQuestions === 0 ? 0 : (result.correctAnswers * 100) / result.totalQuestions)}
    />
  );

  const review = (
    <Button
      block
      icon={<ClipboardCheck className="w-5 h-5" strokeWidth={2} />}
      badge={toReview > 0 ? String(toReview) : undefined}
      onClick={() => navigate(`/student/error-analysis/${result.sessionId}`)}
    >
      Xatolar tahlili
    </Button>
  );

  // Mobilda bu turkuaz chegarali va turkuaz yozuvli (`side: t.primary`),
  // web'dagi umumiy `outline` esa kulrang chegara va oddiy matn rangi beradi.
  const again = (
    <Button
      block
      variant="outline"
      icon={<RefreshCw className="w-5 h-5" strokeWidth={2} />}
      onClick={() => navigate('/student/tests')}
      style={{ borderColor: 'var(--r-primary)', color: 'var(--r-primary)', borderRadius: 14 }}
    >
      Yangi test yechish
    </Button>
  );

  const topicsSection = (
    <div className="flex flex-col">
      <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)', margin: '20px 0 10px' }}>
        Mavzular tahlili
      </h2>

      <Segments total={topics.length} weak={weak.length} filter={filter} onFilter={setFilter} />

      <div style={{
        marginTop: 12, padding: '0 14px', borderRadius: 18,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        {shown.length === 0 ? (
          // Bo'sh holat emas: o'quvchi kuchsiz mavzularni so'radi, javob shu.
          <p style={{ fontSize: 14, color: 'var(--r-text2)', padding: '16px 0' }}>
            Kuchsiz mavzular yo‘q — ajoyib!
          </p>
        ) : (
          shown.map((topic, index) => (
            <TopicRow key={topic.name} topic={topic} first={index === 0} />
          ))
        )}
      </div>

      {weak.length > 0 && <RepeatTip weak={weak} />}
    </div>
  );

  return (
    <>
      {/* Planshet va undan kattada hisob chapda, mavzular o'ngda. */}
      <div className="hidden md:flex items-start" style={{ gap: 16 }}>
        <div className="flex-1 min-w-0 flex flex-col" style={{ gap: 14 }}>
          {summary}
          {review}
          {again}
        </div>
        {hasTopics && <div className="flex-1 min-w-0">{topicsSection}</div>}
      </div>

      <div className="md:hidden flex flex-col">
        {summary}
        {/* Tahlil ilgari butun ro'yxat ostida, taxminan 760 piksel pastda —
            sahifaning asosiy harakati birinchi ekrandan tashqarida edi. */}
        <div style={{ marginTop: 14 }}>{review}</div>
        {hasTopics && topicsSection}
        <div style={{ marginTop: 16 }}>{again}</div>
      </div>
    </>
  );
}

/** "Barchasi" va "Kuchsiz" — ikki qismli tanlov, har birida soni. */
function Segments({
  total, weak, filter, onFilter,
}: {
  total: number;
  weak: number;
  filter: TopicFilter;
  onFilter: (value: TopicFilter) => void;
}) {
  const segment = (label: string, count: number, value: TopicFilter) => {
    const selected = filter === value;
    return (
      <button
        key={value}
        type="button"
        aria-pressed={selected}
        onClick={() => onFilter(value)}
        className="flex-1 flex items-center justify-center min-w-0"
        style={{
          height: 44, gap: 8, borderRadius: 12, border: 0,
          background: selected ? 'var(--r-surface)' : 'transparent',
          boxShadow: selected ? '0 1px 2px color-mix(in srgb, var(--r-text) 20%, transparent)' : 'none',
        }}
      >
        <span className="truncate" style={{
          fontSize: 15, fontWeight: 600, color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
        }}>
          {label}
        </span>
        <span className="tabular-nums shrink-0" style={{
          padding: '1px 8px', borderRadius: 999,
          background: selected ? 'var(--r-tint)' : 'transparent',
          fontSize: 13, fontWeight: 600, color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
        }}>
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="flex" style={{ gap: 4, padding: 4, borderRadius: 16, background: 'var(--r-tint)' }}>
      {segment('Barchasi', total, 'all')}
      {segment('Kuchsiz', weak, 'weak')}
    </div>
  );
}

/** Natija rangi — mobil `ResultRow.scoreColor`. */
function scoreColor(percent: number): string {
  if (percent >= 80) return 'var(--r-success)';
  if (percent >= 50) return 'var(--r-primary)';
  return 'var(--r-warn)';
}

/** Bitta mavzu: nomi va "to'g'ri / jami" chiziq ustida, oxirida foizi. */
function TopicRow({ topic, first }: { topic: TopicStat; first: boolean }) {
  const percent = topicPercent(topic);
  // Bu ro'yxatda kuchsiz mavzu qizil: o'quvchi aynan shu yerdan nimani
  // takrorlashni qidiradi — tarixda esa za'faron yozuvni xotirjam saqlaydi.
  const tone = percent < 50 ? 'var(--r-error)' : scoreColor(percent);

  return (
    <div className="flex items-center" style={{
      gap: 14, padding: '12px 0', borderTop: first ? 'none' : '1px solid var(--r-border)',
    }}>
      <div className="flex-1 min-w-0">
        <div className="flex items-start" style={{ gap: 8 }}>
          <span className="flex-1 min-w-0 line-clamp-2" style={{
            fontSize: 15, fontWeight: 600, color: 'var(--r-text)',
          }}>
            {topic.name}
          </span>
          <span className="tabular-nums shrink-0" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            {topic.correct} / {topic.total}
          </span>
        </div>
        <div className="relative overflow-hidden" style={{
          height: 5, borderRadius: 3, background: 'var(--r-tint)', marginTop: 8,
        }}>
          <span className="absolute inset-y-0 left-0" style={{
            // Bo'sh chiziq ham qayerdan boshlanishini natija rangida belgilaydi.
            width: topic.total === 0 ? 0 : `max(5px, ${(topic.correct / topic.total) * 100}%)`,
            background: tone, borderRadius: 3,
          }} />
        </div>
      </div>
      <span className="tabular-nums text-right shrink-0" style={{
        width: 48, fontSize: 17, fontWeight: 600, color: tone,
      }}>
        {formatPercent(percent)}
      </span>
    </div>
  );
}

/** Nimani qayta ko'rish kerak: eng kuchsiz uchta mavzu, nomi bilan. */
function RepeatTip({ weak }: { weak: TopicStat[] }) {
  return (
    <div style={{
      marginTop: 14, padding: 16, borderRadius: 18, background: 'var(--r-acc-tint)',
      border: '1px solid color-mix(in srgb, var(--r-accent) 35%, transparent)',
    }}>
      <div className="flex items-center" style={{ gap: 12 }}>
        <span className="flex items-center justify-center shrink-0" style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'var(--r-accent)', color: 'var(--r-on-accent)',
        }}>
          <RefreshCw className="w-5 h-5" strokeWidth={2.2} />
        </span>
        <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-text)' }}>
          Takrorlash tavsiya etiladi
        </span>
      </div>
      <div className="flex flex-wrap" style={{ gap: 8, marginTop: 12 }}>
        {weak.slice(0, 3).map((topic) => (
          <span key={topic.name} style={{
            padding: '6px 12px', borderRadius: 999, background: 'var(--r-surface)',
            border: '1px solid color-mix(in srgb, var(--r-accent) 45%, transparent)',
            fontSize: 13, fontWeight: 600, color: 'var(--r-text)',
          }}>
            {topic.name}
          </span>
        ))}
      </div>
    </div>
  );
}
