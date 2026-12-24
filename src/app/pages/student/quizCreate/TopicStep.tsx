import { useEffect, useState } from 'react';
import { Check, ChevronDown, Lightbulb, Minus, Plus } from 'lucide-react';
import { ErrorBanner, Modal } from '../../../components/registon';
import { subjectStyle } from '../../../lib/subject';
import { LIMITS, fetchSubjects, type Subject } from './api';
import { BottomBar, SparkBadge, StepTitle } from './CreateChrome';

/**
 * "Mavzudan test" — kanvasdagi `MavzudanTest` va `MavzudanTestYozilgan`
 * artbordlari: uch raqamlangan bo'lim va pastda qadalgan tugma.
 *
 * Kanvasda fan tanlagichi to'rtta fanni navbat bilan almashtiradi. Bu yerda
 * fanlar backenddan keladi va sakkiztagacha bo'ladi, shuning uchun qator
 * bosilganda ro'yxat ochiladi.
 *
 * Kanvasdagi mavzu takliflari ("Kvadrat tenglama", "Kasrlar") har fan uchun
 * qo'lda yozilgan matnlar edi — sakkizta fan uchun ularni o'ylab topish
 * kerak bo'lardi, shuning uchun qo'yilmadi; maslahat qatori qoldi.
 */

const PRESETS = [10, 20, 30, 50];

