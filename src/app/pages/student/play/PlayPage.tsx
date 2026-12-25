import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Check, ChevronLeft, ChevronRight, CircleHelp, Clock, Grid3x3, Infinity as InfinityIcon } from 'lucide-react';
import {
  Button, EmptyState, ErrorBanner, ErrorView, LoadingView, Modal, QuestionView,
} from '../../../components/registon';
import { playOriginOf } from '../../../lib/botLink';
import { subjectName } from '../../../lib/subject';
import { useTelegramBack } from '../../../lib/telegramBack';
import { difficultyLabel } from '../tests/startTestApi';
import type { AnswerOption } from './api';
import { usePlay } from './usePlay';
import { MapLegend, QuestionMapGrid } from './QuestionMap';

/**
 * Test ishlash — mobil `play/play_screen.dart`.
 *
 * Telefonda bitta savol bir sahifada, xarita modalda. 1200 px dan keng
 * ekranda savol chapda, xarita va yakunlash paneli o'ngda.
 */

const LEGEND = [
  { color: 'var(--r-primary)', label: 'Javob berilgan' },
  { color: 'var(--r-border)', label: 'Javobsiz' },
];

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PlayPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);
  const [params] = useSearchParams();
  const play = usePlay(sessionId, playOriginOf(params));

  const [mapOpen, setMapOpen] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const question = play.questions[play.index] ?? null;
  const total = play.questions.length;
  const answeredCount = play.answers.size;
  const unanswered = total - answeredCount;
  const isLast = play.index >= total - 1;
  const hasTimer = play.remainingSeconds !== null;

  // Natija kelgach o'yin ekrani almashtiriladi — orqaga qaytib bo'lmaydi.
  useEffect(() => {
    if (!play.result) return;
    navigate(`/student/test-results/${sessionId}`, {
      replace: true,
      state: { result: { ...play.result, subject: play.questions[0]?.subject ?? null } },
    });
  }, [play.result, play.questions, navigate, sessionId]);

  // Klaviatura — web qulayligi (brief): A–D yoki 1–4 javob, ←/→ savollar.
  const onKey = useCallback((event: KeyboardEvent) => {
    if (!question || play.result) return;
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;

    const key = event.key.toUpperCase();
    const byLetter = question.options.find((o) => o.label.toUpperCase() === key);
    const byNumber = /^[1-9]$/.test(key) ? question.options[Number(key) - 1] : undefined;
    const option = byLetter ?? byNumber;

    if (option) { event.preventDefault(); play.select(option.label); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); play.next(); return; }
    if (event.key === 'ArrowLeft') { event.preventDefault(); play.previous(); return; }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (isLast) setConfirmSubmit(true); else play.next();
    }
  }, [question, play, isLast]);

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  // Mobilda `PopScope` orqaga qaytishni ushlaydi. Web'da ekvivalenti ikkita:
  // tasdiqsiz chiqmaslik uchun tarixga bitta yozuv qo'yiladi, tab yopilishi
  // esa brauzerning o'z ogohlantirishi bilan ushlanadi.
  const leaving = useRef(false);

  useEffect(() => {
    if (play.loading || play.loadError || play.result) return undefined;

    // Yozuv bittadan oshmaydi (sahifa yangilansa ham): `leave` aynan ikki
    // qadam qaytadi. `depth` — testning tarixdagi o'rni (React Router `idx` i).
    const guard = () => {
      const state = window.history.state as { play?: number; idx?: number } | null;
      if (state?.play === sessionId) return;
      window.history.pushState({ play: sessionId, depth: state?.idx ?? 0 }, '');
    };

    guard();
    const onPop = () => {
      if (leaving.current) return;
      guard();
      setConfirmLeave(true);
    };
    const onUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); };

    window.addEventListener('popstate', onPop);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [play.loading, play.loadError, play.result, sessionId]);

  /** Testdan oldingi sahifaga; ilova shu testdan ochilgan bo'lsa — bosh sahifaga. */
  const leave = () => {
    leaving.current = true;
    setConfirmLeave(false);
    const { depth = 0 } = (window.history.state ?? {}) as { depth?: number };
    if (depth > 0) navigate(-2);
    else navigate('/student', { replace: true });
  };

  useTelegramBack(
    () => setConfirmLeave(true),
    !play.loading && !play.loadError && !play.result && question !== null,
  );

  if (play.loading) return <LoadingView />;
  if (play.loadError) return <ErrorView message={play.loadError} onRetry={play.reload} />;
  if (!question) {
    // Mobilda bu `RegistonEmpty`: xato emas, shuning uchun "Qayta urinish" ham yo'q.
    return (
      <EmptyState
        icon={<CircleHelp className="w-8 h-8" strokeWidth={1.8} />}
        title="Bu testda savollar yo'q"
        message="Testga savol qo'shilgach, uni shu yerda ishlaysiz."
      />
    );
  }

  const progress = total === 0 ? 0 : Math.round((answeredCount / total) * 100);

  /*
    Vaqt yorlig'i. Bo'sh joy qoldirilmaydi: o'quvchi taymer yo'qolib qolgan deb
    o'ylamasligi uchun vaqt hisoblanmayotgani ham aytib turiladi.

    Tor ekranda (mobilda 400 dp dan tor qator) yorliqlar bittadan bo'lak
    beradi — taymer belgisini, "Vaqtsiz" esa so'zini — shunda "Savol 12 / 30"
    o'z raqamini saqlaydi. Buni `.play-timer-icon` va `.play-untimed-label`
    qiladi (`registon.css`).
  */
  const chipStyle = (fg: string, bg: string) => ({
    height: 44, minWidth: 44, padding: '0 12px', borderRadius: 14,
    background: bg, color: fg, fontSize: 15, fontWeight: 600,
  });

  const timerChip = (() => {
    if (!hasTimer) {
      return (
        <span
          className="flex items-center justify-center gap-1.5 shrink-0"
          aria-label="Vaqtsiz"
          title="Vaqt hisoblanmaydi"
          style={chipStyle('var(--r-primary)', 'var(--r-tint)')}
        >
          <InfinityIcon className="shrink-0" style={{ width: 20, height: 20 }} />
          <span className="play-untimed-label">Vaqtsiz</span>
        </span>
      );
    }
    const seconds = play.remainingSeconds ?? 0;
    // Turkuaz; o'n daqiqadan kam qolsa za'faron, beshdan kam qolsa qizil.
    const [fg, bg] = seconds < 300
      ? ['var(--r-error)', 'var(--r-err-tint)']
      : seconds < 600
        ? ['var(--r-warn)', 'var(--r-acc-tint)']
        : ['var(--r-primary)', 'var(--r-tint)'];
    return (
      <span
        role="timer"
        aria-label={`Qolgan vaqt ${formatClock(seconds)}`}
        className="flex items-center justify-center gap-1.5 shrink-0 tabular-nums"
        style={chipStyle(fg, bg)}
      >
        <Clock className="play-timer-icon shrink-0" style={{ width: 20, height: 20 }} />
        {formatClock(seconds)}
      </span>
    );
  })();

  const grid = (
    <QuestionMapGrid
      count={total}
      current={play.index}
      statusOf={(i) => (play.answers.has(play.questions[i].id) ? 'answered' : 'unanswered')}
      onTap={(i) => { play.goTo(i); setMapOpen(false); }}
    />
  );

  return (
    <div className="flex-1 flex flex-col">
      {/* ── Holat paneli ─────────────────────────── */}
      <div
        className="flex flex-col shrink-0"
        style={{ padding: '10px 16px 12px', borderBottom: '1px solid var(--r-border)', background: 'var(--r-surface)' }}
      >
      <div className="flex items-center gap-2">
        {/*
          Mobilda bu tugma yo'q — u yerda chiqish tizimning orqaga ishorasi
          bilan bo'ladi. Web'da sichqoncha uchun ko'rinadigan yo'l kerak,
          lekin tor ekranda u "Savol 12 / 30" dan joy o'g'irlab, sarlavhani
          kesib qo'yadi; shuning uchun 432 px dan tor ekranda yashiriladi va
          brauzerning orqaga tugmasi qoladi (u ham shu oynani ochadi).
        */}
        <button
          type="button"
          aria-label="Chiqish"
          onClick={() => setConfirmLeave(true)}
          className="play-exit flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2} />
        </button>

        <div className="flex-1 min-w-0">
          <p className="r-title play-count tabular-nums truncate" style={{ fontWeight: 700, color: 'var(--r-text)' }}>
            Savol <span style={{ color: 'var(--r-primary)' }}>{play.index + 1}</span>
            <span style={{ color: 'var(--r-text2)' }}> / {total}</span>
          </p>
          <p className="tabular-nums truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            {answeredCount} ta javob berildi
          </p>
        </div>

        {timerChip}

        <button
          type="button"
          aria-label="Savollar xaritasi"
          onClick={() => setMapOpen(true)}
          className="xl:hidden flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <Grid3x3 className="w-5 h-5" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          aria-label="Testni yakunlash"
          onClick={() => setConfirmSubmit(true)}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-primary-fill)', color: '#FFFFFF', border: 0,
          }}
        >
          <Check className="w-5 h-5" strokeWidth={2.6} />
        </button>
      </div>

        {/* Jarayon chizig'i — mobilda ham holat panelining bir qismi. */}
        <div className="flex items-center" style={{ gap: 12, marginTop: 12 }}>
          <span className="flex-1" style={{ height: 8, borderRadius: 4, background: 'var(--r-tint)', overflow: 'hidden' }}>
            <span className="block" style={{ width: `${progress}%`, height: 8, background: 'var(--r-primary)' }} />
          </span>
          <span className="tabular-nums shrink-0" style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-primary)' }}>
            {progress}%
          </span>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* ── Savol ──────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">
          {play.finishedByHost && (
            <div style={{ padding: '10px 16px', background: 'var(--r-acc-tint)', color: 'var(--r-warn)', fontSize: 14 }}>
              Sessiya host tomonidan tugatildi. Javoblaringiz yuborilmoqda...
            </div>
          )}

          <div className="flex-1 overflow-auto" style={{ padding: 16 }}>
            <div className="mx-auto w-full flex flex-col" style={{ maxWidth: 720, gap: 14 }}>
              {/*
                Mobil ham, web'ning boshqa uchta ekrani ham shu komponentni
                chizadi. Bu sahifa ilgari o'zi qo'lda chizardi va shu sababli
                savol oq kartasiz qolib, jadval xom markdown ko'rinishida
                chiqar, faqat rasmdan iborat variantlar esa havola matni bo'lib
                ko'rinardi.
              */}
              <QuestionView<AnswerOption>
                key={question.id}
                subject={subjectName(question.subject)}
                difficulty={question.difficulty === 'unknown' ? null : difficultyLabel(question.difficulty)}
                text={question.text}
                tableMarkdown={question.tableMarkdown}
                imageUrls={question.imageUrls}
                options={question.options}
                stateOf={(option) => (play.answers.get(question.id) === option.label ? 'selected' : 'idle')}
                onOptionTap={(option) => play.select(option.label)}
              />

              {play.submitError && <ErrorBanner>{play.submitError}</ErrorBanner>}
            </div>
          </div>

          {/* ── Pastki boshqaruv ──────────────────── */}
          <div className="shrink-0" style={{
            padding: '14px 16px calc(14px + var(--r-safe-bottom))', marginBottom: 'calc(-1 * var(--r-safe-bottom))',
            borderTop: '1px solid var(--r-border)', background: 'var(--r-surface)',
          }}>
            {/* Savol ustuni bilan bir xil kenglikda turadi. */}
            <div className="mx-auto w-full flex gap-2.5" style={{ maxWidth: 720 }}>
            <button
              type="button"
              onClick={play.previous}
              disabled={play.index === 0}
              className="flex items-center justify-center gap-1.5 disabled:opacity-40"
              style={{
                flex: 1, minWidth: 0, height: 52, borderRadius: 12, background: 'var(--r-surface)',
                border: '1.5px solid var(--r-outline)', color: 'var(--r-primary)', fontSize: 16, fontWeight: 600,
              }}
            >
              <ChevronLeft className="shrink-0" style={{ width: 22, height: 22 }} strokeWidth={2.2} />
              <span className="truncate">Oldingi</span>
            </button>
            {isLast ? (
              <Button
                icon={<Check className="w-5 h-5" strokeWidth={2.6} />}
                loading={play.submitting}
                onClick={() => setConfirmSubmit(true)}
                style={{ flex: 1, minWidth: 0, padding: '0 12px' }}
              >
                Yakunlash
              </Button>
            ) : (
              <button
                type="button"
                onClick={play.next}
                className="flex items-center justify-center gap-1.5"
                style={{
                  flex: 1, minWidth: 0, height: 52, borderRadius: 12, border: 0,
                  background: 'var(--r-primary-fill)', color: '#FFFFFF',
                  fontSize: 16, fontWeight: 600,
                }}
              >
                <span className="truncate">Keyingi</span>
                <ChevronRight className="shrink-0" style={{ width: 22, height: 22 }} strokeWidth={2.2} />
              </button>
            )}
            </div>
          </div>
        </div>

        {/* ── O'ng panel (≥1200) ─────────────────── */}
        <aside
          className="hidden xl:flex flex-col shrink-0 overflow-auto"
          style={{ width: 300, borderLeft: '1px solid var(--r-border)', background: 'var(--r-surface)', padding: 16, gap: 14 }}
        >
          <div className="flex flex-col" style={{ gap: 4 }}>
            <p className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)' }}>Savollar</p>
            <p className="tabular-nums" style={{ fontSize: 14, color: 'var(--r-text2)' }}>
              {answeredCount} / {total} javob berildi
            </p>
          </div>

          <MapLegend items={LEGEND} />
          {grid}

          <div className="mt-auto">
            <Button block loading={play.submitting} onClick={() => setConfirmSubmit(true)}>
              Testni yakunlash
            </Button>
          </div>
        </aside>
      </div>

      {/* ── Xarita modali (telefon) ──────────────── */}
      <Modal open={mapOpen} onClose={() => setMapOpen(false)} title="Savollar xaritasi">
        <div className="flex flex-col gap-3">
          {grid}
          <MapLegend items={LEGEND} />
        </div>
      </Modal>

      {/* ── Yakunlash tasdig'i ───────────────────── */}
      <Modal
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        title="Testni yakunlaysizmi?"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" block onClick={() => setConfirmSubmit(false)}>Davom etish</Button>
            <Button block loading={play.submitting} onClick={() => { setConfirmSubmit(false); void play.submit(); }}>
              Yakunlash
            </Button>
          </div>
        }
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)', whiteSpace: 'pre-line' }}>
          {`Javob berilgan: ${answeredCount} / ${total}`}
          {unanswered > 0 ? `\nJavobsiz qolgan: ${unanswered} ta` : ''}
          {"\n\nYakunlangan testni qayta ishlab bo'lmaydi."}
        </p>
      </Modal>

      {/* ── Chiqish tasdig'i ─────────────────────── */}
      <LeaveDialog
        open={confirmLeave}
        hasTimer={hasTimer}
        answered={answeredCount}
        total={total}
        submitting={play.submitting}
        onStay={() => setConfirmLeave(false)}
        onLeave={leave}
        onFinish={() => { setConfirmLeave(false); void play.submit(); }}
      />
    </div>
  );
}

