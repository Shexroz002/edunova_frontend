import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUp, BadgeCheck, Check, CircleAlert, CircleCheck, Clock, Hourglass, Monitor,
  Save, Sparkles,
} from 'lucide-react';
import { Button } from '../../../components/registon';
import { isDone, type QuizJob } from './api';
import { StepDots } from './CreateChrome';
import type { Method } from './MethodStep';

/**
 * Ish borishi — kanvasdagi `PdfJarayon`, `PdfJarayonAI` va `PdfTayyor`
 * artbordlari, mobil `job_progress_view.dart` bilan bir xil mantiq.
 *
 * Yuqorida sahna: PDF'dan AI yadrosiga oqayotgan nuqtalar va undan chiqayotgan
 * savol kartalari, ostida foiz va chiziq, so'ng to'rtta bosqich va nimadan
 * tuzilayotgani.
 *
 * Ekran foizga emas, to'rtta bosqichga qurilgan: backend 40 soniyagacha
 * sakrab turadi, yalang'och raqam esa "qotib qolgan"dek ko'rinadi. Backendning
 * o'z `message` matni hech qachon ko'rsatilmaydi — unda AI xizmatining nomi
 * bor ("PDF Mistral serveriga yuklanmoqda"); undan faqat qayta urinish
 * bo'layotgani olinadi.
 */

/** Tugagan karta shu qadar turadi, keyin test ochiladi — mobil `_successDelay`. */
const SUCCESS_DELAY_MS = 2000;

/** Shundan keyin kutish "odatdagidan uzoqroq" deyiladi — mobil `_slowAfter`. */
const SLOW_AFTER_SECONDS = 90;

/**
 * Backend ishni o'tkazadigan to'rtta bosqich. Foiz qadamlari
 * `app/services/pdf/tasks` da qat'iy: PDF 10 → 15 → 30 → 50 → 80 → 85 → 100,
 * AI esa 10 → 50 → 75 → 80 → 85 → 100.
 */
type StageKey = 'prepare' | 'send' | 'generate' | 'save';

const STAGES: StageKey[] = ['prepare', 'send', 'generate', 'save'];

/** `progress` qaysi bosqichni bildiradi — mobil `JobStage.of`. */
function stageOf(progress: number): number {
  if (progress < 15) return 0;
  if (progress < 50) return 1;
  if (progress < 85) return 2;
  return 3;
}

const STAGE_ICONS: Record<StageKey, typeof Check> = {
  prepare: BadgeCheck,
  send: ArrowUp,
  generate: Sparkles,
  save: Save,
};

/** Qatordagi sarlavha — uch holatda uchxil. Birinchi ikkitasi usulga bog'liq. */
function stageLabel(stage: StageKey, pdf: boolean, state: RowState): string {
  switch (stage) {
    case 'prepare':
      return pdf
        ? { pending: 'Faylni tekshirish', active: 'Fayl tekshirilmoqda', done: 'Fayl tekshirildi' }[state]
        : { pending: 'So‘rovni tayyorlash', active: 'So‘rov tayyorlanmoqda', done: 'So‘rov tayyorlandi' }[state];
    case 'send':
      return pdf
        ? { pending: 'Faylni yuborish', active: 'Fayl yuborilmoqda', done: 'Fayl yuborildi' }[state]
        : { pending: 'So‘rovni yuborish', active: 'So‘rov yuborilmoqda', done: 'So‘rov yuborildi' }[state];
    case 'generate':
      return { pending: 'Savollarni yaratish', active: 'Savollar yaratilmoqda', done: 'Savollar yaratildi' }[state];
    case 'save':
      return { pending: 'Testga saqlash', active: 'Testga saqlanmoqda', done: 'Testga saqlandi' }[state];
  }
}

