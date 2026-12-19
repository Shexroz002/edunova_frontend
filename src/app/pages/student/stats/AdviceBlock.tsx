import { useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import type { RecommendationBlock } from './api';

/**
 * Tavsiyaning bitta bloki — mobil `statistics/widgets/advice_block.dart`.
 *
 * Oq plitadagi belgi, blok rangidagi sarlavha va ochish belgisi; ostida
 * matn — ochilgunicha ikki qatorga qisilgan — va blok borar joyi bo'lsa
 * to'ldirilgan tugma.
 *
 * Matn `analytics/recommendation` dan keladi, ya'ni uni qayta yozish
 * backendning ishi — ko'rsatish bizniki.
 */

export function AdviceBlock({
  block, tone, fill, icon, actionLabel, onAction, actionFill, actionInk, initiallyOpen = false,
}: {
  block: RecommendationBlock;
  /** Sarlavha, belgi va chekka rangi: [fill] ustida o'qiladigan. */
  tone: string;
  /** Blokning foni. */
  fill: string;
  icon: React.ReactNode;
  /** Faqat blok borar joyi bo'lganda ko'rinadi. */
  actionLabel?: string;
  onAction?: () => void;
  /** Tugma foni va matni; berilmasa oq fonda [tone]. */
  actionFill?: string;
  actionInk?: string;
  /** Butun matn ochiq holda boshlanadi. */
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const hasAction = Boolean(actionLabel && onAction);

  return (
    <div className="overflow-hidden" style={{
      borderRadius: 20, background: fill,
      border: `1px solid color-mix(in srgb, ${tone} 20%, transparent)`,
    }}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="w-full flex items-center text-left"
        style={{ gap: 10, padding: '14px 14px 8px', background: 'transparent', border: 0 }}
      >
        <span className="flex items-center justify-center shrink-0" style={{
          width: 34, height: 34, borderRadius: 10, background: 'var(--r-surface)', color: tone,
        }}>
          {icon}
        </span>
        <span className="flex-1 min-w-0 truncate" style={{ fontSize: 15, fontWeight: 700, color: tone }}>
          {block.title}
        </span>
        <span className="shrink-0" style={{ color: tone }}>
          {open
            ? <ChevronUp className="w-5 h-5" strokeWidth={2} />
            : <ChevronDown className="w-5 h-5" strokeWidth={2} />}
        </span>
      </button>

      <div style={{ padding: '0 14px 14px 58px' }}>
        <p className={open ? '' : 'line-clamp-2'} style={{
          fontSize: 14, lineHeight: 1.5, color: 'var(--r-text)',
        }}>
          {block.text}
        </p>

        {hasAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center"
            style={{
              gap: 4, minHeight: 44, padding: '0 10px 0 14px', borderRadius: 12, border: 0,
              marginTop: 10,
              background: actionFill ?? 'var(--r-surface)',
              color: actionInk ?? tone, fontSize: 13, fontWeight: 700,
            }}
          >
            <span className="truncate">{actionLabel}</span>
            <ChevronRight className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}
