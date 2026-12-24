import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, RefreshCw,
} from 'lucide-react';
import {
  Button, Content, EmptyState, ErrorView, LoadingView, MarkdownTable, MathText, OptionCard,
  parseTable,
  type OptionState,
} from '../../../components/registon';
import { subjectName } from '../../../lib/subject';
import {
  answerMistake, fetchReview,
  type MistakeAnswerResult, type MistakeQuestion,
} from './api';

/**
 * Muddati kelgan savollarni takrorlash — mobil
 * `mistakes/presentation/review_screen.dart`.
 *
 * Ataylab test sessiyasi emas: u Natijalarga hech narsa yaratmaydi va
 * o'quvchining o'rtacha ballini qimirlatmaydi. Shuning uchun javob tanlov
 * qilinishi bilanoq ochiladi — bu mashq, javobni oxirigacha yashirish esa
 * o'quvchini mashq qilishdan qo'rqitardi.
 */

export function MistakeReviewPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const subject = params.get('subject');

  const [questions, setQuestions] = useState<MistakeQuestion[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);

  /** Ekrandagi savolning javobi, tanlangunicha null. */
  const [result, setResult] = useState<MistakeAnswerResult | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [done, setDone] = useState(false);

  const load = useCallback(() => {
    setQuestions(null);
    setLoadError(null);
    fetchReview(subject ?? undefined)
      .then(setQuestions)
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : "Savollarni yuklab bo'lmadi");
        setQuestions([]);
      });
  }, [subject]);

  useEffect(load, [load]);

  const answer = async (label: string) => {
    if (sending || result !== null || questions === null) return;
    setSending(true);
    setChosen(label);
    setError(null);
    try {
      const next = await answerMistake(questions[index].questionId, label);
      setResult(next);
      if (next.isCorrect) setCorrect((value) => value + 1);
      else setWrong((value) => value + 1);
      if (next.cleared) setCleared((value) => value + 1);
    } catch (err: unknown) {
      // Tanlov qaytariladi, shunda o'quvchi yana javob bera oladi.
      setError(err instanceof Error ? err.message : "Javobni yuborib bo'lmadi");
      setChosen(null);
    } finally {
      setSending(false);
    }
  };

  const next = () => {
    if (questions === null || index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((value) => value + 1);
    setResult(null);
    setChosen(null);
    setError(null);
  };

  const total = questions?.length ?? 0;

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
          Takrorlash
        </h1>
        {!done && total > 0 && (
          <span className="tabular-nums shrink-0" style={{
            fontSize: 14, fontWeight: 600, color: 'var(--r-text2)',
          }}>
            {index + 1} / {total}
          </span>
        )}
      </div>

      {questions === null ? (
        <LoadingView />
      ) : loadError !== null ? (
        <ErrorView message={loadError} onRetry={load} />
      ) : total === 0 ? (
        // Muddati kelgan savol yo'q. Havola orqali yoki boshqa joyda
        // tugatilgandan keyin tushiladi.
        <EmptyState
          icon={<Check className="w-8 h-8" strokeWidth={2} />}
          title="Takrorlash uchun savol yo‘q"
          message="Bugungi navbat tugagan. Savollar o‘z muddatida qaytadi."
        />
      ) : done ? (
        <ReviewSummary
          correct={correct}
          wrong={wrong}
          cleared={cleared}
          onClose={() => navigate('/student/mistakes', { replace: true })}
        />
      ) : (
        <ReviewQuestion
          question={questions[index]}
          progress={(index + 1) / total}
          chosen={chosen}
          result={result}
          sending={sending}
          error={error}
          isLast={index + 1 >= total}
          onChoose={answer}
          onNext={next}
        />
      )}
    </Content>
  );
}

/**
 * Takrorlanayotgan bitta savol, o'quvchi tanlashidan oldin va keyin — mobil
 * `widgets/review_question.dart`.
 *
 * Javob yuborilgach to'g'ri variant belgilanadi va o'quvchining o'z tanlovi
 * uning yonida ko'rsatiladi. Bankning butun ma'nosi shu: test o'lchaydi,
 * takrorlash o'rgatadi, shuning uchun javob oxirigacha kuta olmaydi.
 */
