import { CheckCircle2, Lock, Tag } from 'lucide-react';
import { MathText } from '../../../components/registon';
import { difficultyLabel, type AnswerOption, type Difficulty } from '../tests/startTestApi';
import { EditCard } from './EditCard';

/**
 * "2. Mavzu va qiyinlik" va "3. To'g'ri javobni belgilang" — mobil
 * `question_edit/widgets/meta_cards.dart`.
 */

/** O'quvchi tanlay oladigan uchta daraja — mobil `Difficulty.editable`. */
const LEVELS: Difficulty[] = ['oson', "o'rta", 'qiyin'];

/** Darajaning ranglari: matn, fon, chet — mobil `difficultyTones`. */
function tonesOf(level: Difficulty): { ink: string; fill: string; edge: string } {
  switch (level) {
    case 'oson':
      return {
        ink: 'var(--r-success)',
        fill: 'color-mix(in srgb, var(--r-success) 12%, transparent)',
        edge: 'var(--r-success)',
      };
    case "o'rta":
      return { ink: 'var(--r-warn)', fill: 'var(--r-acc-tint)', edge: 'var(--r-accent)' };
    case 'qiyin':
      return { ink: 'var(--r-error)', fill: 'var(--r-err-tint)', edge: 'var(--r-error)' };
    default:
      return { ink: 'var(--r-text2)', fill: 'var(--r-bg)', edge: 'var(--r-border)' };
  }
}

export function TopicDifficultyCard({
  topic, onTopic, difficulty, onDifficulty,
}: {
  topic: string;
  onTopic: (next: string) => void;
  difficulty: Difficulty;
  onDifficulty: (next: Difficulty) => void;
}) {
  return (
    <EditCard number={2} title="Mavzu va qiyinlik">
      <div
        className="flex items-center"
        style={{
          gap: 10, minHeight: 50, padding: '0 14px',
          borderRadius: 14, border: '1.5px solid var(--r-border)',
        }}
      >
        <Tag className="w-[18px] h-[18px] shrink-0" strokeWidth={2} style={{ color: 'var(--r-primary)' }} />
        <input
          type="text"
          value={topic}
          onChange={(event) => onTopic(event.target.value)}
          placeholder="Masalan: Vieta teoremasi"
          aria-label="Mavzu"
          className="flex-1 min-w-0"
          style={{
            border: 0, outline: 'none', background: 'transparent',
            fontFamily: 'var(--r-font-body)', fontSize: 15, fontWeight: 600,
            color: 'var(--r-text)',
          }}
        />
        <span className="shrink-0" style={{
          fontSize: 11, fontWeight: 700, color: 'var(--r-text2)',
        }}>
          Mavzu
        </span>
      </div>

      <div className="flex" role="radiogroup" aria-label="Qiyinlik" style={{ gap: 8, marginTop: 12 }}>
        {LEVELS.map((level, index) => (
          <Level
            key={level}
            level={level}
            bars={index + 1}
            selected={difficulty === level}
            onSelect={() => onDifficulty(level)}
          />
        ))}
      </div>
    </EditCard>
  );
}

/** Bitta daraja: bir, ikki yoki uchta ustuncha va nomi. */
function Level({ level, bars, selected, onSelect }: {
  level: Difficulty;
  bars: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const { ink, fill, edge } = tonesOf(level);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex-1 flex flex-col items-center justify-center"
      style={{
        height: 62, borderRadius: 14,
        background: selected ? fill : 'var(--r-surface)',
        border: `${selected ? 2 : 1.5}px solid ${selected ? edge : 'var(--r-border)'}`,
        transition: 'background 160ms ease-out, border-color 160ms ease-out',
      }}
    >
      <span aria-hidden="true" className="flex items-end" style={{ gap: 3 }}>
        {[0, 1, 2].map((bar) => (
          <span
            key={bar}
            style={{
              width: 5, height: 6 + bar * 4, borderRadius: 2,
              background: bar < bars
                ? (selected ? edge : 'var(--r-outline)')
                : 'color-mix(in srgb, var(--r-border) 50%, transparent)',
            }}
          />
        ))}
      </span>
      <span style={{
        marginTop: 6, fontSize: 14, fontWeight: 800,
        color: selected ? ink : 'var(--r-text2)',
      }}>
        {difficultyLabel(level)}
      </span>
    </button>
  );
}

/**
 * Variantlar **matni** qulflangan — backend uni o'zgartirishga endpoint
 * bermaydi, faqat qaysi biri to'g'riligini. Karta buni ochiq aytadi.
 */
export function CorrectAnswerCard({ options, selectedId, onSelect }: {
  options: AnswerOption[];
  selectedId: number | null;
  onSelect: (optionId: number) => void;
}) {
  return (
    <EditCard number={3} title="To‘g‘ri javobni belgilang">
      <div
        className="flex items-center"
        style={{
          gap: 8, padding: '8px 10px', borderRadius: 10, background: 'var(--r-bg)',
        }}
      >
        <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
          Variantlar matni qulflangan — faqat to‘g‘risini tanlang
        </span>
      </div>

      <div className="flex flex-col" role="radiogroup" aria-label="To‘g‘ri javob" style={{ gap: 10, marginTop: 10 }}>
        {options.map((option) => (
          <Choice
            key={option.id}
            option={option}
            selected={option.id !== 0 && option.id === selectedId}
            onSelect={option.id === 0 ? undefined : () => onSelect(option.id)}
          />
        ))}
      </div>
    </EditCard>
  );
}

function Choice({ option, selected, onSelect }: {
  option: AnswerOption;
  selected: boolean;
  onSelect?: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={onSelect === undefined}
      onClick={onSelect}
      className="flex items-center w-full text-left"
      style={{
        gap: 12, minHeight: 60, padding: '8px 12px 8px 8px', borderRadius: 16,
        background: selected ? 'color-mix(in srgb, var(--r-success) 12%, transparent)' : 'var(--r-surface)',
        border: `${selected ? 2 : 1.5}px solid ${selected ? 'var(--r-success)' : 'var(--r-border)'}`,
        transition: 'background 160ms ease-out, border-color 160ms ease-out',
      }}
    >
      <span
        aria-hidden="true"
        className="flex items-center justify-center shrink-0"
        style={{
          width: 36, height: 36, borderRadius: 11,
          background: selected ? 'var(--r-success)' : 'var(--r-bg)',
          color: selected ? '#FFFFFF' : 'var(--r-text)',
          fontSize: 15, fontWeight: 800,
        }}
      >
        {option.label}
      </span>

      <MathText
        text={option.text}
        className="flex-1 min-w-0"
        style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text)' }}
      />

      {selected ? (
        <span className="flex items-center shrink-0" style={{ gap: 4, color: 'var(--r-success)' }}>
          <CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={2.2} />
          <span style={{ fontSize: 11, fontWeight: 800 }}>To‘g‘ri</span>
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="shrink-0"
          style={{
            width: 20, height: 20, borderRadius: 999,
            border: '2px solid var(--r-outline)',
          }}
        />
      )}
    </button>
  );
}
