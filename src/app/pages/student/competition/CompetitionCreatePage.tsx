import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowUp, Lock, Trophy } from 'lucide-react';
import { Button, Content, ErrorBanner, Modal } from '../../../components/registon';
import { QuizPicker } from '../tests/StartTestSheet';
import { fetchQuizzes, type QuizSummary } from '../tests/startTestApi';
import { JoinCodeSheet } from './JoinCodeSheet';
import { QuizChoiceCard } from './QuizChoiceCard';
import { SettingCard } from './SettingCard';
import {
  DEFAULT_MINUTES, DEFAULT_PARTICIPANTS, DURATION_PRESETS, MAX_MINUTES, MAX_PARTICIPANTS,
  MIN_MINUTES, MIN_PARTICIPANTS, PARTICIPANT_PRESETS, createCompetition,
} from './api';

/**
 * Musobaqa yaratish — mobil
 * `competition/presentation/competition_create_screen.dart`.
 *
 * Bitta ekran: test kartasi (tanlangach turkuaz, undan oldin eng yangi
 * testlar yorliqlari bilan punktirli birinchi qadam), ishtirokchilar va
 * davomiylik o'z kartalarida qiymatlari ko'rinib turgan holda, va hech
 * qachon surilib ketmaydigan za'faron harakat — test tanlangunicha kulrang
 * va qulflangan.
 */

/** Guruh hajmi nimani bildiradi. */
function groupNote(participants: number): string {
  if (participants <= 4) return 'Kichik guruh';
  return participants <= 10 ? 'O‘rta guruh' : 'Katta guruh';
}

/** Uzunlik nimani bildiradi. */
function lengthNote(minutes: number): string {
  if (minutes <= 15) return 'Tezkor';
  return minutes <= 30 ? 'O‘rtacha' : 'Uzoq';
}

