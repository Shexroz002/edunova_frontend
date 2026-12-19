import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ChevronRight, FilePlus2, History, Play, RotateCcw, Users,
} from 'lucide-react';
import { Card, Content, ErrorBanner, SectionHeading, Skeleton } from '../../../components/registon';
import { toDisplayProfile, useCurrentUser } from '../../../lib/currentUser';
import { avatarHue } from '../../../lib/registon';
import { StartTestSheet } from '../tests/StartTestSheet';
import { useHome } from './useHome';
import type { DuelOverview, SubjectStats, UnfinishedSession } from './api';

/**
 * O'quvchining asosiy sahifasi.
 *
 * Tuzilishi mobil `home_screen.dart` dan: avval bitta ish — `TodayCard`,
 * so'ng maqsad bo'yicha uch guruh (Bellashish, Testlar bilan ishlash,
 * Fanlarim). Kanvasdagi `Main` artboardidan farqi — o'sha yerdagi streak,
 * kunlik maqsad va g'alabalar soni **yo'q**: gamifikatsiya yashirin
 * (egasining qarori, `CLAUDE.md` 1-band).
 */

/** Salomlashuv — mobil `HelloRow.greetingFor`, web bilan bir xil uch bo'lak. */
function greetingFor(hour: number): string {
  if (hour < 12) return 'Xayrli tong';
  if (hour < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

/** Kun va oy — bugungi sana karta yorlig'i yonida. */
function formatDayMonth(date: Date): string {
  const months = [
    'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
    'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
  ];
  return `${date.getDate()}-${months[date.getMonth()]}`;
}

/** Tavsiya etiladigan fan: javob berilganlar orasidagi eng past natija. */
function weakest(subjects: SubjectStats[]): SubjectStats | null {
  const answered = subjects.filter((s) => s.total > 0);
  if (answered.length === 0) return null;
  return answered.reduce((a, b) => (b.percent < a.percent ? b : a));
}

function HelloRow() {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const profile = user ? toDisplayProfile(user) : null;
  const name = profile?.fullName ?? '';
  const first = name.split(/\s+/).find((part) => part.length > 0) ?? '';
  const greeting = greetingFor(new Date().getHours());

  const place = [user?.school_name, user?.education_level]
    .map((value) => value?.trim() ?? '')
    .filter((value) => value.length > 0)
    .join(', ');

  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();

  return (
    <div className="flex items-center gap-3">
      {profile?.profileImage ? (
        <img src={profile.profileImage} alt="" className="object-cover shrink-0" style={{ width: 44, height: 44, borderRadius: '50%' }} />
      ) : (
        <span
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: '50%',
            background: name ? avatarHue(name) : 'var(--r-avatar)',
            color: '#FFFFFF', fontSize: 15, fontWeight: 700,
          }}
        >
          {initials}
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className="truncate" style={{ fontSize: 17, fontWeight: 700, color: 'var(--r-text)' }}>
          {first ? `${greeting}, ${first}` : greeting}
        </p>
        {place ? (
          <p className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{place}</p>
        ) : (
          // Maktab yoki sinf to'ldirilmagan bo'lsa — uzr emas, taklif.
          <button
            type="button"
            onClick={() => navigate('/student/edit-profile')}
            style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-primary)', background: 'none', border: 0, padding: 0 }}
          >
            Profilni to'ldiring
          </button>
        )}
      </div>
    </div>
  );
}

/** Turkuaz paneldagi yagona asosiy ish. */
function TodayCard({
  unfinished, subjects, loading, onResume, onPickTest,
}: {
  unfinished: UnfinishedSession | null;
  subjects: SubjectStats[];
  loading: boolean;
  onResume: (sessionId: number) => void;
  onPickTest: (subject?: string) => void;
}) {
  const today = formatDayMonth(new Date());
  const suggestion = weakest(subjects);

  let label: string;
  let title: React.ReactNode;
  let progress: number | null = null;
  let lead: React.ReactNode = null;
  let caption: string | null = null;
  let primary: { label: string; onClick: () => void };
  let secondary: { label: string; onClick: () => void } | null = null;

  if (unfinished) {
    label = 'Davom ettiramiz';
    title = <span className="line-clamp-2">{unfinished.title?.trim() || 'Test'}</span>;
    progress = unfinished.progress;
    lead = unfinished.totalQuestions > 0 ? (
      <span className="tabular-nums">
        <span className="r-title" style={{ fontSize: 30, fontWeight: 700 }}>{unfinished.answered}</span>
        <span className="r-title" style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-on-panel2)' }}>
          {' / '}{unfinished.totalQuestions}
        </span>
      </span>
    ) : null;
    primary = { label: 'Davom ettirish', onClick: () => onResume(unfinished.sessionId) };
    secondary = { label: 'Boshqa test', onClick: () => onPickTest() };
  } else if (suggestion) {
    const percent = Math.round(suggestion.percent);
    const only = subjects.filter((s) => s.total > 0).length === 1;
    label = 'Bugungi tavsiya';
    title = (
      <span className="flex items-baseline gap-3">
        <span className="flex-1 min-w-0 truncate">{suggestion.subject}</span>
        <span className="tabular-nums shrink-0" style={{ fontSize: 26 }}>{percent}%</span>
      </span>
    );
    progress = percent / 100;
    caption = `${only ? 'Natijangiz' : 'Eng past natijangiz'}: ${suggestion.total} tadan ${suggestion.correct} to'g'ri`;
    primary = { label: 'Testni tanlash', onClick: () => onPickTest(suggestion.subject) };
    secondary = { label: 'Boshqa fan', onClick: () => onPickTest() };
  } else if (loading) {
    // Yuklanayotganda hech narsa va'da qilinmaydi: sovuq startda ellik
    // natijasi bor o'quvchiga "Birinchi testingizni tanlang" chaqnab ketardi.
    return (
      <div
        className="flex items-center justify-center"
        style={{ height: 150, borderRadius: 16, background: 'var(--r-panel)' }}
        role="status"
        aria-label="Bugungi tavsiya yuklanmoqda"
      >
        <span
          className="rounded-full animate-spin"
          style={{ width: 24, height: 24, border: '2.5px solid var(--r-on-panel2)', borderTopColor: 'transparent' }}
        />
      </div>
    );
  } else {
    label = 'Test ishlash';
    title = <span>Birinchi testingizni tanlang</span>;
    caption = "Natijalaringiz shu yerda ko'rinadi";
    primary = { label: 'Testni tanlash', onClick: () => onPickTest() };
  }

  return (
    <div
      className="relative overflow-hidden"
      style={{ borderRadius: 16, background: 'var(--r-panel)', color: 'var(--r-on-panel)', padding: '14px 16px 16px' }}
    >
      {/* Samarqand koshinidan olingan yulduz — mobil `_TilePainter`. */}
      <svg
        aria-hidden="true" width="120" height="120" viewBox="0 0 100 100"
        className="absolute pointer-events-none" style={{ right: -30, top: -24, opacity: 0.12 }}
      >
        <path d="M50 4 61 39 96 50 61 61 50 96 39 61 4 50 39 39Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M50 22 57 43 78 50 57 57 50 78 43 57 22 50 43 43Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>

      <div className="relative flex flex-col gap-3">
        <div className="flex items-center justify-between" style={{ fontSize: 13, fontWeight: 600 }}>
          <span style={{ color: 'var(--r-accent)' }}>{label}</span>
          <span style={{ color: 'var(--r-on-panel2)' }}>{today}</span>
        </div>

        <h2 className="r-title" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.25 }}>{title}</h2>

        {progress !== null && (
          <div className="flex items-center gap-3.5">
            {lead}
            <span className="flex-1" style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.18)' }}>
              <span
                className="block"
                style={{ width: `${Math.round(progress * 100)}%`, height: 8, borderRadius: 4, background: 'var(--r-accent)' }}
              />
            </span>
          </div>
        )}

        {caption && <p style={{ fontSize: 13, color: 'var(--r-on-panel2)' }}>{caption}</p>}

        <div className="flex gap-2.5 mt-1">
          <button
            type="button"
            onClick={primary.onClick}
            className="flex items-center justify-center gap-2"
            style={{
              flex: 1.4, height: 52, border: 0, borderRadius: 'var(--r-radius-btn)',
              background: 'var(--r-accent)', color: 'var(--r-on-accent)', fontSize: 16, fontWeight: 600,
            }}
          >
            <Play className="w-4 h-4" fill="currentColor" strokeWidth={0} />
            {primary.label}
          </button>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              style={{
                flex: 1, height: 52, borderRadius: 'var(--r-radius-btn)',
                background: 'transparent', border: '1.5px solid rgba(255,255,255,0.55)',
                color: 'var(--r-on-panel)', fontSize: 15, fontWeight: 600,
              }}
            >
              {secondary.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Testlar bilan ishlash" qatori. */
function WorkRow({
  icon, title, subtitle, tag, count, danger = false, onClick, last = false,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  tag?: string;
  count?: number;
  danger?: boolean;
  onClick: () => void;
  last?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 w-full text-left"
      style={{ padding: '13px 0', borderBottom: last ? 'none' : '1px solid var(--r-border)' }}
    >
      <span
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
          background: danger ? 'var(--r-err-tint)' : 'var(--r-tint)',
          color: danger ? 'var(--r-error)' : 'var(--r-primary)',
        }}
      >
        {icon}
      </span>
      <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 3 }}>
        <span className="flex items-center gap-2" style={{ fontSize: 15, fontWeight: 700, color: 'var(--r-text)' }}>
          {title}
          {tag && (
            <span style={{
              fontSize: 11, fontWeight: 700, color: 'var(--r-primary)',
              border: '1.5px solid var(--r-primary)', borderRadius: 6, padding: '1px 5px',
            }}>
              {tag}
            </span>
          )}
        </span>
        <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{subtitle}</span>
      </span>
      {count !== undefined && (
        <span
          className="shrink-0 tabular-nums flex items-center justify-center"
          style={{
            minWidth: 24, height: 24, padding: '0 7px', borderRadius: 'var(--r-radius-pill)',
            background: 'var(--r-error)', color: '#FFFFFF', fontSize: 12, fontWeight: 700,
          }}
        >
          {count}
        </span>
      )}
      <ChevronRight className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--r-outline)', width: 18, height: 18 }} />
    </button>
  );
}

