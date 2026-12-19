import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, HelpCircle, Trophy, Users } from 'lucide-react';
import { ErrorView, LoadingView, Modal, UserAvatar } from '../../../components/registon';
import { formatDateTime, formatPercent } from '../../../lib/format';
import { fetchCurrentUser } from '../../../lib/currentUser';
import { entryPercent, fetchLeaderboard, type LeaderboardEntry } from './api';

/**
 * Sessiya reytingi — mobil `results/presentation/leaderboard_sheet.dart`.
 *
 * Test nomi, sessiya haqidagi bir nechta fakt, o'quvchining o'z natijasi,
 * so'ng tartiblangan ro'yxat.
 */

/** Ball rangi — mobil `ResultRow.scoreColor`: 80 dan yashil, 50 dan turkuaz. */
export function scoreColor(percent: number): string {
  if (percent >= 80) return 'var(--r-success)';
  if (percent >= 50) return 'var(--r-primary)';
  return 'var(--r-warn)';
}

export function LeaderboardSheet({
  open, sessionId, title, date, onClose,
}: {
  open: boolean;
  sessionId: number | null;
  title?: string | null;
  date?: Date | null;
  onClose: () => void;
}) {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [myId, setMyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (sessionId === null) return;
    setLoading(true);
    setError(null);
    fetchLeaderboard(sessionId)
      .then(setEntries)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Reytingni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => { if (open) load(); }, [open, load]);
  useEffect(() => {
    if (!open) return;
    fetchCurrentUser().then((user) => setMyId(user.id)).catch(() => undefined);
  }, [open]);

  const me = entries?.find((entry) => entry.userId === myId) ?? null;
  const questions = (entries ?? []).reduce(
    (max, entry) => (entry.totalQuestions ?? 0) > max ? (entry.totalQuestions ?? 0) : max,
    0,
  );

  return (
    <Modal open={open} onClose={onClose} title={title?.trim() || 'Reyting'}>
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={load} />
      ) : !entries || entries.length === 0 ? (
        <div className="flex flex-col items-center" style={{ padding: '24px 0', gap: 8 }}>
          <Trophy className="w-8 h-8" strokeWidth={1.8} style={{ color: 'var(--r-text2)' }} />
          <p style={{ fontSize: 15, color: 'var(--r-text2)' }}>Ishtirokchilar yo‘q</p>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex flex-wrap" style={{ gap: 8 }}>
            <MetaChip icon={<Users className="w-4 h-4" strokeWidth={2} />}>
              {entries.length} ishtirokchi
            </MetaChip>
            {date && (
              <MetaChip icon={<CalendarDays className="w-4 h-4" strokeWidth={2} />}>
                {formatDateTime(date)}
              </MetaChip>
            )}
            {questions > 0 && (
              <MetaChip icon={<HelpCircle className="w-4 h-4" strokeWidth={2} />}>
                {questions} ta savol
              </MetaChip>
            )}
          </div>

          {me && <MyScore entry={me} />}

          <div className="flex flex-col" style={{ gap: 8, marginTop: 16 }}>
            {entries.map((entry) => (
              <LeaderboardRow
                key={entry.userId}
                entry={entry}
                highlighted={entry.userId === myId}
              />
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Sessiya haqidagi bitta fakt, bitta xotirjam rangda. */
function MetaChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center" style={{
      gap: 6, padding: '6px 10px', borderRadius: 8,
      background: 'var(--r-bg)', color: 'var(--r-text2)', fontSize: 13,
    }}>
      <span className="shrink-0" style={{ color: 'var(--r-primary)' }}>{icon}</span>
      {children}
    </span>
  );
}

/** Ro'yxat ustidagi "Mening natijam" chizig'i. */
function MyScore({ entry }: { entry: LeaderboardEntry }) {
  const percent = entryPercent(entry);
  return (
    <div className="flex items-center" style={{
      gap: 14, padding: '12px 14px', borderRadius: 12, background: 'var(--r-tint)', marginTop: 14,
    }}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center">
          <span className="flex-1" style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-primary)' }}>
            Mening natijam
          </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: scoreColor(percent) }}>
            {formatPercent(percent)}
          </span>
        </div>
        <ScoreBar percent={percent} track="var(--r-surface)" />
      </div>
      {/* "Mening natijam" foizni sarlavhasida aytdi, shuning uchun faqat sanoq. */}
      <ScoreCount entry={entry} showPercent={false} />
    </div>
  );
}

