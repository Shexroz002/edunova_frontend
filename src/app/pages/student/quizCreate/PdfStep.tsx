import { useRef, useState } from 'react';
import {
  Check, Database, FolderOpen, RefreshCw, TextCursorInput, Upload, X,
} from 'lucide-react';
import { ErrorBanner } from '../../../components/registon';
import { LIMITS, formatSize } from './api';
import { BottomBar, StepDots, StepTitle } from './CreateChrome';

/**
 * "PDF fayldan test" — kanvasdagi `PdfYuklash`, `PdfTanlangan` va
 * `PdfXato` artbordlari.
 *
 * Fayl tanlanmaganida uzuq ramkali maydon va talablar; tanlangach — yashil
 * yoki qizil ramkali fayl kartasi va tekshiruv qatorlari.
 *
 * Kanvasda yana "18 bet · matn o'qildi" degan qator bor edi. Backend faylni
 * yuborishdan oldin tekshirmaydi va bet sonini bermaydi, buni bilish uchun
 * PDF'ni brauzerda parslash kerak bo'lardi — ya'ni yangi mantiq. Shuning
 * uchun faqat haqiqatan bilinadigan narsa ko'rsatiladi: nomi va hajmi.
 */

export function PdfStep({
  file, onPick, onClear, error, starting, onSubmit,
}: {
  file: File | null;
  onPick: (file: File) => void;
  onClear: () => void;
  error: string | null;
  starting: boolean;
  onSubmit: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const tooBig = file !== null && file.size > LIMITS.maxPdfBytes;
  const ready = file !== null && !tooBig;

  const take = (files: FileList | null) => {
    const picked = files?.[0];
    if (picked) onPick(picked);
  };

  return (
    <div className="flex-1 flex flex-col" style={{ gap: 18 }}>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(event) => { take(event.target.files); event.target.value = ''; }}
      />

      <StepDots first="Fayl" second="AI test tuzadi" step={ready ? 2 : 1} />

      <StepTitle
        title="PDF fayldan test"
        subtitle="Test faylini yuklang — AI uni savol va javoblarga aylantiradi."
      />

      {file === null ? (
        <>
          <DropZone
            dragging={dragging}
            onOpen={() => input.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); take(event.dataTransfer.files); }}
          />
          <Requirements />
        </>
      ) : (
        <FileCard
          file={file}
          tooBig={tooBig}
          onClear={onClear}
          onReplace={() => input.current?.click()}
        />
      )}

      {error !== null && <ErrorBanner>{error}</ErrorBanner>}

      <BottomBar
        hint={ready ? 'Tayyor! Odatda 2–3 daqiqa davom etadi'
          : tooBig ? 'Kichikroq fayl tanlang yoki bobini ajratib yuklang'
            : 'Davom etish uchun PDF fayl tanlang'}
        tone={ready ? 'ok' : tooBig ? 'error' : 'muted'}
        disabled={!ready}
        loading={starting}
        onSubmit={onSubmit}
      />
    </div>
  );
}

/** Uzuq ramkali maydon: suzuvchi qog'oz, yozuv va "Fayl tanlash" tugmasi. */
function DropZone({ dragging, onOpen, onDragOver, onDragLeave, onDrop }: {
  dragging: boolean;
  onOpen: () => void;
  onDragOver: React.DragEventHandler;
  onDragLeave: React.DragEventHandler;
  onDrop: React.DragEventHandler;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className="relative overflow-hidden flex flex-col items-center"
      style={{
        gap: 14, padding: '26px 20px 22px', borderRadius: 26,
        border: `2px dashed ${dragging ? 'var(--r-primary)' : 'color-mix(in srgb, var(--r-primary) 45%, transparent)'}`,
        background: dragging ? 'var(--r-tint)' : 'var(--r-surface)',
        color: 'var(--r-text)',
        transition: 'background 160ms ease-out, border-color 160ms ease-out',
      }}
    >
      <span aria-hidden="true" style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(70% 55% at 50% 0%, color-mix(in srgb, var(--r-primary) 14%, transparent), transparent 70%)',
      }} />

      <PaperIllustration />

      <span className="relative flex flex-col items-center" style={{ gap: 4 }}>
        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--r-primary)' }}>
          PDF faylni tanlang
        </span>
        <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>
          Bu yerga tashlang yoki bosib tanlang
        </span>
      </span>

      <span className="relative flex items-center" style={{
        gap: 8, height: 44, padding: '0 18px', borderRadius: 14,
        background: 'var(--r-primary-fill)', color: '#FFFFFF',
        fontSize: 14, fontWeight: 800,
      }}>
        <FolderOpen className="w-4 h-4" strokeWidth={2.2} />
        Fayl tanlash
      </span>
    </button>
  );
}

