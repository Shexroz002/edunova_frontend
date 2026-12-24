import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, ClipboardCheck, Grid3x3, Minus, PartyPopper, X,
} from 'lucide-react';
import {
  Content, EmptyState, ErrorView, LoadingView, Modal, QuestionView,
  type OptionState,
} from '../../../components/registon';
import { difficultyLabel } from '../tests/startTestApi';
import { subjectName } from '../../../lib/subject';
import {
  fetchReview, isAnswered, isCorrect, isWrong, type ReviewItem, type ReviewOption,
} from './api';
import { MapLegend, QuestionMapGrid, type MapCellStatus } from './QuestionMap';

/**
 * Savolma-savol xatolar tahlili — mobil `session/presentation/review_screen.dart`.
 *
 * Har bir savolda to'g'ri javob yashil, o'quvchining noto'g'ri tanlovi qizil,
 * nima bo'lgani bir qatorda.
 */

type ReviewFilter = 'all' | 'wrong' | 'unanswered';

const FILTER_NAMES: Record<ReviewFilter, string> = {
  all: 'Barchasi',
  wrong: 'Xato',
  unanswered: 'Javobsiz',
};

export function StudentErrorAnalysisPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);

  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!Number.isFinite(sessionId)) {
      setError('Sessiya topilmadi');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetchReview(sessionId)
      .then(setItems)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Tahlilni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(load, [load]);

  // Ro'yxat kelgach sahifani `ReviewBody` o'zi chizadi: xarita tugmasi unda
  // bo'lgani uchun ramka ikki marta chizilmasin.
  if (items && items.length > 0 && !loading && !error) {
    return <ReviewBody items={items} />;
  }

  return (
    <ReviewFrame onBack={() => navigate(-1)}>
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <EmptyState
          icon={<ClipboardCheck className="w-8 h-8" strokeWidth={1.8} />}
          title="Tahlil uchun ma’lumot yo‘q"
          message="Bu testda ko‘rib chiqiladigan savol topilmadi."
        />
      )}
    </ReviewFrame>
  );
}

/** Sarlavhali ramka — yuklash, xato va bo'sh holatlar uchun ham. */
function ReviewFrame({
  onBack, onMap, children,
}: {
  onBack: () => void;
  onMap?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Content width="text" className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={onBack}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Xatolar tahlili
        </h1>
        {onMap && (
          <button
            type="button"
            aria-label="Savollar xaritasi"
            onClick={onMap}
            className="flex items-center justify-center shrink-0"
            style={{
              width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
              background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
            }}
          >
            <Grid3x3 className="w-5 h-5" strokeWidth={1.9} />
          </button>
        )}
      </div>
      {children}
    </Content>
  );
}

function statusOf(item: ReviewItem): MapCellStatus {
  if (!isAnswered(item)) return 'unanswered';
  return isCorrect(item) ? 'correct' : 'wrong';
}

