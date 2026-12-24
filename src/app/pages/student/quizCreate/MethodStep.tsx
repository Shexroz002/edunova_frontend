import { ArrowRight, Bookmark, Clock, Upload } from 'lucide-react';

/**
 * "Nimadan boshlaymiz?" — kanvasdagi `TestYaratish` artbordi.
 *
 * Ikki yo'l ikki xil kartada: turkuaz panelda qog'oz dastasi bilan PDF,
 * za'faron kartada esa fan plitkalari bilan mavzu. Ranglar kanvasniki emas,
 * Registon tokenlaridan — shunda qorong'i mavzu ham ishlaydi.
 */

export type Method = 'pdf' | 'ai';

export function MethodStep({ onPick }: { onPick: (method: Method) => void }) {
  return (
    <div className="flex flex-col" style={{ gap: 22 }}>
      <h1 className="r-title" style={{
        fontSize: 30, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.4,
        color: 'var(--r-text)', margin: 0,
      }}>
        Nimadan<br />boshlaymiz?
      </h1>

      <PdfCard onPick={() => onPick('pdf')} />
      <TopicCard onPick={() => onPick('ai')} />

      <div
        className="flex items-center"
        style={{
          gap: 12, marginTop: 'auto', padding: '12px 14px',
          background: 'var(--r-surface)', border: '1px solid var(--r-border)',
          borderRadius: 18,
        }}
      >
        <span className="flex items-center justify-center shrink-0" style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'var(--r-tint)', color: 'var(--r-primary)',
        }}>
          <Bookmark className="w-[18px] h-[18px]" strokeWidth={1.9} />
        </span>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', margin: 0 }}>
          Tayyor test <strong style={{ fontWeight: 700, color: 'var(--r-text)' }}>“Testlarim”</strong> bo‘limiga saqlanadi.
        </p>
      </div>
    </div>
  );
}

/** Turkuaz panel: qog'oz dastasi, za'faron strelka, ikkita belgi. */
function PdfCard({ onPick }: { onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label="PDF fayldan test yaratish. Matnli PDF, 5 MB gacha, 2–3 daqiqa"
      className="relative overflow-hidden text-left"
      style={{
        background: 'var(--r-panel)', color: 'var(--r-on-panel)',
        borderRadius: 26, padding: 20, border: 0,
        display: 'flex', flexDirection: 'column', gap: 16,
      }}
    >
      {/* Burchakdagi halqalar. */}
      <svg
        aria-hidden="true" width="190" height="190" viewBox="0 0 100 100" fill="none"
        stroke="currentColor" strokeOpacity={0.12} strokeWidth={1.2}
        style={{ position: 'absolute', right: -50, bottom: -60 }}
      >
        <circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="32" /><circle cx="50" cy="50" r="18" />
      </svg>

      <span className="relative flex items-start justify-between">
        <PaperStack />
        <span className="flex items-center justify-center shrink-0" style={{
          width: 48, height: 48, borderRadius: 999,
          background: 'var(--r-accent)', color: 'var(--r-on-accent)',
        }}>
          <ArrowRight className="w-5 h-5" strokeWidth={2.2} />
        </span>
      </span>

      <span className="relative flex flex-col" style={{ gap: 6 }}>
        <span className="r-title" style={{ fontSize: 24, fontWeight: 700 }}>PDF fayldan</span>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-accent)' }}>
          Testning PDF shaklini kiriting
        </span>
      </span>

      <span className="relative flex flex-wrap" style={{ gap: 8 }}>
        <Pill icon={<Upload className="w-3.5 h-3.5" strokeWidth={2} />}>Matnli PDF · 5 MB gacha</Pill>
        <Pill icon={<Clock className="w-3.5 h-3.5" strokeWidth={2} />}>2–3 daqiqa</Pill>
      </span>
    </button>
  );
}

function Pill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center" style={{
      gap: 6, padding: '7px 11px', borderRadius: 999,
      background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
      fontSize: 13, fontWeight: 600,
    }}>
      {icon}{children}
    </span>
  );
}

