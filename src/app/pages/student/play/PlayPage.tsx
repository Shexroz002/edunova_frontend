import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Check, ChevronLeft, ChevronRight, Clock, Grid3x3, Infinity as InfinityIcon } from 'lucide-react';
import {
  Button, ErrorBanner, ErrorView, LoadingView, MathText, Modal, OptionCard,
} from '../../../components/registon';
import { difficultyLabel } from '../tests/startTestApi';
import { usePlay } from './usePlay';
import { MapLegend, QuestionMapGrid } from './QuestionMap';

/**
 * Test ishlash — mobil `play/play_screen.dart`.
 *
 * Telefonda bitta savol bir sahifada, xarita modalda. 1200 px dan keng
 * ekranda savol chapda, xarita va yakunlash paneli o'ngda.
 */

const LEGEND = [
  { color: 'var(--r-primary-fill)', label: 'Javob berilgan' },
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
  const play = usePlay(sessionId);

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
  useEffect(() => {
    if (play.loading || play.loadError || play.result) return undefined;

    window.history.pushState({ play: sessionId }, '');
    const onPop = () => {
      window.history.pushState({ play: sessionId }, '');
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

  if (play.loading) return <LoadingView />;
  if (play.loadError) return <ErrorView message={play.loadError} onRetry={play.reload} />;
  if (!question) {
    return (
      <ErrorView
        title="Bu testda savollar yo'q"
        message="Testga savol qo'shilgach, uni shu yerda ishlaysiz."
        onRetry={play.reload}
      />
    );
  }

  const progress = total === 0 ? 0 : Math.round((answeredCount / total) * 100);

  const timerChip = (() => {
    if (!hasTimer) {
      return (
        <span className="flex items-center gap-1.5 shrink-0" style={{
          height: 44, padding: '0 12px', borderRadius: 'var(--r-radius-btn)',
          background: 'var(--r-tint)', color: 'var(--r-primary)', fontSize: 13, fontWeight: 700,
        }}>
          <InfinityIcon className="w-4 h-4" />
          Vaqtsiz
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
        className="flex items-center gap-1.5 shrink-0 tabular-nums"
        style={{ height: 44, padding: '0 12px', borderRadius: 'var(--r-radius-btn)', background: bg, color: fg, fontSize: 14, fontWeight: 700 }}
      >
        <Clock className="w-4 h-4" />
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
    <div className="flex flex-col" style={{ minHeight: '100%' }}>
      {/* ── Holat paneli ─────────────────────────── */}
      <div
        className="flex items-center gap-2 shrink-0"
        style={{ padding: '12px 16px', borderBottom: '1px solid var(--r-border)', background: 'var(--r-surface)' }}
      >
        <button
          type="button"
          aria-label="Chiqish"
          onClick={() => setConfirmLeave(true)}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2} />
        </button>

        <div className="flex-1 min-w-0">
          <p className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)' }}>
            Savol <span style={{ color: 'var(--r-primary)' }}>{play.index + 1}</span>
            <span style={{ color: 'var(--r-text2)' }}> / {total}</span>
          </p>
          <p style={{ fontSize: 13, color: 'var(--r-text2)' }}>{answeredCount} ta javob berildi</p>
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
              <div className="flex flex-wrap gap-1.5">
                {question.subject?.trim() && (
                  <Chip tone="primary">{question.subject}</Chip>
                )}
                {question.difficulty !== 'unknown' && (
                  <Chip tone="warn">{difficultyLabel(question.difficulty)}</Chip>
                )}
                {question.topic?.trim() && <Chip tone="muted">{question.topic}</Chip>}
              </div>

              <MathText text={question.text} style={{ fontSize: 17, lineHeight: 1.6, fontWeight: 500, color: 'var(--r-text)' }} />

              {question.tableMarkdown && (
                <pre className="overflow-x-auto" style={{
                  margin: 0, padding: '12px 14px', borderRadius: 'var(--r-radius-card)',
                  background: 'var(--r-bg)', color: 'var(--r-text2)',
                  fontFamily: 'ui-monospace, monospace', fontSize: 12.5, lineHeight: 1.7,
                }}>
                  {question.tableMarkdown}
                </pre>
              )}

              {question.imageUrls.map((url) => (
                <img key={url} src={url} alt="" className="w-full object-contain"
                  style={{ borderRadius: 'var(--r-radius-card)', border: '1px solid var(--r-border)', maxHeight: 340 }} />
              ))}

              <div role="radiogroup" aria-label="Javob variantlari" className="flex flex-col gap-2.5">
                {question.options.map((option, optionIndex) => (
                  <OptionCard
                    key={`${option.label}-${optionIndex}`}
                    label={option.label}
                    state={play.answers.get(question.id) === option.label ? 'selected' : 'idle'}
                    onClick={() => play.select(option.label)}
                  >
                    <MathText text={option.text} />
                  </OptionCard>
                ))}
              </div>

              {play.submitError && <ErrorBanner>{play.submitError}</ErrorBanner>}
            </div>
          </div>

          {/* ── Pastki boshqaruv ──────────────────── */}
          <div className="shrink-0" style={{
            padding: '14px 16px', borderTop: '1px solid var(--r-border)', background: 'var(--r-surface)',
          }}>
            {/* Savol ustuni bilan bir xil kenglikda turadi. */}
            <div className="mx-auto w-full flex gap-2.5" style={{ maxWidth: 720 }}>
            <button
              type="button"
              onClick={play.previous}
              disabled={play.index === 0}
              className="flex items-center justify-center gap-1.5 disabled:opacity-40"
              style={{
                flex: 1, height: 54, borderRadius: 16, background: 'var(--r-surface)',
                border: '1.5px solid var(--r-outline)', color: 'var(--r-text)', fontSize: 16, fontWeight: 600,
              }}
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
              Oldingi
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="flex items-center justify-center gap-1.5"
                style={{
                  flex: 1.4, height: 54, borderRadius: 16, border: 0,
                  background: 'var(--r-accent)', color: 'var(--r-on-accent)', fontSize: 16, fontWeight: 700,
                }}
              >
                <Check className="w-5 h-5" strokeWidth={2.6} />
                Yakunlash
              </button>
            ) : (
              <button
                type="button"
                onClick={play.next}
                className="flex items-center justify-center gap-1.5"
                style={{
                  flex: 1.4, height: 54, borderRadius: 16, border: 0,
                  background: play.answers.has(question.id) ? 'var(--r-accent)' : 'var(--r-primary-fill)',
                  color: play.answers.has(question.id) ? 'var(--r-on-accent)' : '#FFFFFF',
                  fontSize: 16, fontWeight: 700,
                }}
              >
                Keyingi
                <ChevronRight className="w-5 h-5" strokeWidth={2.2} />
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
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-text2)' }}>Javob berilgan</p>
            <p className="r-title tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: 'var(--r-text)' }}>
              {answeredCount} / {total}
            </p>
            <div style={{ height: 8, borderRadius: 4, background: 'var(--r-tint)', overflow: 'hidden', marginTop: 8 }}>
              <div style={{ width: `${progress}%`, height: 8, background: 'var(--r-primary)' }} />
            </div>
          </div>

          {grid}
          <MapLegend items={LEGEND} />

          <div className="mt-auto">
            <Button block loading={play.submitting} onClick={() => setConfirmSubmit(true)}>
              Yakunlash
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
        onLeave={() => { setConfirmLeave(false); navigate(-1); }}
        onFinish={() => { setConfirmLeave(false); void play.submit(); }}
      />
    </div>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone: 'primary' | 'warn' | 'muted' }) {
  const look = {
    primary: { bg: 'var(--r-tint)', fg: 'var(--r-primary)' },
    warn: { bg: 'var(--r-acc-tint)', fg: 'var(--r-warn)' },
    muted: { bg: 'var(--r-bg)', fg: 'var(--r-text2)' },
  }[tone];
  return (
    <span style={{
      padding: '5px 10px', borderRadius: 'var(--r-radius-pill)',
      background: look.bg, color: look.fg, fontSize: 12, fontWeight: 600,
    }}>
      {children}
    </span>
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
