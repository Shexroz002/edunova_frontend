import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { BookOpen, Lock, Play, Plus, Search } from 'lucide-react';
import {
  Button, Card, Content, EmptyState, ErrorBanner, Skeleton,
} from '../../../components/registon';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { fetchQuizPage, suggestedMinutes, type QuizSummary } from './startTestApi';
import { StartTestSheet } from './StartTestSheet';
import { SystemQuizNotice } from './SystemQuizNotice';

/**
 * O'quvchining testlari — qidiruv va cheksiz aylantirish bilan.
 *
 * Manba: mobil `tests_screen.dart`. Web'da uchta hisoblagichli gradient karta
 * yo'q: ulardan biri ostidagi natija qatorini so'zma-so'z takrorlardi, qolgan
 * ikkitasi esa filtr emas, shunchaki son edi. Har bir test — 298 dp'lik karta
 * emas, bitta qator.
 */
const PAGE_SIZE = 20;

export function StudentTestsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const subject = params.get('subject');

  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<QuizSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [starting, setStarting] = useState<QuizSummary | null>(null);
  const [notice, setNotice] = useState<QuizSummary | null>(null);

  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchQuizPage({ search: debounced, subject, page: 1, size: PAGE_SIZE })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
        setPage(result.page);
        setPages(result.pages);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Testlarni yuklab bo'lmadi");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [debounced, subject]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || page >= pages) return;
    setLoadingMore(true);
    fetchQuizPage({ search: debounced, subject, page: page + 1, size: PAGE_SIZE })
      .then((result) => {
        setItems((current) => [...current, ...result.items]);
        setPage(result.page);
        setPages(result.pages);
      })
      // O'tkinchi xato ro'yxatni buzmaydi — keyingi aylantirishda qayta uriniladi.
      .catch(() => undefined)
      .finally(() => setLoadingMore(false));
  }, [loading, loadingMore, page, pages, debounced, subject]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0]?.isIntersecting) loadMore(); },
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  /** Tafsilotni ochadi, tizim testi uchun esa uning o'rniga izohni. */
  const open = (quiz: QuizSummary) => {
    if (quiz.canEdit) navigate(`/student/tests/${quiz.id}`);
    else setNotice(quiz);
  };

  return (
    <Content width="text" className="py-4 pb-10" >
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Testlar
        </h1>
        {/* Mobilda bu suzuvchi tugma; web'da sarlavha yonida turgani qulayroq. */}
        <Button icon={<Plus className="w-5 h-5" />} onClick={() => navigate('/student/quiz/new')}>
          Test yaratish
        </Button>
      </div>

      <label className="flex items-center gap-2.5" style={{
        height: 48, padding: '0 14px', borderRadius: 'var(--r-radius-btn)',
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--r-text2)' }} />
        <span className="sr-only">Testlarni izlash</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Testlarni izlash..."
          className="flex-1 min-w-0 bg-transparent outline-none"
          style={{ fontSize: 15, color: 'var(--r-text)' }}
        />
      </label>

      <p className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)', margin: '14px 0 8px' }}>
        {total} ta test
      </p>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {loading ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={66} radius={14} />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-8 h-8" strokeWidth={1.8} />}
          title={debounced ? 'Hech narsa topilmadi' : "Hozircha test yo'q"}
          message={debounced
            ? "Boshqa so'z bilan qidirib ko'ring."
            : "PDF yuklang yoki AI dan so'rang — test bir necha daqiqada tayyor bo'ladi."}
          action={debounced ? undefined : { label: 'Test yaratish', onClick: () => navigate('/student/quiz/new') }}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((quiz) => (
            <QuizRow key={quiz.id} quiz={quiz} onOpen={() => open(quiz)} onStart={() => setStarting(quiz)} />
          ))}
          <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />
          {loadingMore && <Skeleton height={66} radius={14} />}
        </div>
      )}

      <StartTestSheet
        open={starting !== null}
        quiz={starting}
        onClose={() => setStarting(null)}
      />

      <SystemQuizNotice
        quiz={notice}
        onClose={() => setNotice(null)}
        onStart={() => { const quiz = notice; setNotice(null); setStarting(quiz); }}
      />
    </Content>
  );
}

/** Bitta test: nimani qamraydi, qancha vaqt oladi va boshlash yo'li. */
function QuizRow({
  quiz, onOpen, onStart,
}: {
  quiz: QuizSummary;
  onOpen: () => void;
  onStart: () => void;
}) {
  // Savollari hali tayyor bo'lmagan testni ishlab bo'lmaydi.
  const ready = quiz.questionCount > 0;

  // Bitta rang: fanning o'z belgisi, turkuazda — mobil `QuizRow`.
  const Icon = subjectStyle(quiz.subject).icon;

  const subject = subjectName(quiz.subject);
  const meta = [
    subject === '' ? null : subject,
    ready ? `${quiz.questionCount} savol` : "savol yo'q",
    ready ? `~${suggestedMinutes(quiz)} daqiqa` : null,
  ].filter(Boolean).join(', ');

  return (
    <Card padding={12} style={{ opacity: ready ? 1 : 0.6 }}>
      <div className="flex items-center" style={{ gap: 9 }}>
        <button
          type="button"
          onClick={onOpen}
          className="flex items-center flex-1 min-w-0 text-left"
          style={{ gap: 11 }}
        >
          <span
            aria-hidden="true"
            className="flex items-center justify-center shrink-0"
            style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--r-tint)', color: 'var(--r-primary)' }}
          >
            <Icon style={{ width: 20, height: 20 }} strokeWidth={1.9} />
          </span>
          <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 4 }}>
            <span className="line-clamp-2" style={{ fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, color: 'var(--r-text)' }}>
              {quiz.title}
            </span>
            <span className="flex items-center gap-2 min-w-0">
              {!quiz.canEdit && (
                <span
                  className="shrink-0 inline-flex items-center"
                  style={{
                    height: 22, padding: '0 8px', borderRadius: 'var(--r-radius-pill)',
                    border: '1px solid var(--r-outline)', color: 'var(--r-text2)',
                    fontSize: 11, fontWeight: 600,
                  }}
                >
                  Tizim testi
                </span>
              )}
              <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{meta}</span>
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onStart}
          disabled={!ready}
          aria-label={ready ? `${quiz.title} — boshlash` : "Savollar hali tayyor emas"}
          className="flex items-center justify-center shrink-0"
          style={{
            // Ko'rinadigan kvadrat 40 px, bosiladigan maydon esa 44 — mobilda
            // ham shunday, shunda barmoq uchun joy yetadi.
            width: 44, height: 44, padding: 0, border: 0, background: 'transparent',
            cursor: ready ? 'pointer' : 'not-allowed',
          }}
        >
          <span
            className="flex items-center justify-center"
            style={{
              width: 40, height: 40, borderRadius: 10,
              background: ready ? 'var(--r-primary-fill)' : 'transparent',
              color: ready ? '#FFFFFF' : 'var(--r-text2)',
              border: ready ? 'none' : '1.5px solid var(--r-outline)',
              boxSizing: 'border-box',
            }}
          >
            {ready
              ? <Play style={{ width: 21, height: 21 }} fill="currentColor" strokeWidth={0} />
              : <Lock style={{ width: 17, height: 17 }} strokeWidth={2} />}
          </span>
        </button>
      </div>
    </Card>
  );
}
