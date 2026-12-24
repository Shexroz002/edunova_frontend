import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ChevronRight, FilePlus2, History, Play, RotateCcw, Users,
} from 'lucide-react';
import {
  Card, Content, ErrorBanner, SectionHeading, Skeleton, UserAvatar,
} from '../../../components/registon';
import { toDisplayProfile, useCurrentUser } from '../../../lib/currentUser';
import { subjectName } from '../../../lib/subject';
import { StartTestSheet } from '../tests/StartTestSheet';
import { DUEL_RECORDS_SHOWN } from '../../../lib/features';
import { useHome } from './useHome';
import type { DuelOverview, MistakeOverview, SubjectStats, UnfinishedSession } from './api';

/**
 * O'quvchining asosiy sahifasi — mobil `home_screen.dart`.
 *
 * Avval bitta ish: `TodayCard` — yarim qolgan test yoki eng past natijali fan.
 * So'ng maqsad bo'yicha uch guruh: odamlar bilan o'ynash (`CompeteCard`),
 * testlar bilan ishlash (`WorkList`) va fanlar bo'yicha natijalar.
 *
 * Kanvasdagi `Main` artboardidan farqi — o'sha yerdagi streak, kunlik maqsad va
 * g'alabalar soni **yo'q**: gamifikatsiya yashirin (egasining qarori,
 * `CLAUDE.md` 1-band).
 */

/** Salomlashuv — mobil `HelloRow.greetingFor`, ikkala ilovada bir xil. */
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

