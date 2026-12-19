import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft, Check, FileText, Sparkles, Trash2, TriangleAlert, Upload,
} from 'lucide-react';
import {
  Button, Card, Content, ErrorBanner, Stepper,
} from '../../../components/registon';
import {
  fetchSubjects, formatSize, isDone, LIMITS, startAiJob, startPdfJob,
  type QuizJob, type Subject,
} from './api';
import { useJob } from './useJob';

/**
 * Test yaratish — mobil `create_quiz_screen.dart`.
 *
 * Bir ekranda bitta savol: qanday boshlash (PDF yoki mavzudan), nimadan
 * tuzish, so'ng ishning borishi. Orqaga tugmasi qadamlarni teskari yuradi.
 */

type Method = 'pdf' | 'ai';

export function CreateQuizPage() {
  const navigate = useNavigate();

  const [method, setMethod] = useState<Method | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<number>(LIMITS.defaultQuestions);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<QuizJob | null>(null);

  const state = useJob(job);

  const canSubmit = method === 'pdf'
    ? pdf !== null && pdf.size <= LIMITS.maxPdfBytes
    : subjectId !== null && description.trim().length > 0;

  const submit = async () => {
    setStarting(true);
    setError(null);
    try {
      const started = method === 'pdf'
        ? await startPdfJob(pdf!)
        : await startAiJob({ subjectId: subjectId!, description, questionCount: questions });
      setJob(started);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ishni boshlab bo'lmadi");
    } finally {
      setStarting(false);
    }
  };

  const back = () => {
    if (job !== null) setJob(null);
    else if (method !== null) setMethod(null);
    else navigate(-1);
  };

  return (
    <Content width="text" className="py-4 pb-10">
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
          Test yaratish
        </h1>
      </div>

      {state ? (
        <JobProgress
          state={state}
          onDone={(quizId) => navigate(`/student/tests/${quizId}`)}
          onRetry={() => setJob(null)}
          onChangeMethod={() => { setJob(null); setMethod(null); setPdf(null); setError(null); }}
        />
      ) : method === null ? (
        <MethodStep onPick={setMethod} />
      ) : method === 'pdf' ? (
        <PdfStep
          file={pdf}
          onPick={(file) => { setPdf(file); setError(null); }}
          onClear={() => setPdf(null)}
          error={error}
          starting={starting}
          canSubmit={canSubmit}
          onSubmit={submit}
        />
      ) : (
        <TopicStep
          subjectId={subjectId}
          onSubject={setSubjectId}
          description={description}
          onDescription={setDescription}
          questions={questions}
          onQuestions={setQuestions}
          error={error}
          starting={starting}
          canSubmit={canSubmit}
          onSubmit={submit}
        />
      )}
    </Content>
  );
}

/** Qanday boshlash — ikkita yo'l. */
function MethodStep({ onPick }: { onPick: (method: Method) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => onPick('pdf')}
        aria-label="PDF fayldan. Matnli PDF, 5 MB gacha, 2–3 daqiqa"
        className="relative overflow-hidden text-left"
        style={{
          borderRadius: 'var(--r-radius-block)',
          background: 'var(--r-panel)',
          color: 'var(--r-on-panel)',
          padding: 20,
          minHeight: 150,
        }}
      >
        <span className="flex flex-col" style={{ gap: 8 }}>
          <FileText className="w-8 h-8" strokeWidth={1.6} />
          <span className="r-title" style={{ fontSize: 26, fontWeight: 700 }}>PDF fayldan</span>
          <span style={{ fontSize: 14, color: 'var(--r-on-panel2)' }}>Testning PDF shaklini kiriting</span>
          <span style={{ fontSize: 13, color: 'var(--r-on-panel2)' }}>
            Matnli PDF, 5 MB gacha · 2–3 daqiqa
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => onPick('ai')}
        aria-label="Mavzudan. Faqat mavzu bo'lsa"
        className="text-left"
        style={{
          borderRadius: 'var(--r-radius-block)',
          background: 'var(--r-surface)',
          border: '1px solid var(--r-border)',
          padding: 20,
          minHeight: 150,
        }}
      >
        <span className="flex flex-col" style={{ gap: 8 }}>
          <Sparkles className="w-8 h-8" style={{ color: 'var(--r-primary)' }} strokeWidth={1.6} />
          <span className="r-title" style={{ fontSize: 26, fontWeight: 700, color: 'var(--r-text)' }}>Mavzudan</span>
          <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>Faqat mavzu bo'lsa</span>
          <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            Fan va mavzuni tanlaysiz, testni AI tuzib beradi
          </span>
        </span>
      </button>
    </div>
  );
}

