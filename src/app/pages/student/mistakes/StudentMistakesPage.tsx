import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Check, ChevronRight, RefreshCw } from 'lucide-react';
import {
  Button, Card, Content, EmptyState, ErrorView, LoadingView, SectionHeading,
} from '../../../components/registon';
import { formatUntil } from '../../../lib/format';
import { subjectName, subjectStyle } from '../../../lib/subject';
import {
  fetchOverview, overviewIsEmpty, type MistakeOverview, type MistakeSubject,
} from './api';

/**
 * Xatolar banki — mobil `mistakes/presentation/mistakes_screen.dart`.
 *
 * O'quvchi xato qilgan har bir savol, o'z jadvali bilan. Bankni server
 * o'quvchining javoblar tarixidan to'ldiradi, shuning uchun bu ekran hech
 * narsa urug'lantirmaydi — birinchi kirishdayoq to'la ochiladi.
 */

export function StudentMistakesPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<MistakeOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchOverview()
      .then(setOverview)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Bankni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const review = (subject?: string) => {
    navigate(subject === undefined
      ? '/student/mistakes/review'
      : `/student/mistakes/review?subject=${encodeURIComponent(subject)}`);
  };

  return (
    <Content maxWidth={760} className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 4 }}>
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
          Xatolarim
        </h1>
      </div>

      {loading ? (
        <LoadingView />
      ) : error !== null || overview === null ? (
        <ErrorView message={error ?? "Bankni yuklab bo'lmadi"} onRetry={load} />
      ) : overviewIsEmpty(overview) ? (
        // Hali hech qachon xato qilinmagan, ya'ni mashq qiladigan narsa yo'q.
        <EmptyState
          icon={<RefreshCw className="w-8 h-8" strokeWidth={1.8} />}
          title="Xatolaringiz yo‘q"
          message="Test ishlang — xato qilgan savollaringiz shu yerda to‘planadi va takrorlash uchun qaytadi."
          action={{ label: 'Test ishlash', onClick: () => navigate('/student/tests') }}
        />
      ) : (
        <>
          {overview.due > 0
            ? <DueCard overview={overview} onStart={() => review()} />
            : <NothingDue nextDueAt={overview.nextDueAt} total={overview.total} />}

          <SectionHeading subtitle={`${overview.total} ta savol saqlangan`}>
            Fanlar bo‘yicha
          </SectionHeading>

          <Card padding={0}>
            {overview.subjects.map((subject, index) => (
              <SubjectRow
                key={subject.subject}
                subject={subject}
                first={index === 0}
                onClick={() => review(subject.subject)}
              />
            ))}
          </Card>

          {overview.clearedLast30Days > 0 && (
            <>
              <SectionHeading>O‘zlashtirilgan</SectionHeading>
              <Cleared cleared={overview.clearedLast30Days} open={overview.total} />
            </>
          )}
        </>
      )}
    </Content>
  );
}

/**
 * Bank ekranining yagona harakati: bugungi takrorlashni boshlash, asosiy
 * sahifa boshlaydigan o'sha turkuaz panelda.
 *
 * Ball emas, sanoq bilan aytilgan: takrorlash — mashq, u Natijalarga hech
 * narsa yozmaydi va o'rtacha ballni qimirlatmaydi.
 */
function DueCard({ overview, onStart }: { overview: MistakeOverview; onStart: () => void }) {
  // "Matematika 6, Fizika 4", navbati uzuni birinchi.
  const breakdown = overview.subjects
    .filter((s) => s.due > 0)
    .slice(0, 3)
    .map((s) => `${subjectName(s.subject)} ${s.due}`)
    .join(', ');

  return (
    <div style={{
      padding: '14px 16px 16px', borderRadius: 16,
      background: 'var(--r-panel)', color: 'var(--r-on-panel)',
    }}>
      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-accent)' }}>Bugun takrorlash</p>
      <p className="r-title tabular-nums truncate" style={{
        fontSize: 30, fontWeight: 700, lineHeight: 1.15, marginTop: 4,
      }}>
        {overview.due} ta savol
      </p>
      {breakdown !== '' && (
        <p className="line-clamp-2" style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: 4 }}>
          {breakdown}
        </p>
      )}
      <div style={{ marginTop: 14 }}>
        <Button
          block
          // Turkuaz panelda za'faron harakat — mobildagidek.
          style={{ background: 'var(--r-accent)', color: 'var(--r-on-accent)', border: 0 }}
          icon={<RefreshCw className="w-5 h-5" strokeWidth={2} />}
          onClick={onStart}
        >
          Takrorlashni boshlash
        </Button>
      </div>
    </div>
  );
}