/**
 * Salomlashuv, ism va maktab — bitta qatorda.
 *
 * Ilgari bu uch qavat yozuv edi va ko'pincha ikkitasi uzr bo'lardi: profilini
 * to'ldirmagan o'quvchi "Maktab nomi kiritilmagan" deb o'qirdi. Endi qator
 * 44 px va profil bo'sh bo'lsa, uzr o'rniga to'ldirishni taklif qiladi.
 */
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

  return (
    <div className="flex items-center" style={{ gap: 12 }}>
      <UserAvatar name={name} imageUrl={profile?.profileImage} size={44} />

      <div className="flex-1 min-w-0">
        <p className="r-title truncate" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)' }}>
          {first ? `${greeting}, ${first}` : greeting}
        </p>
        {place !== '' ? (
          <p className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 1 }}>
            {place}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/student/edit-profile')}
            className="flex items-center max-w-full"
            style={{
              marginTop: 1, padding: '2px 0', background: 'none', border: 0,
              color: 'var(--r-primary)', fontSize: 13, fontWeight: 600,
            }}
          >
            <span className="truncate">Maktab va sinfni kiriting</span>
            <ChevronRight className="shrink-0" strokeWidth={2.2} style={{ width: 15, height: 15 }} />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Bugun qilinadigan yagona ish — sahifa tepasidagi turkuaz panel.
 *
 * Yarim qolgan test birinchi turadi; bo'lmasa eng past natijali fan taklif
 * qilinadi, sababi raqamlarda; hali natijasi yo'q o'quvchiga birinchi testni
 * tanlash taklif qilinadi. Birinchi ikkisi bir xil shaklda — yorliq, sarlavha,
 * chiziq, ikki tugma — shunda biri ikkinchisiga o'tganda sahifa sakramaydi.
 */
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
    const total = unfinished.totalQuestions;
    label = 'Davom ettiramiz';
    title = <span className="line-clamp-2">{unfinished.title?.trim() || 'Test'}</span>;
    progress = unfinished.progress;
    lead = total > 0 ? (
      <span className="tabular-nums shrink-0">
        <span className="r-title" style={{ fontSize: 30, fontWeight: 700 }}>{unfinished.answered}</span>
        <span className="r-title" style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-on-panel2)' }}>
          {' / '}{total}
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
      <span className="flex items-baseline" style={{ gap: 12 }}>
        <span className="flex-1 min-w-0 truncate">{subjectName(suggestion.subject)}</span>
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
      {/* Ikkita ichma-ich sakkiz burchakli yulduz — mobil `_TilePainter`. */}
      <svg
        aria-hidden="true" width="120" height="120" viewBox="0 0 120 120"
        className="absolute pointer-events-none"
        style={{ right: -30, top: -24, opacity: 0.12, color: 'var(--r-on-panel)' }}
      >
        <g fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M60.0 4.8 L68.0 40.7 L99.0 21.0 L79.3 52.0 L115.2 60.0 L79.3 68.0 L99.0 99.0 L68.0 79.3 L60.0 115.2 L52.0 79.3 L21.0 99.0 L40.7 68.0 L4.8 60.0 L40.7 52.0 L21.0 21.0 L52.0 40.7 Z" />
          <path d="M60.0 26.4 L64.8 48.5 L83.8 36.2 L71.5 55.2 L93.6 60.0 L71.5 64.8 L83.8 83.8 L64.8 71.5 L60.0 93.6 L55.2 71.5 L36.2 83.8 L48.5 64.8 L26.4 60.0 L48.5 55.2 L36.2 36.2 L55.2 48.5 Z" />
        </g>
      </svg>

      <div className="relative flex flex-col">
        <div className="flex items-center" style={{ gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--r-accent)' }}>
          <span className="flex-1 min-w-0 truncate">{label}</span>
          <span className="shrink-0">{today}</span>
        </div>

        <h2 className="r-title" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.2, marginTop: 6 }}>
          {title}
        </h2>

        {progress !== null && (
          <div className="flex items-center" style={{ gap: 12, marginTop: 10 }}>
            {lead}
            <span className="flex-1" style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
              <span
                className="block"
                style={{
                  width: `${Math.min(100, Math.max(0, Math.round(progress * 100)))}%`,
                  height: 8, borderRadius: 4, background: 'var(--r-accent)',
                }}
              />
            </span>
          </div>
        )}

        {caption !== null && (
          <p style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: progress === null ? 4 : 6 }}>
            {caption}
          </p>
        )}

        <div className="home-today-actions flex" style={{ gap: 8, marginTop: 14 }}>
          <button
            type="button"
            onClick={primary.onClick}
            className="flex items-center justify-center"
            style={{
              flex: 1, minWidth: 0, gap: 8, height: 52, border: 0, borderRadius: 12,
              background: 'var(--r-accent)', color: 'var(--r-on-accent)', fontSize: 16, fontWeight: 600,
            }}
          >
            <Play className="shrink-0" style={{ width: 22, height: 22 }} fill="currentColor" strokeWidth={0} />
            <span className="truncate">{primary.label}</span>
          </button>
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              className="shrink-0"
              style={{
                height: 52, padding: '0 14px', borderRadius: 12,
                background: 'transparent', border: '1.5px solid color-mix(in srgb, var(--r-on-panel) 45%, transparent)',
                color: 'var(--r-on-panel)', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap',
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

/** "Bellashish" va "Testlar bilan ishlash" kartalarining bir qatori. */
function Row({ leading, title, subtitle, actions, edge = false, last = false }: {
  leading: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  actions: React.ReactNode;
  /** Chapdagi turkuaz belgi — bu qator birinchi turishini bildiradi. */
  edge?: boolean;
  last?: boolean;
}) {
  return (
    <div
      className="relative"
      style={{
        minHeight: 72, padding: '10px 12px', boxSizing: 'border-box',
        borderBottom: last ? 'none' : '1px solid var(--r-border)',
      }}
    >
      {edge && (
        <span aria-hidden="true" style={{
          position: 'absolute', left: 0, top: 10, bottom: 10, width: 3,
          background: 'var(--r-primary)', borderRadius: '0 3px 3px 0',
        }} />
      )}

      <div className="home-row flex items-center" style={{ gap: 8 }}>
        <div className="flex items-center flex-1 min-w-0" style={{ gap: 12 }}>
          <span className="flex items-center shrink-0" style={{ width: 52 }}>{leading}</span>
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="truncate" style={{
              fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: 'var(--r-text)',
            }}>
              {title}
            </span>
            {subtitle}
          </span>
        </div>
        <div className="home-row-actions flex shrink-0" style={{ gap: 6 }}>{actions}</div>
      </div>
    </div>
  );
}

/** Qator ostidagi yashil "N kishi navbatda": hozir kimdir kutyapti. */
function LiveNote({ text }: { text: string }) {
  return (
    <span className="flex items-center" style={{ gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--r-success)' }}>
      <span aria-hidden="true" className="shrink-0" style={{ width: 7, height: 7, borderRadius: 999, background: 'var(--r-success)' }} />
      <span className="truncate">{text}</span>
    </span>
  );
}

function QuietNote({ text }: { text: string }) {
  return <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{text}</span>;
}

/** Qator o'ng tomonidagi tugma: to'ldirilgan, yumshoq yoki chiziqli. */
function RowButton({ label, kind, onClick }: {
  label: string;
  kind: 'fill' | 'soft' | 'line';
  onClick: () => void;
}) {
  const look = {
    fill: { background: 'var(--r-primary-fill)', color: '#FFFFFF', border: 0 },
    soft: { background: 'var(--r-tint)', color: 'var(--r-primary)', border: 0 },
    line: { background: 'transparent', color: 'var(--r-text)', border: '1.5px solid var(--r-outline)' },
  }[kind];

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        height: 44, padding: '0 12px', borderRadius: 10,
        fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', ...look,
      }}
    >
      {label}
    </button>
  );
}