function ReviewBody({ items }: { items: ReviewItem[] }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [position, setPosition] = useState(0);
  const [mapOpen, setMapOpen] = useState(false);

  /** To'liq ro'yxatdagi, hozirgi saralashda ko'rinadigan indekslar. */
  const visible = useMemo(() => items.reduce<number[]>((out, item, index) => {
    const keep = filter === 'all' ? true
      : filter === 'wrong' ? isWrong(item)
        : !isAnswered(item);
    if (keep) out.push(index);
    return out;
  }, []), [items, filter]);

  const wrongCount = items.filter(isWrong).length;
  const unansweredCount = items.filter((item) => !isAnswered(item)).length;

  const setFilterAt = (value: ReviewFilter) => {
    setFilter(value);
    setPosition(0);
  };

  /*
    Har bir savol o'z tepasidan boshlanadi. Mobilda buni aylantirish
    ko'rinishining kaliti qiladi: uzun savolni oxirigacha o'qib "Keyingi" ni
    bosgan o'quvchi keyingisini yarmidan ko'rib qolardi.
  */
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [filter, position]);

  return (
    <ReviewFrame onBack={() => navigate(-1)} onMap={() => setMapOpen(true)}>
      <Filters
        filter={filter}
        total={items.length}
        wrong={wrongCount}
        unanswered={unansweredCount}
        onFilter={setFilterAt}
      />

      <div style={{ marginTop: 12 }}>
        {visible.length === 0 ? (
          <EmptyState
            icon={<PartyPopper className="w-8 h-8" strokeWidth={1.8} />}
            title={filter === 'wrong' ? 'Xato javoblar yo‘q' : 'Javobsiz savollar yo‘q'}
            message="Bu testda hammasi joyida."
          />
        ) : (
          <Question
            items={items}
            index={visible[position]}
            filter={filter}
            position={position}
            visibleCount={visible.length}
          />
        )}
      </div>

      {visible.length > 0 && (
        <div className="flex" style={{ gap: 10, marginTop: 16 }}>
          <button
            type="button"
            onClick={() => setPosition((p) => p - 1)}
            disabled={position === 0}
            className="flex-1 flex items-center justify-center gap-1.5 disabled:opacity-40"
            style={{
              height: 52, borderRadius: 12, background: 'var(--r-surface)',
              border: '1px solid var(--r-outline)', color: 'var(--r-primary)',
              fontSize: 16, fontWeight: 600,
            }}
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            Oldingi
          </button>
          <button
            type="button"
            onClick={() => setPosition((p) => p + 1)}
            disabled={position >= visible.length - 1}
            className="flex-1 flex items-center justify-center gap-1.5 disabled:opacity-40"
            style={{
              height: 52, borderRadius: 12, border: 0,
              background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 16, fontWeight: 600,
            }}
          >
            Keyingi
            <ChevronRight className="w-5 h-5" strokeWidth={2.2} />
          </button>
        </div>
      )}

      <Modal open={mapOpen} onClose={() => setMapOpen(false)} title="Savollar">
        <div className="flex flex-col" style={{ gap: 14 }}>
          <QuestionMapGrid
            count={items.length}
            current={visible.length === 0 ? -1 : visible[position]}
            statusOf={(i) => statusOf(items[i])}
            onTap={(i) => {
              setFilter('all');
              setPosition(i);
              setMapOpen(false);
            }}
          />
          <MapLegend items={[
            { color: 'var(--r-success)', label: "To'g'ri" },
            { color: 'var(--r-error)', label: 'Xato' },
            { color: 'var(--r-border)', label: 'Javobsiz' },
          ]} />
        </div>
      </Modal>
    </ReviewFrame>
  );
}