/** Ikki varaq qog'oz, ustidagisida PDF yorlig'i. */
function PaperStack() {
  return (
    <span aria-hidden="true" className="relative block" style={{ width: 84, height: 76 }}>
      <span style={{
        position: 'absolute', left: 18, top: 0, width: 52, height: 64, borderRadius: 9,
        background: 'color-mix(in srgb, var(--r-on-panel) 22%, transparent)',
        transform: 'rotate(10deg)',
      }} />
      <span
        className="flex flex-col"
        style={{
          position: 'absolute', left: 6, top: 6, width: 52, height: 64, borderRadius: 9,
          background: '#FFFFFF', transform: 'rotate(-6deg)',
          gap: 5, padding: '10px 9px', boxSizing: 'border-box',
        }}
      >
        <span style={{ height: 5, width: '70%', borderRadius: 3, background: 'var(--r-primary-fill)' }} />
        <span style={{ height: 4, width: '100%', borderRadius: 2, background: '#D7E3E1' }} />
        <span style={{ height: 4, width: '85%', borderRadius: 2, background: '#D7E3E1' }} />
        <span style={{ height: 4, width: '92%', borderRadius: 2, background: '#D7E3E1' }} />
        <span style={{
          marginTop: 'auto', alignSelf: 'flex-start', fontSize: 8, fontWeight: 700,
          color: '#FFFFFF', background: 'var(--r-error)', padding: '2px 4px', borderRadius: 3,
        }}>
          PDF
        </span>
      </span>
    </span>
  );
}

/** Za'faron karta: sarlavha, strelka va qiya turgan fan plitkalari. */
function TopicCard({ onPick }: { onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label="Mavzudan test yaratish. Fan va mavzuni tanlaysiz, testni AI tuzib beradi"
      className="relative overflow-hidden text-left"
      style={{
        background: 'var(--r-acc-tint)', color: 'var(--r-text)',
        border: '1px solid color-mix(in srgb, var(--r-accent) 45%, transparent)',
        borderRadius: 26, padding: 20,
        display: 'flex', flexDirection: 'column', gap: 14,
      }}
    >
      <span className="flex items-center justify-between" style={{ gap: 12 }}>
        <span className="flex flex-col" style={{ gap: 4 }}>
          <span className="r-title" style={{ fontSize: 24, fontWeight: 700 }}>Mavzudan</span>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-warn)' }}>
            Faqat mavzu bo‘lsa
          </span>
        </span>
        <span className="flex items-center justify-center shrink-0" style={{
          width: 48, height: 48, borderRadius: 999,
          background: 'var(--r-primary-fill)', color: '#FFFFFF',
        }}>
          <ArrowRight className="w-5 h-5" strokeWidth={2.2} />
        </span>
      </span>

      <SubjectTiles />

      <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--r-text2)' }}>
        Fan va mavzuni tanlaysiz, testni AI tuzib beradi
      </span>
    </button>
  );
}

/** Beshta qiya plitka: x², atom, barg, Aa, globus. */
function SubjectTiles() {
  const tile = (
    content: React.ReactNode,
    background: string,
    rotate: number,
    extra?: React.CSSProperties,
  ) => (
    <span
      className="flex items-center justify-center shrink-0"
      style={{
        width: 52, height: 52, borderRadius: 16, background,
        transform: `rotate(${rotate}deg)`, boxSizing: 'border-box', ...extra,
      }}
    >
      {content}
    </span>
  );

  const paper = {
    background: 'var(--r-surface)',
    border: '1px solid color-mix(in srgb, var(--r-accent) 35%, transparent)',
  };

  return (
    <span aria-hidden="true" className="flex items-center" style={{ gap: 10, padding: '6px 2px' }}>
      {tile(
        <span className="r-title" style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF' }}>x²</span>,
        'var(--r-primary-fill)', -6,
      )}
      {tile(
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--r-primary)" strokeWidth={1.6} strokeLinecap="round">
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-60 12 12)" />
          <circle cx="12" cy="12" r="1.3" fill="var(--r-primary)" />
        </svg>,
        'transparent', 4, paper,
      )}
      {tile(
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--r-on-accent)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" /><path d="M5 19l8-8" />
        </svg>,
        'var(--r-accent)', -3,
      )}
      {tile(
        <span className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-primary)' }}>Aa</span>,
        'transparent', 6, paper,
      )}
      {tile(
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>,
        'var(--r-primary-fill)', -4,
      )}
    </span>
  );
}