/** Ishlayotgan bosqich ostidagi qator: hozir nima bo'layapti. */
function stageHeadline(stage: StageKey, pdf: boolean): string {
  switch (stage) {
    case 'prepare':
      return pdf ? 'Fayl hajmi va formati tekshirilmoqda' : 'Mavzu va savollar soni tayyorlanmoqda';
    case 'send':
      return pdf
        ? 'Fayl tahlil qilish uchun yuborilmoqda'
        : 'So‘rovingiz tahlil qilish uchun yuborilmoqda';
    case 'generate':
      return pdf
        ? 'AI fayl matnini o‘qib, savol va variantlarni tuzmoqda'
        : 'AI siz bergan mavzu bo‘yicha savol va variantlarni tuzmoqda';
    case 'save':
      return 'Savollar testga joylanmoqda…';
  }
}

/** Hali kelmagan bosqich ostidagi qator: u nima qiladi. */
function stageAhead(stage: StageKey, pdf: boolean): string {
  switch (stage) {
    case 'prepare':
      return pdf ? 'Hajmi va formati tekshiriladi' : 'Mavzu va savollar soni tayyorlanadi';
    case 'send':
      return 'Serverga yuboriladi';
    case 'generate':
      return pdf ? 'AI matndan savol va javob tuzadi' : 'AI mavzu bo‘yicha savol tuzadi';
    case 'save':
      return 'Savollar testga joylanadi';
  }
}

/** O'tib ketgan bosqich ostidagi qator. `questions` — tugagan ish aytgan son. */
function stageBehind(stage: StageKey, pdf: boolean, questions: number | null): string {
  switch (stage) {
    case 'prepare':
      return pdf ? 'Hajmi va formati mos' : 'So‘rov tayyor';
    case 'send':
      return 'Serverga yetib bordi';
    case 'generate':
      return questions === null ? 'Savollar tuzildi' : `${questions} ta savol tuzildi`;
    case 'save':
      return 'Test saqlandi';
  }
}

/** Ish nimadan boshlangani — mobil `JobSource`. */
export interface JobSource {
  title: string;
  meta: string;
  /** Fayl: qizil PDF yorlig'i bilan chiziladi, aks holda fan belgisi. */
  pdf: boolean;
}

