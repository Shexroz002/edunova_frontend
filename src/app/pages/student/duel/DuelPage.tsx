import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Swords } from 'lucide-react';
import { Button, EmptyState, Modal } from '../../../components/registon';
import { useCurrentUser } from '../../../lib/currentUser';
import { resolveMediaUrl } from '../../../components/registon';
import { subjectName } from '../../../lib/subject';
import { useTelegramBack } from '../../../lib/telegramBack';
import { PlayView, OfflinePill } from './PlayView';
import { ResultView } from './ResultView';
import { SearchView } from './SearchView';
import { VsView } from './VsView';
import { isOffline, useDuel } from './useDuel';

/**
 * Bitta Bellashuv — navbatdan natijagacha, bitta ekranda. Mobil
 * `duel/presentation/duel_screen.dart`.
 *
 * Socket ekran bilan yashaydi; o'yin o'rtasida chiqish avval so'raydi,
 * chunki server keyin o'quvchini ketgan deb sanaydi. Navbat, VS kartasi va
 * natija — butun ekranli sahna, poyga esa savol raqami bilan o'z chiqish
 * yo'liga ega.
 */

export function DuelPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { subject = '' } = useParams<{ subject: string }>();
  const passed = (location.state as { name?: string } | null)?.name;
  const name = passed ?? subjectName(subject);
  const { user } = useCurrentUser();

  const duel = useDuel(subject, name);
  const [leaving, setLeaving] = useState(false);

  const inPlay = duel.phase === 'playing' || duel.phase === 'waiting';

  const leave = () => {
    if (duel.phase === 'searching') duel.leaveQueue();
    setLeaving(false);
    navigate('/student/duel', { replace: true });
  };

  const askLeave = () => {
    if (inPlay) setLeaving(true);
    else leave();
  };
  // VS sahnasi bir necha soniya turadi va undan chiqish yo'li yo'q.
  useTelegramBack(() => { if (duel.phase !== 'matched') askLeave(); });

  // Brauzerning yopilishi o'yin o'rtasida tasdiqsiz bo'lmasin.
  useEffect(() => {
    if (!inPlay) return undefined;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [inPlay]);

  const myName = user === null
    ? 'Siz'
    : (`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || 'Siz');
  const myImage = resolveMediaUrl(user?.profile_image);

  return (
    <div className="flex-1 flex flex-col" style={{ background: 'var(--r-bg)' }}>
      {/* Ulanish uzilganida — qayerda bo'lmasin — yuqori o'ng burchakda. */}
      {isOffline(duel.socket) && (
        <div className="fixed z-20 flex justify-end" style={{ top: 'calc(12px + var(--r-safe-top))', right: 'calc(12px + var(--r-safe-right))' }}>
          <OfflinePill />
        </div>
      )}

      <div className="flex-1 mx-auto w-full flex flex-col" style={{ maxWidth: 'var(--r-width-text)' }}>
        {(() => {
          switch (duel.phase) {
            case 'connecting':
            case 'searching':
              return (
                <SearchView
                  myName={myName}
                  myImage={myImage}
                  subject={duel.subjectName}
                  waiting={duel.phase === 'searching' ? duel.waiting : 1}
                  since={duel.searchStartedAt}
                  candidates={duel.candidates}
                  pickAt={duel.pickAt}
                  pickedId={duel.pickedId}
                  onCancel={askLeave}
                />
              );

            case 'matched':
              return duel.intro === null ? null : <VsView intro={duel.intro} />;

            case 'playing':
            case 'waiting':
              return duel.intro === null ? null : (
                <PlayView
                  state={duel}
                  intro={duel.intro}
                  onAnswer={duel.answer}
                  onReact={duel.react}
                  onToggleReactions={duel.toggleReactions}
                  onLeave={askLeave}
                />
              );

            case 'finished':
              return duel.intro === null || duel.result === null ? null : (
                <ResultView
                  result={duel.result}
                  me={duel.intro.me}
                  opponent={duel.intro.opponent}
                  questionCount={duel.intro.questionCount}
                  onReview={() => navigate(`/student/duel/review/${duel.result!.duelId}`)}
                  onAgain={duel.searchAgain}
                  onClose={() => navigate('/student/duel', { replace: true })}
                />
              );

            case 'cancelled':
              return (
                <Stage onBack={askLeave} title={`${subjectName(name)} · bellashuv`}>
                  <EmptyState
                    icon={<Swords className="w-8 h-8" strokeWidth={1.8} />}
                    title="Raqib chiqib ketdi"
                    message="Bellashuv boshlanmadi va hech kimga hisoblanmaydi."
                    action={{ label: 'Yana qidirish', onClick: duel.searchAgain }}
                  />
                </Stage>
              );

            case 'failed':
              return (
                <Stage onBack={askLeave} title={`${subjectName(name)} · bellashuv`}>
                  <EmptyState
                    icon={<Swords className="w-8 h-8" strokeWidth={1.8} />}
                    title="Bellashuvni boshlab bo‘lmadi"
                    message={duel.error ?? 'Keyinroq qayta urinib ko‘ring.'}
                    action={{ label: 'Orqaga', onClick: leave }}
                  />
                </Stage>
              );
          }
        })()}
      </div>

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Bellashuvdan chiqasizmi?"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setLeaving(false)}>Davom etish</Button>
            <Button onClick={leave}>Chiqish</Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Javob berilmagan savollar noto‘g‘ri hisoblanadi.
        </p>
      </Modal>
    </div>
  );
}

/** Bekor qilingan yoki boshlanmagan bellashuv uchun oddiy sarlavhali ramka. */
function Stage({ title, onBack, children }: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div style={{ padding: '16px 18px' }}>
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={onBack}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 14,
            background: 'var(--r-surface)', border: '1px solid var(--r-border)',
            color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0 truncate" style={{
          fontSize: 20, fontWeight: 700, color: 'var(--r-text)',
        }}>
          {title}
        </h1>
      </div>
      {children}
    </div>
  );
}
