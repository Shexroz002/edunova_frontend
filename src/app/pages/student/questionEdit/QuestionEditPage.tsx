import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { AlertCircle, ArrowLeft, Check, Eye, Pencil, Smartphone } from 'lucide-react';
import {
  Button, Content, ErrorView, LoadingView, Modal, QuestionView, Toast,
} from '../../../components/registon';
import {
  difficultyLabel, fetchQuestion,
  type AnswerOption, type QuestionContent, type QuestionImage,
} from '../tests/startTestApi';
import {
  ApiError, deleteImage, diffPatch, formOf, imageTypeOf, patchIsEmpty, setCorrectOption,
  updateQuestion, uploadImage, validateForm, type QuestionForm,
} from './api';
import { useTelegramBack } from '../../../lib/telegramBack';
import { ImagesCard } from './ImagesCard';
import { CorrectAnswerCard, TopicDifficultyCard } from './MetaCards';
import { QuestionTextCard } from './QuestionTextCard';

/**
 * O'quvchining savol tahriri — mobil
 * `question_edit/presentation/question_edit_screen.dart`.
 *
 * Sarlavhada holat belgisi, "Tahrirlash / Ko'rinishi" tablari, to'rtta
 * raqamlangan karta — formula tugmalari bilan matn, mavzu va qiyinlik,
 * to'g'ri javob, rasmlar — va pastda qadalgan saqlash paneli.
 *
 * Faqat API ko'taradigan narsa tahrirlanadi: savol matni, mavzu, qiyinlik,
 * to'g'ri variant va rasmlar. Variantlar **matni** uchun endpoint yo'q.
 *
 * Web moslashtirishi: keng ekranda tablar yo'qoladi, kartalar va ko'rinish
 * yonma-yon turadi (mobil ham planshetda shunday qiladi).
 */

type Status = 'clean' | 'dirty' | 'saved';

export function QuestionEditPage() {
  const { id = '' } = useParams<{ id: string }>();
  const questionId = Number(id);
  const navigate = useNavigate();

  const [question, setQuestion] = useState<QuestionContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!Number.isFinite(questionId) || questionId <= 0) {
      setLoading(false);
      setLoadError('Savol topilmadi');
      return;
    }
    setLoading(true);
    setLoadError(null);
    fetchQuestion(questionId)
      .then(setQuestion)
      .catch((error: unknown) => setLoadError(
        error instanceof Error ? error.message : "Savolni yuklab bo'lmadi",
      ))
      .finally(() => setLoading(false));
  }, [questionId]);

  /**
   * Savolni qayta o'qiydi, lekin yuklanish ekraniga o'tmaydi.
   *
   * Rasm qo'shilgandan yoki o'chirilgandan keyin shu chaqiriladi: `load`
   * ishlatilsa `Editor` butunlay almashardi va o'quvchining saqlanmagan
   * matni yo'qolardi. Mobilda ham `ref.invalidate` eski ma'lumotni ekranda
   * qoldiradi (`skipLoadingOnRefresh`).
   */
  const refresh = useCallback(() => {
    if (!Number.isFinite(questionId) || questionId <= 0) return;
    void fetchQuestion(questionId).then(setQuestion).catch(() => {
      // Rasm amalining o'z xabari bor; bu yerda jim qolamiz.
    });
  }, [questionId]);

  useEffect(load, [load]);

  if (loading) {
    return <Frame onBack={() => navigate(-1)}><LoadingView /></Frame>;
  }
  if (loadError !== null || question === null) {
    return (
      <Frame onBack={() => navigate(-1)}>
        <ErrorView message={loadError ?? "Savolni yuklab bo'lmadi"} onRetry={load} />
      </Frame>
    );
  }
  return <Editor question={question} onReload={refresh} />;
}

