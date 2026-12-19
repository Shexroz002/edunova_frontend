import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ClipboardCheck, PauseCircle, Trophy } from 'lucide-react';
import { Button, Card, Modal, Skeleton } from '../../../components/registon';
import { formatDate, formatPercent, formatShortDuration, formatTime } from '../../../lib/format';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { fetchReview, resultFromReview, topicPercent, type TopicStat } from '../play/api';
import {
  answeredOf, isFinished, isMultiplayer, spentSeconds, unansweredOf, type HistoryItem,
} from './api';
import { ScorePanel } from '../play/ScorePanel';

/**
 * Bitta natija aytadigan hamma narsa bir joyda — mobil
 * `results/presentation/result_detail_sheet.dart`.
 *
 * Sarlavhada kim, nima va qachon; turkuaz panelda hisob; mavzular rang
 * kaliti bilan; pastda "Xatolar tahlili".
 *
 * Natijaning ilgari uchta manzili bor edi: kartani bosish `/session/{id}/result`
 * ni ochardi, ichidagi "Ko'rish" tugmasi shu varaqni, "Reyting" uchinchisini.
 * Birinchi ikkitasi deyarli bir xil raqamni ko'rsatib, bir xil tahlil
 * sahifasida tugardi.
 */

/** Natija pog'onalari: 40% dan past qizil, 40–69% za'faron, 70%+ yashil. */
export function band(percent: number): { fill: string; text: string } {
  if (percent >= 70) return { fill: 'var(--r-success)', text: 'var(--r-success)' };
  if (percent >= 40) return { fill: 'var(--r-accent)', text: 'var(--r-warn)' };
  return { fill: 'var(--r-error)', text: 'var(--r-error)' };
}

