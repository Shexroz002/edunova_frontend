import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, ChevronRight, Swords, Users } from 'lucide-react';
import {
  Card, Content, EmptyState, ErrorView, LoadingView, SectionHeading, UserAvatar,
} from '../../../components/registon';
import { formatDayMonth } from '../../../lib/format';
import { DUEL_RECORDS_SHOWN } from '../../../lib/features';
import { subjectName, subjectStyle } from '../../../lib/subject';
import {
  displayName, fetchDuelHistory, fetchDuelOverview, fetchDuelSubjects,
  type DuelHistoryItem, type DuelOutcome, type DuelOverview, type DuelSubject,
} from './api';

/**
 * Bellashuvning kirish sahifasi: hisob, fan tanlovi va oxirgi bellashuvlar.
 *
 * Mobilda bu asosiy sahifadagi kartadan ochiladigan varaq
 * (`duel_subject_sheet.dart`); webda u o'z sahifasi, chunki `/student/duel`
 * ga to'g'ridan-to'g'ri ham kelish mumkin.
 */

const OUTCOME_LABELS: Record<DuelOutcome, string> = {
  win: 'G‘alaba',
  loss: 'Mag‘lubiyat',
  draw: 'Durang',
};

const OUTCOME_TONES: Record<DuelOutcome, string> = {
  win: 'var(--r-success)',
  loss: 'var(--r-error)',
  draw: 'var(--r-text2)',
};

export function DuelLobbyPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<DuelOverview | null>(null);
  const [subjects, setSubjects] = useState<DuelSubject[] | null>(null);
  const [history, setHistory] = useState<DuelHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetchDuelSubjects()
      .then(setSubjects)
      .catch((err: unknown) => {
        setSubjects([]);
        setError(err instanceof Error ? err.message : "Fanlarni yuklab bo'lmadi");
      });
    // Hisob va tarix jim yiqiladi: ularsiz ham fan tanlash mumkin.
    fetchDuelOverview().then(setOverview).catch(() => undefined);
    fetchDuelHistory(10).then(setHistory).catch(() => undefined);
  }, []);

  useEffect(load, [load]);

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
          Bellashuv
        </h1>
      </div>

      {/* Turkuaz panelda o'quvchining hisobi va hozir kim kutayotgani. */}
      <div style={{
        padding: '14px 16px 16px', borderRadius: 20,
        background: 'var(--r-panel)', color: 'var(--r-on-panel)',
      }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-accent)' }}>1v1 Bellashuv</p>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-on-panel2)', marginTop: 4 }}>
          Fan tanlang — tizim sizga shu fandan raqib topadi.
        </p>
        <div className="flex items-stretch" style={{
          gap: 8, padding: '10px 4px', borderRadius: 16, marginTop: 14,
          background: 'color-mix(in srgb, var(--r-on-panel) 10%, transparent)',
        }}>
          {DUEL_RECORDS_SHOWN && (
            <>
              <Figure value={overview === null ? '—' : String(overview.games)} label="Bellashuv" />
              <Divider />
              <Figure
                value={overview === null ? '—' : String(overview.wins)}
                label="G‘alaba"
                color="#F2B12B"
              />
              <Divider />
            </>
          )}
          <Figure
            value={overview === null ? '—' : String(overview.waiting)}
            label="Navbatda"
          />
        </div>
      </div>

      <SectionHeading subtitle="Qaysi fandan bellashasiz?">Fanlar</SectionHeading>

      {subjects === null ? (
        <LoadingView />
      ) : error !== null ? (
        <ErrorView message={error} onRetry={load} />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={<Swords className="w-8 h-8" strokeWidth={1.8} />}
          title="Bellashadigan fan yo‘q"
          message="Bellashuv uchun fanda yetarli savol bo‘lishi kerak. Keyinroq qayta urinib ko‘ring."
        />
      ) : (
        <Card padding={0}>
          {subjects.map((subject, index) => (
            <SubjectRow
              key={subject.key}
              subject={subject}
              first={index === 0}
              onClick={() => navigate(
                `/student/duel/${encodeURIComponent(subject.key)}`,
                { state: { name: subject.name } },
              )}
            />
          ))}
        </Card>
      )}

      {history.length > 0 && (
        <>
          <SectionHeading>Oxirgi bellashuvlar</SectionHeading>
          <Card padding={0}>
            {history.map((item, index) => (
              <HistoryRow
                key={item.duelId}
                item={item}
                first={index === 0}
                onClick={() => navigate(`/student/duel/review/${item.duelId}`)}
              />
            ))}
          </Card>
        </>
      )}
    </Content>
  );
}

function Divider() {
  return (
    <span style={{
      width: 1, alignSelf: 'stretch',
      background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
    }} />
  );
}