/**
 * Bellashish — bitta karta, ikkita 72 px qator (mobil `CompeteCard`).
 *
 * Bellashuv birinchi turadi va yagona to'ldirilgan tugma hamda turkuaz
 * chekka oladi: u jonli rejim. Musobaqa avval "Kirish" ni taklif qiladi,
 * chunki ko'pchilik o'quvchi mezbon emas, taklif qilinadi.
 */
function CompeteCard({
  duel, onDuel, onJoin, onCreate,
}: {
  duel: DuelOverview | null;
  onDuel: () => void;
  onJoin: () => void;
  onCreate: () => void;
}) {
  const { user } = useCurrentUser();
  const profile = user ? toDisplayProfile(user) : null;
  const name = profile?.fullName ?? '';
  const waiting = duel?.waiting ?? 0;
  const wins = duel?.wins ?? 0;

  const button = (label: string, kind: 'fill' | 'soft' | 'line', onClick: () => void) => {
    const look = {
      fill: { background: 'var(--r-primary-fill)', color: '#FFFFFF', border: 'none' },
      soft: { background: 'var(--r-tint)', color: 'var(--r-primary)', border: 'none' },
      line: { background: 'transparent', color: 'var(--r-text)', border: '1.5px solid var(--r-outline)' },
    }[kind];
    return (
      <button
        type="button"
        onClick={onClick}
        className="shrink-0"
        style={{
          height: 44, padding: '0 12px', borderRadius: 10,
          fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', ...look,
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <Card padding={0}>
      {/* Bellashuv */}
      <div className="relative flex items-center gap-3" style={{ minHeight: 72, padding: '10px 12px' }}>
        <span
          aria-hidden="true"
          className="absolute"
          style={{ left: 0, top: 10, bottom: 10, width: 3, background: 'var(--r-primary)', borderRadius: '0 3px 3px 0' }}
        />
        <DuelEmblem name={name} imageUrl={profile?.profileImage ?? null} />
        <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
          <span className="truncate" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: 'var(--r-text)' }}>Bellashuv</span>
          {waiting > 0 ? (
            <span className="flex items-center gap-1.5 truncate" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-success)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--r-success)' }} />
              {waiting} kishi navbatda
            </span>
          ) : wins > 0 ? (
            <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{wins} g&rsquo;alaba</span>
          ) : null}
        </span>
        {button('Raqib topish', 'fill', onDuel)}
      </div>

      <div style={{ height: 1, background: 'var(--r-border)', margin: '0 12px' }} />

      {/* Musobaqa */}
      <div className="flex items-center gap-3" style={{ minHeight: 72, padding: '10px 12px' }}>
        <span
          className="flex items-center justify-center shrink-0"
          style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--r-tint)', color: 'var(--r-primary)' }}
        >
          <Users className="w-5 h-5" strokeWidth={1.8} />
        </span>
        <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
          <span className="truncate" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: 'var(--r-text)' }}>Musobaqa</span>
          <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>Do&rsquo;stlar bilan, kod orqali</span>
        </span>
        <span className="flex gap-1.5 shrink-0">
          {button('Kirish', 'soft', onJoin)}
          {button('Yaratish', 'line', onCreate)}
        </span>
      </div>
    </Card>
  );
}