export function JobProgress({
  job, timedOut, method, source, onDone, onRetry, onChangeMethod,
}: {
  job: QuizJob;
  timedOut: boolean;
  method: Method;
  source: JobSource;
  onDone: (quizId: number) => void;
  onRetry: () => void;
  onChangeMethod: () => void;
}) {
  const done = isDone(job);
  const failed = job.status === 'failed' || timedOut;
  const pdf = method === 'pdf';

  // Tugaganda sanoq to'xtaydi: "0:48 ichida tayyor bo'ldi" shu lahzani
  // ko'rsatishi kerak (mobil ishi tugaganda `_ticker` bekor qilinadi).
  const seconds = useSeconds(!done && !failed);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  // `onDone` har safar yangi funksiya bo'lib keladi, shuning uchun u effektning
  // bog'liqligi emas — aks holda taymer har renderda qaytadan boshlanardi.
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const quizId = job.quizId;
  useEffect(() => {
    if (!done || quizId === null) return;
    const timer = window.setTimeout(() => doneRef.current(quizId), SUCCESS_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [done, quizId]);

  if (failed) {
    return (
      <Failed
        method={method}
        source={source}
        timedOut={timedOut}
        onRetry={onRetry}
        onChangeMethod={onChangeMethod}
      />
    );
  }

  // Yiqilganda ham `progress` 100 bo'lishi mumkin, shuning uchun muvaffaqiyat
  // faqat `isDone` dan chiqadi.
  const percent = done ? 100 : job.progress;
  const active = done ? STAGES.length - 1 : stageOf(job.progress);

  /*
    Ishchi qayta urinayotganda `message` ga "AI qayta urinmoqda (2/3)" yozadi.
    Matnning o'zi ko'rsatilmaydi — faqat qayta urinish borligi olinadi.
  */
  const retrying = (job.message ?? '').toLowerCase().includes('qayta urin');
  const slow = !done && (retrying || seconds > SLOW_AFTER_SECONDS);

  return (
    <div className="flex-1 flex flex-col" style={{ gap: 14 }}>
      <StepDots
        first={pdf ? 'Fayl' : 'Mavzu'}
        second="AI test tuzadi"
        step={done ? 'done' : 2}
      />

      <Hero
        percent={percent}
        done={done}
        coreTag={active <= 1 ? 'QABUL' : active === 2 ? 'O‘YLAYAPTI' : 'SAQLAYAPTI'}
        stageText={`${active + 1} / ${STAGES.length} bosqich`}
        elapsed={done
          ? `${clock} ichida tayyor bo‘ldi`
          : slow
            ? `${clock} o‘tdi · odatdagidan uzoqroq`
            : `${clock} o‘tdi · odatda 1–2 daqiqa`}
      />

      <div style={{
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        borderRadius: 22, padding: 8, display: 'flex', flexDirection: 'column',
      }}>
        {STAGES.map((stage, index) => (
          <StageRow
            key={stage}
            stage={stage}
            pdf={pdf}
            state={done || index < active ? 'done' : index === active ? 'active' : 'pending'}
            step={index + 1}
            questions={job.questionCount}
            note={index === active && !done && retrying ? 'Qayta urinilmoqda' : null}
          />
        ))}
      </div>

      <SourceCard source={source} />

      <div style={{ marginTop: 'auto', paddingTop: 8 }}>
        <Note
          state={done ? 'done' : slow ? 'slow' : 'waiting'}
          onOpen={done && quizId !== null ? () => onDone(quizId) : null}
        />
      </div>
    </div>
  );
}

/** Sahna, foiz va chiziq turadigan gradient panel. */
function Hero({ percent, done, coreTag, stageText, elapsed }: {
  percent: number;
  done: boolean;
  coreTag: string;
  stageText: string;
  elapsed: string;
}) {
  return (
    <div
      className="relative overflow-hidden"
      style={{
        borderRadius: 26, padding: '18px 18px 16px', color: '#FFFFFF',
        background: done
          ? 'linear-gradient(155deg, #1E7A45 0%, #135C33 100%)'
          : 'linear-gradient(155deg, var(--r-primary-fill) 0%, #0B4D4D 100%)',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}
    >
      <span aria-hidden="true" style={{
        position: 'absolute', right: -60, top: -70, width: 220, height: 220, borderRadius: 999,
        background: 'radial-gradient(circle, color-mix(in srgb, var(--r-accent) 22%, transparent), transparent 70%)',
      }} />

      <Scene done={done} coreTag={coreTag} />

      <span
        className="r-title relative text-center tabular-nums"
        aria-label={`Jarayon ${percent} foiz`}
        style={{
          fontSize: 40, fontWeight: 700, lineHeight: 1,
          color: done ? '#FFFFFF' : 'var(--r-accent)',
        }}
      >
        {percent}%
      </span>

      <div className="relative flex flex-col" style={{ gap: 8 }}>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="relative overflow-hidden"
          style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.16)' }}
        >
          <div
            className="relative overflow-hidden"
            style={{
              width: `${percent}%`, height: 10, borderRadius: 5,
              background: done ? '#7BE0A3' : 'linear-gradient(90deg, var(--r-accent), #FFD36E)',
              transition: 'width 800ms ease',
            }}
          >
            <span aria-hidden="true" className="make-shine" style={{
              position: 'absolute', top: 0, bottom: 0, width: '40%',
              background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))',
            }} />
          </div>
        </div>

        <div className="flex justify-between" style={{ gap: 10, fontSize: 12, color: 'rgba(255,255,255,0.78)' }}>
          <span className="flex items-center min-w-0" style={{ gap: 6 }}>
            <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            {elapsed}
          </span>
          <span className="shrink-0">{stageText}</span>
        </div>
      </div>
    </div>
  );
}