function ReviewQuestion({
  question, progress, chosen, result, sending, error, isLast, onChoose, onNext,
}: {
  question: MistakeQuestion;
  progress: number;
  /** O'quvchi bosgan harf, javob qaytishidan oldin qo'yiladi. */
  chosen: string | null;
  result: MistakeAnswerResult | null;
  sending: boolean;
  error: string | null;
  isLast: boolean;
  onChoose: (label: string) => void;
  onNext: () => void;
}) {
  const answered = result !== null;
  const tableRows = parseTable(question.tableMarkdown);
  const meta = [subjectName(question.subject), question.topic?.trim()]
    .filter((part) => part && part !== '')
    .join(', ');

  const stateOf = (label: string): OptionState => {
    if (result === null) return chosen === label ? 'selected' : 'idle';
    if (result.correctOption !== null && label === result.correctOption) return 'correct';
    if (label === chosen) return 'wrong';
    return 'idle';
  };

  return (
    <div className="flex flex-col">
      <div className="overflow-hidden" style={{ height: 6, borderRadius: 4, background: 'var(--r-tint)' }}>
        <span className="block h-full" style={{
          width: `${Math.min(100, Math.max(0, progress * 100))}%`,
          background: 'var(--r-primary)', borderRadius: 4,
        }} />
      </div>

      {meta !== '' && (
        <p className="truncate" style={{
          fontSize: 13, fontWeight: 600, color: 'var(--r-primary)', marginTop: 14,
        }}>
          {meta}
        </p>
      )}

      <div style={{ marginTop: 6 }}>
        <MathText
          text={question.questionText}
          style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.45, color: 'var(--r-text)' }}
        />
      </div>

      {/*
        Mobil bu yerda `MarkdownTable` chizadi; web esa xom markdownni
        `<pre>` ichida ko'rsatardi — jadvalli savol o'qib bo'lmas holga
        kelardi. Endi savol ko'rsatiladigan hamma ekran bitta chizg'ichni
        ishlatadi.
      */}
      {tableRows.length > 0 && <MarkdownTable rows={tableRows} />}

      {question.imageUrls.map((url) => (
        <img
          key={url}
          src={url}
          alt=""
          className="w-full object-contain"
          style={{
            marginTop: 12, borderRadius: 'var(--r-radius-card)',
            border: '1px solid var(--r-border)', maxHeight: 320,
          }}
        />
      ))}

      <div className="flex flex-col" style={{ gap: 8, marginTop: 16 }}>
        {question.options.map((option, optionIndex) => (
          <OptionCard
            key={`${option.label}-${optionIndex}`}
            label={option.label}
            state={stateOf(option.label)}
            onClick={answered || sending ? undefined : () => onChoose(option.label)}
          >
            <MathText text={option.text} />
          </OptionCard>
        ))}
      </div>

      {error !== null && (
        <div style={{ marginTop: 4 }}>
          <Note
            text={error}
            icon={<AlertCircle className="w-[18px] h-[18px]" strokeWidth={2} />}
            tone="var(--r-error)"
            fill="var(--r-err-tint)"
          />
        </div>
      )}

      {result !== null && (
        <>
          <div style={{ marginTop: 6 }}>
            <Verdict result={result} wrongCount={question.wrongCount} />
          </div>
          {/*
            Mobilda shu yerda "Qayerda adashdim?" havolasi bor — u `solution/*`
            ekranlariga olib boradi, ular esa qamrovdan tashqari (PLAN.md
            2-bo'limi), shuning uchun bu yerda yo'q.
          */}
          <div style={{ marginTop: 12 }}>
            <Button
              block
              style={{ background: 'var(--r-accent)', color: 'var(--r-on-accent)', border: 0 }}
              icon={<ArrowRight className="w-5 h-5" strokeWidth={2} />}
              onClick={onNext}
            >
              {isLast ? 'Yakunlash' : 'Keyingi savol'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Verdict({ result, wrongCount }: { result: MistakeAnswerResult; wrongCount: number }) {
  if (result.cleared) {
    return (
      <Note
        text="Bu savolni o‘zlashtirdingiz — ketma-ket ikki marta to‘g‘ri javob berdingiz."
        icon={<CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={2} />}
        tone="var(--r-success)"
        fill="var(--r-tint)"
      />
    );
  }
  if (result.isCorrect) {
    return (
      <Note
        text="To‘g‘ri. Mustahkamlash uchun savol yana bir marta qaytadi."
        icon={<Check className="w-[18px] h-[18px]" strokeWidth={2.4} />}
        tone="var(--r-success)"
        fill="var(--r-tint)"
      />
    );
  }
  return (
    <Note
      text={wrongCount > 1
        ? `Bu savolda ${wrongCount}-marta xato qildingiz — ertaga yana qaytadi.`
        : 'Savol ertaga yana qaytadi.'}
      icon={<RefreshCw className="w-[18px] h-[18px]" strokeWidth={2} />}
      tone="var(--r-warn)"
      fill="var(--r-acc-tint)"
    />
  );
}

/** Rangli chiziqdagi bir gap: javob bankka nima qilgani yoki nega ketmagani. */
function Note({ text, icon, tone, fill }: {
  text: string;
  icon: React.ReactNode;
  tone: string;
  fill: string;
}) {
  return (
    <div className="flex items-start" style={{
      gap: 10, padding: '11px 14px 11px 12px', borderRadius: 12, background: fill,
    }}>
      <span className="shrink-0" style={{ color: tone, marginTop: 1 }}>{icon}</span>
      <span style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text)' }}>{text}</span>
    </div>
  );
}

/**
 * Takrorlashning oxiri — mobil `widgets/review_summary.dart`.
 *
 * Ball emas: sarlavhada nechta savol bankdan chiqqani turadi, chunki
 * o'quvchi aslida shuni qo'lga kiritdi. Bu yerdagi foiz esa test natijalari
 * bilan solishtirishga chorlardi — bu esa ataylab test emas.
 */
function ReviewSummary({ correct, wrong, cleared, onClose }: {
  correct: number;
  wrong: number;
  /** Ketma-ket ikki to'g'ri javobga yetib, bankdan chiqqan savollar. */
  cleared: number;
  onClose: () => void;
}) {
  const returning = correct + wrong - cleared;
  return (
    <div className="flex flex-col items-center text-center" style={{ padding: '24px 0 8px' }}>
      <span className="flex items-center justify-center" style={{
        width: 64, height: 64, borderRadius: 18,
        background: 'var(--r-tint)', color: 'var(--r-success)',
      }}>
        <Check className="w-8 h-8" strokeWidth={2.4} />
      </span>

      <p className="r-title tabular-nums" style={{
        fontSize: 44, fontWeight: 700, lineHeight: 1, color: 'var(--r-success)', marginTop: 14,
      }}>
        {cleared}
      </p>
      <p className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)', marginTop: 6 }}>
        ta savolni o‘zlashtirdingiz
      </p>
      <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 6 }}>
        {cleared > 0
          ? 'Ketma-ket ikki marta to‘g‘ri javob berdingiz.'
          : 'Savollar o‘z muddatida yana qaytadi.'}
      </p>

      <div className="flex w-full" style={{
        marginTop: 20, borderRadius: 14,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        <Tile value={correct} label="To‘g‘ri" color="var(--r-success)" />
        <span style={{ width: 1, background: 'var(--r-border)' }} />
        <Tile value={wrong} label="Xato" color="var(--r-error)" />
        <span style={{ width: 1, background: 'var(--r-border)' }} />
        <Tile value={returning} label="Qaytadi" color="var(--r-warn)" />
      </div>

      <p style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 16 }}>
        Bu mashq Natijalarga yozilmaydi va o‘rtacha ballingizga ta’sir qilmaydi.
      </p>

      <div className="w-full" style={{ marginTop: 24 }}>
        <Button
          block
          style={{ background: 'var(--r-accent)', color: 'var(--r-on-accent)', border: 0 }}
          onClick={onClose}
        >
          Yopish
        </Button>
      </div>
    </div>
  );
}

function Tile({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <span className="flex-1 min-w-0 flex flex-col items-center" style={{ padding: '12px 6px' }}>
      <span className="r-title tabular-nums" style={{ fontSize: 22, fontWeight: 700, color }}>
        {value}
      </span>
      <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
        {label}
      </span>
    </span>
  );
}