/** Savol yuklanayotganda yoki yuklanmaganda ko'rinadigan ramka. */
function Frame({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  return (
    <Content maxWidth={640}>
      <Header onBack={onBack} subtitle={null} status={null} />
      {children}
    </Content>
  );
}

function Editor({ question, onReload }: {
  question: QuestionContent;
  onReload: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  /**
   * Test detalidan kelgan tartib raqami — "Matematika · 7-savol" uchun.
   * Mobildagidek `?n=` dan olinadi; route state zaxira sifatida qoladi,
   * shunda eski havolalar ham ishlayveradi.
   */
  const fromQuery = Number(new URLSearchParams(location.search).get('n'));
  const number = Number.isFinite(fromQuery) && fromQuery > 0
    ? fromQuery
    : (location.state as { number?: number } | null)?.number ?? null;

  const [initial, setInitial] = useState<QuestionForm>(() => formOf(question));
  const [form, setForm] = useState<QuestionForm>(initial);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busyImage, setBusyImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [removing, setRemoving] = useState<QuestionImage | null>(null);
  const [wide, setWide] = useState(() => window.innerWidth >= 1100);

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= 1100);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const dirty = !patchIsEmpty(diffPatch(question, form))
    || form.correctOptionId !== initial.correctOptionId;
  const status: Status = dirty ? 'dirty' : saved ? 'saved' : 'clean';

  // Yopilayotgan oynada saqlanmagan o'zgarish bo'lsa — brauzer so'raydi.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = (next: Partial<QuestionForm>) => {
    setForm((current) => ({ ...current, ...next }));
    setSaved(false);
  };

  const leave = () => { setLeaving(false); navigate(-1); };
  const askLeave = () => { if (dirty) setLeaving(true); else leave(); };
  useTelegramBack(askLeave);

  const save = async () => {
    const problem = validateForm(form);
    if (problem !== null) { setError(problem); return; }

    setSaving(true);
    setError(null);
    try {
      await updateQuestion(question.id, diffPatch(question, form));

      const correct = form.correctOptionId;
      if (correct !== null && correct !== initial.correctOptionId) {
        await setCorrectOption(question.id, correct);
      }

      setInitial(form);
      setSaved(true);
      setToast('Savol saqlandi');
      // Saqlangandan keyin test detaliga qaytiladi (mobil ham shunday).
      window.setTimeout(() => navigate(-1), 500);
    } catch (caught) {
      setError(caught instanceof ApiError || caught instanceof Error
        ? caught.message
        : "Saqlab bo'lmadi");
    } finally {
      setSaving(false);
    }
  };

  const addImage = async (file: File) => {
    if (imageTypeOf(file.name) === null) {
      setToast('Faqat JPG, PNG yoki WEBP rasm yuklash mumkin');
      return;
    }
    setBusyImage(true);
    try {
      await uploadImage(question.id, file);
      onReload();
      setToast("Rasm qo‘shildi");
    } catch (caught) {
      setToast(caught instanceof Error ? caught.message : "Rasmni yuklab bo'lmadi");
    } finally {
      setBusyImage(false);
    }
  };

  const removeImage = async (image: QuestionImage) => {
    setRemoving(null);
    setBusyImage(true);
    try {
      await deleteImage(question.id, image.id);
      onReload();
      setToast("Rasm o‘chirildi");
    } catch (caught) {
      setToast(caught instanceof Error ? caught.message : "Rasmni o'chirib bo'lmadi");
    } finally {
      setBusyImage(false);
    }
  };

  const subtitle = [
    question.subject?.trim() ? question.subject.trim() : null,
    number !== null ? `${number}-savol` : null,
  ].filter(Boolean).join(' · ');

  const cards = (
    <div className="flex flex-col" style={{ gap: 14 }}>
      <QuestionTextCard value={form.text} onChange={(text) => edit({ text })} />
      <TopicDifficultyCard
        topic={form.topic}
        onTopic={(topic) => edit({ topic })}
        difficulty={form.difficulty}
        onDifficulty={(difficulty) => edit({ difficulty })}
      />
      <CorrectAnswerCard
        options={question.options}
        selectedId={form.correctOptionId}
        onSelect={(correctOptionId) => edit({ correctOptionId })}
      />
      <ImagesCard
        images={question.images}
        busy={busyImage}
        onAdd={addImage}
        onRemove={(image) => setRemoving(image)}
      />
      {error !== null && <ErrorNote message={error} />}
    </div>
  );

  const previewPane = <Preview question={question} form={form} />;

  return (
    <>
      <Content maxWidth={wide ? 1180 : 640}>
        <Header onBack={askLeave} subtitle={subtitle === '' ? null : subtitle} status={status} />

        {wide ? (
          <div className="flex items-start" style={{ gap: 20 }}>
            <div style={{ flex: '6 1 0' }}>{cards}</div>
            <div style={{ flex: '5 1 0', position: 'sticky', top: 16 }}>{previewPane}</div>
          </div>
        ) : (
          <>
            <Tabs preview={preview} onChange={setPreview} />
            <div style={{ marginTop: 12 }}>{preview ? previewPane : cards}</div>
          </>
        )}

        {/* Qadalgan panel sahifaning oxirgi qatorini yopib qo'ymasligi uchun. */}
        <div style={{ height: 120 }} />
      </Content>

      <SaveBar status={status} saving={saving} onSave={save} />

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Saqlanmagan o‘zgarishlar"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setLeaving(false)}>Qolish</Button>
            <Button onClick={leave}>Chiqish</Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          O‘zgarishlarni saqlamasdan chiqasizmi?
        </p>
      </Modal>

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Rasmni o‘chirish"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setRemoving(null)}>Bekor qilish</Button>
            <Button onClick={() => { if (removing !== null) void removeImage(removing); }}>
              O‘chirish
            </Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Rasm butunlay o‘chiriladi. Davom etasizmi?
        </p>
      </Modal>

      <Toast open={toast !== null} onClose={() => setToast(null)} kind="success">
        {toast}
      </Toast>
    </>
  );
}

