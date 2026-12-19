/**
 * Savollar xaritasi — mobil `core/widgets/quiz/question_map.dart`.
 *
 * Ishlash paytida ikki holat bor (javob berilgan / berilmagan); ko'rib
 * chiqishda to'g'ri va xato ham qo'shiladi.
 */

export type MapCellStatus = 'answered' | 'unanswered' | 'correct' | 'wrong';

const LOOKS: Record<MapCellStatus, { bg: string; fg: string; border: string }> = {
  answered: { bg: 'var(--r-primary-fill)', fg: '#FFFFFF', border: 'var(--r-primary-fill)' },
  unanswered: { bg: 'var(--r-surface)', fg: 'var(--r-text2)', border: 'var(--r-border)' },
  correct: { bg: 'var(--r-success)', fg: 'var(--r-surface)', border: 'var(--r-success)' },
  wrong: { bg: 'var(--r-error)', fg: 'var(--r-surface)', border: 'var(--r-error)' },
};

export function QuestionMapGrid({
  count, current, statusOf, onTap,
}: {
  count: number;
  current: number;
  statusOf: (index: number) => MapCellStatus;
  onTap: (index: number) => void;
}) {
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))' }}
      role="group"
      aria-label="Savollar xaritasi"
    >
      {Array.from({ length: count }, (_, i) => {
        const look = LOOKS[statusOf(i)];
        const here = i === current;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onTap(i)}
            aria-current={here ? 'true' : undefined}
            aria-label={`${i + 1}-savol`}
            className="flex items-center justify-center tabular-nums"
            style={{
              height: 44,
              borderRadius: 'var(--r-radius-btn)',
              background: look.bg,
              color: look.fg,
              // Joriy savol ikki piksellik turkuaz halqa oladi.
              border: here ? '2px solid var(--r-accent)' : `1px solid ${look.border}`,
              fontSize: 14,
              fontWeight: here ? 700 : 600,
            }}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

export function MapLegend({ items }: { items: Array<{ color: string; label: string }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5" style={{ fontSize: 12, color: 'var(--r-text2)' }}>
          <span style={{ width: 12, height: 12, borderRadius: 4, background: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}