/** Ball chizig'i — tarix qatorlaridagi bir xil pog'onalarda. */
function ScoreBar({ percent, track }: { percent: number; track: string }) {
  return (
    <div className="overflow-hidden" style={{
      height: 6, borderRadius: 4, background: track, marginTop: 8,
    }}>
      <span className="block h-full" style={{
        width: `${Math.min(100, Math.max(0, percent))}%`,
        background: scoreColor(percent), borderRadius: 4,
      }} />
    </div>
  );
}

/** "to'g'ri / jami" foiz ustida. */
function ScoreCount({ entry, showPercent = true }: {
  entry: LeaderboardEntry;
  showPercent?: boolean;
}) {
  const percent = entryPercent(entry);
  return (
    <div className="flex flex-col items-end shrink-0">
      <span className="flex items-end tabular-nums">
        <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-text)' }}>
          {entry.score ?? 0}
        </span>
        {entry.totalQuestions !== null && (
          <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>&nbsp;/{entry.totalQuestions}</span>
        )}
      </span>
      {showPercent && (
        <span style={{ fontSize: 13, fontWeight: 600, color: scoreColor(percent) }}>
          {formatPercent(percent)}
        </span>
      )}
    </div>
  );
}

/** Reytingning bitta qatori: o'rin, avatar, ism, chiziq va sanoq. */
export function LeaderboardRow({ entry, highlighted = false }: {
  entry: LeaderboardEntry;
  highlighted?: boolean;
}) {
  const finished = entry.score !== null;
  return (
    <div className="flex items-center" style={{
      gap: 10, padding: 10, borderRadius: 12,
      background: highlighted ? 'var(--r-tint)' : 'var(--r-bg)',
      border: highlighted ? '1.5px solid var(--r-primary)' : '1.5px solid transparent',
    }}>
      <Place rank={entry.rank} />
      <UserAvatar name={entry.fullName} imageUrl={entry.profileImage} size={36} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center" style={{ gap: 6 }}>
          <span className="truncate" style={{
            fontSize: 15, fontWeight: 600,
            color: highlighted ? 'var(--r-primary)' : 'var(--r-text)',
          }}>
            {entry.fullName}
          </span>
          {highlighted && (
            <span className="shrink-0" style={{
              padding: '2px 7px', borderRadius: 6, background: 'var(--r-primary-fill)',
              color: '#FFFFFF', fontSize: 12, fontWeight: 600,
            }}>
              Siz
            </span>
          )}
        </div>
        {finished ? (
          <ScoreBar
            percent={entryPercent(entry)}
            track={highlighted ? 'var(--r-surface)' : 'var(--r-tint)'}
          />
        ) : (
          <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 6 }}>Yakunlamagan</p>
        )}
      </div>
      {finished && <ScoreCount entry={entry} />}
    </div>
  );
}

/**
 * O'rin raqam bilan: birinchi uchtasi za'faron fonda, qolgani oddiy.
 * 🥇🥈🥉 emojilari o'rnida — ular har qurilmada boshqacha chizilardi.
 */
function Place({ rank }: { rank: number }) {
  const podium = rank >= 1 && rank <= 3;
  return (
    <span
      aria-label={rank === 0 ? "O'rin yo'q" : `${rank}-o'rin`}
      className="flex items-center justify-center shrink-0 tabular-nums"
      style={{
        width: 28, height: 28, borderRadius: 999,
        background: podium ? 'var(--r-accent)' : 'transparent',
        color: podium ? 'var(--r-on-accent)' : 'var(--r-text2)',
        fontSize: 14, fontWeight: 600,
      }}
    >
      {rank === 0 ? '—' : rank}
    </span>
  );
}
