import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, ChevronRight, HelpCircle, Play } from 'lucide-react';
import { subjectName, subjectStyle } from '../../../lib/subject';
import {
  Button, Card, Content, EmptyState, ErrorView, LoadingView, MathText, Modal,
  OptionCard, SectionHeading,
} from '../../../components/registon';
import {
  asSummary, countOf, detailSuggestedMinutes, difficultyLabel, fetchQuestion, fetchQuizDetail,
  sourceLabel, type Difficulty, type QuestionBrief, type QuestionContent, type QuizDetail,
} from './startTestApi';
import { StartTestSheet } from './StartTestSheet';

/**
 * Boshlanishidan oldingi test — mobil `quiz_detail_screen.dart`.
 *
 * Turkuaz panelda test nimaligi va yagona harakat, so'ng savollar ro'yxati;
 * har bir savol ko'rinishini ochadi.
 */

/** Qiyinlikning Registon rangi: yashil, za'faron, qizil. */
function difficultyTone(value: Difficulty): string {
  return {
    oson: 'var(--r-success)',
    "o'rta": 'var(--r-warn)',
    qiyin: 'var(--r-error)',
    unknown: 'var(--r-text2)',
  }[value];
}

export function QuizDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const quizId = Number(id);

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [preview, setPreview] = useState<{ question: QuestionBrief; number: number } | null>(null);

  const load = useCallback(() => {
    if (!Number.isFinite(quizId)) {
      setError('Test topilmadi');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetchQuizDetail(quizId)
      .then(setQuiz)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Testni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [quizId]);

  useEffect(load, [load]);

  return (
    <Content width="text" className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={() => navigate('/student/tests')}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Test
        </h1>
      </div>

      {loading ? (
        <LoadingView />
      ) : error || !quiz ? (
        <ErrorView message={error ?? 'Test topilmadi'} onRetry={load} />
      ) : (
        <>
          <Hero quiz={quiz} onStart={() => setStarting(true)} />

          <SectionHeading subtitle={quiz.questions.length === 0 ? undefined : `${quiz.questions.length} ta savol, bosib ko'ring`}>
            Savollar
          </SectionHeading>

          {quiz.questions.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="w-8 h-8" strokeWidth={1.8} />}
              title="Savollar yo'q"
              message="Bu testda hali savol yo'q, shuning uchun uni boshlab bo'lmaydi."
            />
          ) : (
            <Card padding={0}>
              {quiz.questions.map((question, index) => (
                <QuestionRow
                  key={question.id}
                  number={index + 1}
                  question={question}
                  first={index === 0}
                  onOpen={() => setPreview({ question, number: index + 1 })}
                />
              ))}
            </Card>
          )}

          <StartTestSheet
            open={starting}
            quiz={asSummary(quiz)}
            onClose={() => setStarting(false)}
          />

          <QuestionPreview
            open={preview !== null}
            questionId={preview?.question.id ?? null}
            number={preview?.number ?? 0}
            canEdit={quiz.canEdit}
            onClose={() => setPreview(null)}
            onEdit={(questionId) => {
              // Raqam query'da ketadi (mobil `?n=`), shunda sahifa yangilansa
              // yoki havola to'g'ridan-to'g'ri ochilsa ham yo'qolmaydi.
              const n = preview?.number;
              navigate(
                `/student/questions/${questionId}/edit${n ? `?n=${n}` : ''}`,
                { state: { number: n ?? null } },
              );
            }}
          />
        </>
      )}
    </Content>
  );
}