/** PDF tanlash — web'da drag & drop ham bor. */
function PdfStep({
  file, onPick, onClear, error, starting, canSubmit, onSubmit,
}: {
  file: File | null;
  onPick: (file: File) => void;
  onClear: () => void;
  error: string | null;
  starting: boolean;
  canSubmit: boolean;
  onSubmit: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const tooBig = file !== null && file.size > LIMITS.maxPdfBytes;

  const take = (files: FileList | null) => {
    const picked = files?.[0];
    if (picked) onPick(picked);
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => { take(e.target.files); e.target.value = ''; }}
      />

      {file === null ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files); }}
          className="flex flex-col items-center justify-center gap-2 text-center"
          style={{
            minHeight: 190,
            padding: 24,
            borderRadius: 'var(--r-radius-block)',
            border: `2px dashed ${dragging ? 'var(--r-primary)' : 'var(--r-outline)'}`,
            background: dragging ? 'var(--r-tint)' : 'var(--r-surface)',
          }}
        >
          <Upload className="w-8 h-8" style={{ color: 'var(--r-primary)' }} strokeWidth={1.8} />
          <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-text)' }}>
            PDF faylni tanlang
          </span>
          <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            Bu yerga tashlang yoki bosing · matnli PDF, 5 MB gacha
          </span>
        </button>
      ) : (
        <Card padding={14}>
          <div className="flex items-center gap-3">
            <span
              className="flex items-center justify-center shrink-0"
              style={{
                width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
                background: tooBig ? 'var(--r-err-tint)' : 'var(--r-tint)',
                color: tooBig ? 'var(--r-error)' : 'var(--r-primary)',
              }}
            >
              <FileText className="w-5 h-5" strokeWidth={1.9} />
            </span>
            <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
              <span className="truncate" style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-text)' }}>
                {file.name}
              </span>
              <span style={{ fontSize: 13, color: tooBig ? 'var(--r-error)' : 'var(--r-text2)' }}>
                {formatSize(file.size)}{tooBig ? ' — 5 MB dan katta' : ''}
              </span>
            </span>
            <button
              type="button"
              aria-label="Faylni olib tashlash"
              onClick={onClear}
              className="flex items-center justify-center shrink-0"
              style={{
                width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
                background: 'transparent', border: '1px solid var(--r-border)', color: 'var(--r-text2)',
              }}
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.9} />
            </button>
          </div>
        </Card>
      )}

      {tooBig && <ErrorBanner>Fayl hajmi 5 MB dan oshmasligi kerak</ErrorBanner>}
      {error && <ErrorBanner>{error}</ErrorBanner>}

      <Button block loading={starting} disabled={!canSubmit} onClick={onSubmit}>
        Testni tayyorlash
      </Button>
    </div>
  );
}