/**
 * Bugungi navbat bo'sh, lekin bank bo'sh emas.
 *
 * "Baribir mashq qilish" yo'q: oraliqni kutib turish — oraliqni ishlatadigan
 * narsaning o'zi, ko'proq mashq xohlagan o'quvchi esa test ishlay oladi.
 */
function NothingDue({ nextDueAt, total }: { nextDueAt: Date | null; total: number }) {
  return (
    <Card padding={16}>
      <div className="flex items-start" style={{ gap: 14 }}>
        <span className="flex items-center justify-center shrink-0" style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'var(--r-tint)', color: 'var(--r-success)',
        }}>
          <Check className="w-6 h-6" strokeWidth={2.4} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="r-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
            Bugungi takror tugadi
          </p>
          <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 4 }}>
            {total} ta savol takrorlashda qoldi.
            {nextDueAt !== null && ` Keyingisi ${formatUntil(nextDueAt)} qaytadi.`}
          </p>
        </div>
      </div>
    </Card>
  );
}

/**
 * Bankdagi bitta fan: nechtasi ochiq va ular qachon qaytadi.
 *
 * Fan bo'yicha guruhlangan, chunki o'quvchi o'quv vaqtini shunday rejalashtiradi
 * — "bugun bir soat matematika" — mavzu esa savolning o'z ichida.
 */
function SubjectRow({ subject, first, onClick }: {
  subject: MistakeSubject;
  first: boolean;
  onClick: () => void;
}) {
  const due = subject.due > 0;
  const name = subjectName(subject.subject);
  const Icon = subjectStyle(subject.subject).icon;
  // Tayyori bo'lsa "6 tasi bugun", aks holda qachon qaytishi.
  const meta = due
    ? `${subject.due} tasi bugun`
    : subject.nextDueAt === null ? 'navbatda' : `${formatUntil(subject.nextDueAt)} qaytadi`;

  const body = (
    <>
      <span className="flex items-center justify-center shrink-0" style={{
        width: 40, height: 40, borderRadius: 10,
        background: due ? 'var(--r-tint)' : 'var(--r-bg)',
        color: due ? 'var(--r-primary)' : 'var(--r-text2)',
      }}>
        <Icon className="w-5 h-5" strokeWidth={2} />
      </span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {name}
        </span>
        <span className="truncate" style={{
          fontSize: 13, marginTop: 2,
          fontWeight: due ? 600 : 400,
          color: due ? 'var(--r-warn)' : 'var(--r-text2)',
        }}>
          {meta}
        </span>
      </span>
      <span className="tabular-nums shrink-0" style={{
        marginLeft: -2, fontSize: 14, fontWeight: 600,
        color: due ? 'var(--r-text)' : 'var(--r-text2)',
      }}>
        {subject.total} ta
      </span>
      <span className="flex items-center justify-center shrink-0" style={{ width: 26 }}>
        {due && <ChevronRight className="w-5 h-5" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />}
      </span>
    </>
  );

  const style = {
    gap: 12,
    minHeight: 64,
    padding: '10px 12px',
    width: '100%',
    textAlign: 'left' as const,
  };

  // Chiziq belgidan keyin boshlanadi — mobil `Divider(indent: 64)`.
  const divider = first ? null : (
    <span aria-hidden="true" className="block" style={{
      height: 1, marginLeft: 64, background: 'var(--r-border)',
    }} />
  );

  // Faqat tayyor savoli bor fanni alohida takrorlash mumkin.
  if (!due) {
    return (
      <>
        {divider}
        <div className="flex items-center" style={style}>{body}</div>
      </>
    );
  }

  return (
    <>
      {divider}
      <button
        type="button"
        onClick={onClick}
        aria-label={`${name}, ${subject.total} ta savol, ${meta}`}
        className="flex items-center"
        style={{ ...style, background: 'transparent', border: 0 }}
      >
        {body}
      </button>
    </>
  );
}

/** Ko'rishga arziydigan natija: bankdan butunlay chiqqan savollar. */
function Cleared({ cleared, open }: { cleared: number; open: number }) {
  const share = cleared + open === 0 ? 0 : cleared / (cleared + open);
  return (
    <Card padding="12px 14px 14px">
      <div className="flex items-center" style={{ gap: 8 }}>
        <span className="flex-1" style={{ fontSize: 14, color: 'var(--r-text2)' }}>
          O‘tgan 30 kunda
        </span>
        <span className="tabular-nums" style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-success)' }}>
          {cleared} ta savol
        </span>
      </div>
      <div className="overflow-hidden" style={{
        height: 8, borderRadius: 4, background: 'var(--r-tint)', marginTop: 8,
      }}>
        <span className="block h-full" style={{
          width: `${Math.min(100, Math.max(0, share * 100))}%`,
          background: 'var(--r-success)', borderRadius: 4,
        }} />
      </div>
    </Card>
  );
}