/** Turkuaz paneldagi test: fan, nomi, nimadan iborat, qiyinlik taqsimoti. */
function Hero({ quiz, onStart }: { quiz: QuizDetail; onStart: () => void }) {
  const subject = subjectName(quiz.subject);
  const SubjectIcon = subjectStyle(quiz.subject).icon;
  const meta = [
    `${quiz.questions.length} ta savol`,
    quiz.source !== 'unknown' ? sourceLabel(quiz.source) : null,
    `~${detailSuggestedMinutes(quiz)} daqiqa`,
  ].filter(Boolean).join(', ');
  const description = quiz.description?.trim();

  return (
    <div style={{ padding: '14px 16px 16px', borderRadius: 16, background: 'var(--r-panel)', color: 'var(--r-on-panel)' }}>
      <p className="flex items-center" style={{ gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--r-accent)' }}>
        <SubjectIcon aria-hidden="true" className="shrink-0" style={{ width: 16, height: 16 }} strokeWidth={2} />
        <span className="truncate">{subject === '' ? "Fan ko'rsatilmagan" : subject}</span>
      </p>
      <h2 className="r-title" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.25, marginTop: 6 }}>
        {quiz.title}
      </h2>
      <p style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: 4 }}>{meta}</p>

      {description && (
        <p className="line-clamp-4" style={{ fontSize: 14, lineHeight: 1.45, marginTop: 10 }}>
          {description}
        </p>
      )}

      <div className="grid grid-cols-3 gap-2" style={{ marginTop: 14 }}>
        {(['oson', "o'rta", 'qiyin'] as const).map((level) => (
          <div
            key={level}
            aria-label={`${countOf(quiz, level)} ta ${difficultyLabel(level).toLowerCase()} savol`}
            style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.1)' }}
          >
            <div className="r-title tabular-nums" style={{ fontSize: 20, fontWeight: 700 }}>
              {countOf(quiz, level)}
            </div>
            <div className="truncate" style={{ fontSize: 13, color: 'var(--r-on-panel2)' }}>
              {difficultyLabel(level)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 14 }}>
        <Button
          block
          icon={<Play className="w-5 h-5" fill="currentColor" strokeWidth={0} />}
          disabled={quiz.questions.length === 0}
          onClick={onStart}
        >
          Testni boshlash
        </Button>
      </div>
    </div>
  );
}

/** Ro'yxatdagi bitta savol: raqami, matni, qiyinligi va mavzusi. */
function QuestionRow({
  number, question, first, onOpen,
}: {
  number: number;
  question: QuestionBrief;
  first: boolean;
  onOpen: () => void;
}) {
  const topic = question.topic?.trim();
  const hasMeta = question.difficulty !== 'unknown' || Boolean(topic);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex items-start gap-3 w-full text-left"
      style={{ padding: '12px 8px 12px 12px', borderTop: first ? 'none' : '1px solid var(--r-border)' }}
    >
      <span
        className="flex items-center justify-center shrink-0 tabular-nums"
        style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'var(--r-tint)', color: 'var(--r-primary)', fontSize: 14, fontWeight: 600,
        }}
      >
        {number}
      </span>
      <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 6 }}>
        <MathText text={question.text} style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text)' }} />
        {hasMeta && (
          <span className="line-clamp-2" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            {question.difficulty !== 'unknown' && (
              <span style={{ fontWeight: 600, color: difficultyTone(question.difficulty) }}>
                {difficultyLabel(question.difficulty)}
              </span>
            )}
            {question.difficulty !== 'unknown' && topic ? ', ' : ''}
            {topic}
          </span>
        )}
      </span>
      <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--r-text2)', marginTop: 4 }} />
    </button>
  );
}

/** Savol, variantlari va to'g'ri javobi belgilangan holda. */
function QuestionPreview({
  open, questionId, number, canEdit, onClose, onEdit,
}: {
  open: boolean;
  questionId: number | null;
  number: number;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (questionId: number) => void;
}) {
  const [content, setContent] = useState<QuestionContent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (questionId === null) return;
    setLoading(true);
    setError(null);
    setContent(null);
    fetchQuestion(questionId)
      .then(setContent)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Savolni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [questionId]);

  useEffect(() => { if (open) load(); }, [open, load]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${number}-savol`}
      footer={canEdit && content ? (
        <Button variant="outline" block onClick={() => onEdit(content.id)}>Tahrirlash</Button>
      ) : undefined}
    >
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={load} />
      ) : content ? (
        <div className="flex flex-col" style={{ gap: 14 }}>
          <MathText text={content.text} style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--r-text)' }} />

          {content.tableMarkdown && (
            <pre
              className="overflow-x-auto"
              style={{
                margin: 0, padding: '12px 14px', borderRadius: 'var(--r-radius-card)',
                background: 'var(--r-bg)', color: 'var(--r-text2)',
                fontFamily: 'ui-monospace, monospace', fontSize: 12.5, lineHeight: 1.7,
              }}
            >
              {content.tableMarkdown}
            </pre>
          )}

          {content.imageUrls.map((url) => (
            <img
              key={url}
              src={url}
              alt=""
              className="w-full object-contain"
              style={{ borderRadius: 'var(--r-radius-card)', border: '1px solid var(--r-border)', maxHeight: 320 }}
            />
          ))}

          <div className="flex flex-col gap-2">
            {content.options.map((option) => (
              <OptionCard
                key={option.id}
                label={option.label}
                state={option.isCorrect ? 'correct' : 'idle'}
              >
                <MathText text={option.text} />
              </OptionCard>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