/** O'quvchi, noma'lum raqib va ular orasida "VS" — mobil `_Emblem`. */
function DuelEmblem({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const ring = '2px solid var(--r-surface)';
  return (
    <span aria-hidden="true" className="relative block shrink-0" style={{ width: 52, height: 38 }}>
      <span className="absolute flex items-center justify-center" style={{
        right: 0, top: 0, width: 32, height: 32, borderRadius: 999,
        background: 'var(--r-acc-tint)', color: 'var(--r-warn)', border: ring,
        boxSizing: 'border-box', fontSize: 15, fontWeight: 800,
      }}>
        ?
      </span>
      <span className="absolute flex" style={{ left: 0, top: 0, borderRadius: 999, border: ring }}>
        <UserAvatar name={name} imageUrl={imageUrl} size={28} />
      </span>
      <span className="absolute flex justify-center" style={{ left: 0, right: 0, bottom: 0 }}>
        <span style={{
          padding: '0 4px', borderRadius: 5, border: ring, boxSizing: 'border-box',
          background: 'var(--r-accent)', color: 'var(--r-on-accent)', fontSize: 9, fontWeight: 700,
        }}>
          VS
        </span>
      </span>
    </span>
  );
}

/**
 * "Bellashish" — odamlar bilan o'ynashning ikki yo'li, bitta kartaning ikki
 * qatori.
 *
 * Bellashuv birinchi turadi va yagona to'ldirilgan tugma hamda turkuaz chekka
 * oladi: u jonli rejim. Musobaqa avval "Kirish" ni taklif qiladi, chunki
 * ko'pchilik o'quvchi mezbon emas, taklif qilinadi.
 */
function CompeteCard({
  name, imageUrl, duel, onDuel, onJoin, onCreate,
}: {
  name: string;
  imageUrl: string | null;
  duel: DuelOverview | null;
  onDuel: () => void;
  onJoin: () => void;
  onCreate: () => void;
}) {
  const waiting = duel?.waiting ?? 0;
  const wins = DUEL_RECORDS_SHOWN ? duel?.wins ?? 0 : 0;

  return (
    <Card padding={0} style={{ overflow: 'hidden' }}>
      <Row
        edge
        leading={<DuelEmblem name={name} imageUrl={imageUrl} />}
        title="Bellashuv"
        subtitle={waiting > 0
          ? <LiveNote text={`${waiting} kishi navbatda`} />
          : wins > 0 ? <QuietNote text={`${wins} g‘alaba`} /> : null}
        actions={<RowButton label="Raqib topish" kind="fill" onClick={onDuel} />}
      />
      <Row
        last
        leading={(
          <span aria-hidden="true" className="flex items-center justify-center shrink-0" style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'var(--r-tint)', color: 'var(--r-primary)',
          }}>
            <Users style={{ width: 20, height: 20 }} strokeWidth={1.9} />
          </span>
        )}
        title="Musobaqa"
        subtitle={<QuietNote text="Do‘stlar bilan, kod orqali" />}
        actions={(
          <>
            <RowButton label="Kirish" kind="soft" onClick={onJoin} />
            <RowButton label="Yaratish" kind="line" onClick={onCreate} />
          </>
        )}
      />
    </Card>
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
      aria-label={`${title}, ${subtitle}${count === undefined ? '' : `, ${count} ta`}`}
      className="flex items-center w-full text-left"
      style={{
        gap: 12, minHeight: 58, padding: '8px 0',
        borderBottom: last ? 'none' : '1px solid var(--r-border)',
      }}
    >
      <span
        aria-hidden="true"
        className="flex items-center justify-center shrink-0"
        style={{
          width: 36, height: 36, borderRadius: 10,
          background: danger ? 'var(--r-err-tint)' : 'var(--r-tint)',
          color: danger ? 'var(--r-error)' : 'var(--r-primary)',
        }}
      >
        {icon}
      </span>

      <span className="flex-1 min-w-0 flex flex-col">
        <span className="flex items-center" style={{ gap: 6 }}>
          <span className="truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
            {title}
          </span>
          {tag !== undefined && (
            <span className="shrink-0" style={{
              fontSize: 11, fontWeight: 600, color: 'var(--r-primary)',
              border: '1px solid var(--r-primary)', borderRadius: 6, padding: '0 6px',
            }}>
              {tag}
            </span>
          )}
        </span>
        <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>{subtitle}</span>
      </span>

      {count === undefined ? (
        <ChevronRight className="shrink-0" strokeWidth={2} style={{ width: 20, height: 20, color: 'var(--r-text2)' }} />
      ) : (
        <span className="r-title tabular-nums shrink-0" style={{
          fontSize: 20, fontWeight: 700, color: 'var(--r-error)',
        }}>
          {count}
        </span>
      )}
    </button>
  );
}

