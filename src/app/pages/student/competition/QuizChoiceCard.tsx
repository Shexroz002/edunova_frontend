import { ChevronRight, Plus, Search } from 'lucide-react';
import { avatarHue } from '../../../lib/registon';
import { subjectStyle } from '../../../lib/subject';
import type { QuizSummary } from '../tests/startTestApi';

/**
 * Musobaqa ekranidagi yagona haqiqiy qaror: qaysi test — mobil
 * `competition/presentation/widgets/quiz_choice_card.dart`.
 *
 * Tanlangach u testni nomlagan turkuaz karta. Hali tanlanmaganda esa
 * punktirli "1-qadam · Testni tanlang" kartasi va ostida eng yangi testlar
 * bir bosishli yorliqlar sifatida. Hech qachon test yaratmagan o'quvchida
 * tanlaydigan narsa yo'q — `quiz_list` `user_id` bo'yicha filtrlaydi —
 * shuning uchun karta uni Test yaratishga yuboradi.
 */

/** "Fizika · 5 ta savol". */
export function quizFacts(quiz: QuizSummary): string {
  return [
    quiz.subject?.trim() ? quiz.subject : null,
    `${quiz.questionCount} ta savol`,
  ].filter(Boolean).join(' · ');
}

export function QuizChoiceCard({
  quiz, hasQuizzes, recent, onPick, onRecent, onCreateQuiz,
}: {
  quiz: QuizSummary | null;
  /**
   * Faqat ro'yxat bo'shligi aniq bo'lgandagina false; tekshiruv ketayotgan
   * yoki yiqilgan bo'lsa tanlagich qoladi — zararsiz tomonga adashish.
   */
  hasQuizzes: boolean;
  /** O'quvchining eng yangi testlari, hech biri tanlanmaganda yorliq bo'ladi. */
  recent: QuizSummary[];
  onPick: () => void;
  onRecent: (quiz: QuizSummary) => void;
  onCreateQuiz: () => void;
}) {
  if (quiz !== null) return <Chosen quiz={quiz} onClick={onPick} />;

  if (!hasQuizzes) {
    return (
      <Step
        title="Sizda hali test yo‘q"
        line="Musobaqa uchun avval test yarating"
        icon={<Plus className="w-6 h-6" strokeWidth={2} />}
        action="Test yaratish"
        onClick={onCreateQuiz}
      />
    );
  }

  return (
    <div className="flex flex-col">
      <Step
        title="Testni tanlang"
        line="Qaysi test bo‘yicha bellashasiz?"
        icon={<Search className="w-6 h-6" strokeWidth={2} />}
        onClick={onPick}
      />
      {recent.length > 0 && (
        <div className="flex items-center overflow-x-auto" style={{ gap: 8, marginTop: 10 }}>
          <span className="shrink-0" style={{ fontSize: 12, fontWeight: 600, color: 'var(--r-text2)' }}>
            Yaqinda:
          </span>
          {recent.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onRecent(item)}
              className="flex items-center shrink-0"
              style={{
                gap: 6, minHeight: 44, padding: '0 12px', borderRadius: 999,
                background: 'var(--r-surface)', border: '1px solid var(--r-border)',
              }}
            >
              <span className="shrink-0" style={{
                width: 8, height: 8, borderRadius: 999,
                background: avatarHue(item.subject ?? item.title),
              }} />
              <span className="truncate" style={{
                maxWidth: 180, fontSize: 12, fontWeight: 700, color: 'var(--r-text)',
              }}>
                {item.title}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tanlangan test turkuaz panelda; bosish boshqasini tanlaydi. */
function Chosen({ quiz, onClick }: { quiz: QuizSummary; onClick: () => void }) {
  const Icon = subjectStyle(quiz.subject).icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Tanlangan test: ${quiz.title}, ${quizFacts(quiz)}. Boshqasini tanlash`}
      className="relative w-full overflow-hidden flex items-center text-left"
      style={{
        gap: 14, padding: 16, borderRadius: 22, border: 0,
        background: 'var(--r-panel)', color: 'var(--r-on-panel)',
      }}
    >
      <svg
        aria-hidden="true"
        width="130" height="130" viewBox="0 0 130 130"
        className="absolute pointer-events-none"
        style={{ right: -40, top: -40, color: 'var(--r-on-panel)', opacity: 0.12 }}
      >
        <circle cx="65" cy="65" r="59.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="65" cy="65" r="39" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>

      <span className="relative flex items-center justify-center shrink-0" style={{
        width: 52, height: 52, borderRadius: 16,
        background: 'color-mix(in srgb, var(--r-on-panel) 16%, transparent)', color: '#F2B12B',
      }}>
        <Icon className="w-6 h-6" strokeWidth={2} />
      </span>

      <span className="relative flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 12, fontWeight: 600, color: '#F2B12B' }}>Tanlangan test</span>
        <span className="line-clamp-2" style={{
          fontSize: 16, lineHeight: 1.3, fontWeight: 700, marginTop: 4,
        }}>
          {quiz.title}
        </span>
        <span style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: 4 }}>
          {quizFacts(quiz)}
        </span>
      </span>

      <span className="relative flex items-center justify-center shrink-0" style={{
        width: 36, height: 36, borderRadius: 999,
        background: 'color-mix(in srgb, var(--r-on-panel) 16%, transparent)',
      }}>
        <ChevronRight className="w-5 h-5" strokeWidth={2} />
      </span>
    </button>
  );
}

/**
 * "1-qadam": testni so'raydigan punktirli oq karta (yoki tanlaydigan narsa
 * bo'lmasa, o'quvchini test yaratishga yuboradi).
 */
function Step({ title, line, icon, action, onClick }: {
  title: string;
  line: string;
  icon: React.ReactNode;
  /** Yalang strelka o'rniga tugmadagi so'zlar. */
  action?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center text-left"
      style={{
        gap: 14, padding: 16, borderRadius: 22, background: 'var(--r-surface)',
        border: '1.5px dashed color-mix(in srgb, var(--r-primary) 45%, transparent)',
      }}
    >
      <span className="relative shrink-0" style={{ width: 52, height: 52 }}>
        <span className="flex items-center justify-center w-full h-full" style={{
          borderRadius: 16, background: 'var(--r-tint)', color: 'var(--r-primary)',
        }}>
          {icon}
        </span>
        <span className="absolute flex items-center justify-center" style={{
          right: -4, top: -4, width: 18, height: 18, borderRadius: 999,
          background: '#F2B12B', color: 'var(--r-on-accent)',
          border: '2px solid var(--r-surface)',
        }}>
          <Plus className="w-[11px] h-[11px]" strokeWidth={3} />
        </span>
      </span>

      <span className="flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--r-warn)' }}>1-qadam</span>
        <span style={{ fontSize: 17, fontWeight: 700, color: 'var(--r-text)', marginTop: 4 }}>
          {title}
        </span>
        <span style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 4 }}>{line}</span>
      </span>

      <span className="flex items-center justify-center shrink-0" style={{
        height: 36, minWidth: 36, padding: action ? '0 12px' : 0, borderRadius: 18,
        background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 13, fontWeight: 600,
      }}>
        {action ?? <ChevronRight className="w-5 h-5" strokeWidth={2} />}
      </span>
    </button>
  );
}