/** PDF → AI yadrosi → savol kartalari. Faqat bezak. */
function Scene({ done, coreTag }: { done: boolean; coreTag: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex items-center justify-between"
      style={{ height: 84 }}
    >
      {/* Skaner chizig'i yuguradigan hujjat. */}
      <span
        className="relative overflow-hidden flex flex-col"
        style={{
          width: 56, height: 70, borderRadius: 10, background: '#FFFFFF',
          transform: 'rotate(-5deg)', boxShadow: '0 8px 18px rgba(0,0,0,0.18)',
          padding: '10px 8px', boxSizing: 'border-box', gap: 5,
        }}
      >
        <span style={{ height: 4, width: '70%', borderRadius: 2, background: 'var(--r-primary-fill)' }} />
        <span style={{ height: 3, width: '100%', borderRadius: 2, background: '#E3E8E6' }} />
        <span style={{ height: 3, width: '85%', borderRadius: 2, background: '#E3E8E6' }} />
        <span style={{ height: 3, width: '92%', borderRadius: 2, background: '#E3E8E6' }} />
        {!done && (
          <span className="make-scan" style={{
            position: 'absolute', left: 0, right: 0, height: 3,
            background: '#3FD1C2', boxShadow: '0 0 10px 2px rgba(63,209,194,0.7)',
          }} />
        )}
      </span>

      <Conveyor />

      {/* Yadro. */}
      <span className="relative shrink-0" style={{ width: 64, height: 64 }}>
        <span className="make-glow" style={{
          position: 'absolute', inset: -6, borderRadius: 22, filter: 'blur(8px)',
          background: done ? 'rgba(123,224,163,0.18)' : 'color-mix(in srgb, var(--r-accent) 14%, transparent)',
        }} />
        <span className="relative overflow-hidden flex items-center justify-center" style={{
          position: 'absolute', inset: 0, borderRadius: 18, padding: 3, boxSizing: 'border-box',
        }}>
          {!done && (
            <span className="make-spin" style={{
              position: 'absolute', inset: '-40%',
              background: 'conic-gradient(from 0deg, color-mix(in srgb, var(--r-accent) 75%, transparent), rgba(255,255,255,0.08) 35%, rgba(255,255,255,0.08) 65%, color-mix(in srgb, var(--r-accent) 75%, transparent))',
            }} />
          )}
          <span className="relative flex flex-col items-center justify-center" style={{
            width: '100%', height: '100%', borderRadius: 15,
            background: done ? '#1E7A45' : '#0D5555',
          }}>
            {done ? (
              <Check className="w-7 h-7" strokeWidth={3} style={{ color: '#FFFFFF' }} />
            ) : (
              <>
                <span className="r-title" style={{
                  fontSize: 20, fontWeight: 700, lineHeight: 1, color: '#FFFFFF',
                }}>
                  AI
                </span>
                <span style={{
                  fontSize: 8, fontWeight: 800, letterSpacing: '0.08em', color: '#E8C67A',
                }}>
                  {coreTag}
                </span>
              </>
            )}
          </span>
        </span>
      </span>

      <Conveyor />

      {/* Chiqib kelayotgan savol kartalari. */}
      <span className="relative shrink-0" style={{ width: 66, height: 74 }}>
        {[
          { left: 0, top: 0, delay: '0s' },
          { left: 10, top: 22, delay: '1s' },
          { left: 4, top: 44, delay: '2s' },
        ].map((card) => (
          <span
            key={card.delay}
            className="make-card flex flex-col"
            style={{
              position: 'absolute', left: card.left, top: card.top, width: 56,
              padding: 6, boxSizing: 'border-box', borderRadius: 9, gap: 4,
              background: '#FFFFFF', boxShadow: '0 6px 14px rgba(0,0,0,0.16)',
              animationDelay: card.delay,
            }}
          >
            <span style={{ height: 3, width: '80%', borderRadius: 2, background: '#1B2626' }} />
            <span className="flex" style={{ gap: 3 }}>
              {[0, 1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  style={{
                    width: 8, height: 8, borderRadius: 999, boxSizing: 'border-box',
                    background: dot === 1 ? 'var(--r-success)' : 'transparent',
                    border: dot === 1 ? 0 : '1.5px solid #C9D3D0',
                  }}
                />
              ))}
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}

/** Nuqtalar oqimi — sahnaning bo'laklarini bog'laydi. */
function Conveyor() {
  return (
    <span className="make-flow" style={{
      flex: 1, height: 3, margin: '0 8px', borderRadius: 2,
      backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.75) 1.5px, transparent 2px)',
      backgroundSize: '8px 3px',
    }} />
  );
}

type RowState = 'done' | 'active' | 'pending';

/** Bosqichlar ro'yxatining bitta qatori. */
function StageRow({ stage, pdf, state, step, questions, note }: {
  stage: StageKey;
  pdf: boolean;
  state: RowState;
  step: number;
  questions: number | null;
  /** Ishlayotgan bosqichning qatorini almashtiradi, masalan qayta urinish. */
  note: string | null;
}) {
  const Icon = state === 'done' ? Check : STAGE_ICONS[stage];
  const line = state === 'done' ? stageBehind(stage, pdf, questions)
    : state === 'active' ? (note ?? stageHeadline(stage, pdf))
      : stageAhead(stage, pdf);
  const lineColor = state === 'done' ? 'var(--r-success)'
    : state === 'active' ? (note !== null ? 'var(--r-warn)' : 'var(--r-primary)')
      : 'var(--r-text2)';

  return (
    <div
      className="relative flex items-center"
      style={{
        gap: 12, padding: '9px 10px', borderRadius: 15,
        background: state === 'active' ? 'var(--r-tint)' : 'transparent',
      }}
    >
      <span
        className="relative flex items-center justify-center shrink-0"
        style={{
          width: 32, height: 32, borderRadius: 999, boxSizing: 'border-box',
          background: state === 'done' ? 'var(--r-success)'
            : state === 'active' ? 'var(--r-surface)' : 'var(--r-bg)',
          border: state === 'pending' ? '1.5px dashed var(--r-outline)' : 0,
          color: state === 'done' ? '#FFFFFF'
            : state === 'active' ? 'var(--r-primary)' : 'var(--r-text2)',
        }}
      >
        {state === 'active' && (
          <span aria-hidden="true" className="make-spin-fast" style={{
            position: 'absolute', inset: -3, borderRadius: 999,
            border: '3px solid transparent', borderTopColor: 'var(--r-primary)',
          }} />
        )}
        <Icon className="w-[15px] h-[15px]" strokeWidth={2.6} />
      </span>

      <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
        <span style={{
          fontSize: 14, fontWeight: state === 'pending' ? 600 : 800,
          color: state === 'pending' ? 'var(--r-text2)' : 'var(--r-text)',
        }}>
          {stageLabel(stage, pdf, state)}
        </span>
        <span style={{ fontSize: 12, lineHeight: 1.3, color: lineColor }}>{line}</span>
      </span>

      <span className="shrink-0" style={{
        fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 999,
        background: state === 'done' ? 'color-mix(in srgb, var(--r-success) 12%, transparent)'
          : state === 'active' ? 'var(--r-acc-tint)' : 'var(--r-bg)',
        color: state === 'done' ? 'var(--r-success)'
          : state === 'active' ? 'var(--r-warn)' : 'var(--r-text2)',
      }}>
        {state === 'done' ? 'Tayyor' : state === 'active' ? 'Hozir' : `${step}-bosqich`}
      </span>
    </div>
  );
}

/**
 * Ish nimadan tuzilayotgani: tanlangan fayl yoki fan va savollar soni.
 *
 * Avval jarayon ekrani so'rov haqida hech narsa ko'rsatmasdi, shuning uchun
 * noto'g'ri fayl tanlagan o'quvchi buni ikki daqiqadan keyin bilardi.
 */
function SourceCard({ source, failed = false }: { source: JobSource; failed?: boolean }) {
  return (
    <div className="flex items-center" style={{
      gap: 12, padding: 12, borderRadius: 18,
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      {source.pdf ? (
        <span
          aria-hidden="true"
          className="flex items-end justify-center shrink-0"
          style={{
            width: 40, height: 46, borderRadius: 9, background: 'var(--r-err-tint)',
            paddingBottom: 6, boxSizing: 'border-box',
          }}
        >
          <span style={{
            fontSize: 9, fontWeight: 800, color: '#FFFFFF',
            background: 'var(--r-error)', padding: '1px 5px', borderRadius: 3,
          }}>
            PDF
          </span>
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="flex items-center justify-center shrink-0"
          style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'var(--r-tint)', color: 'var(--r-primary)',
          }}
        >
          <Sparkles className="w-5 h-5" strokeWidth={2.2} />
        </span>
      )}

      <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 3 }}>
        <span className="truncate" style={{ fontSize: 14, fontWeight: 800, color: 'var(--r-text)' }}>
          {source.title}
        </span>
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>{source.meta}</span>
      </span>

      {failed ? (
        <CircleAlert
          className="w-5 h-5 shrink-0"
          strokeWidth={2.2}
          aria-label="Bajarilmadi"
          style={{ color: 'var(--r-error)' }}
        />
      ) : (
        <CircleCheck
          className="w-5 h-5 shrink-0"
          strokeWidth={2.2}
          aria-label="Qabul qilindi"
          style={{ color: 'var(--r-success)' }}
        />
      )}
    </div>
  );
}

