import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  ChevronRight, History, Play, Search, SearchX, Trophy, X,
} from 'lucide-react';
import {
  Content, EmptyState, ErrorView, LoadingView,
} from '../../../components/registon';
import { formatPercent, formatShortDuration, historyGroup } from '../../../lib/format';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { fetchOverall } from '../stats/api';
import { StartTestSheet } from '../tests/StartTestSheet';
import { LeaderboardSheet } from './LeaderboardSheet';
import { ResultDetailSheet, band } from './ResultDetailSheet';
import {
  answeredOf, canResume, fetchAllHistory, isFinished, isMultiplayer, percentOf, spentSeconds,
  type HistoryItem,
} from './api';

/**
 * Test tarixi Registon uslubida — mobil `results/presentation/results_screen.dart`.
 *
 * O'rtacha va eng yaxshi ball, tartib, so'ng natijalar sanalar bo'yicha —
 * har sanaga bitta karta.
 */

/** Ro'yxat tartibi. Uchalasi ham tartib — "Barchasi" ular orasida turmaydi. */
type ResultSort = 'recent' | 'best' | 'worst';

const SORT_LABELS: Record<ResultSort, string> = {
  recent: 'Yangi',
  best: 'Eng yaxshi',
  worst: 'Eng past',
};

interface ResultGroup {
  label: string;
  items: HistoryItem[];
}

/**
 * Qatorlarni `Bugun` / `Kecha` / `Bu hafta` / oy bo'yicha ajratadi.
 *
 * Faqat ro'yxat sana tartibida turganida ma'noga ega; ball bo'yicha
 * saralaganda sanalar aralashadi.
 */
function groupByDate(items: HistoryItem[]): ResultGroup[] {
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const date = item.finishedAt ?? item.createdAt;
    const label = date === null ? 'Sana yo‘q' : historyGroup(date);
    const list = groups.get(label);
    if (list) list.push(item); else groups.set(label, [item]);
  }
  return [...groups].map(([label, list]) => ({ label, items: list }));
}