export function StudentCompetitionPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [quiz, setQuiz] = useState<QuizSummary | null>(null);
  const [participants, setParticipants] = useState(DEFAULT_PARTICIPANTS);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [joining, setJoining] = useState(params.get('join') === '1');

  /**
   * O'quvchining eng yangi uchta testi (`quiz_list` yangisidan beradi):
   * "Yaqinda" yorliqlari va umuman tanlaydigan narsa bormi degan savol.
   */
  const [recent, setRecent] = useState<QuizSummary[] | null>(null);

  useEffect(() => {
    fetchQuizzes({ size: 3 }).then(setRecent).catch(() => setRecent(null));
  }, []);

  useEffect(() => {
    if (params.get('join') !== '1') return;
    const next = new URLSearchParams(params);
    next.delete('join');
    setParams(next, { replace: true });
  }, [params, setParams]);

  // Kutilayotgan yoki yiqilgan tekshiruv tanlagichni qoldiradi: bu tomonga
  // adashish bo'sh varaqqa, boshqa tomonga esa yagona harakatni yashirishga
  // olib boradi.
  const hasQuizzes = recent === null || recent.length > 0;

  const create = useCallback(async () => {
    if (quiz === null) return;
    setCreating(true);
    setError(null);
    try {
      const info = await createCompetition({
        quizId: quiz.id,
        durationMinutes: minutes,
        maxParticipants: participants,
      });
      // Xona `info/` ni qayta o'qiydi: yaratish test nomini bo'sh qoldiradi.
      navigate(`/student/waiting-room/${info.sessionId}`, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Musobaqa yaratib bo'lmadi");
    } finally {
      setCreating(false);
    }
  }, [quiz, minutes, participants, navigate]);

  return (
    <Content className="py-4 pb-4">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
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
          Musobaqa yaratish
        </h1>
      </div>

      <div className="flex flex-col" style={{ gap: 16 }}>
        <QuizChoiceCard
          quiz={quiz}
          hasQuizzes={hasQuizzes}
          recent={recent ?? []}
          onPick={() => setPicking(true)}
          onRecent={setQuiz}
          onCreateQuiz={() => navigate('/student/create-quiz')}
        />

        <SettingCard
          label="ISHTIROKCHILAR"
          value={participants}
          unit="kishi"
          note={groupNote(participants)}
          min={MIN_PARTICIPANTS}
          max={MAX_PARTICIPANTS}
          step={1}
          presets={PARTICIPANT_PRESETS}
          onChange={setParticipants}
        />

        <SettingCard
          label="DAVOMIYLIK"
          value={minutes}
          unit="daqiqa"
          note={lengthNote(minutes)}
          min={MIN_MINUTES}
          max={MAX_MINUTES}
          step={5}
          presets={DURATION_PRESETS}
          saffron
          // Tayyor qiymatlar bir soatda tugaydi; uzunrog'i chiziqni to'ldiradi.
          barMax={minutes > 60 ? MAX_MINUTES : 60}
          onChange={setMinutes}
        />

        {error !== null && <ErrorBanner>{error}</ErrorBanner>}
      </div>

      {/*
        Nima yaratilishi va za'faron boshlash — yoki test tanlangunicha
        yuqoriga ko'rsatkich va qulflangan kulrang tugma.

        Mobilda bu panel ekran oyog'iga qadalgan. Web'da `position: sticky`
        turgan edi, lekin u hech qachon ishlamagan: qobiqdagi `main` ga
        `overflow-auto` qo'yilgan, balandligi esa cheklanmagan — ya'ni u
        aylanmaydi va sticky yopishadigan narsa topolmaydi (aylanadigani
        oynaning o'zi). Shuning uchun yolg'on va'da olib tashlandi; panel
        oddiy oqimda, sahifaning oxirida turadi. Haqiqiy qadash uchun qobiq
        o'zgarishi kerak — `PLAN.md` da yozib qo'yilgan.
      */}
      <div style={{
        marginTop: 16, padding: '14px 0 16px', background: 'var(--r-bg)',
        borderTop: '1px solid var(--r-border)',
      }}>
        {quiz !== null ? (
          <>
            <div className="flex items-center justify-center" style={{ marginBottom: 12 }}>
              <span className="truncate" style={{ fontSize: 13, fontWeight: 700, color: 'var(--r-text)' }}>
                {quiz.title}
              </span>
              <Dot />
              <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>{participants} kishi</span>
              <Dot />
              <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>{minutes} daqiqa</span>
            </div>
            <Button
              block
              loading={creating}
              icon={<Trophy className="w-5 h-5" strokeWidth={2} />}
              onClick={create}
            >
              {creating ? 'Musobaqa yaratilmoqda…' : 'Musobaqani boshlash'}
            </Button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center" style={{ gap: 8, marginBottom: 12 }}>
              <ArrowUp className="w-4 h-4 shrink-0" strokeWidth={2.2} style={{ color: 'var(--r-warn)' }} />
              <span className="text-center" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-warn)' }}>
                {hasQuizzes
                  ? 'Boshlash uchun avval yuqorida test tanlang'
                  : 'Musobaqa uchun avval test yarating'}
              </span>
            </div>
            <div
              aria-disabled="true"
              className="flex items-center justify-center"
              style={{
                gap: 10, height: 56, borderRadius: 16, background: 'var(--r-tint)',
                border: '1.5px dashed var(--r-outline)', color: 'var(--r-text2)',
              }}
            >
              <Lock className="w-5 h-5" strokeWidth={2} />
              <span style={{ fontSize: 17, fontWeight: 700 }}>Musobaqani boshlash</span>
            </div>
          </>
        )}
      </div>

      <Modal open={picking} onClose={() => setPicking(false)} title="Testni tanlang">
        <QuizPicker
          subject={null}
          selectedId={quiz?.id ?? null}
          onPick={(picked) => {
            setQuiz(picked);
            setPicking(false);
          }}
        />
      </Modal>

      <JoinCodeSheet
        open={joining}
        onClose={() => setJoining(false)}
        onJoined={(sessionId) => navigate(`/student/waiting-room/${sessionId}`)}
      />
    </Content>
  );
}

function Dot() {
  return (
    <span className="shrink-0" style={{
      width: 4, height: 4, borderRadius: 999, background: 'var(--r-outline)', margin: '0 8px',
    }} />
  );
}
