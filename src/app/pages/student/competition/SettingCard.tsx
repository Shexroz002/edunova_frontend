import { Minus, Plus } from 'lucide-react';

/**
 * Musobaqaning bitta sozlamasi o'z oq kartasida — mobil
 * `competition/presentation/widgets/setting_card.dart`.
 *
 * Katta harfdagi yorliq, yirik raqamdagi qiymat va u nimani bildirishi,
 * minus/plus juftligi, ixtiyoriy chiziq va beshta tayyor qiymat.
 *
 * [saffron] uni turkuaz o'rniga za'faronda chizadi (davomiylik).
 */

export function SettingCard({
  label, value, unit, note, min, max, step, presets, onChange, saffron = false, barMax,
}: {
  /** `ISHTIROKCHILAR`. */
  label: string;
  value: number;
  /** `kishi`, `daqiqa`. */
  unit: string;
  /** Qiymat nimani bildiradi, masalan `Kichik guruh`. */
  note: string;
  min: number;
  max: number;
  step: number;
  presets: number[];
  onChange: (value: number) => void;
  saffron?: boolean;
  /** Chiziqni shu to'liq uzunlik bilan chizadi. */
  barMax?: number;
}) {
  const fill = saffron ? 'var(--r-accent)' : 'var(--r-primary-fill)';
  const onFill = saffron ? 'var(--r-on-accent)' : '#FFFFFF';
  const figure = saffron ? 'var(--r-warn)' : 'var(--r-primary)';
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  // "ISHTIROKCHILAR" → "Ishtirokchilarni".
  const word = `${label[0]}${label.slice(1).toLowerCase()}ni`;

  return (
    <div style={{
      padding: 16, borderRadius: 22,
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      <div className="flex items-start" style={{ gap: 10 }}>
        <div className="flex-1 min-w-0" aria-label={`${label.toLowerCase()}: ${value} ${unit}, ${note}`}>
          <p style={{
            fontSize: 12, fontWeight: 700, letterSpacing: 0.6, color: 'var(--r-text2)',
          }}>
            {label}
          </p>
          <div className="flex flex-wrap items-end" style={{ gap: 6, marginTop: 3 }}>
            <span className="r-title tabular-nums" style={{
              fontSize: 30, fontWeight: 700, lineHeight: 1.1, color: figure,
            }}>
              {value}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-text)', paddingBottom: 4 }}>
              {unit}
            </span>
            <span style={{ fontSize: 13, color: 'var(--r-text2)', paddingBottom: 4 }}>· {note}</span>
          </div>
        </div>

        <div className="flex shrink-0" style={{
          gap: 6, padding: 4, borderRadius: 16, background: 'var(--r-tint)',
        }}>
          <StepButton
            label={`${word} kamaytirish`}
            background="var(--r-surface)"
            color="var(--r-text)"
            disabled={value <= min}
            onClick={() => onChange(clamp(value - step))}
          >
            <Minus className="w-5 h-5" strokeWidth={2.2} />
          </StepButton>
          <StepButton
            label={`${word} ko‘paytirish`}
            background={fill}
            color={onFill}
            disabled={value >= max}
            onClick={() => onChange(clamp(value + step))}
          >
            <Plus className="w-5 h-5" strokeWidth={2.2} />
          </StepButton>
        </div>
      </div>

      {barMax !== undefined && (
        <div style={{ marginTop: 14 }}>
          <div className="overflow-hidden" style={{
            height: 10, borderRadius: 5,
            background: saffron ? 'var(--r-acc-tint)' : 'var(--r-tint)',
          }}>
            <span className="block h-full" style={{
              width: `${Math.min(100, Math.max(0, (value / barMax) * 100))}%`,
              background: fill, borderRadius: 5,
            }} />
          </div>
          <div className="flex justify-between" style={{ marginTop: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--r-text2)' }}>0</span>
            <span style={{ fontSize: 11, color: 'var(--r-text2)' }}>{barMax} {unit}</span>
          </div>
        </div>
      )}

      <div className="flex" style={{ gap: 8, marginTop: 14 }}>
        {presets.map((preset) => {
          const selected = preset === value;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={selected}
              aria-label={`${preset} ${unit}`}
              onClick={() => onChange(preset)}
              className="flex-1 flex items-center justify-center tabular-nums"
              style={{
                height: 44, borderRadius: 12,
                background: selected ? fill : 'var(--r-surface)',
                border: selected ? 'none' : '1px solid var(--r-border)',
                color: selected ? onFill : 'var(--r-text)',
                fontSize: 15, fontWeight: selected ? 700 : 600,
              }}
            >
              {preset}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepButton({ label, background, color, disabled, onClick, children }: {
  label: string;
  background: string;
  color: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center"
      style={{
        width: 44, height: 44, borderRadius: 12, border: 0,
        background, color, opacity: disabled ? 0.4 : 1,
      }}
    >
      {children}
    </button>
  );
}