/**
 * Chiqishdagi tanlov.
 *
 * Vaqtli testda ikkitagina tanlov bor: soati to'xtamaydi, shuning uchun
 * qaytib keladigan holat yo'q va chiqish — yakunlash degani.
 */
function LeaveDialog({
  open, hasTimer, answered, total, submitting, onStay, onLeave, onFinish,
}: {
  open: boolean;
  hasTimer: boolean;
  answered: number;
  total: number;
  submitting: boolean;
  onStay: () => void;
  onLeave: () => void;
  onFinish: () => void;
}) {
  const unanswered = total - answered;
  const progress = `Javob berilgan: ${answered} / ${total}${unanswered > 0 ? `\nJavobsiz qolgan: ${unanswered} ta` : ''}`;

  if (hasTimer) {
    return (
      <Modal
        open={open}
        onClose={onStay}
        title="Testni yakunlaysizmi?"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" block onClick={onStay}>Qolish</Button>
            <Button block loading={submitting} onClick={onFinish}>Yakunlash</Button>
          </div>
        }
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)', whiteSpace: 'pre-line' }}>
          {"Vaqtli testni to'xtatib turib bo'lmaydi — chiqsangiz u yakunlanadi va natijangiz chiqadi.\n\n"}
          {progress}
        </p>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onStay}
      title="Testni to'xtatasizmi?"
      footer={
        <div className="flex flex-col gap-1">
          {/* Chiqib ketish — qaytarib bo'ladigan tanlov, shuning uchun ko'zga
              tashlanadigani o'sha. Yakunlash qaytarib bo'lmaydi. */}
          <Button variant="secondary" block onClick={onLeave}>Chiqib ketish</Button>
          <button type="button" onClick={onFinish} disabled={submitting}
            style={{ minHeight: 44, background: 'none', border: 0, color: 'var(--r-error)', fontSize: 15, fontWeight: 600 }}>
            Yakunlash
          </button>
          <button type="button" onClick={onStay}
            style={{ minHeight: 44, background: 'none', border: 0, color: 'var(--r-text2)', fontSize: 15, fontWeight: 600 }}>
            Qolish
          </button>
        </div>
      }
    >
      <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)', whiteSpace: 'pre-line' }}>
        {"Chiqib ketsangiz javoblaringiz saqlanadi va keyin shu joyidan davom ettirasiz. Yakunlasangiz natijangiz chiqadi va testni qayta ishlab bo'lmaydi.\n\n"}
        {progress}
      </p>
    </Modal>
  );
}
