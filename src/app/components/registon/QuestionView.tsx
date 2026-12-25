import { useState } from 'react';
import { ImageOff, Maximize2, X } from 'lucide-react';
import { useTelegramBack } from '../../lib/telegramBack';
import { MathText } from './MathText';
import { OptionCard, type OptionState } from './OptionCard';

/**
 * Registon uslubidagi savol — mobil `registon_question.dart`.
 *
 * Oq kartada fan va qiyinlik yorliqlari, savol matni, jadval va rasmlar;
 * variantlar kartaning ostida. Matni faqat rasm havolasi bo'lgan variantlar
 * ikkitadan qilib rasm kartalari sifatida chiziladi.
 */

export interface ViewOption {
  label: string;
  text: string;
}

/** `![…](url)` yoki to'g'ridan-to'g'ri rasm havolasi. */
export function pictureOf(text: string): string | null {
  const value = text.trim();
  const markdown = /^!\[[^\]]*\]\((\S+?)\)$/.exec(value);
  if (markdown) return markdown[1];
  return /^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(value) ? value : null;
}

export function QuestionView<T extends ViewOption>({
  subject, difficulty, text, tableMarkdown, imageUrls, options,
  stateOf, captionOf, onOptionTap,
}: {
  /** Fan nomi (bo'sh bo'lsa yorliq chiqmaydi). */
  subject?: string | null;
  /** Qiyinlik so'zi; server imlosi tanilmagan bo'lsa yo'q. */
  difficulty?: string | null;
  text: string;
  tableMarkdown?: string | null;
  imageUrls?: string[];
  options: T[];
  stateOf: (option: T) => OptionState;
  /** Variant matni ostidagi qator, masalan "To'g'ri javob". */
  captionOf?: (option: T) => string | undefined;
  /** Berilmasa variantlar faqat o'qish uchun. */
  onOptionTap?: (option: T) => void;
}) {
  const [zoomed, setZoomed] = useState<string | null>(null);
  const pictures = options.map((o) => pictureOf(o.text));
  const pictureOptions = options.length > 0 && pictures.every((p) => p !== null);
  const rows = parseTable(tableMarkdown);

  return (
    <div className="flex flex-col">
      <div style={{
        padding: 16, borderRadius: 18,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}>
        {(subject?.trim() || difficulty) && (
          <div className="flex flex-wrap gap-2" style={{ marginBottom: 12 }}>
            {subject?.trim() && <Tag fill="var(--r-tint)" ink="var(--r-primary)">{subject}</Tag>}
            {difficulty && <Tag fill="var(--r-acc-tint)" ink="var(--r-warn)">{difficulty}</Tag>}
          </div>
        )}

        <MathText text={text} style={{ fontSize: 18, lineHeight: 1.5, color: 'var(--r-text)' }} />

        {rows.length > 0 && <MarkdownTable rows={rows} />}

        {(imageUrls ?? []).map((url) => (
          <Picture key={url} url={url} onZoom={() => setZoomed(url)} />
        ))}

        {pictureOptions && (
          <p style={{ fontSize: 14, color: 'var(--r-text2)', marginTop: 10 }}>
            Javob variantlari rasm ko‘rinishida
          </p>
        )}
      </div>

      <div
        role="radiogroup"
        aria-label="Javob variantlari"
        className={pictureOptions ? 'grid grid-cols-2 gap-2.5' : 'flex flex-col gap-2.5'}
        style={{ marginTop: 14 }}
      >
        {options.map((option, index) => (
          pictureOptions ? (
            <PictureOption
              key={`${option.label}-${index}`}
              label={option.label}
              url={pictures[index] as string}
              state={stateOf(option)}
              onClick={onOptionTap ? () => onOptionTap(option) : undefined}
            />
          ) : (
            <OptionCard
              key={`${option.label}-${index}`}
              label={option.label}
              state={stateOf(option)}
              caption={captionOf?.(option)}
              onClick={onOptionTap ? () => onOptionTap(option) : undefined}
            >
              <MathText text={option.text} />
            </OptionCard>
          )
        ))}
      </div>

      {zoomed && <Lightbox url={zoomed} onClose={() => setZoomed(null)} />}
    </div>
  );
}

function Tag({ fill, ink, children }: { fill: string; ink: string; children: React.ReactNode }) {
  return (
    <span style={{
      padding: '5px 12px', borderRadius: 999, background: fill, color: ink,
      fontSize: 13, fontWeight: 600,
    }}>
      {children}
    </span>
  );
}

/** Markdown jadvalni qatorlarga ajratadi — mobil `MarkdownTable.parse`. */
export function parseTable(markdown: string | null | undefined): string[][] {
  const source = markdown?.trim();
  if (!source) return [];
  const rows: string[][] = [];
  for (const line of source.split('\n')) {
    const value = line.trim();
    if (!value.includes('|')) continue;
    // `|---|---|` ajratuvchi qatori tashlanadi.
    if (/^\|?[\s:|-]+\|[\s:|-]*$/.test(value) && /-/.test(value)) continue;
    const cells = value.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (cells.length > 1) rows.push(cells);
  }
  return rows;
}

/**
 * Sarlavhasi och turkuaz, qatorlari orasida ingichka chiziq; keng jadval yon
 * tomonga suriladi. Mobil `MarkdownTable` ning ekvivalenti — savol ko'rsatilgan
 * har bir ekran shuni chizadi, xom markdown emas.
 */
export function MarkdownTable({ rows }: { rows: string[][] }) {
  const columns = Math.max(...rows.map((row) => row.length));
  const number = /^-?[\d\s.,]+%?$/;
  // Raqamli ustun o'ngga tekislanadi, birinchisidan tashqari: u qator raqami.
  const numeric = Array.from({ length: columns }, (_, i) => (
    i > 0 && rows.length > 1 && rows.slice(1).every((row) => i < row.length && number.test(row[i]))
  ));

  return (
    <div className="overflow-x-auto" style={{
      marginTop: 14, borderRadius: 'var(--r-radius-card)',
      border: '1px solid var(--r-border)',
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          {rows.map((cells, rowIndex) => (
            <tr key={rowIndex} style={{
              background: rowIndex === 0 ? 'var(--r-tint)' : 'var(--r-surface)',
              borderTop: rowIndex === 0 ? undefined : '1px solid var(--r-border)',
            }}>
              {Array.from({ length: columns }, (_, i) => (
                <td key={i} style={{
                  padding: '12px 14px',
                  textAlign: numeric[i] ? 'right' : 'left',
                  fontSize: 15,
                  fontWeight: rowIndex === 0 ? 600 : 500,
                  color: rowIndex === 0 ? 'var(--r-primary)' : 'var(--r-text)',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}>
                  <MathText text={i < cells.length ? cells[i] : ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Savol rasmi; burchagidagi tugma uni to'liq ochadi. */
function Picture({ url, onZoom }: { url: string; onZoom: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative" style={{
      marginTop: 14, padding: 12, borderRadius: 14,
      background: 'var(--r-bg)', border: '1px solid var(--r-border)',
    }}>
      {failed ? (
        <div className="flex items-center justify-center gap-2" style={{ height: 60, color: 'var(--r-text2)', fontSize: 14 }}>
          <ImageOff className="w-5 h-5" strokeWidth={1.8} />
          Rasmni yuklab bo‘lmadi
        </div>
      ) : (
        <>
          <img
            src={url}
            alt=""
            onError={() => setFailed(true)}
            className="w-full object-contain"
            style={{ maxHeight: 280 }}
          />
          <button
            type="button"
            aria-label="Rasmni kattalashtirish"
            onClick={onZoom}
            className="absolute flex items-center justify-center"
            style={{
              right: 10, bottom: 10, width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
              background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
            }}
          >
            <Maximize2 className="w-5 h-5" strokeWidth={1.9} />
          </button>
        </>
      )}
    </div>
  );
}

function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  useTelegramBack(onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rasm"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        background: 'rgba(0,0,0,0.82)',
        padding: 'calc(16px + var(--r-safe-top)) 16px calc(16px + var(--r-safe-bottom))',
      }}
    >
      <button
        type="button"
        aria-label="Yopish"
        onClick={onClose}
        className="absolute flex items-center justify-center"
        style={{
          right: 16, top: 'calc(16px + var(--r-safe-top))', width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
          background: 'rgba(255,255,255,0.14)', color: '#FFFFFF', border: 0,
        }}
      >
        <X className="w-6 h-6" strokeWidth={2} />
      </button>
      <img src={url} alt="" className="max-w-full max-h-full object-contain" />
    </div>
  );
}

/** Rasmli variant: harf chap yuqorida, rasm o'rtada. */
function PictureOption({
  label, url, state, onClick,
}: {
  label: string;
  url: string;
  state: OptionState;
  onClick?: () => void;
}) {
  const [edge, fill] = {
    idle: ['var(--r-border)', 'var(--r-surface)'],
    selected: ['var(--r-primary)', 'var(--r-tint)'],
    correct: ['var(--r-success)', 'var(--r-tint)'],
    wrong: ['var(--r-error)', 'var(--r-err-tint)'],
  }[state];
  const letter = {
    idle: ['var(--r-bg)', 'var(--r-text)'],
    selected: ['var(--r-primary-fill)', '#FFFFFF'],
    correct: ['var(--r-success)', 'var(--r-surface)'],
    wrong: ['var(--r-error)', 'var(--r-surface)'],
  }[state];
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      {...(onClick ? { type: 'button' as const, role: 'radio', 'aria-checked': state === 'selected', onClick } : {})}
      aria-label={`${label} variant, rasm`}
      className="relative"
      style={{
        aspectRatio: '1.5', borderRadius: 16, background: fill,
        border: `${state === 'idle' ? 1 : 1.8}px solid ${edge}`, overflow: 'hidden',
      }}
    >
      <img
        src={url}
        alt=""
        className="w-full h-full object-contain"
        style={{ padding: '10px 10px 10px 40px' }}
      />
      <span
        className="absolute flex items-center justify-center"
        style={{
          left: 10, top: 10, width: 36, height: 36, borderRadius: 10,
          background: letter[0], color: letter[1], fontSize: 16, fontWeight: 600,
        }}
      >
        {label}
      </span>
    </Tag>
  );
}
