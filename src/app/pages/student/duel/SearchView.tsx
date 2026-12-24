import { Bolt, List, Lock, Timer, Users, X } from 'lucide-react';
import { CheckCircle2 } from 'lucide-react';
import { DUEL_RECORDS_SHOWN } from '../../../lib/features';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { displayName, playerSubtitle, type DuelPlayer } from './api';
import { SearchBackdrop, SearchRadar, STAGE, StageAvatar, useNow } from './stage';

/**
 * "Raqib qidirilmoqda" — mobil `duel_search_view.dart`.
 *
 * Qorong'i bellashuv sahnasi: navbatning fani, aylanayotgan radar markazida
 * o'quvchi va navbatdagi har bir boshqa o'quvchi uchun "?", kutilgan vaqt va
 * qoidalar. [QUIET_AFTER] dan keyin yolg'iz qolgan bo'lsa buni ochiq aytadi.
 * Boshqalar paydo bo'lgach radar kichrayadi, ro'yxat chiqadi, tanlovgacha
 * sanaladi va server tanlagan raqib belgilanadi.
 */

/** Bo'sh navbat qachon ochiq aytiladi. */
const QUIET_AFTER_MS = 45_000;
/** Tanlov oynasi — chiziq uchun. */
const PICK_WINDOW_MS = 5000;

export function SearchView({
  myName, myImage, subject, waiting, since, candidates, pickAt, pickedId, onCancel,
}: {
  myName: string;
  myImage: string | null;
  subject: string;
  /** Navbatdagilar, o'quvchining o'zi ham. */
  waiting: number;
  since: Date | null;
  candidates: DuelPlayer[];
  pickAt: Date | null;
  pickedId: number | null;
  onCancel: () => void;
}) {
  // Tanlovgacha sanoq soniyadan tez-tez yangilanishi kerak.
  const now = useNow(true, 250);
  const elapsed = since === null ? 0 : Math.max(0, now - since.getTime());
  const seconds = Math.floor(elapsed / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const others = candidates.length > 0 || pickedId !== null;
  const quiet = elapsed >= QUIET_AFTER_MS && waiting <= 1;
  const Icon = subjectStyle(subject).icon;

  return (
    <div className="relative flex-1 flex flex-col" style={{ padding: '12px 18px 24px' }}>
      <SearchBackdrop />

      {/* "Matematika navbati", fan belgisi za'faronda. */}
      <div className="relative flex justify-center">
        <span className="flex items-center" style={{
          gap: 8, minHeight: 36, padding: '6px 14px', borderRadius: 999,
          background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        }}>
          <Icon className="w-4 h-4 shrink-0" strokeWidth={2} style={{ color: STAGE.rival }} />
          <span className="truncate" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text)' }}>
            {subjectName(subject)} navbati
          </span>
        </span>
      </div>

      {others ? (
        <>
          <div
            className="relative flex justify-center"
            aria-label={`${subjectName(subject)} navbatida ${waiting} kishi`}
            style={{ marginTop: 8 }}
          >
            <SearchRadar name={myName} imageUrl={myImage} others={0} side={120} />
          </div>
          <div className="relative flex-1" style={{ marginTop: 12 }}>
            <QueueCandidates
              candidates={candidates}
              pickAt={pickAt}
              pickedId={pickedId}
              now={now}
            />
          </div>
        </>
      ) : (
        <>
          <div
            className="relative flex-1 flex items-center justify-center"
            aria-label={`${subjectName(subject)} navbatida ${waiting} kishi`}
            style={{ padding: '16px 0', minHeight: 260 }}
          >
            <SearchRadar name={myName} imageUrl={myImage} others={waiting - 1} side={280} />
          </div>

          <div className="relative flex flex-col items-center">
            <p className="r-title text-center" aria-live="polite" style={{
              fontSize: 21, fontWeight: 700, color: 'var(--r-text)',
            }}>
              {quiet ? 'Hozir navbatda hech kim yo‘q' : (
                <>
                  Raqib qidirilmoqda
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="duel-dot"
                      style={{ animationDelay: `${i * 200}ms` }}
                    >
                      .
                    </span>
                  ))}
                </>
              )}
            </p>

            <span className="flex items-center" style={{
              gap: 6, height: 32, padding: '0 12px', borderRadius: 10, marginTop: 12,
              background: `${STAGE.rival}24`, color: 'var(--r-warn)',
            }}>
              <Timer className="w-4 h-4" strokeWidth={2} />
              <span className="tabular-nums" style={{ fontSize: 15, fontWeight: 600 }}>{clock}</span>
            </span>

            <div className="w-full" style={{ marginTop: 22 }}>
              {quiet ? <QuietCard /> : <RulesCard />}
            </div>
          </div>
        </>
      )}

      <div className="relative" style={{ marginTop: 'auto', paddingTop: 16 }}>
        <button
          type="button"
          onClick={onCancel}
          className="w-full flex items-center justify-center"
          style={{
            gap: 8, height: 54, borderRadius: 16,
            background: 'var(--r-surface)', border: '1.5px solid var(--r-outline)',
            color: 'var(--r-text)', fontSize: 16, fontWeight: 600,
          }}
        >
          <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
          Bekor qilish
        </button>
      </div>
    </div>
  );
}