/** Pastdagi eslatma: sahifani yopmang, uzoqroq ketdi yoki test ochilmoqda. */
function Note({ state, onOpen }: {
  state: 'waiting' | 'slow' | 'done';
  /** Kutmasdan darhol ochadi. */
  onOpen: (() => void) | null;
}) {
  const done = state === 'done';
  const tone = done ? 'var(--r-success)' : 'var(--r-warn)';
  const fill = done ? 'color-mix(in srgb, var(--r-success) 12%, transparent)' : 'var(--r-acc-tint)';
  const icon = done
    ? <CircleCheck className="w-[18px] h-[18px]" strokeWidth={2.2} />
    : state === 'slow'
      ? <Hourglass className="w-[18px] h-[18px]" strokeWidth={2.2} />
      : <Monitor className="w-[18px] h-[18px]" strokeWidth={2.2} />;
  const title = done ? 'Test ochilmoqda…' : state === 'slow' ? 'Odatdagidan uzoqroq' : 'Sahifani yopmang';
  const text = done
    ? 'Bir soniyada savollar ekraniga o‘tasiz'
    : state === 'slow'
      ? 'Katta fayllar va uzun mavzular uzoqroq ishlanadi — sahifani yopmang'
      : 'Test tayyor bo‘lgach shu yerda o‘zi ochiladi';

  const body = (
    <>
      <span className="flex items-center justify-center shrink-0" style={{
        width: 36, height: 36, borderRadius: 12, background: 'var(--r-surface)', color: tone,
      }}>
        {icon}
      </span>
      <span className="flex-1 min-w-0 flex flex-col text-left" style={{ gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: tone }}>{title}</span>
        <span style={{ fontSize: 12, lineHeight: 1.35, color: 'var(--r-text2)' }}>{text}</span>
      </span>
      {done && <ArrowRight className="w-5 h-5 shrink-0" strokeWidth={2.4} style={{ color: tone }} />}
    </>
  );

  const style = {
    gap: 12, padding: '12px 14px', borderRadius: 16, background: fill,
    width: '100%', border: 0, textAlign: 'left' as const,
  };

  return onOpen !== null
    ? (
      <button type="button" onClick={onOpen} aria-label="Testni ochish" className="flex items-center" style={style}>
        {body}
      </button>
    )
    : <div className="flex items-center" style={style}>{body}</div>;
}