/** O'quvchi, noma'lum raqib va ular orasida "VS" — mobil `_Emblem`. */
function DuelEmblem({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
  const ring = '2px solid var(--r-surface)';

  return (
    <span aria-hidden="true" className="relative shrink-0 block" style={{ width: 52, height: 38 }}>
      <span
        className="absolute flex items-center justify-center"
        style={{ right: 0, top: 0, width: 32, height: 32, borderRadius: '50%', background: 'var(--r-acc-tint)', color: 'var(--r-warn)', border: ring, fontSize: 15, fontWeight: 700 }}
      >
        ?
      </span>
      {imageUrl ? (
        <img src={imageUrl} alt="" className="absolute object-cover" style={{ left: 0, top: 0, width: 28, height: 28, borderRadius: '50%', border: ring }} />
      ) : (
        <span
          className="absolute flex items-center justify-center"
          style={{ left: 0, top: 0, width: 28, height: 28, borderRadius: '50%', background: name ? avatarHue(name) : 'var(--r-avatar)', color: '#FFFFFF', border: ring, fontSize: 11, fontWeight: 700 }}
        >
          {initials}
        </span>
      )}
      <span
        className="absolute flex items-center justify-center"
        style={{ left: '50%', bottom: 0, transform: 'translateX(-50%)', padding: '0 4px', borderRadius: 5, background: 'var(--r-accent)', color: 'var(--r-on-accent)', border: ring, fontSize: 9, fontWeight: 700 }}
      >
        VS
      </span>
    </span>
  );
}

/** Bitta fan natijasi — mobil `_SubjectRow`. */
function SubjectRow({
  subject, first, onPractise,
}: {
  subject: SubjectStats;
  first: boolean;
  onPractise: () => void;
}) {
  const percent = Math.round(subject.percent);

  return (
    <div style={{ borderTop: first ? 'none' : '1px solid var(--r-border)', padding: '10px 4px 0 12px' }}>
      <div className="flex items-baseline gap-3" style={{ paddingRight: 8 }}>
        <span className="flex-1 min-w-0 truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {subject.subject}
        </span>
        <span className="tabular-nums shrink-0" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {percent}%
        </span>
      </div>
      <div style={{ marginTop: 7, marginRight: 8, height: 8, borderRadius: 4, background: 'var(--r-tint)', overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(100, Math.max(0, percent))}%`, height: 8, background: 'var(--r-primary)' }} />
      </div>
      <div className="flex items-center gap-2">
        <span className="flex-1 min-w-0 tabular-nums" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
          {subject.correct} / {subject.total} to&rsquo;g&rsquo;ri
        </span>
        <button
          type="button"
          onClick={onPractise}
          aria-label={`${subject.subject}, ${percent} foiz, ${subject.total} tadan ${subject.correct} to'g'ri. Mashq qilish`}
          style={{
            minWidth: 48, minHeight: 44, padding: '0 8px', background: 'none', border: 0,
            color: 'var(--r-primary)', fontSize: 13, fontWeight: 600,
          }}
        >
          Mashq
        </button>
      </div>
    </div>
  );
}

export function StudentHomePage() {
  const navigate = useNavigate();
  const { subjects, subjectsLoading, subjectsError, unfinished, mistakes, attempts, duel } = useHome();

  // Mobil `_startTest`: sheet ochiladi, sessiya yaratilgach o'yin ekraniga
  // o'tiladi. `null` — fan tanlanmagan, `string` — o'sha fanga toraytirilgan.
  const [startFor, setStartFor] = useState<{ subject: string | null } | null>(null);
  const pickTest = (subject?: string) => setStartFor({ subject: subject ?? null });

  // Xatolar banki bo'sh bo'lsa qatori umuman chiqmaydi (mobil `WorkList`).
  const showMistakes = mistakes !== null && mistakes.total > 0;

  return (
    <Content width="content" className="py-4 pb-10">
      <div className="flex flex-col" style={{ gap: 12 }}>
        <HelloRow />

        <TodayCard
          unfinished={unfinished}
          subjects={subjects}
          loading={subjectsLoading && subjects.length === 0}
          onResume={(sessionId) => navigate(`/student/test-taking/${sessionId}`)}
          onPickTest={pickTest}
        />

        {/* ── Bellashish ─────────────────────────────── */}
        <SectionHeading>Bellashish</SectionHeading>
        <CompeteCard
          duel={duel}
          onDuel={() => navigate('/student/duel')}
          onJoin={() => navigate('/student/competition?join=1')}
          onCreate={() => navigate('/student/competition')}
        />

        {/* ── Testlar bilan ishlash ──────────────────── */}
        <SectionHeading>Testlar bilan ishlash</SectionHeading>
        <Card padding="0 12px">
          <WorkRow
            icon={<FilePlus2 className="w-5 h-5" strokeWidth={1.8} />}
            title="Test yaratish"
            tag="AI"
            subtitle="PDF yoki mavzudan"
            onClick={() => navigate('/student/quiz/new')}
          />
          {showMistakes && (
            <WorkRow
              icon={<RotateCcw className="w-5 h-5" strokeWidth={1.9} />}
              danger
              title="Xatolarim"
              subtitle={mistakes.due > 0 ? 'Bugun takrorlash kerak' : `${mistakes.total} ta savol saqlangan`}
              // Bo'sh navbatga nishon qo'yilmaydi — u ish bordek ko'rinadi.
              count={mistakes.due > 0 ? mistakes.due : undefined}
              onClick={() => navigate('/student/mistakes')}
            />
          )}
          <WorkRow
            icon={<History className="w-5 h-5" strokeWidth={1.9} />}
            title="Natijalar"
            subtitle={attempts === null ? 'Barcha urinishlaringiz' : `${attempts} ta urinish`}
            onClick={() => navigate('/student/results')}
            last
          />
        </Card>

        {/* ── Fanlarim ───────────────────────────────── */}
        <SectionHeading action={subjects.length > 0 ? { label: 'Statistika', onClick: () => navigate('/student/statistics') } : undefined}>
          Fanlarim
        </SectionHeading>

        {subjectsError ? (
          <ErrorBanner>{subjectsError}</ErrorBanner>
        ) : subjectsLoading && subjects.length === 0 ? (
          <Card padding={14}>
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} height={44} radius={12} />)}
            </div>
          </Card>
        ) : subjects.length === 0 ? (
          <Card padding="16px 14px">
            <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)' }}>
              Hali natija yo'q. Birinchi testdan keyin har bir fan bo'yicha o'sishingiz shu yerda chiqadi.
            </p>
          </Card>
        ) : (
          <Card padding={0}>
            {subjects.map((subject, index) => (
              <SubjectRow
                key={subject.subject}
                subject={subject}
                first={index === 0}
                onPractise={() => pickTest(subject.subject)}
              />
            ))}
          </Card>
        )}
      </div>

      <StartTestSheet
        open={startFor !== null}
        subject={startFor?.subject ?? null}
        onClose={() => setStartFor(null)}
      />
    </Content>
  );
}
