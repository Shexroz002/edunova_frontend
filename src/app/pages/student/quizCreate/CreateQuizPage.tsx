import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Content } from '../../../components/registon';
import { useTelegramBack } from '../../../lib/telegramBack';
import { LIMITS, formatSize, startAiJob, startPdfJob, type QuizJob, type Subject } from './api';
import { JobProgress, type JobSource } from './JobProgress';
import { MethodStep, type Method } from './MethodStep';
import { PdfStep } from './PdfStep';
import { TopicStep } from './TopicStep';
import { useJob } from './useJob';

/**
 * Test yaratish — kanvasdagi `TestYaratish`, `PdfYuklash`, `MavzudanTest` va
 * `PdfJarayon` artbordlari.
 *
 * Bir ekranda bitta savol: qanday boshlash (PDF yoki mavzudan), nimadan
 * tuzish, so'ng ishning borishi. Orqaga tugmasi qadamlarni teskari yuradi.
 *
 * Dizayn kanvasdan olingan, ranglar va shriftlar esa Registon tokenlaridan —
 * shunda qorong'i mavzu ishlaydi va sahifa boshqa ekranlardan ajralib
 * qolmaydi. So'rovlar, chegaralar va qadamlar tartibi o'zgarmagan.
 */

export function CreateQuizPage() {
  const navigate = useNavigate();

  const [method, setMethod] = useState<Method | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<number>(LIMITS.defaultQuestions);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<QuizJob | null>(null);

  const state = useJob(job);

  const submit = async () => {
    setStarting(true);
    setError(null);
    try {
      const started = method === 'pdf'
        ? await startPdfJob(pdf!)
        : await startAiJob({ subjectId: subject!.id, description, questionCount: questions });
      setJob(started);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Ishni boshlab bo'lmadi");
    } finally {
      setStarting(false);
    }
  };

  /*
    Jarayon ekrani so'rov nimadan boshlanganini ko'rsatadi — mobil `JobSource`.
    Hech narsa o'ylab topilmaydi: fayl nomi va hajmi tanlangan fayldan, fan nomi
    esa backend bergan ro'yxatdan keladi.
  */
  const source: JobSource = method === 'pdf'
    ? {
      pdf: true,
      title: pdf?.name ?? 'PDF fayl',
      meta: pdf === null ? 'PDF fayldan' : `${formatSize(pdf.size)} · PDF fayldan`,
    }
    : {
      pdf: false,
      title: subject?.name ?? 'AI test',
      meta: `${questions} ta savol · AI yordamida`,
    };

  const back = () => {
    if (job !== null) setJob(null);
    else if (method !== null) setMethod(null);
    else navigate(-1);
  };
  useTelegramBack(back);

  return (
    <Content width="text" className="flex flex-col" >
      <div
        className="flex items-center"
        style={{ gap: 12, minHeight: 48, padding: '14px 0 8px' }}
      >
        <button
          type="button"
          aria-label="Orqaga"
          onClick={back}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 14,
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
            color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{
          fontSize: 19, fontWeight: 700, color: 'var(--r-text)', margin: 0,
        }}>
          Test yaratish
        </h1>
      </div>

      <div className="flex-1 flex flex-col" style={{ paddingBottom: 16 }}>
        {state !== null && method !== null ? (
          <JobProgress
            job={state.job}
            timedOut={state.timedOut}
            method={method}
            source={source}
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
            onSubmit={submit}
          />
        ) : (
          <TopicStep
            subjectId={subject?.id ?? null}
            onSubject={setSubject}
            description={description}
            onDescription={setDescription}
            questions={questions}
            onQuestions={setQuestions}
            error={error}
            starting={starting}
            onSubmit={submit}
          />
        )}
      </div>
    </Content>
  );
}