/** Ish yiqilgan yoki javobsiz qolgan holati. */
function Failed({ method, source, timedOut, onRetry, onChangeMethod }: {
  method: Method;
  source: JobSource;
  timedOut: boolean;
  onRetry: () => void;
  onChangeMethod: () => void;
}) {
  /*
    Ishning o'z `error` maydoni AI xizmatini inglizcha keltiradi
    (`docs/BACKEND_ISSUES.md`), shuning uchun sabab shu yerda yozilgan.
  */
  const reason = timedOut
    ? 'Jarayon juda uzoq davom etdi va to‘xtatildi. Xizmat band bo‘lishi mumkin.'
    : 'AI so‘rovni testga aylantira olmadi. Manba mos kelmasligi yoki xizmat band bo‘lishi mumkin.';

  // Keyingi qadam usulga qarab farq qiladi: PDF odatda fayl tufayli,
  // mavzudan test esa yozilishi tufayli yiqiladi.
  const tips = method === 'pdf'
    ? [
      'PDF ichida tanlanadigan matn bo‘lsin — faqat rasmdan iborat fayl o‘qilmaydi.',
      'Fayl hajmi 5 MB dan oshmasin.',
    ]
    : [
      'Mavzuni aniqroq yozing: fan, bo‘lim va qamrab olinadigan savollar.',
      'Savollar sonini kamaytirib ko‘ring.',
    ];

  return (
    <div className="flex flex-col" style={{ gap: 12 }}>
      <div style={{
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        borderRadius: 'var(--r-radius-block)', padding: '26px 16px 22px',
        display: 'flex', flexDirection: 'column',
      }}>
        <span className="flex items-center justify-center self-center" style={{
          width: 60, height: 60, borderRadius: 16,
          background: 'var(--r-err-tint)', color: 'var(--r-error)',
        }}>
          <CircleAlert className="w-[30px] h-[30px]" strokeWidth={2} />
        </span>
        <h2 className="r-title text-center" style={{
          fontSize: 20, fontWeight: 700, marginTop: 16, color: 'var(--r-text)',
        }}>
          Test yaratilmadi
        </h2>
        <p className="text-center self-center" style={{
          fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 6, maxWidth: 290,
        }}>
          {reason}
        </p>

        <div style={{
          marginTop: 18, padding: '12px 14px 14px', borderRadius: 12, background: 'var(--r-bg)',
        }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-text)' }}>
            Nima qilish mumkin
          </span>
          {tips.map((tip) => (
            <span key={tip} className="flex" style={{ gap: 8, marginTop: 9 }}>
              <span aria-hidden="true" className="shrink-0" style={{
                width: 6, height: 6, borderRadius: 999, marginTop: 6,
                background: 'var(--r-primary)',
              }} />
              <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--r-text2)' }}>{tip}</span>
            </span>
          ))}
        </div>
      </div>

      <SourceCard source={source} failed />

      <div className="flex flex-col" style={{ gap: 10, marginTop: 8 }}>
        <Button block onClick={onRetry}>Qayta urinish</Button>
        <Button block variant="outline" onClick={onChangeMethod}>Boshqa usulni tanlash</Button>
      </div>
    </div>
  );
}

/**
 * Ish boshlanganidan beri o'tgan soniyalar. `running` o'chganda sanoq
 * to'xtaydi va oxirgi qiymat qoladi.
 */
function useSeconds(running: boolean): number {
  const startedAt = useRef(Date.now());
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const tick = () => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  return seconds;
}