/** Orqaga tugmasi, sarlavha va holat belgisi. */
function Header({ onBack, subtitle, status }: {
  onBack: () => void;
  subtitle: string | null;
  status: Status | null;
}) {
  return (
    <div className="flex items-center" style={{ gap: 12, minHeight: 56, margin: '4px 0 14px' }}>
      <button
        type="button"
        aria-label="Orqaga"
        onClick={onBack}
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
          background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          color: 'var(--r-text)',
        }}
      >
        <ArrowLeft className="w-5 h-5" strokeWidth={2} />
      </button>

      <div className="flex-1 min-w-0">
        <h1 className="r-title truncate" style={{
          fontSize: 19, fontWeight: 700, color: 'var(--r-text)', margin: 0,
        }}>
          Savolni tahrirlash
        </h1>
        {subtitle !== null && (
          <p className="truncate" style={{ fontSize: 12, color: 'var(--r-text2)', margin: '2px 0 0' }}>
            {subtitle}
          </p>
        )}
      </div>

      {status !== null && <StatusPill status={status} />}
    </div>
  );
}

/** "O'zgarish yo'q" / "Saqlanmagan" / "Saqlandi". */
function StatusPill({ status }: { status: Status }) {
  const [text, ink, fill] = status === 'clean'
    ? ["O‘zgarish yo‘q", 'var(--r-text2)', 'color-mix(in srgb, var(--r-border) 60%, transparent)']
    : status === 'dirty'
      ? ['Saqlanmagan', 'var(--r-warn)', 'var(--r-acc-tint)']
      : ['Saqlandi', 'var(--r-success)', 'color-mix(in srgb, var(--r-success) 12%, transparent)'];

  return (
    <span
      aria-live="polite"
      aria-label={text}
      className="flex items-center shrink-0"
      style={{
        gap: 5, height: 28, padding: '0 10px', borderRadius: 999,
        background: fill, color: ink,
      }}
    >
      <span aria-hidden="true" style={{
        width: 7, height: 7, borderRadius: 999, background: ink,
      }} />
      <span aria-hidden="true" className="edit-status-label" style={{ fontSize: 11, fontWeight: 800 }}>
        {text}
      </span>
    </span>
  );
}