/**
 * Test yaratish, xatolar banki va o'tgan natijalar — bitta kartaning qatorlari.
 *
 * Har bir qator ichida nima borligini bir necha so'zda aytadi — son yoki holat.
 * Xatolar banki bo'sh bo'lsa, qatori umuman chiqmaydi.
 */
function WorkList({
  mistakes, attempts, onCreate, onMistakes, onResults,
}: {
  mistakes: MistakeOverview | null;
  attempts: number | null;
  onCreate: () => void;
  onMistakes: () => void;
  onResults: () => void;
}) {
  const bank = mistakes !== null && mistakes.total > 0 ? mistakes : null;

  return (
    <Card padding="0 12px">
      <WorkRow
        icon={<FilePlus2 style={{ width: 20, height: 20 }} strokeWidth={1.8} />}
        title="Test yaratish"
        tag="AI"
        subtitle="PDF yoki mavzudan"
        onClick={onCreate}
      />
      {bank !== null && (
        <WorkRow
          danger
          icon={<RotateCcw style={{ width: 20, height: 20 }} strokeWidth={1.9} />}
          title="Xatolarim"
          subtitle={bank.due > 0 ? 'Bugun takrorlash kerak' : `${bank.total} ta savol saqlangan`}
          // Tinch kunga son qo'yilmaydi: bo'sh navbatdagi nishon ish bordek ko'rinadi.
          count={bank.due > 0 ? bank.due : undefined}
          onClick={onMistakes}
        />
      )}
      <WorkRow
        last
        icon={<History style={{ width: 20, height: 20 }} strokeWidth={1.9} />}
        title="Natijalar"
        subtitle={attempts === null ? 'Barcha urinishlaringiz' : `${attempts} ta urinish`}
        onClick={onResults}
      />
    </Card>
  );
}

