import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, PartyPopper } from 'lucide-react';
import {
  Content, EmptyState, ErrorView, LoadingView, QuestionView, UserAvatar,
  type OptionState,
} from '../../../components/registon';
import { subjectName } from '../../../lib/subject';
import {
  displayName, fetchDuelDetail, reviewIsCorrect, shortName,
  type DuelDetail, type DuelOutcome, type DuelReviewQuestion,
} from './api';

/**
 * Tugagan bellashuvning javoblari — mobil
 * `duel/presentation/duel_review_screen.dart`.
 *
 * Har savolda to'g'ri variant va o'quvchining tanlovi yonma-yon; o'quvchi
 * yetib ulgurmagan savol "Javob berilmagan" deb belgilanadi.
 */

const OUTCOME_LABELS: Record<DuelOutcome, string> = {
  win: 'G‘alaba',
  loss: 'Mag‘lubiyat',
  draw: 'Durang',
};

const OUTCOME_TONES: Record<DuelOutcome, string> = {
  win: 'var(--r-success)',
  loss: 'var(--r-error)',
  draw: 'var(--r-text2)',
};

type Filter = 'wrong' | 'all';

export function DuelReviewPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const duelId = Number(id);

  const [detail, setDetail] = useState<DuelDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('wrong');

  const load = useCallback(() => {
    if (!Number.isFinite(duelId)) {
      setError('Bellashuv topilmadi');
      return;
    }
    setError(null);
    fetchDuelDetail(duelId)
      .then(setDetail)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Yuklab bo'lmadi"));
  }, [duelId]);

  useEffect(load, [load]);

  const wrong = (detail?.questions ?? []).filter((q) => !reviewIsCorrect(q));
  const shown = filter === 'wrong' ? wrong : (detail?.questions ?? []);

  return (
    <Content maxWidth={760} className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={() => navigate(-1)}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Bellashuv javoblari
        </h1>
      </div>

      {error !== null ? (
        <ErrorView message={error} onRetry={load} />
      ) : detail === null ? (
        <LoadingView />
      ) : (
        <>
          {/* Kim kim bilan o'ynagani va hisob. */}
          <div className="flex items-center" style={{
            gap: 12, padding: 14, borderRadius: 18,
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          }}>
            <UserAvatar name={displayName(detail.opponent)} imageUrl={detail.opponent.profileImage} size={44} />
            <div className="flex-1 min-w-0">
              <p className="truncate" style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-text)' }}>
                Siz va {shortName(detail.opponent)}
              </p>
              <p className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
                {subjectName(detail.subject)}
              </p>
            </div>
            <div className="flex flex-col items-end shrink-0">
              <span className="r-title tabular-nums" style={{
                fontSize: 20, fontWeight: 700, color: 'var(--r-text)',
              }}>
                {detail.myScore} : {detail.opponentScore}
              </span>
              <span style={{ fontSize: 12, fontWeight: 600, color: OUTCOME_TONES[detail.outcome] }}>
                {OUTCOME_LABELS[detail.outcome]}
              </span>
            </div>
          </div>

          <div className="flex" style={{
            gap: 4, padding: 4, borderRadius: 16, background: 'var(--r-tint)', margin: '12px 0',
          }}>
            {([
              ['wrong', `Xatolar (${wrong.length})`],
              ['all', `Hammasi (${detail.questions.length})`],
            ] as const).map(([value, label]) => {
              const selected = value === filter;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(value)}
                  className="flex-1 flex items-center justify-center min-w-0"
                  style={{
                    height: 44, borderRadius: 12, border: 0,
                    background: selected ? 'var(--r-surface)' : 'transparent',
                    boxShadow: selected ? '0 1px 2px color-mix(in srgb, var(--r-text) 20%, transparent)' : 'none',
                  }}
                >
                  <span className="truncate" style={{
                    padding: '0 6px', fontSize: 15, fontWeight: 600,
                    color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
                  }}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <EmptyState
              icon={<PartyPopper className="w-8 h-8" strokeWidth={1.8} />}
              title="Xato yo‘q"
              message="Hamma savolga to‘g‘ri javob berdingiz."
            />
          ) : (
            <div className="flex flex-col" style={{ gap: 20 }}>
              {shown.map((item) => (
                <ReviewItem key={item.position} item={item} total={detail.questions.length} />
              ))}
            </div>
          )}
        </>
      )}
    </Content>
  );
}

function ReviewItem({ item, total }: { item: DuelReviewQuestion; total: number }) {
  const correct = reviewIsCorrect(item);
  const unanswered = item.selected === null;

  const stateOf = (option: { label: string }): OptionState => {
    if (option.label === item.correctOption) return 'correct';
    if (option.label === item.selected) return 'wrong';
    return 'idle';
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center" style={{ gap: 8, marginBottom: 10 }}>
        <span className="r-title flex-1 min-w-0 tabular-nums" style={{
          fontSize: 18, fontWeight: 700, color: 'var(--r-text)',
        }}>
          Savol {item.position} <span style={{ color: 'var(--r-text2)' }}>/ {total}</span>
        </span>
        <span className="shrink-0" style={{
          padding: '5px 10px', borderRadius: 999,
          background: unanswered ? 'var(--r-bg)'
            : correct ? 'color-mix(in srgb, var(--r-success) 10%, transparent)' : 'var(--r-err-tint)',
          color: unanswered ? 'var(--r-text2)'
            : correct ? 'var(--r-success)' : 'var(--r-error)',
          fontSize: 13, fontWeight: 600,
        }}>
          {unanswered ? 'Javob berilmagan' : correct ? 'To‘g‘ri' : 'Noto‘g‘ri'}
        </span>
      </div>

      <QuestionView
        subject={subjectName(item.question.subject)}
        difficulty={null}
        text={item.question.text}
        tableMarkdown={item.question.tableMarkdown}
        imageUrls={item.question.imageUrls}
        options={item.question.options}
        stateOf={stateOf}
        captionOf={(option) => (
          option.label === item.correctOption ? 'To‘g‘ri javob'
            : option.label === item.selected ? 'Sizning javobingiz'
              : undefined
        )}
      />
    </div>
  );
}