/** "Tahrirlash | Ko'rinishi" kulrang yo'lakchada. */
function Tabs({ preview, onChange }: {
  preview: boolean;
  onChange: (next: boolean) => void;
}) {
  const tab = (label: string, Icon: typeof Pencil, selected: boolean, value: boolean) => (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={() => onChange(value)}
      className="flex-1 flex items-center justify-center"
      style={{
        gap: 7, height: 40, borderRadius: 12, border: 0,
        background: selected ? 'var(--r-surface)' : 'transparent',
        boxShadow: selected ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
        color: selected ? 'var(--r-primary)' : 'var(--r-text2)',
        fontSize: 14, fontWeight: 800,
        transition: 'background 160ms ease-out, color 160ms ease-out',
      }}
    >
      <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
      <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div
      role="tablist"
      aria-label="Tahrirlash yoki ko‘rinishi"
      className="flex"
      style={{
        gap: 4, padding: 4, borderRadius: 16,
        background: 'color-mix(in srgb, var(--r-border) 70%, transparent)',
      }}
    >
      {tab('Tahrirlash', Pencil, !preview, false)}
      {tab('Ko‘rinishi', Eye, preview, true)}
    </div>
  );
}

/** Savol o'quvchi test paytida ko'radigan holatda, to'g'ri javobi belgilangan. */
function Preview({ question, form }: { question: QuestionContent; form: QuestionForm }) {
  const options: AnswerOption[] = question.options.map((option) => ({
    ...option,
    isCorrect: option.id !== 0 && option.id === form.correctOptionId,
  }));

  return (
    <div>
      <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
        <Smartphone className="w-3.5 h-3.5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
          O‘quvchilar test paytida savolni aynan shunday ko‘radi
        </span>
      </div>

      <QuestionView<AnswerOption>
        subject={question.subject}
        difficulty={difficultyLabel(form.difficulty)}
        text={form.text}
        tableMarkdown={question.tableMarkdown}
        imageUrls={question.imageUrls}
        options={options}
        stateOf={(option) => (option.isCorrect ? 'correct' : 'idle')}
        captionOf={(option) => (option.isCorrect ? 'To‘g‘ri javob' : undefined)}
      />
    </div>
  );
}

/** Pastdagi panel: nima o'zgargani va "Saqlash". */
function SaveBar({ status, saving, onSave }: {
  status: Status;
  saving: boolean;
  onSave: () => void;
}) {
  const [hint, tone] = status === 'clean'
    ? ['Hali hech narsa o‘zgarmadi', 'var(--r-text2)']
    : status === 'dirty'
      ? ['Saqlashni unutmang — o‘zgarish bor', 'var(--r-warn)']
      : ['O‘zgarishlar saqlandi', 'var(--r-success)'];
  const ready = status === 'dirty';

  return (
    <div
      className="fixed left-0 right-0 bottom-0 z-30"
      style={{
        background: 'var(--r-surface)',
        borderTop: '1px solid var(--r-border)',
        padding: '12px 18px calc(12px + var(--r-safe-bottom))',
      }}
    >
      <div className="mx-auto w-full flex flex-col" style={{ maxWidth: 640 }}>
        <p aria-live="polite" className="text-center" style={{
          fontSize: 13, fontWeight: 600, color: tone, margin: 0,
        }}>
          {hint}
        </p>
        <div style={{ marginTop: 10 }}>
          <Button
            block
            loading={saving}
            disabled={!ready}
            icon={<Check className="w-[18px] h-[18px]" strokeWidth={2.4} />}
            onClick={onSave}
            // Saqlanadigan narsa yo'qligida mobildagidek uzuq ramka.
            style={ready || saving ? undefined : { border: '1.5px dashed var(--r-outline)' }}
          >
            {status === 'saved' ? 'Saqlandi' : 'Saqlash'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Serverning rad javobi, qizil tagfonda. */
function ErrorNote({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start"
      style={{
        gap: 10, padding: '11px 14px 11px 12px', borderRadius: 12,
        background: 'var(--r-err-tint)',
      }}
    >
      <AlertCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={2} style={{ color: 'var(--r-error)', marginTop: 2 }} />
      <span style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text)' }}>{message}</span>
    </div>
  );
}