function Question({
  items, index, filter, position, visibleCount,
}: {
  items: ReviewItem[];
  index: number;
  filter: ReviewFilter;
  position: number;
  visibleCount: number;
}) {
  const item = items[index];

  // Hukm raqam yonidagi yorliqda; qolganini variantlarning o'zi aytadi
  // ("Sizning javobingiz", "To'g'ri javob").
  const verdict = !isAnswered(item)
    ? { text: 'Javob berilmagan', Icon: Minus, tone: 'var(--r-text2)', fill: 'var(--r-bg)' }
    : isCorrect(item)
      ? {
        text: 'To‘g‘ri javob', Icon: Check, tone: 'var(--r-success)',
        fill: 'color-mix(in srgb, var(--r-success) 10%, transparent)',
      }
      : { text: 'Noto‘g‘ri javob', Icon: X, tone: 'var(--r-error)', fill: 'var(--r-err-tint)' };

  const optionState = (option: ReviewOption): OptionState => {
    if (option.isCorrect === true) return 'correct';
    if (item.selected === option.label) return 'wrong';
    return 'idle';
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center" style={{ gap: 8 }}>
        <h2 className="r-title flex-1 min-w-0 tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Savol <span style={{ color: 'var(--r-primary)' }}>{index + 1}</span>
          <span style={{ color: 'var(--r-text2)' }}> / {items.length}</span>
        </h2>
        <span className="flex items-center shrink-0" style={{
          gap: 5, padding: '7px 12px', borderRadius: 999,
          background: verdict.fill, color: verdict.tone, fontSize: 14, fontWeight: 600,
        }}>
          <verdict.Icon className="w-4 h-4" strokeWidth={2.4} />
          {verdict.text}
        </span>
      </div>

      {/* Saralash ostida — bu savol tanlanganlar orasida nechanchi ekani. */}
      {filter !== 'all' && (
        <p className="tabular-nums" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
          {FILTER_NAMES[filter]}: {position + 1} / {visibleCount}
        </p>
      )}

      {/*
        Mobilda noto'g'ri yoki javobsiz savol ostida "Nega?" tugmasi turadi va
        u `solution/*` ekranlarini ochadi. O'sha modul qamrovdan tashqari
        (PLAN.md 2-bo'limi), shuning uchun bu yerda ham yo'q.
      */}
      <div style={{ marginTop: 12 }}>
        <QuestionView<ReviewOption>
          key={item.question.id}
          subject={subjectName(item.question.subject)}
          difficulty={item.question.difficulty === 'unknown' ? null : difficultyLabel(item.question.difficulty)}
          text={item.question.text}
          tableMarkdown={item.question.tableMarkdown}
          imageUrls={item.question.imageUrls}
          options={item.question.options}
          stateOf={optionState}
          captionOf={(option) => (
            option.isCorrect === true ? 'To‘g‘ri javob'
              : item.selected === option.label ? 'Sizning javobingiz'
                : undefined
          )}
        />
      </div>
    </div>
  );
}

/** "Barchasi / Xato / Javobsiz" — bitta tanlov, har birida soni. */
function Filters({
  filter, total, wrong, unanswered, onFilter,
}: {
  filter: ReviewFilter;
  total: number;
  wrong: number;
  unanswered: number;
  onFilter: (value: ReviewFilter) => void;
}) {
  const segment = (value: ReviewFilter, count: number, countTone: string) => {
    const selected = filter === value;
    return (
      <button
        key={value}
        type="button"
        aria-pressed={selected}
        onClick={() => onFilter(value)}
        className="flex-1 flex items-center justify-center min-w-0"
        style={{
          height: 44, gap: 4, borderRadius: 12, border: 0,
          background: selected ? 'var(--r-surface)' : 'transparent',
          boxShadow: selected ? '0 1px 2px color-mix(in srgb, var(--r-text) 20%, transparent)' : 'none',
        }}
      >
        {/*
          Mobilda yozuv 15 px va sig'masa `FittedBox` uni kichraytiradi; web'da
          bunday imkon yo'q, shuning uchun uchta bo'lim 330 px da ham butun
          qolishi uchun o'lcham oldindan 14 px qilingan.
        */}
        <span className="truncate" style={{
          fontSize: 14, fontWeight: 600,
          color: selected ? 'var(--r-text)' : 'var(--r-text2)',
        }}>
          {FILTER_NAMES[value]}
        </span>
        {/* Son tanlangan bo'limda yumaloq fonda, boshqalarida yalang'och. */}
        <span className="tabular-nums shrink-0" style={{
          padding: '1px 7px', borderRadius: 999,
          background: selected ? 'var(--r-tint)' : 'transparent',
          fontSize: 13, fontWeight: 600, color: count === 0 ? 'var(--r-text2)' : countTone,
        }}>
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="flex" style={{ gap: 4, padding: 4, borderRadius: 16, background: 'var(--r-tint)' }}>
      {segment('all', total, 'var(--r-primary)')}
      {segment('wrong', wrong, 'var(--r-error)')}
      {segment('unanswered', unanswered, 'var(--r-text2)')}
    </div>
  );
}
