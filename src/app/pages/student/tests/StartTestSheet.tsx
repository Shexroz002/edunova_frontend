import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ChevronRight, Infinity as InfinityIcon, Play, Search, Sparkles, Star } from 'lucide-react';
import { Button, ErrorBanner, Modal, Skeleton } from '../../../components/registon';
import { formatMinutes } from '../../../lib/format';
import { subjectName, subjectStyle } from '../../../lib/subject';
import {
  fetchQuizzes, recommendedMinutes, startSinglePlayer, TIME_OPTIONS,
  type QuizSummary,
} from './startTestApi';

/**
 * "Test ishlash" — testni va vaqt limitini tanlab, yakka sessiyani boshlaydi.
 *
 * Manba: mobil `start_test_sheet.dart`. Mobilda bu ikkita pastki oyna
 * (sheet + quiz picker); web'da bitta modal ichidagi ikkita ko'rinish —
 * ichma-ich oyna ochmaslik uchun.
 *
 * Chaqiruvchi testni bilsa [quiz] beriladi; fanni bilsa — [subject], shunda
 * tanlov ro'yxati o'sha fanga toraytirilgan holda ochiladi.
 */
export function StartTestSheet({
  open, onClose, quiz: initialQuiz = null, subject = null,
}: {
  open: boolean;
  onClose: () => void;
  quiz?: QuizSummary | null;
  subject?: string | null;
}) {
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<QuizSummary | null>(initialQuiz);
  const [minutes, setMinutes] = useState<number | null>(null);
  /**
   * Vaqtsiz — boshlang'ich holat. Avval tavsiya etilgan daqiqa oldindan
   * tanlab qo'yilardi, ya'ni hech nima bosmagan o'quvchi bilmagan holda
   * taymer bilan boshlab yuborardi.
   */
  const [untimed, setUntimed] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  // Testlar bormi — `quiz_list` `user_id` bo'yicha filtrlaydi, shuning uchun
  // yangi ro'yxatdan o'tgan o'quvchida test yo'q va unga bo'sh tanlov emas,
  // "Test yaratish" kerak.
  const [hasQuizzes, setHasQuizzes] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    setQuiz(initialQuiz);
    setMinutes(null);
    setUntimed(true);
    setError(null);
    setPicking(false);

    let cancelled = false;
    fetchQuizzes({ size: 1 })
      .then((items) => { if (!cancelled) setHasQuizzes(items.length > 0); })
      // Tekshiruv yiqilsa tanlov qoldiriladi: bu yo'l bilan xato qilish
      // bo'sh oynaga olib keladi, teskarisi — yagona harakatni yashiradi.
      .catch(() => { if (!cancelled) setHasQuizzes(true); });

    return () => { cancelled = true; };
  }, [open, initialQuiz]);

  const recommended = useMemo(() => recommendedMinutes(quiz), [quiz]);
  const empty = hasQuizzes === false && quiz === null;

  const choose = (picked: QuizSummary) => {
    setQuiz(picked);
    // Yangi test — yangi tanlov: vaqt yana tanlanmagan holatiga qaytadi,
    // aks holda oldingi test uchun qo'yilgan limit sezdirmay o'tib ketardi.
    setMinutes(null);
    setUntimed(true);
    setError(null);
    setPicking(false);
  };

  const start = async () => {
    if (!quiz || (!untimed && minutes === null)) return;

    setStarting(true);
    setError(null);
    try {
      const started = await startSinglePlayer(quiz.id, untimed ? null : minutes);
      onClose();
      navigate(`/student/test-taking/${started.sessionId}`, {
        // Tanlangan vaqt e'tiborga olinmadi: o'quvchi eski sessiyasiga
        // qaytdi. Buni aytmasak, taymer "noto'g'ri" ko'rinadi.
        state: started.resumed
          ? { notice: "Tugallanmagan testingiz o'sha joyidan davom ettirildi." }
          : undefined,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Testni boshlab bo'lmadi");
    } finally {
      setStarting(false);
    }
  };

  const footer = empty ? (
    <Button
      block
      icon={<Sparkles className="w-5 h-5" />}
      onClick={() => { onClose(); navigate('/student/quiz/new'); }}
    >
      Test yaratish
    </Button>
  ) : (
    <Button block icon={<Play className="w-5 h-5" fill="currentColor" strokeWidth={0} />}
      loading={starting} disabled={!quiz} onClick={start}>
      Boshlash
    </Button>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={picking ? (subject ? `${subject} bo'yicha testlar` : 'Testni tanlang') : 'Test ishlash'}
      footer={picking ? undefined : footer}
    >
      {picking ? (
        <QuizPicker subject={subject} selectedId={quiz?.id ?? null} onPick={choose} />
      ) : (
        <div className="flex flex-col" style={{ gap: 18 }}>
          <p style={{ fontSize: 14, color: 'var(--r-text2)', marginTop: -6 }}>
            Testni tanlang, xohlasangiz vaqt limiti qo'ying
          </p>

          {empty ? (
            <div className="text-center" style={{ padding: '12px 0' }}>
              <p className="r-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
                Sizda hali test yo'q
              </p>
              <p style={{ fontSize: 14, color: 'var(--r-text2)', marginTop: 6 }}>
                Ishlash uchun avval test yarating.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col" style={{ gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Test</span>
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  disabled={starting}
                  className="flex items-center gap-3 text-left w-full"
                  style={{
                    minHeight: 64,
                    padding: '10px 8px 10px 12px',
                    borderRadius: 'var(--r-radius-card)',
                    background: quiz ? 'var(--r-tint)' : 'var(--r-bg)',
                    border: `${quiz ? 1.5 : 1}px solid ${quiz ? 'var(--r-primary)' : 'var(--r-border)'}`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="flex items-center justify-center shrink-0"
                    style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--r-surface)', color: 'var(--r-primary)' }}
                  >
                    {quiz
                      ? <ChosenIcon quiz={quiz} />
                      : <Search className="w-5 h-5" strokeWidth={2} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    {quiz ? (
                      <span className="flex flex-col" style={{ gap: 2 }}>
                        <span className="line-clamp-2" style={{ fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, color: 'var(--r-text)' }}>
                          {quiz.title}
                        </span>
                        <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
                          {subjectName(quiz.subject) || "Fan ko'rsatilmagan"}, {quiz.questionCount} ta savol
                        </span>
                      </span>
                    ) : (
                      <span className="line-clamp-2" style={{ fontSize: 15, color: 'var(--r-text2)' }}>
                        {subject ? `${subjectName(subject)} bo'yicha test tanlang` : 'Testni tanlang'}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--r-text2)' }} />
                </button>
              </div>

              <div className="flex flex-col" style={{ gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Vaqt limiti</span>
                <div className="flex flex-wrap gap-2" style={{ opacity: quiz && !starting ? 1 : 0.55 }}>
                  {/* Boshida turadi: bu daqiqalar qatoridagi yana bir qiymat
                      emas, butunlay boshqa rejim. */}
                  <TimeChip
                    label="Vaqtsiz"
                    icon={<InfinityIcon className="w-4 h-4" />}
                    active={untimed && Boolean(quiz)}
                    disabled={!quiz || starting}
                    onClick={() => { setUntimed(true); }}
                  />
                  {TIME_OPTIONS.map((option) => (
                    <TimeChip
                      key={option}
                      label={formatMinutes(option)}
                      // Tavsiya "Vaqtsiz" tanlangan paytda ham ko'rinadi: u
                      // tanlovni emas, qaysi limit mos kelishini bildiradi.
                      star={option === recommended && Boolean(quiz)}
                      active={option === minutes && !untimed && Boolean(quiz)}
                      disabled={!quiz || starting}
                      onClick={() => { setUntimed(false); setMinutes(option); }}
                    />
                  ))}
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--r-text2)' }}>
                  {untimed
                    ? quiz === null
                      ? 'Vaqt hisoblanmaydi — xohlagan paytda davom ettirasiz. Test tanlangach mos vaqt ★ bilan belgilanadi.'
                      : `Vaqt hisoblanmaydi — to'xtatib, keyin o'sha joyidan davom ettirasiz. Limit kerak bo'lsa, ${formatMinutes(recommended ?? 0)} tavsiya etiladi.`
                    : 'Vaqt tugaganda test avtomatik yakunlanadi.'}
                </p>
              </div>
            </>
          )}

          {error && <ErrorBanner>{error}</ErrorBanner>}
        </div>
      )}
    </Modal>
  );
}

function TimeChip({
  label, active, disabled, onClick, icon, star = false,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  star?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-1.5"
      style={{
        height: 44,
        padding: '0 14px',
        borderRadius: 'var(--r-radius-pill)',
        background: active ? 'var(--r-tint)' : 'var(--r-surface)',
        border: `${active ? 1.5 : 1}px solid ${active ? 'var(--r-primary)' : 'var(--r-border)'}`,
        color: active ? 'var(--r-primary)' : 'var(--r-text2)',
        fontSize: 14,
        fontWeight: 600,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {icon}
      {star && <Star className="w-4 h-4" style={{ color: 'var(--r-accent)' }} fill="currentColor" strokeWidth={0} />}
      {label}
    </button>
  );
}

/** Test tanlash ro'yxati — mobil `quiz_picker_sheet.dart`. */
/** Test tanlagich — musobaqa yaratish sahifasi ham shu ro'yxatni ishlatadi. */
export function QuizPicker({
  subject, selectedId, onPick,
}: {
  subject: string | null;
  selectedId: number | null;
  onPick: (quiz: QuizSummary) => void;
}) {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<QuizSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setError(null);
      fetchQuizzes({ search, subject })
        .then((rows) => { if (!cancelled) setItems(rows); })
        .catch((err: unknown) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : "Testlarni yuklab bo'lmadi");
          setItems([]);
        });
    }, search ? 300 : 0);

    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [search, subject]);

  return (
    <div className="flex flex-col" style={{ gap: 12 }}>
      <label className="flex items-center gap-2.5" style={{
        height: 48, padding: '0 14px', borderRadius: 'var(--r-radius-btn)',
        background: 'var(--r-bg)', border: '1px solid var(--r-border)',
      }}>
        <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--r-text2)' }} />
        <span className="sr-only">Test qidirish</span>
        <input
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Test nomi bo'yicha qidiring..."
          className="flex-1 min-w-0 bg-transparent outline-none"
          style={{ fontSize: 15, color: 'var(--r-text)' }}
        />
      </label>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {items === null ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} height={64} radius={14} />)}
        </div>
      ) : items.length === 0 ? (
        <p className="text-center" style={{ fontSize: 14, color: 'var(--r-text2)', padding: '24px 0' }}>
          {search ? 'Bunday test topilmadi.' : 'Testlar yo‘q.'}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => {
            const on = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onPick(item)}
                className="flex items-center gap-3 text-left w-full"
                style={{
                  minHeight: 64,
                  padding: '10px 12px',
                  borderRadius: 'var(--r-radius-card)',
                  background: on ? 'var(--r-tint)' : 'var(--r-surface)',
                  border: `${on ? 1.5 : 1}px solid ${on ? 'var(--r-primary)' : 'var(--r-border)'}`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="flex items-center justify-center shrink-0"
                  style={{
                    width: 40, height: 40, borderRadius: 10, color: 'var(--r-primary)',
                    background: on ? 'var(--r-surface)' : 'var(--r-tint)',
                  }}
                >
                  <ChosenIcon quiz={item} />
                </span>
                <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
                  <span className="line-clamp-2" style={{ fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, color: 'var(--r-text)' }}>
                    {item.title}
                  </span>
                  <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
                    {subjectName(item.subject) || "Fan ko'rsatilmagan"}, {item.questionCount} ta savol
                  </span>
                </span>
                <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--r-text2)' }} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Testning fani bo'yicha belgi — mobil `SubjectStyle.of`. */
function ChosenIcon({ quiz }: { quiz: { subject?: string | null } }) {
  const Icon = subjectStyle(quiz.subject).icon;
  return <Icon style={{ width: 20, height: 20 }} strokeWidth={1.9} />;
}