/** Fan, mavzu va savollar soni. */
function TopicStep({
  subjectId, onSubject, description, onDescription, questions, onQuestions,
  error, starting, canSubmit, onSubmit,
}: {
  subjectId: number | null;
  onSubject: (id: number) => void;
  description: string;
  onDescription: (value: string) => void;
  questions: number;
  onQuestions: (value: number) => void;
  error: string | null;
  starting: boolean;
  canSubmit: boolean;
  onSubmit: () => void;
}) {
  const [subjects, setSubjects] = useState<Subject[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSubjects()
      .then((rows) => { if (!cancelled) setSubjects(rows); })
      .catch(() => { if (!cancelled) setSubjects([]); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Fan</span>
        <div className="flex flex-wrap gap-2">
          {subjects === null ? (
            <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>Fanlar yuklanmoqda...</span>
          ) : subjects.map((subject) => {
            const on = subject.id === subjectId;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={on}
                onClick={() => onSubject(subject.id)}
                style={{
                  minHeight: 44, padding: '0 14px', borderRadius: 'var(--r-radius-pill)',
                  background: on ? 'var(--r-tint)' : 'var(--r-surface)',
                  border: `${on ? 1.5 : 1}px solid ${on ? 'var(--r-primary)' : 'var(--r-border)'}`,
                  color: on ? 'var(--r-primary)' : 'var(--r-text2)',
                  fontSize: 14, fontWeight: 600,
                }}
              >
                {subject.name}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Mavzu</span>
        <textarea
          value={description}
          onChange={(e) => onDescription(e.target.value)}
          rows={3}
          placeholder="Masalan: Nyuton qonunlari, kuch va tezlanish"
          className="w-full outline-none"
          style={{
            padding: '12px 14px', borderRadius: 'var(--r-radius-card)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
            color: 'var(--r-text)', fontSize: 15, lineHeight: 1.5, resize: 'vertical',
          }}
        />
      </label>

      <div className="flex flex-col gap-2">
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Savollar soni</span>
        <Card padding={12}>
          <Stepper
            label="Savollar soni"
            value={questions}
            min={LIMITS.minQuestions}
            max={LIMITS.maxQuestions}
            onChange={onQuestions}
            suffix="ta savol"
          />
        </Card>
      </div>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      <Button block loading={starting} disabled={!canSubmit} onClick={onSubmit}>
        Testni tayyorlash
      </Button>
    </div>
  );
}

/** Ish borayotgan, tugagan yoki yiqilgan holati. */
function JobProgress({
  state, onDone, onRetry, onChangeMethod,
}: {
  state: { job: QuizJob; timedOut: boolean };
  onDone: (quizId: number) => void;
  onRetry: () => void;
  onChangeMethod: () => void;
}) {
  const { job, timedOut } = state;
  const done = isDone(job);
  const failed = job.status === 'failed' || timedOut;

  if (done) {
    return (
      <div className="flex flex-col items-center text-center" style={{ padding: '32px 12px' }}>
        <span
          className="flex items-center justify-center"
          style={{ width: 64, height: 64, borderRadius: 'var(--r-radius-block)', background: 'var(--r-tint)', color: 'var(--r-primary)' }}
        >
          <Check className="w-8 h-8" strokeWidth={2.4} />
        </span>
        <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, marginTop: 14, color: 'var(--r-text)' }}>
          Test tayyor
        </h2>
        <p style={{ fontSize: 14, color: 'var(--r-text2)', marginTop: 6 }}>
          {job.questionCount === null ? 'Savollar tuzildi.' : `${job.questionCount} ta savol tuzildi.`}
        </p>
        <div style={{ marginTop: 18, width: '100%', maxWidth: 320 }}>
          <Button block onClick={() => onDone(job.quizId!)}>Testni ochish</Button>
        </div>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex flex-col items-center text-center" style={{ padding: '32px 12px' }}>
        <span
          className="flex items-center justify-center"
          style={{ width: 64, height: 64, borderRadius: 'var(--r-radius-block)', background: 'var(--r-err-tint)', color: 'var(--r-error)' }}
        >
          <TriangleAlert className="w-8 h-8" strokeWidth={2} />
        </span>
        <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, marginTop: 14, color: 'var(--r-text)' }}>
          {timedOut ? 'Juda uzoq davom etdi' : "Test tayyorlanmadi"}
        </h2>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 6 }}>
          {timedOut
            ? 'Javob kelmadi. Qayta urinib ko‘ring yoki boshqa usulni tanlang.'
            : 'Qayta urinib ko‘ring yoki boshqa usulni tanlang.'}
        </p>
        <div className="flex flex-col gap-2 w-full" style={{ marginTop: 18, maxWidth: 320 }}>
          <Button block onClick={onRetry}>Qayta urinish</Button>
          <Button block variant="outline" onClick={onChangeMethod}>Boshqa usul</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center text-center" style={{ padding: '32px 12px' }}>
      <span
        className="rounded-full animate-spin"
        style={{ width: 40, height: 40, border: '3px solid var(--r-border)', borderTopColor: 'var(--r-primary)' }}
      />
      <h2 className="r-title" style={{ fontSize: 20, fontWeight: 700, marginTop: 16, color: 'var(--r-text)' }}>
        Test tayyorlanmoqda
      </h2>
      <p style={{ fontSize: 14, color: 'var(--r-text2)', marginTop: 6 }}>
        {job.message ?? 'Biroz kuting...'}
      </p>

      <div className="w-full" style={{ maxWidth: 360, marginTop: 18 }}>
        <div style={{ height: 8, borderRadius: 4, background: 'var(--r-tint)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${job.progress}%`, height: 8, background: 'var(--r-primary)',
              transition: 'width .3s ease',
            }}
          />
        </div>
        <p className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-primary)', marginTop: 8 }}>
          {job.progress}%
        </p>
      </div>
    </div>
  );
}