function Figure({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <span className="flex-1 min-w-0 flex flex-col items-center">
      <span className="r-title tabular-nums" style={{
        fontSize: 22, fontWeight: 700, color: color ?? 'var(--r-on-panel)',
      }}>
        {value}
      </span>
      <span className="truncate" style={{ fontSize: 11, color: 'var(--r-on-panel2)' }}>{label}</span>
    </span>
  );
}

/**
 * Bitta fan: nechta bellashuv va g'alaba, oxirgi besh natija va navbatda
 * necha kishi turgani. Savoli yetmagan fanni tanlab bo'lmaydi.
 */
function SubjectRow({ subject, first, onClick }: {
  subject: DuelSubject;
  first: boolean;
  onClick: () => void;
}) {
  const name = subjectName(subject.name);
  const Icon = subjectStyle(subject.name).icon;
  const meta = !subject.playable
    ? 'Savollar hali yetarli emas'
    : !DUEL_RECORDS_SHOWN
      ? 'Bellashuvga tayyor'
      : subject.games === 0
        ? 'Birinchi bellashuv'
        : `${subject.games} bellashuv · ${subject.wins} g‘alaba`;

  const body = (
    <>
      <span className="flex items-center justify-center shrink-0" style={{
        width: 40, height: 40, borderRadius: 10,
        background: subject.playable ? 'var(--r-tint)' : 'var(--r-bg)',
        color: subject.playable ? 'var(--r-primary)' : 'var(--r-text2)',
      }}>
        <Icon className="w-5 h-5" strokeWidth={2} />
      </span>

      <span className="flex-1 min-w-0 flex flex-col">
        <span className="truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {name}
        </span>
        <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
          {meta}
        </span>
      </span>

      {/* Oxirgi besh natija, eskisidan yangisiga. */}
      {DUEL_RECORDS_SHOWN && subject.form.length > 0 && (
        <span className="flex shrink-0" style={{ gap: 3 }}>
          {subject.form.map((mark, index) => (
            <span
              key={index}
              aria-hidden="true"
              style={{
                width: 7, height: 7, borderRadius: 999,
                background: mark === 'w' ? 'var(--r-success)'
                  : mark === 'l' ? 'var(--r-error)' : 'var(--r-outline)',
              }}
            />
          ))}
        </span>
      )}

      {subject.waiting > 0 && (
        <span className="flex items-center shrink-0" style={{
          gap: 4, padding: '3px 8px', borderRadius: 999,
          background: 'var(--r-acc-tint)', color: 'var(--r-warn)', fontSize: 12, fontWeight: 600,
        }}>
          <Users className="w-[13px] h-[13px]" strokeWidth={2} />
          {subject.waiting}
        </span>
      )}

      <span className="flex items-center justify-center shrink-0" style={{ width: 24 }}>
        {subject.playable && (
          <ChevronRight className="w-5 h-5" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
        )}
      </span>
    </>
  );

  const style = {
    gap: 12,
    minHeight: 64,
    padding: '10px 12px',
    borderTop: first ? 'none' : '1px solid var(--r-border)',
    width: '100%',
    textAlign: 'left' as const,
  };

  if (!subject.playable) {
    return <div className="flex items-center" style={{ ...style, opacity: 0.6 }}>{body}</div>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name}, ${meta}`}
      className="flex items-center"
      style={{ ...style, background: 'transparent', border: 0, borderTop: style.borderTop }}
    >
      {body}
    </button>
  );
}

/** Tugagan bitta bellashuv: raqib, hisob va natija. */
function HistoryRow({ item, first, onClick }: {
  item: DuelHistoryItem;
  first: boolean;
  onClick: () => void;
}) {
  const name = displayName(item.opponent);
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center text-left"
      style={{
        gap: 12, minHeight: 64, padding: '10px 12px', background: 'transparent', border: 0,
        borderTop: first ? 'none' : '1px solid var(--r-border)',
      }}
    >
      <UserAvatar name={name} imageUrl={item.opponent.profileImage} size={40} />
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="truncate" style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--r-text)' }}>
          {name}
        </span>
        <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
          {subjectName(item.subject)}
          {item.finishedAt !== null && ` · ${formatDayMonth(item.finishedAt)}`}
        </span>
      </span>
      <span className="flex flex-col items-end shrink-0">
        <span className="tabular-nums" style={{
          fontSize: 15, fontWeight: 700, color: OUTCOME_TONES[item.outcome],
        }}>
          {item.myScore} : {item.opponentScore}
        </span>
        <span style={{ fontSize: 12, color: OUTCOME_TONES[item.outcome] }}>
          {OUTCOME_LABELS[item.outcome]}
        </span>
      </span>
      <ChevronRight className="w-5 h-5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
    </button>
  );
}