export function TopicStep({
  subjectId, onSubject, description, onDescription, questions, onQuestions,
  error, starting, onSubmit,
}: {
  subjectId: number | null;
  /** Fanning o'zi qaytariladi: jarayon ekrani uning nomini ko'rsatadi. */
  onSubject: (subject: Subject) => void;
  description: string;
  onDescription: (value: string) => void;
  questions: number;
  onQuestions: (value: number) => void;
  error: string | null;
  starting: boolean;
  onSubmit: () => void;
}) {
  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchSubjects()
      .then((rows) => { if (!cancelled) setSubjects(rows); })
      .catch(() => { if (!cancelled) setSubjects([]); });
    return () => { cancelled = true; };
  }, []);

  const selected = subjects?.find((s) => s.id === subjectId) ?? null;
  const ready = subjectId !== null && description.trim() !== '';

  return (
    <div className="flex-1 flex flex-col" style={{ gap: 16 }}>
      <StepTitle
        title="Mavzudan test"
        subtitle="Mavzuni yozing — AI savol va variantlarni o‘zi tuzadi."
        badge={<SparkBadge />}
      />

      <Field number={1} label="FAN">
        <SubjectRow
          subject={selected}
          loading={subjects === null}
          onOpen={() => setPicking(true)}
        />
      </Field>

      <Field number={2} label="MAVZU">
        <textarea
          value={description}
          onChange={(event) => onDescription(event.target.value)}
          rows={3}
          placeholder="Masalan: 9-sinf fizika, Nyuton qonunlari va ishqalanish kuchi"
          aria-label="Mavzu"
          className="w-full outline-none"
          style={{
            minHeight: 104, padding: '14px 16px', borderRadius: 18,
            background: 'var(--r-surface)',
            border: description.trim() === ''
              ? '1.5px solid var(--r-border)'
              : '2px solid var(--r-primary)',
            boxShadow: description.trim() === ''
              ? 'none'
              : '0 0 0 4px color-mix(in srgb, var(--r-primary) 10%, transparent)',
            color: 'var(--r-text)', fontSize: 15, lineHeight: 1.45,
            fontFamily: 'var(--r-font-body)', resize: 'vertical',
            transition: 'border-color 160ms ease-out, box-shadow 160ms ease-out',
          }}
        />
        <p className="flex items-center" style={{
          gap: 6, fontSize: 12, color: 'var(--r-text2)', margin: 0,
        }}>
          <Lightbulb className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} style={{ color: 'var(--r-warn)' }} />
          Qanchalik aniq yozsangiz, savollar shunchalik mos bo‘ladi
        </p>
      </Field>

      <Field number={3} label="SAVOLLAR SONI">
        <CountCard value={questions} onChange={onQuestions} />
      </Field>

      {error !== null && <ErrorBanner>{error}</ErrorBanner>}

      <BottomBar
        hint={ready
          ? `${questions} ta savol · ~2 daqiqada tayyor`
          : subjectId === null ? 'Davom etish uchun fanni tanlang' : 'Davom etish uchun mavzuni yozing'}
        tone={ready ? 'ok' : 'muted'}
        disabled={!ready}
        loading={starting}
        onSubmit={onSubmit}
      />

      <Modal
        open={picking}
        onClose={() => setPicking(false)}
        title="Fanni tanlang"
      >
        <div className="flex flex-col" style={{ gap: 8 }}>
          {(subjects ?? []).map((subject) => {
            const { icon: Icon, color } = subjectStyle(subject.name);
            const on = subject.id === subjectId;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={on}
                onClick={() => { onSubject(subject); setPicking(false); }}
                className="flex items-center w-full text-left"
                style={{
                  gap: 12, minHeight: 56, padding: '8px 12px', borderRadius: 16,
                  background: on ? 'var(--r-tint)' : 'var(--r-surface)',
                  border: `${on ? 2 : 1}px solid ${on ? 'var(--r-primary)' : 'var(--r-border)'}`,
                  color: 'var(--r-text)',
                }}
              >
                <span className="flex items-center justify-center shrink-0" style={{
                  width: 40, height: 40, borderRadius: 13,
                  background: `color-mix(in srgb, ${color} 18%, transparent)`, color,
                }}>
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </span>
                <span className="flex-1 min-w-0 truncate" style={{ fontSize: 15, fontWeight: 700 }}>
                  {subject.name}
                </span>
                {on && <Check className="w-5 h-5 shrink-0" strokeWidth={2.4} style={{ color: 'var(--r-primary)' }} />}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

/** Raqamlangan bo'lim sarlavhasi va uning ichidagilar. */
function Field({ number, label, children }: {
  number: number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      <span style={{
        fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: 'var(--r-text2)',
      }}>
        {number} · {label}
      </span>
      {children}
    </div>
  );
}

/** Tanlangan fan: rangli belgisi, nomi va ro'yxatni ochadigan strelka. */
function SubjectRow({ subject, loading, onOpen }: {
  subject: Subject | null;
  loading: boolean;
  onOpen: () => void;
}) {
  const { icon: Icon, color } = subjectStyle(subject?.name);
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={loading}
      aria-label="Fanni tanlash"
      className="flex items-center w-full text-left"
      style={{
        gap: 12, padding: '10px 12px 10px 10px', minHeight: 64,
        border: '1px solid var(--r-border)', borderRadius: 18,
        background: 'var(--r-surface)', color: 'var(--r-text)',
      }}
    >
      <span className="flex items-center justify-center shrink-0" style={{
        width: 42, height: 42, borderRadius: 13,
        background: subject === null
          ? 'var(--r-tint)'
          : `color-mix(in srgb, ${color} 18%, transparent)`,
        color: subject === null ? 'var(--r-text2)' : color,
      }}>
        <Icon className="w-5 h-5" strokeWidth={2} />
      </span>

      <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
        <span className="truncate" style={{ fontSize: 16, fontWeight: 800 }}>
          {loading ? 'Fanlar yuklanmoqda…' : subject?.name ?? 'Fan tanlanmagan'}
        </span>
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
          {subject === null ? 'Ro‘yxatdan tanlash uchun bosing' : 'Boshqa fanni tanlash uchun bosing'}
        </span>
      </span>

      <ChevronDown className="w-5 h-5 shrink-0" strokeWidth={2.2} style={{ color: 'var(--r-primary)' }} />
    </button>
  );
}

/** Savollar soni: yirik raqam, kamaytir/ko'paytir va to'rtta tayyor qiymat. */
function CountCard({ value, onChange }: {
  value: number;
  onChange: (next: number) => void;
}) {
  const set = (next: number) => onChange(
    Math.max(LIMITS.minQuestions, Math.min(LIMITS.maxQuestions, next)),
  );
  const atMin = value <= LIMITS.minQuestions;
  const atMax = value >= LIMITS.maxQuestions;

  return (
    <div style={{
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <div className="flex items-center" style={{ gap: 12 }}>
        <span className="flex-1 flex flex-col" style={{ gap: 4 }}>
          <span className="flex items-baseline whitespace-nowrap" style={{ gap: 6 }}>
            <span className="r-title tabular-nums" style={{
              fontSize: 32, fontWeight: 700, lineHeight: 1, color: 'var(--r-primary)',
            }}>
              {value}
            </span>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--r-text)' }}>ta savol</span>
          </span>
          <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
            {LIMITS.minQuestions} tadan {LIMITS.maxQuestions} tagacha
          </span>
        </span>

        <span className="flex" style={{
          gap: 6, padding: 4, borderRadius: 14, background: 'var(--r-bg)',
        }}>
          <button
            type="button"
            aria-label="Savollar sonini kamaytirish"
            disabled={atMin}
            onClick={() => set(value - 1)}
            className="flex items-center justify-center"
            style={{
              width: 40, height: 40, border: 0, borderRadius: 11,
              background: 'var(--r-surface)', color: 'var(--r-text)',
              opacity: atMin ? 0.4 : 1,
            }}
          >
            <Minus className="w-4 h-4" strokeWidth={2.6} />
          </button>
          <button
            type="button"
            aria-label="Savollar sonini ko‘paytirish"
            disabled={atMax}
            onClick={() => set(value + 1)}
            className="flex items-center justify-center"
            style={{
              width: 40, height: 40, border: 0, borderRadius: 11,
              background: 'var(--r-primary-fill)', color: '#FFFFFF',
              opacity: atMax ? 0.4 : 1,
            }}
          >
            <Plus className="w-4 h-4" strokeWidth={2.6} />
          </button>
        </span>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
        {PRESETS.map((preset) => {
          const on = preset === value;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={on}
              onClick={() => set(preset)}
              style={{
                height: 36, borderRadius: 11,
                background: on ? 'var(--r-accent)' : 'var(--r-surface)',
                color: on ? 'var(--r-on-accent)' : 'var(--r-text)',
                border: on ? 0 : '1px solid var(--r-border)',
                fontSize: 14, fontWeight: 800,
              }}
            >
              {preset}
            </button>
          );
        })}
      </div>
    </div>
  );
}