/** Ikki varaq va ustidagi za'faron yuklash tugmachasi — sekin suzadi. */
function PaperIllustration() {
  return (
    <span aria-hidden="true" className="relative make-float" style={{
      display: 'block', width: 120, height: 100,
    }}>
      <span style={{
        position: 'absolute', left: 44, top: 6, width: 60, height: 76, borderRadius: 10,
        background: 'var(--r-tint)', transform: 'rotate(10deg)',
      }} />
      <span
        className="flex flex-col"
        style={{
          position: 'absolute', left: 20, top: 10, width: 64, height: 80, borderRadius: 11,
          background: 'var(--r-surface)',
          border: '1.5px solid color-mix(in srgb, var(--r-primary) 30%, transparent)',
          transform: 'rotate(-6deg)', boxSizing: 'border-box',
          gap: 6, padding: '12px 10px',
          boxShadow: '0 8px 18px color-mix(in srgb, var(--r-primary) 12%, transparent)',
        }}
      >
        <span style={{ height: 5, width: '70%', borderRadius: 3, background: 'var(--r-primary)' }} />
        <span style={{ height: 4, width: '100%', borderRadius: 2, background: 'var(--r-border)' }} />
        <span style={{ height: 4, width: '85%', borderRadius: 2, background: 'var(--r-border)' }} />
        <span style={{
          marginTop: 'auto', alignSelf: 'flex-start', fontSize: 9, fontWeight: 800,
          color: '#FFFFFF', background: 'var(--r-error)', padding: '2px 5px', borderRadius: 4,
        }}>
          PDF
        </span>
      </span>
      <span className="flex items-center justify-center" style={{
        position: 'absolute', right: 6, bottom: 2, width: 40, height: 40, borderRadius: 999,
        background: 'var(--r-accent)', color: 'var(--r-on-accent)',
        border: '3px solid var(--r-surface)',
      }}>
        <Upload className="w-[18px] h-[18px]" strokeWidth={2.6} />
      </span>
    </span>
  );
}

/** Ikkita talab kartasi: matnli PDF va hajm. */
function Requirements() {
  const card = (icon: React.ReactNode, title: string, text: string) => (
    <div style={{
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 6,
    }}>
      {icon}
      <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--r-text)' }}>{title}</span>
      <span style={{ fontSize: 12, lineHeight: 1.4, color: 'var(--r-text2)' }}>{text}</span>
    </div>
  );

  return (
    <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
      {card(
        <TextCursorInput className="w-5 h-5" strokeWidth={2} style={{ color: 'var(--r-primary)' }} />,
        'Matnli PDF',
        "Matnni belgilab bo‘ladigan fayl, rasm-skan emas",
      )}
      {card(
        <Database className="w-5 h-5" strokeWidth={2} style={{ color: 'var(--r-warn)' }} />,
        '5 MB gacha',
        'Katta kitobni bobma-bob yuklang',
      )}
    </div>
  );
}

/** Tanlangan fayl: yashil yoki qizil ramka, chiziq va tekshiruv qatorlari. */
function FileCard({ file, tooBig, onClear, onReplace }: {
  file: File;
  tooBig: boolean;
  onClear: () => void;
  onReplace: () => void;
}) {
  const edge = tooBig ? 'var(--r-error)' : 'var(--r-success)';
  const checks: Array<[boolean, string]> = [
    [!tooBig, tooBig
      ? `Hajmi ${formatSize(file.size)} — 5 MB dan katta`
      : `Hajmi ${formatSize(file.size)} — 5 MB dan kichik`],
  ];

  return (
    <div style={{
      background: 'var(--r-surface)', border: `2px solid ${edge}`, borderRadius: 24,
      padding: 16, display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      <div className="flex items-center" style={{ gap: 12 }}>
        <span
          aria-hidden="true"
          className="flex items-end justify-center shrink-0"
          style={{
            width: 50, height: 58, borderRadius: 10, background: 'var(--r-err-tint)',
            paddingBottom: 8, boxSizing: 'border-box',
          }}
        >
          <span style={{
            fontSize: 10, fontWeight: 800, color: '#FFFFFF',
            background: 'var(--r-error)', padding: '2px 6px', borderRadius: 4,
          }}>
            PDF
          </span>
        </span>

        <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 4 }}>
          <span className="truncate" style={{ fontSize: 15, fontWeight: 800, color: 'var(--r-text)' }}>
            {file.name}
          </span>
          <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>{formatSize(file.size)}</span>
        </span>

        <button
          type="button"
          aria-label="Faylni olib tashlash"
          onClick={onClear}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 40, height: 40, borderRadius: 12, border: 0,
            background: 'var(--r-tint)', color: 'var(--r-text2)',
          }}
        >
          <X className="w-4 h-4" strokeWidth={2.4} />
        </button>
      </div>

      <span style={{ height: 6, borderRadius: 3, background: 'var(--r-border)', display: 'block' }}>
        <span style={{ display: 'block', height: 6, borderRadius: 3, background: edge }} />
      </span>

      <div className="flex flex-col" style={{ gap: 8 }}>
        {checks.map(([ok, text]) => (
          <div key={text} className="flex items-center" style={{
            gap: 10, fontSize: 13, fontWeight: 600,
            color: ok ? 'var(--r-success)' : 'var(--r-error)',
          }}>
            <span className="flex items-center justify-center shrink-0" style={{
              width: 22, height: 22, borderRadius: 999,
              background: ok ? 'var(--r-success)' : 'var(--r-error)', color: '#FFFFFF',
            }}>
              {ok ? <Check className="w-3 h-3" strokeWidth={3.2} /> : <X className="w-3 h-3" strokeWidth={3.2} />}
            </span>
            {text}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onReplace}
        className="self-start flex items-center"
        style={{
          gap: 6, height: 38, padding: '0 12px', borderRadius: 12,
          background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          color: 'var(--r-primary)', fontSize: 13, fontWeight: 700,
        }}
      >
        <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.2} />
        Boshqa fayl
      </button>
    </div>
  );
}
