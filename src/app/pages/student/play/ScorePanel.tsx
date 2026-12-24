import { gradeOf } from '../../../lib/registon';
import { formatPercent } from '../../../lib/format';

/**
 * Test natijasi turkuaz panelda — mobil `widgets/score_panel.dart`.
 *
 * Natijani olti marta takrorlash o'rniga: halqadagi foiz, baho so'zi, sanoq
 * so'zlar bilan (natija sahifasida bir qator maslahat ham), to'g'ri/xato/
 * javobsizga bo'lingan chiziq va to'rtta sanoq.
 */

/**
 * Panel qorong'i bo'lgani uchun yashil, qizil va za'faron qorong'i mavzudan
 * olinadi — ikkala mavzuda ham o'qiladi. Mobil `_onPanel = RegistonColors.dark`.
 */
const ON_PANEL = {
  success: '#74C978',
  error: '#F08A7D',
  warn: '#E8B04F',
};

/** Keyin nima qilish kerakligi — baho darajasiga qarab bitta gap. */
export function adviceFor(percent: number): string {
  if (percent >= 80) return 'Ajoyib natija — shu sur’atda davom eting.';
  if (percent >= 60) return 'Yaxshi natija. Xatolarni ko‘rib chiqsangiz, yanada oshadi.';
  if (percent >= 40) return 'Yomon emas. Kuchsiz mavzularni takrorlab ko‘ring.';
  return 'Asosiy mavzularni takrorlab, qayta urinib ko‘ring.';
}

export function ScorePanel({
  total, correct, wrong, skipped, time, advice,
}: {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Sarflangan vaqt, allaqachon so'zlangan ("18:24", "—"). */
  time: string;
  /** Sanoq ostidagi bitta qator yoki yo'q. */
  advice?: string;
}) {
  const percent = total === 0 ? 0 : (correct * 100) / total;
  const tone = percent >= 80 ? ON_PANEL.success
    : percent >= 60 ? 'var(--r-accent)'
      : percent >= 40 ? ON_PANEL.warn
        : ON_PANEL.error;
  const rest = Math.max(0, total - correct - wrong);

  return (
    <div className="relative overflow-hidden" style={{
      borderRadius: 22, background: 'var(--r-panel)', color: 'var(--r-on-panel)',
      padding: '18px 18px 16px',
    }}>
      {/* Burchakdagi ikki xira halqa. */}
      <svg
        aria-hidden="true"
        width="170" height="170" viewBox="0 0 170 170"
        className="absolute pointer-events-none"
        style={{ right: -60, top: -70, color: 'var(--r-on-panel)', opacity: 0.1 }}
      >
        <circle cx="85" cy="85" r="57.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="85" cy="85" r="85" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <div className="relative flex items-start" style={{ gap: 16 }}>
        <ScoreRing percent={percent} tone={tone} />
        <div className="flex-1 min-w-0 flex flex-col items-start">
          <span style={{
            padding: '3px 10px', borderRadius: 999, background: tone,
            color: 'var(--r-on-accent)', fontSize: 13, fontWeight: 600,
          }}>
            {gradeOf(percent).label}
          </span>
          <p className="tabular-nums" style={{
            fontSize: 17, lineHeight: 1.3, fontWeight: 600, marginTop: 6,
          }}>
            {total} ta savoldan {correct} tasi to‘g‘ri
          </p>
          {advice && (
            <p style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--r-on-panel2)', marginTop: 4 }}>
              {advice}
            </p>
          )}
        </div>
      </div>

      <SplitBar total={total} correct={correct} wrong={wrong} skipped={skipped} rest={rest} />

      <div className="relative flex" style={{ gap: 8, marginTop: 12 }}>
        <Stat label="To‘g‘ri" value={String(correct)} dot={ON_PANEL.success} />
        <Stat label="Xato" value={String(wrong)} dot={ON_PANEL.error} />
        {skipped > 0 && <Stat label="Javobsiz" value={String(skipped)} dot="var(--r-on-panel2)" />}
        {/* Hisobda bo'lmagan yagona ma'lumot. */}
        <Stat label="Vaqt" value={time} />
      </div>
    </div>
  );
}

/** Foiz halqa ichida, baho rangida. */
function ScoreRing({ percent, tone }: { percent: number; tone: string }) {
  const size = 96;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.min(100, Math.max(0, percent)) / 100;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="var(--r-on-panel)" strokeOpacity={0.16} strokeWidth={stroke}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={tone} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center r-title tabular-nums" style={{
        fontSize: 26, fontWeight: 700, color: 'var(--r-on-panel)',
      }}>
        {formatPercent(percent)}
      </span>
    </div>
  );
}

/** To'g'ri (yashil), xato (qizil) va javobsizga (xira) bo'lingan bitta chiziq. */
function SplitBar({
  total, correct, wrong, skipped, rest,
}: {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  rest: number;
}) {
  const all = Math.max(total, 1);
  return (
    <div
      className="relative flex overflow-hidden"
      role="img"
      aria-label={`${correct} to‘g‘ri, ${wrong} xato, ${skipped} javobsiz`}
      style={{ height: 10, borderRadius: 5, marginTop: 16 }}
    >
      {correct > 0 && <span style={{ flex: correct / all, background: ON_PANEL.success }} />}
      {correct > 0 && wrong > 0 && <span style={{ width: 2 }} />}
      {wrong > 0 && <span style={{ flex: wrong / all, background: ON_PANEL.error }} />}
      {rest > 0 && correct + wrong > 0 && <span style={{ width: 2 }} />}
      {rest > 0 && (
        <span style={{ flex: rest / all, background: 'var(--r-on-panel)', opacity: 0.3 }} />
      )}
    </div>
  );
}

/** Panelning xira plitasidagi bitta sanoq, chiziqdagi rangi bilan. */
function Stat({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="flex-1 min-w-0" style={{
      padding: '9px 7px', borderRadius: 14,
      background: 'color-mix(in srgb, var(--r-on-panel) 10%, transparent)',
    }}>
      <div className="r-title tabular-nums" style={{
        fontSize: 18, fontWeight: 700, lineHeight: 1.15, color: 'var(--r-on-panel)',
      }}>
        {value}
      </div>
      <div className="flex items-start" style={{ gap: 5, marginTop: 2 }}>
        {dot && (
          <span className="shrink-0" style={{
            width: 7, height: 7, borderRadius: 999, background: dot, marginTop: 5,
          }} />
        )}
        <span style={{ fontSize: 12, lineHeight: 1.25, color: 'var(--r-on-panel2)' }}>{label}</span>
      </div>
    </div>
  );
}