export function ResultDetailSheet({
  open, item, onClose, onLeaderboard,
}: {
  open: boolean;
  item: HistoryItem | null;
  onClose: () => void;
  onLeaderboard: (item: HistoryItem) => void;
}) {
  const navigate = useNavigate();
  if (!item) return null;

  const date = item.finishedAt ?? item.createdAt;
  const total = item.totalQuestions ?? 0;
  const correct = item.correctAnswers ?? 0;
  const wrong = item.wrongAnswers ?? Math.min(total, Math.max(0, answeredOf(item) - correct));
  const unanswered = unansweredOf(item);
  const toReview = wrong + unanswered;
  const finished = isFinished(item);

  const SubjectIcon = subjectStyle(item.subject).icon;
  const subject = subjectName(item.subject);
  const meta = [
    subject || null,
    date ? formatDate(date) : null,
    date ? formatTime(date) : null,
    isMultiplayer(item) ? `${item.rank}-o‘rin / ${item.participantCount}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item.title?.trim() || 'Test'}
      footer={(
        <div className="flex" style={{ gap: 10 }}>
          {isMultiplayer(item) && (
            <Button
              variant="outline"
              icon={<Trophy className="w-[18px] h-[18px]" strokeWidth={2} />}
              onClick={() => { onClose(); onLeaderboard(item); }}
            >
              Reyting
            </Button>
          )}
          <div className="flex-1 min-w-0">
            <Button
              block
              icon={<ClipboardCheck className="w-5 h-5" strokeWidth={2} />}
              badge={finished && toReview > 0 ? String(toReview) : undefined}
              onClick={() => { onClose(); navigate(`/student/error-analysis/${item.sessionId}`); }}
            >
              {finished ? 'Xatolar tahlili' : 'Testni ko‘rish'}
            </Button>
          </div>
        </div>
      )}
    >
      <div className="flex flex-col">
        <div className="flex items-start" style={{ gap: 12 }}>
          <span className="flex items-center justify-center shrink-0" style={{
            width: 48, height: 48, borderRadius: 14,
            background: 'var(--r-tint)', color: 'var(--r-primary)',
          }}>
            <SubjectIcon className="w-6 h-6" strokeWidth={2} />
          </span>
          <p className="flex-1 min-w-0" style={{ fontSize: 13, color: 'var(--r-text2)', paddingTop: 4 }}>
            {meta}
          </p>
        </div>

        <div style={{ marginTop: 16 }}>
          {finished ? (
            <ScorePanel
              total={total}
              correct={correct}
              wrong={wrong}
              skipped={unanswered}
              time={formatShortDuration(spentSeconds(item))}
            />
          ) : (
            <Unfinished item={item} />
          )}
        </div>

        {finished && <Topics sessionId={item.sessionId} />}
      </div>
    </Modal>
  );
}

/** Tashlab ketilgan testda ko'rsatadigan hisob yo'q — nima bo'lganini aytadi. */
function Unfinished({ item }: { item: HistoryItem }) {
  return (
    <Card>
      <div className="flex flex-col items-center text-center" style={{ padding: 4 }}>
        <PauseCircle className="w-9 h-9" strokeWidth={1.6} style={{ color: 'var(--r-text2)' }} />
        <p className="r-title" style={{ fontSize: 18, fontWeight: 700, color: 'var(--r-text)', marginTop: 8 }}>
          Bu test tugallanmagan
        </p>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', marginTop: 4 }}>
          {answeredOf(item)} / {item.totalQuestions ?? 0} savolga javob berilgan.
          Javob berilganlarini ko‘rishingiz mumkin.
        </p>
      </div>
    </Card>
  );
}

/**
 * Mavzular bo'yicha aniqlik, varaq ochilgandan keyin yuklanadi.
 *
 * `single-player-error-analysis` dan keladi, ya'ni musobaqada ko'rsatadigan
 * narsa bo'lmasligi mumkin; bo'sh yoki muvaffaqiyatsiz yuklash o'quvchi
 * so'ragan natija oldiga xato qo'yish o'rniga bo'limni chiqarmaydi.
 */
function Topics({ sessionId }: { sessionId: number }) {
  const [topics, setTopics] = useState<TopicStat[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    fetchReview(sessionId)
      .then((items) => setTopics(resultFromReview(sessionId, items).topics))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(load, [load]);

  if (failed || (!loading && (!topics || topics.length === 0))) return null;
  const sorted = [...(topics ?? [])].sort((a, b) => topicPercent(a) - topicPercent(b));

  const legend = (color: string, label: string) => (
    <span key={label} className="flex items-center" style={{ gap: 5, fontSize: 12, color: 'var(--r-text2)' }}>
      <span style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
      {label}
    </span>
  );

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between" style={{
        gap: '6px 12px', margin: '22px 0 12px',
      }}>
        <h3 className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)' }}>
          Mavzular bo‘yicha
        </h3>
        <div className="flex" style={{ gap: 10 }}>
          {legend('var(--r-error)', '<40%')}
          {legend('var(--r-accent)', '40–69%')}
          {legend('var(--r-success)', '70%+')}
        </div>
      </div>

      <div style={{
        padding: '0 16px', borderRadius: 18,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        {loading ? (
          <div style={{ padding: '18px 0' }}><Skeleton height={20} /></div>
        ) : (
          sorted.map((topic, index) => (
            <TopicRow key={topic.name} topic={topic} first={index === 0} />
          ))
        )}
      </div>
    </div>
  );
}

/** Mavzu: nomi, pog'ona rangidagi chiziq (bo'shini nuqta belgilaydi) va foiz. */
function TopicRow({ topic, first }: { topic: TopicStat; first: boolean }) {
  const percent = topicPercent(topic);
  const tone = band(percent);

  return (
    <div className="flex items-center" style={{
      gap: 10, padding: '12px 0', borderTop: first ? 'none' : '1px solid var(--r-border)',
    }}>
      <span className="line-clamp-2" style={{
        flex: 5, fontSize: 15, fontWeight: 500, color: 'var(--r-text)',
      }}>
        {topic.name}
      </span>
      <div className="overflow-hidden" style={{
        flex: 4, height: 7, borderRadius: 4, background: 'var(--r-tint)',
      }}>
        <span className="block h-full" style={{
          // Bo'sh chiziq ham qayerdan boshlanishini pog'ona rangida belgilaydi.
          width: `max(8px, ${Math.min(100, Math.max(0, percent))}%)`,
          background: tone.fill, borderRadius: 4,
        }} />
      </div>
      <span className="tabular-nums text-right shrink-0" style={{
        width: 50, fontSize: 16, fontWeight: 600, color: tone.text,
      }}>
        {formatPercent(percent)}
      </span>
    </div>
  );
}