/** Fanning natijasi va to'g'ridan-to'g'ri mashqqa yo'l — mobil `SubjectResults`. */
function SubjectRow({ subject, onPractise }: {
  subject: SubjectStats;
  onPractise: () => void;
}) {
  const percent = Math.round(subject.percent);
  const name = subjectName(subject.subject);

  return (
    <div style={{ padding: '10px 4px 0 12px' }}>
      <div className="flex items-baseline" style={{ gap: 12, paddingRight: 8 }}>
        <span className="flex-1 min-w-0 truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {name}
        </span>
        <span className="tabular-nums shrink-0" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {percent}%
        </span>
      </div>

      <div style={{ marginTop: 7, marginRight: 8, height: 8, borderRadius: 4, background: 'var(--r-tint)', overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(100, Math.max(0, percent))}%`, height: 8, background: 'var(--r-primary)' }} />
      </div>

      <div className="flex items-center" style={{ gap: 8 }}>
        <span className="flex-1 min-w-0 tabular-nums" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
          {subject.correct} / {subject.total} to&rsquo;g&rsquo;ri
        </span>
        <button
          type="button"
          onClick={onPractise}
          aria-label={`${name}, ${percent} foiz, ${subject.total} tadan ${subject.correct} to'g'ri. Mashq qilish`}
          className="shrink-0"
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
  const { user } = useCurrentUser();
  const profile = user ? toDisplayProfile(user) : null;
  const { subjects, subjectsLoading, subjectsError, unfinished, mistakes, attempts, duel } = useHome();

  // Mobil `_startTest`: sheet ochiladi, sessiya yaratilgach o'yin ekraniga
  // o'tiladi. `null` — fan tanlanmagan, `string` — o'sha fanga toraytirilgan.
  const [startFor, setStartFor] = useState<{ subject: string | null } | null>(null);
  const pickTest = (subject?: string) => setStartFor({ subject: subject ?? null });

  return (
    <Content width="content" className="pt-1 pb-7">
      <HelloRow />

      <div style={{ marginTop: 12 }}>
        <TodayCard
          unfinished={unfinished}
          subjects={subjects}
          loading={subjectsLoading && subjects.length === 0}
          onResume={(sessionId) => navigate(`/student/test-taking/${sessionId}`)}
          onPickTest={pickTest}
        />
      </div>

      {/* ── Bellashish ─────────────────────────────── */}
      <SectionHeading>Bellashish</SectionHeading>
      <CompeteCard
        name={profile?.fullName ?? ''}
        imageUrl={profile?.profileImage ?? null}
        duel={duel}
        onDuel={() => navigate('/student/duel')}
        onJoin={() => navigate('/student/competition?join=1')}
        onCreate={() => navigate('/student/competition')}
      />

      {/* ── Testlar bilan ishlash ──────────────────── */}
      <SectionHeading>Testlar bilan ishlash</SectionHeading>
      <WorkList
        mistakes={mistakes}
        attempts={attempts}
        onCreate={() => navigate('/student/quiz/new')}
        onMistakes={() => navigate('/student/mistakes')}
        onResults={() => navigate('/student/results')}
      />

      {/* ── Fanlarim ───────────────────────────────── */}
      <SectionHeading action={subjects.length > 0 ? { label: 'Statistika', onClick: () => navigate('/student/statistics') } : undefined}>
        Fanlarim
      </SectionHeading>

      {subjectsError !== null ? (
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
            <div key={subject.subject}>
              {index > 0 && <span className="block" style={{ height: 1, margin: '0 12px', background: 'var(--r-border)' }} />}
              <SubjectRow subject={subject} onPractise={() => pickTest(subject.subject)} />
            </div>
          ))}
        </Card>
      )}

      <StartTestSheet
        open={startFor !== null}
        subject={startFor?.subject ?? null}
        onClose={() => setStartFor(null)}
      />
    </Content>
  );
}
