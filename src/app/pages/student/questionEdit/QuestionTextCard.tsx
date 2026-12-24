import { useEffect, useRef, useState } from 'react';
import { Check, Eye } from 'lucide-react';
import { MathText } from '../../../components/registon';
import { EditCard } from './EditCard';

/**
 * "1. Savol matni" — mobil `question_edit/widgets/question_text_card.dart`.
 *
 * Matn maydonida har bir `$…$` formulasi turkuaz rangda belgilanadi, ostida
 * kodni o'zi yozadigan tugmalar qatori, undan keyin matn o'quvchi ko'radigan
 * holatda.
 *
 * Web moslashtirishi: Flutter'da bu `TextEditingController.buildTextSpan`
 * bilan qilingan, `<textarea>` esa ichidagi matnni bo'yay olmaydi — shuning
 * uchun matn shaffof yoziladi va ayni o'lchamdagi qatlam uning ortida
 * bo'yalgan nusxani chizadi.
 */

/** Bitta formula tugmasi: ko'rinishi, yozadigan kodi, kursor qayerga tushishi. */
interface FormulaKey {
  label: string;
  code: string;
  caret: number;
  name: string;
}

const KEYS: FormulaKey[] = [
  { label: 'x²', code: '^{2}', caret: 2, name: 'Daraja' },
  { label: '√', code: '\\sqrt{}', caret: 6, name: 'Kvadrat ildiz' },
  { label: 'ⁿ√', code: '\\sqrt[n]{}', caret: 9, name: 'n-darajali ildiz' },
  { label: '½', code: '\\frac{}{}', caret: 6, name: 'Kasr' },
  { label: '·', code: '\\cdot ', caret: 6, name: "Ko'paytirish" },
  { label: '$', code: '$$', caret: 1, name: 'Formula boshlash' },
];

/** Matn maydoni va uning ortidagi qatlam uchun bir xil tipografiya. */
const TYPOGRAPHY = {
  fontFamily: 'var(--r-font-body)',
  fontSize: 14.5,
  lineHeight: 1.6,
  letterSpacing: 'normal',
} as const;

const FIELD_PADDING = '12px 14px';