export function StudentResultsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [average, setAverage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sort, setSort] = useState<ResultSort>('recent');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);

  const [detail, setDetail] = useState<HistoryItem | null>(null);
  const [leaderboard, setLeaderboard] = useState<HistoryItem | null>(null);
  const [starting, setStarting] = useState(false);
  /** Bir martalik avtomatik ochishni qo'riqlaydi. */
  const autoOpened = useRef(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchAllHistory()
      .then(setItems)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Tarixni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Statistika va asosiy sahifa ko'rsatadigan o'rtachaning o'zi. Bu yerda
  // qayta hisoblash bitta ilovaga ikki xil "o'rtacha ball" bergan edi.
  useEffect(() => {
    fetchOverall().then((stats) => setAverage(stats.averagePercent)).catch(() => undefined);
  }, []);

  // `?session=` bilan kelingan bo'lsa, o'sha sessiyaning reytingi ochiladi.
  useEffect(() => {
    if (autoOpened.current || !items) return;
    const requested = Number(params.get('session'));
    if (!Number.isFinite(requested) || requested <= 0) return;
    autoOpened.current = true;
    const match = items.find((item) => item.sessionId === requested);
    if (match) setLeaderboard(match);
    const next = new URLSearchParams(params);
    next.delete('session');
    setParams(next, { replace: true });
  }, [items, params, setParams]);

  const toggleSearch = () => {
    setSearchOpen((open) => {
      if (open) setQuery('');
      return !open;
    });
  };

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const visible = useMemo(() => {
    if (!items) return [];
    const needle = query.trim().toLowerCase();
    // Web kabi: test nomi yoki fan bo'yicha.
    const matching = needle === '' ? items : items.filter((item) => (
      (item.title ?? '').toLowerCase().includes(needle)
      || (item.subject ?? '').toLowerCase().includes(needle)
    ));
    if (sort === 'recent') return matching;
    const list = [...matching];
    list.sort((a, b) => sort === 'best'
      ? percentOf(b) - percentOf(a)
      : percentOf(a) - percentOf(b));
    return list;
  }, [items, query, sort]);

  // Sana sarlavhalari faqat ro'yxat sana tartibida turganida ma'noga ega.
  const groups = sort === 'recent' ? groupByDate(visible) : [{ label: '', items: visible }];
  const best = (items ?? []).filter(isFinished)
    .reduce((max, item) => Math.max(max, percentOf(item)), 0);

  const openRow = (item: HistoryItem) => {
    // Ochiq sessiyada ko'rsatadigan natija yo'q — qator testning o'ziga
    // qaytaradi.
    if (canResume(item)) navigate(`/student/test-taking/${item.sessionId}`);
    else setDetail(item);
  };

  return (
    <Content maxWidth={760} className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Natijalar
        </h1>
        <button
          type="button"
          aria-label={searchOpen ? 'Qidiruvni yopish' : 'Qidirish'}
          onClick={toggleSearch}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          {searchOpen
            ? <X className="w-5 h-5" strokeWidth={2} />
            : <Search className="w-5 h-5" strokeWidth={2} />}
        </button>
      </div>

      {searchOpen && (
        <div style={{ marginBottom: 12 }}>
          <label className="flex items-center" style={{
            gap: 10, height: 48, padding: '0 14px', borderRadius: 14,
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          }}>
            <Search className="shrink-0" style={{ width: 20, height: 20, color: 'var(--r-text2)' }} strokeWidth={2} />
            <span className="sr-only">Natijalarni izlash</span>
            <input
              ref={searchInput}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Test nomi yoki fan bo'yicha qidiring..."
              className="flex-1 min-w-0 bg-transparent outline-none"
              style={{ border: 0, color: 'var(--r-text)', fontSize: 15 }}
            />
          </label>
          {query.trim() !== '' && visible.length > 0 && (
            <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 8 }}>
              {visible.length} ta natija topildi
            </p>
          )}
        </div>
      )}

      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <>
          {items && items.length > 0 && (
            <>
              <Summary count={items.length} average={average} best={best} />
              <SortRow sort={sort} onSelect={setSort} />
            </>
          )}

          {visible.length === 0 ? (
            <EmptyState
              icon={query === ''
                ? <History className="w-8 h-8" strokeWidth={1.8} />
                : <SearchX className="w-8 h-8" strokeWidth={1.8} />}
              title={query === '' ? 'Hali natija yo‘q' : 'Natija topilmadi'}
              message={query === ''
                ? 'Birinchi testni ishlang — natijalaringiz shu yerda sanalar bo‘yicha to‘planadi.'
                : `"${query}" bo‘yicha hech narsa yo‘q`}
              action={query === ''
                ? { label: 'Test ishlash', onClick: () => setStarting(true) }
                : undefined}
            />
          ) : (
            groups.filter((group) => group.items.length > 0).map((group) => (
              <div key={group.label || 'all'}>
                {group.label === '' ? (
                  <div style={{ height: 14 }} />
                ) : (
                  <div className="flex items-end" style={{ gap: 8, margin: '20px 0 10px' }}>
                    <h2 className="r-title flex-1 min-w-0" style={{
                      fontSize: 22, fontWeight: 700, color: 'var(--r-text)',
                    }}>
                      {group.label}
                    </h2>
                    <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>
                      {group.items.length} ta test
                    </span>
                  </div>
                )}
                <div style={{
                  borderRadius: 20, background: 'var(--r-surface)',
                  border: '1px solid var(--r-border)', overflow: 'hidden',
                }}>
                  {group.items.map((item, index) => (
                    <ResultRow
                      key={item.sessionId}
                      item={item}
                      first={index === 0}
                      onOpen={() => openRow(item)}
                      onLeaderboard={() => setLeaderboard(item)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </>
      )}

      <ResultDetailSheet
        open={detail !== null}
        item={detail}
        onClose={() => setDetail(null)}
        onLeaderboard={setLeaderboard}
      />

      <LeaderboardSheet
        open={leaderboard !== null}
        sessionId={leaderboard?.sessionId ?? null}
        title={leaderboard?.title}
        date={leaderboard ? (leaderboard.finishedAt ?? leaderboard.createdAt) : null}
        onClose={() => setLeaderboard(null)}
      />

      <StartTestSheet open={starting} onClose={() => setStarting(false)} />
    </Content>
  );
}

/**
 * O'rtacha, eng yaxshi va testlar soni turkuaz panelda; panel Statistikani
 * ochadi.
 *
 * Bu ilgari to'rtta plitali 159 piksellik karta edi. Ikkitasi olib tashlandi:
 * "Savollar" quruq fakt, "Jami vaqt" esa `finishedAt - createdAt` ni
 * qo'shardi — ya'ni ochiq qolgan testni sanaydi, sarflangan vaqtni emas.
 */
function Summary({ count, average, best }: {
  count: number;
  average: number;
  best: number;
}) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate('/student/statistics')}
      aria-label={`O‘rtacha ball ${formatPercent(average)}, eng yuqori ${formatPercent(best)}, ${count} ta test. Statistikani ochish`}
      className="relative w-full overflow-hidden flex items-center text-left"
      style={{
        gap: 10, padding: '14px 14px 14px 18px', borderRadius: 20,
        background: 'var(--r-panel)', color: 'var(--r-on-panel)', border: 0,
      }}
    >
      <svg
        aria-hidden="true"
        width="150" height="150" viewBox="0 0 150 150"
        className="absolute pointer-events-none"
        style={{ right: -40, top: -50, color: 'var(--r-on-panel)', opacity: 0.1 }}
      >
        <circle cx="75" cy="75" r="51" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="75" cy="75" r="75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <Figure label="O‘rtacha ball" value={formatPercent(average)} color="var(--r-on-panel)" />
      {/* Qorong'i mavzuning yashili ikkala mavzuda ham panelda o'qiladi. */}
      <Figure label="Eng yuqori" value={formatPercent(best)} color="#74C978" />
      <Figure label="Testlar" value={String(count)} color="var(--r-on-panel)" />

      <span className="flex items-center justify-center shrink-0" style={{
        width: 40, height: 40, borderRadius: 999,
        background: 'color-mix(in srgb, var(--r-on-panel) 15%, transparent)',
      }}>
        <ChevronRight className="w-6 h-6" strokeWidth={2} />
      </span>
    </button>
  );
}

function Figure({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <span className="relative flex-1 min-w-0 flex flex-col">
      {/* Tor ekranda "O'rtacha ball" kesilib qolmasin — kanvasdagidek 12px
          va ikki qatorga sig'adi. */}
      <span style={{ fontSize: 12, lineHeight: 1.25, color: 'var(--r-on-panel2)' }}>{label}</span>
      <span className="r-title tabular-nums truncate" style={{ fontSize: 26, fontWeight: 700, color }}>
        {value}
      </span>
    </span>
  );
}

/** Uchala tartib bitta tanlovda. */
function SortRow({ sort, onSelect }: { sort: ResultSort; onSelect: (value: ResultSort) => void }) {
  return (
    <div className="flex" style={{
      gap: 4, padding: 4, borderRadius: 16, background: 'var(--r-tint)', marginTop: 12,
    }}>
      {(['recent', 'best', 'worst'] as const).map((option) => {
        const selected = option === sort;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(option)}
            className="flex-1 flex items-center justify-center min-w-0"
            style={{
              height: 44, borderRadius: 12, border: 0,
              background: selected ? 'var(--r-surface)' : 'transparent',
              boxShadow: selected ? '0 1px 2px color-mix(in srgb, var(--r-text) 20%, transparent)' : 'none',
            }}
          >
            {/* Mobilda 15 px va sig'masa `FittedBox` kichraytiradi; web'da
                o'lcham oldindan 14 px, shunda "Eng yaxshi" 330 px da butun. */}
            <span className="truncate" style={{
              padding: '0 6px', fontSize: 14, fontWeight: 600,
              color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
            }}>
              {SORT_LABELS[option]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Tarixdagi bitta yakunlangan — yoki tashlab ketilgan — test: kichik halqada
 * ball, nomi, so'ng fan va test nimaga tushgani.
 */
function ResultRow({ item, first, onOpen, onLeaderboard }: {
  item: HistoryItem;
  first: boolean;
  onOpen: () => void;
  onLeaderboard: () => void;
}) {
  const subject = subjectName(item.subject);
  const SubjectIcon = subjectStyle(item.subject).icon;
  const resume = canResume(item);
  const detail = detailOf(item);

  return (
    <div>
      {!first && (
        <span aria-hidden="true" className="block" style={{
          height: 1, margin: '0 14px', background: 'var(--r-border)',
        }} />
      )}
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left flex items-start"
        style={{ gap: 14, padding: '12px 8px 12px 14px' }}
      >
        {/*
          Yakunlangan test har doim o'z foizini oladi — javobsiz qolgan
          savollari bo'lsa ham; ular ballga kirgan. Baholanmagani esa hech
          qanday raqam ko'rsatmaydi: u hali natija emas.
        */}
        <ScoreRing percent={isFinished(item) ? percentOf(item) : null} />
        <span className="flex-1 min-w-0 flex flex-col">
          <span className="line-clamp-2" style={{
            fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: 'var(--r-text)',
          }}>
            {item.title?.trim() || 'Test'}
          </span>
          <span style={{ fontSize: 14, lineHeight: 1.4, color: 'var(--r-text2)', marginTop: 4 }}>
            {subject && (
              <>
                <SubjectIcon
                  className="inline-block align-text-bottom"
                  style={{ width: 15, height: 15, marginRight: 4, color: 'var(--r-primary)' }}
                  strokeWidth={2}
                />
                <span style={{ fontWeight: 600, color: 'var(--r-primary)' }}>{subject}</span>
              </>
            )}
            {detail && (
              <>
                {subject && <span style={{ color: 'var(--r-outline)' }}>{'  •  '}</span>}
                {detail}
              </>
            )}
          </span>
        </span>
        {!resume && (
          <ChevronRight className="w-[22px] h-[22px] shrink-0" style={{ color: 'var(--r-text2)', marginTop: 4 }} />
        )}
      </button>

      {/* Musobaqadagi o'rin va reytingga yo'l. */}
      {isMultiplayer(item) && (
        <div style={{ padding: '0 14px 1px', marginTop: -15 }}>
          <RankChip item={item} onClick={onLeaderboard} />
        </div>
      )}

      {/*
        Sarlavha yonida "Davom ettirish" uchun joy yo'q; o'z qatorida esa
        hech narsani kesmaydi va tugallanmagan testni darhol ajratib turadi.
      */}
      {resume && (
        <div style={{ padding: '0 14px 12px' }}>
          <button
            type="button"
            onClick={onOpen}
            className="w-full flex items-center justify-center"
            style={{
              gap: 6, height: 44, borderRadius: 10, border: 0,
              background: 'var(--r-tint)', color: 'var(--r-primary)', fontSize: 15, fontWeight: 600,
            }}
          >
            <Play className="w-5 h-5" fill="currentColor" strokeWidth={0} />
            Davom ettirish
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Test nimaga tushgani yoki qayergacha yetgani: "5 savol · 2 daq",
 * "15/30 javob", "Javob berilmagan".
 */
function detailOf(item: HistoryItem): string | null {
  // Davom ettiriladigan qatorda pastda tugma turadi va nima qilish
  // mumkinligini o'zi aytadi; meta qatoriga faqat fan qoladi.
  if (canResume(item)) return null;
  const total = item.totalQuestions ?? 0;
  const answered = answeredOf(item);
  // Savollar soni yo'q — aytadigan nisbat ham yo'q: "0/0" hech narsani
  // bildirmaydi.
  const count = total === 0 || answered === 0
    ? 'Javob berilmagan'
    : answered >= total ? `${total} savol` : `${answered}/${total} javob`;
  const spent = spentSeconds(item);
  return spent === null || answered === 0 ? count : `${count} · ${formatShortDuration(spent)}`;
}

/**
 * Ball o'z pog'onasi rangidagi kichik halqada; baholanmagan urinishda bo'sh
 * halqa ichida chiziqcha.
 */
function ScoreRing({ percent }: { percent: number | null }) {
  const size = 52;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const tone = percent === null
    ? { fill: 'var(--r-border)', text: 'var(--r-text2)' }
    : band(percent);
  const value = percent === null ? 0 : Math.min(100, Math.max(0, percent)) / 100;

  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--r-tint)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={tone.fill} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center tabular-nums" style={{
        fontSize: 14, fontWeight: 600, color: tone.text,
      }}>
        {percent === null ? '—' : formatPercent(percent)}
      </span>
    </span>
  );
}

/**
 * Musobaqadagi o'rin, "2-o'rin / 5", va reytingga yo'l.
 *
 * "Reyting" ilgari har qatorda tugma edi, yakka testlarda ham — u yerda
 * reytingda bitta odam turadi: siz.
 */
function RankChip({ item, onClick }: { item: HistoryItem; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${item.rank}-o‘rin, ${item.participantCount} kishidan. Reytingni ochish`}
      className="flex items-center"
      // Ko'rinadigan yorliq 26 px, bosiladigan maydon esa 44 — mobilda ham
      // shunday, shunda barmoq uchun joy yetadi.
      style={{ height: 44, padding: 0, border: 0, background: 'transparent' }}
    >
      <span className="flex items-center" style={{
        gap: 4, height: 26, padding: '0 9px', borderRadius: 999,
        background: 'var(--r-acc-tint)', color: 'var(--r-warn)', fontSize: 13, fontWeight: 600,
      }}>
        <Trophy className="w-[14px] h-[14px] shrink-0" strokeWidth={2} />
        {item.rank}-o‘rin / {item.participantCount}
      </span>
    </button>
  );
}