/** Qidiruv sahnasining bloklari turadigan oq karta. */
function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      padding: '14px 16px', borderRadius: 20,
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      {children}
    </div>
  );
}

/** "QOIDALAR": o'yin uslubini o'zgartiradigan uchta qoida. */
function RulesCard() {
  const rules: Array<[React.ReactNode, string, React.ReactNode]> = [
    [<List key="l" className="w-[18px] h-[18px]" strokeWidth={2} />, 'var(--r-primary)',
      <><strong style={{ fontWeight: 600 }}>20 savol</strong>, ikkalangizga bir xil</>],
    [<Lock key="k" className="w-[18px] h-[18px]" strokeWidth={2} />, 'var(--r-warn)',
      <>Javob <strong style={{ fontWeight: 600 }}>bir marta</strong> beriladi</>],
    [<Bolt key="b" className="w-[18px] h-[18px]" strokeWidth={2} />, 'var(--r-error)',
      <>Teng bo‘lsa, <strong style={{ fontWeight: 600 }}>tezroq</strong> yechgan yutadi</>],
  ];

  return (
    <Panel>
      <p style={{
        fontSize: 11, fontWeight: 600, letterSpacing: 1.4, color: 'var(--r-text2)',
      }}>
        QOIDALAR
      </p>
      <div className="flex flex-col" style={{ gap: 10, marginTop: 10 }}>
        {rules.map(([icon, color, text], index) => (
          <div key={index} className="flex items-center" style={{ gap: 10 }}>
            <span className="shrink-0" style={{ color }}>{icon}</span>
            <span style={{ fontSize: 14, lineHeight: 1.4, color: 'var(--r-text)' }}>{text}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/** O'quvchi navbatda ancha yolg'iz qolgach aytiladi. */
function QuietCard() {
  return (
    <Panel>
      <div className="flex items-start" style={{ gap: 10 }}>
        <Users className="w-5 h-5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-warn)' }} />
        <p style={{ fontSize: 13.5, lineHeight: 1.45, color: 'var(--r-text)' }}>
          Kim kirsa, darhol juftlashtiramiz. Kutishda davom etishingiz yoki keyinroq
          qaytishingiz mumkin.
        </p>
      </div>
    </Panel>
  );
}

/**
 * Tanlovdan oldin navbatdagi boshqalar: server qachon tanlashi, so'ng kimni
 * tanlagani. Har qator — server yuborgan haqiqiy o'quvchi.
 */
function QueueCandidates({ candidates, pickAt, pickedId, now }: {
  candidates: DuelPlayer[];
  pickAt: Date | null;
  pickedId: number | null;
  now: number;
}) {
  const picked = pickedId !== null;
  const leftMs = pickAt === null ? null : pickAt.getTime() - now;
  const seconds = leftMs === null ? null : Math.max(0, Math.ceil(leftMs / 1000));
  const progress = leftMs === null
    ? 0
    : Math.min(1, Math.max(0, 1 - leftMs / PICK_WINDOW_MS));

  return (
    <div className="flex flex-col">
      <p className="r-title text-center" aria-live="polite" style={{
        fontSize: 20, fontWeight: 700, color: 'var(--r-text)',
      }}>
        {picked ? 'Raqib tanlandi!' : 'Mos raqib tanlanmoqda…'}
      </p>
      <p className="text-center" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 4 }}>
        {picked ? 'Bellashuv boshlanmoqda'
          : seconds === null ? 'Navbatdagilar bilan tanishing'
            : seconds === 0 ? 'Tanlanmoqda…'
              : `${seconds} soniyada navbatdagilardan biri tanlanadi`}
      </p>

      <span className="block overflow-hidden" style={{
        height: 5, borderRadius: 3, background: 'var(--r-border)', marginTop: 10,
      }}>
        <span className="block h-full" style={{
          width: `${(picked ? 1 : progress) * 100}%`,
          background: picked ? STAGE.rival : 'var(--r-primary)',
          borderRadius: 3, transition: 'width 250ms linear',
        }} />
      </span>

      <p style={{
        fontSize: 11, fontWeight: 600, letterSpacing: 1.4, color: 'var(--r-text2)', marginTop: 14,
      }}>
        NAVBATDA YANA {candidates.length} KISHI
      </p>

      <div className="flex flex-col" style={{ gap: 8, marginTop: 8 }}>
        {candidates.map((player) => {
          const isPicked = player.userId === pickedId;
          const dimmed = picked && !isPicked;
          // Statistika yashirilganda qator umuman chiqmaydi
          // (mobil `queue_candidates.dart`).
          const record = !DUEL_RECORDS_SHOWN
            ? ''
            : player.games === 0
              ? 'Birinchi bellashuvi'
              : `${player.games} bellashuv · ${player.wins} g‘alaba`;
          const subtitle = playerSubtitle(player);

          return (
            <div
              key={player.userId}
              className="flex items-center"
              style={{
                gap: 12, padding: '10px 12px', borderRadius: 16,
                background: isPicked ? 'var(--r-acc-tint)' : 'var(--r-surface)',
                border: `${isPicked ? 2 : 1}px solid ${isPicked ? STAGE.rival : 'var(--r-border)'}`,
                opacity: dimmed ? 0.4 : 1,
                transition: 'opacity 250ms ease-out, background 250ms ease-out',
              }}
            >
              <StageAvatar
                name={displayName(player)}
                imageUrl={player.profileImage}
                me={false}
                size={44}
              />
              <div className="flex-1 min-w-0">
                <p className="truncate" style={{
                  fontSize: 14.5, fontWeight: 600, color: 'var(--r-text)',
                }}>
                  {displayName(player)}
                </p>
                {subtitle !== '' && (
                  <p className="truncate" style={{ fontSize: 12, color: 'var(--r-text2)' }}>
                    {subtitle}
                  </p>
                )}
                {record !== '' && (
                  <p className="truncate" style={{
                    fontSize: 12, fontWeight: 600, color: 'var(--r-warn)', marginTop: 2,
                  }}>
                    {record}
                  </p>
                )}
              </div>
              {isPicked && (
                <span className="flex items-center shrink-0" style={{
                  gap: 4, padding: '4px 10px 4px 7px', borderRadius: 999,
                  background: `${STAGE.rival}29`, color: STAGE.rival,
                  fontSize: 12, fontWeight: 600,
                }}>
                  <CheckCircle2 className="w-[15px] h-[15px]" strokeWidth={2.4} />
                  Raqibingiz
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