export function QuestionTextCard({
  value, onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  // "Qo'shildi: …" ikki soniyadan keyin o'zi ketadi (mobil 2200 ms).
  useEffect(() => {
    if (added === null) return undefined;
    const timer = window.setTimeout(() => setAdded(null), 2200);
    return () => window.clearTimeout(timer);
  }, [added]);

  /**
   * Kodni kursor turgan joyga qo'yadi (tanlangan matn o'rniga). Formulaning
   * tashqarisida kod `$…$` ichiga olinadi, aks holda ko'rinmaydi.
   * Mobil `TexHighlightController.insertCode`.
   */
  const press = (key: FormulaKey) => {
    const node = field.current;
    const start = node?.selectionStart ?? value.length;
    const end = node?.selectionEnd ?? start;

    const before = value.slice(0, start);
    const inside = (before.match(/\$/g) ?? []).length % 2 === 1;
    const wrap = !inside && key.code !== '$$';
    const insert = wrap ? `$${key.code}$` : key.code;
    const caretAt = start + key.caret + (wrap ? 1 : 0);

    onChange(value.slice(0, start) + insert + value.slice(end));
    setAdded(key.code);

    // Yangi matn chizilgach kursor joyiga qo'yiladi.
    window.requestAnimationFrame(() => {
      const current = field.current;
      if (current === null) return;
      current.focus();
      current.setSelectionRange(caretAt, caretAt);
    });
  };

  // Matn maydoni aylantirilsa, ortidagi qatlam ham birga suriladi.
  const syncScroll = () => {
    const node = field.current;
    const layer = mirror.current;
    if (node === null || layer === null) return;
    layer.scrollTop = node.scrollTop;
    layer.scrollLeft = node.scrollLeft;
  };

  return (
    <EditCard number={1} title="Savol matni" required>
      <div
        style={{
          position: 'relative',
          padding: FIELD_PADDING,
          borderRadius: 16,
          background: 'var(--r-surface)',
          border: `2px solid ${focused ? 'var(--r-primary)' : 'var(--r-border)'}`,
          boxShadow: focused ? '0 0 0 4px color-mix(in srgb, var(--r-primary) 8%, transparent)' : 'none',
          transition: 'border-color 160ms ease-out, box-shadow 160ms ease-out',
        }}
      >
        {/* Bo'yalgan nusxa — matn maydonining tagida, aynan bir o'lchamda. */}
        <div
          ref={mirror}
          aria-hidden="true"
          className="overflow-hidden"
          style={{
            position: 'absolute', inset: FIELD_PADDING,
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            color: 'var(--r-text)', pointerEvents: 'none',
            ...TYPOGRAPHY,
          }}
        >
          {highlight(value)}
          {/* Oxirgi qator bo'sh bo'lsa ham balandlik saqlanadi. */}
          {'​'}
        </div>

        <textarea
          ref={field}
          value={value}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onScroll={syncScroll}
          placeholder={value === '' ? 'Savol matnini yozing' : undefined}
          aria-label="Savol matni"
          className="w-full block resize-y"
          style={{
            position: 'relative',
            minHeight: 3 * 14.5 * 1.6,
            maxHeight: 8 * 14.5 * 1.6,
            margin: 0, padding: 0, border: 0, outline: 'none',
            background: 'transparent',
            // Matnning o'zi ko'rinmaydi — ortidagi bo'yalgan nusxa ko'rinadi.
            color: 'transparent',
            caretColor: 'var(--r-primary)',
            ...TYPOGRAPHY,
          }}
        />
      </div>

      <p style={{
        fontSize: 12, fontWeight: 700, color: 'var(--r-text2)', margin: '12px 0 0',
      }}>
        Formula qo‘shish — bosing, kod o‘zi yoziladi
      </p>

      <div className="flex" style={{ gap: 6, marginTop: 8 }}>
        {KEYS.map((key) => {
          const lit = added === key.code;
          return (
            <button
              key={key.code}
              type="button"
              title={key.name}
              aria-label={`${key.name} qo‘shish`}
              onClick={() => press(key)}
              className="flex-1 flex items-center justify-center"
              style={{
                minWidth: 44, height: 44, borderRadius: 12,
                background: lit ? 'var(--r-tint)' : 'var(--r-bg)',
                border: `1px solid ${lit ? 'var(--r-primary)' : 'var(--r-border)'}`,
                color: 'var(--r-text)',
                transition: 'background 160ms ease-out, border-color 160ms ease-out',
              }}
            >
              {key.label === 'ⁿ√' ? (
                // Plex'da yuqori "n" yo'q — ikki bo'lakdan chiziladi.
                <span className="flex items-start" aria-hidden="true">
                  <span style={{ fontSize: 11, fontWeight: 600 }}>n</span>
                  <span style={{ fontSize: 18, fontWeight: 500 }}>√</span>
                </span>
              ) : (
                <span aria-hidden="true" style={{ fontSize: 18, fontWeight: 500 }}>{key.label}</span>
              )}
            </button>
          );
        })}
      </div>

      {added !== null && (
        <div
          className="flex items-center"
          style={{
            gap: 8, marginTop: 8, padding: '8px 10px', borderRadius: 10,
            background: 'var(--r-text)',
          }}
        >
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} style={{ color: 'var(--r-success)' }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--r-bg)' }}>Qo‘shildi: </span>
          <span className="truncate" style={{ fontSize: 12, fontWeight: 600, color: 'var(--r-accent)' }}>
            {added}
          </span>
        </div>
      )}

      <LivePreview text={value} />
    </EditCard>
  );
}

/** Matnni bo'laklarga ajratadi: `$…$` ichidagilar turkuaz tagfonda. */
function highlight(source: string) {
  const parts: React.ReactNode[] = [];
  const math = /\$[^$]*\$/g;
  let at = 0;
  let match: RegExpExecArray | null;

  while ((match = math.exec(source)) !== null) {
    if (match.index > at) parts.push(source.slice(at, match.index));
    parts.push(
      <mark
        key={match.index}
        style={{
          background: 'var(--r-tint)', color: 'var(--r-primary)', fontWeight: 600,
          // `mark` ning o'z chetlari matnni surib yubormasligi kerak.
          padding: 0, borderRadius: 3,
        }}
      >
        {match[0]}
      </mark>,
    );
    at = match.index + match[0].length;
  }
  if (at < source.length) parts.push(source.slice(at));
  return parts;
}

/** Matn test paytidagidek, och za'faron uzuq ramkada. */
function LivePreview({ text }: { text: string }) {
  const empty = text.trim() === '';
  return (
    <div style={{
      marginTop: 12, padding: '12px 14px', borderRadius: 16,
      background: 'var(--r-acc-tint)',
      border: '1.5px dashed color-mix(in srgb, var(--r-accent) 60%, transparent)',
    }}>
      <div className="flex items-center" style={{ gap: 6 }}>
        <Eye className="w-3.5 h-3.5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-warn)' }} />
        <span style={{
          fontSize: 11, fontWeight: 800, letterSpacing: 0.6, color: 'var(--r-warn)',
        }}>
          O‘QUVCHI SHUNDAY KO‘RADI
        </span>
      </div>
      <div style={{ marginTop: 6 }}>
        {empty ? (
          <span style={{ fontSize: 14, color: 'var(--r-text2)' }}>
            Matn yozilsa, shu yerda ko‘rinadi
          </span>
        ) : (
          <MathText
            text={text}
            style={{ fontSize: 16, lineHeight: 1.6, fontWeight: 600, color: 'var(--r-text)' }}
          />
        )}
      </div>
    </div>
  );
}
