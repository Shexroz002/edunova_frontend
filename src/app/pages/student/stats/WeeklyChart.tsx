import { CalendarDays, Flag } from 'lucide-react';
import { dayLabel, type DailyActivity } from './api';

/**
 * Oxirgi yetti kun — mobil `statistics/widgets/weekly_chart.dart`.
 *
 * Yuqorida nechta sessiya tugallangani, nechtasi tashlab ketilgani va necha
 * kun faol bo'lgani; so'ng har kunga bitta ustun — tugallangan ulush pastda
 * to'liq turkuaz, tashlab ketilgani ustida qizil shtrix, soni ustunning
 * tepasida.
 *
 * Grafik ilgari *boshlangan* sessiyalarni sanardi: besh savoldan keyin
 * tashlangan test oxirigacha ishlangani bilan bir xil balandlikda turardi.
 */

const abandonedOf = (day: DailyActivity) => day.total - day.done;

/** "12 ta sessiya · 7 tasi tugallangan" — sarlavhaning ikkinchi qatori. */
export function weeklySummary(days: DailyActivity[]): string {
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const done = days.reduce((sum, day) => sum + day.done, 0);
  return total === 0 ? 'Bu hafta test ishlanmagan' : `${total} ta sessiya · ${done} tasi tugallangan`;
}

/** Hafta nima so'rayotgani: oddiy qism va qalin qism. */
export function weeklyHint(days: DailyActivity[]): [string, string, string] {
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const done = days.reduce((sum, day) => sum + day.done, 0);
  if (total === 0) {
    return ['Bu hafta hali test ishlanmagan. ', 'Bitta qisqa test', ' ham haftani boshlab beradi.'];
  }
  if (done === 0) {
    return [
      'Bu hafta boshlangan testlar oxiriga yetmadi. ',
      'Bittasini tugatsangiz',
      ' — natija statistikaga qo‘shiladi.',
    ];
  }
  if (done < total) {
    return [
      `Boshlangan testlarning ${total - done} tasi tugallanmadi. `,
      'Oxirigacha ishlangan',
      ' test natijani aniqroq ko‘rsatadi.',
    ];
  }
  return ['Bu haftagi ', 'barcha testlar tugallangan', ' — shu sur’atda davom eting.'];
}

/** Qizil shtrixlar och fonda — tashlab ketilgan ulush. */
const HATCH = 'repeating-linear-gradient(45deg, color-mix(in srgb, var(--r-error) 25%, transparent) 0 2.5px, transparent 2.5px 8px)';

export function WeeklyChart({ days, showHint = false }: {
  days: DailyActivity[];
  showHint?: boolean;
}) {
  const done = days.reduce((sum, day) => sum + day.done, 0);
  const abandoned = days.reduce((sum, day) => sum + abandonedOf(day), 0);
  const active = days.filter((day) => day.total > 0).length;
  const peak = days.reduce((max, day) => (day.total > max ? day.total : max), 3);
  const [before, bold, after] = weeklyHint(days);

  return (
    <div className="flex flex-col">
      <div className="flex items-stretch" style={{
        padding: '8px 4px', borderRadius: 14, background: 'var(--r-bg)',
      }}>
        <Fact
          mark={<Swatch color="var(--r-primary)" />}
          value={String(done)}
          label="Tugallangan"
        />
        <span style={{ width: 1, background: 'var(--r-border)' }} />
        <Fact
          mark={<Swatch color="var(--r-error)" hatched />}
          value={String(abandoned)}
          valueColor="var(--r-error)"
          label="Tashlab ketilgan"
        />
        <span style={{ width: 1, background: 'var(--r-border)' }} />
        <Fact
          mark={<CalendarDays className="w-3 h-3" strokeWidth={2} style={{ color: 'var(--r-primary)' }} />}
          value={String(active)}
          suffix={`/${days.length}`}
          valueColor="var(--r-primary)"
          label="Faol kun"
        />
      </div>

      <div
        className="flex"
        role="img"
        aria-label={days.map((day) => (day.total === 0
          ? `${dayLabel(day.day)}: sessiya yo‘q`
          : `${dayLabel(day.day)}: ${day.total} ta sessiya, ${day.done} tasi tugallangan`)).join('; ')}
        style={{ gap: 8, height: 148, marginTop: 12 }}
      >
        {days.map((day, index) => (
          <Day
            key={day.day.getTime()}
            day={day}
            peak={peak}
            today={index === days.length - 1}
          />
        ))}
      </div>

      {showHint && (
        <div className="flex items-start" style={{
          gap: 10, padding: '10px 12px', borderRadius: 14,
          background: 'var(--r-acc-tint)', marginTop: 12,
        }}>
          <Flag className="w-[18px] h-[18px] shrink-0" strokeWidth={2} style={{ color: 'var(--r-warn)', marginTop: 1 }} />
          <p style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--r-text)' }}>
            {before}
            <strong style={{ fontWeight: 700 }}>{bold}</strong>
            {after}
          </p>
        </div>
      )}
    </div>
  );
}

/** Chiziqdagi bitta raqam, belgisi va so'zi bilan. */
function Fact({ mark, value, suffix, valueColor, label }: {
  mark: React.ReactNode;
  value: string;
  suffix?: string;
  valueColor?: string;
  label: string;
}) {
  return (
    <span className="flex-1 min-w-0 flex flex-col items-center">
      <span className="flex items-center" style={{ gap: 6 }}>
        {mark}
        <span className="r-title tabular-nums" style={{
          fontSize: 18, fontWeight: 700, lineHeight: 1.15, color: valueColor ?? 'var(--r-text)',
        }}>
          {value}
          {suffix && <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--r-text2)' }}>{suffix}</span>}
        </span>
      </span>
      <span className="truncate w-full text-center" style={{
        fontSize: 11, lineHeight: 1.3, color: 'var(--r-text2)',
      }}>
        {label}
      </span>
    </span>
  );
}

/** 10 pikselli kvadrat: to'liq yoki qizil shtrixli, qizil chekkali. */
function Swatch({ color, hatched = false }: { color: string; hatched?: boolean }) {
  return (
    <span
      className="shrink-0"
      style={hatched ? {
        width: 10, height: 10, borderRadius: 3,
        background: 'var(--r-err-tint)', backgroundImage: HATCH,
        border: `1px solid ${color}`,
      } : {
        width: 10, height: 10, borderRadius: 3, background: color,
      }}
    />
  );
}

/**
 * Bitta kun: yumaloq o'zak, kun sessiyalari pastdan terilgan, soni tepada,
 * hafta kuni ostida (bugun bo'yalgan).
 */
function Day({ day, peak, today }: { day: DailyActivity; peak: number; today: boolean }) {
  const abandoned = abandonedOf(day);
  // Eng baland ustun tepasida soni uchun joy.
  const trackHeight = 148 - 24 - 8;
  const inner = trackHeight - 6 - 30;
  const height = (inner * day.total) / peak;
  const doneHeight = day.total === 0 ? 0 : (height * day.done) / day.total;
  const gap = doneHeight > 0 ? 2 : 0;

  return (
    <div className="flex-1 min-w-0 flex flex-col items-center">
      <div className="relative" style={{
        width: '100%', maxWidth: 34, height: trackHeight,
        borderRadius: 12, background: today ? 'var(--r-tint)' : 'var(--r-bg)',
        border: `1.5px solid ${today ? 'var(--r-primary)' : 'transparent'}`,
      }}>
        {day.total > 0 && (
          <>
            {abandoned > 0 && (
              <span className="absolute" style={{
                left: 3, right: 3, bottom: 3 + doneHeight + gap,
                height: Math.max(0, height - doneHeight - gap), borderRadius: 9,
                background: 'var(--r-err-tint)', backgroundImage: HATCH,
                border: '1.5px solid var(--r-error)',
              }} />
            )}
            {doneHeight > 0 && (
              <span className="absolute" style={{
                left: 3, right: 3, bottom: 3, height: doneHeight,
                borderRadius: 9, background: 'var(--r-primary)',
              }} />
            )}
            <span className="absolute left-0 right-0 flex justify-center" style={{ bottom: height + 7 }}>
              <span className="flex items-center justify-center tabular-nums" style={{
                minWidth: 22, height: 22, padding: '0 5px', borderRadius: 11,
                background: 'var(--r-text)', color: 'var(--r-surface)',
                fontSize: 11, fontWeight: 700,
              }}>
                {day.total}
              </span>
            </span>
          </>
        )}
      </div>
      <span className="flex items-center justify-center truncate" style={{
        minWidth: 30, height: 24, padding: '0 5px', borderRadius: 12, marginTop: 8,
        background: today ? 'var(--r-primary-fill)' : 'transparent',
        color: today ? '#FFFFFF' : 'var(--r-text2)',
        fontSize: 12, fontWeight: today ? 700 : 600,
      }}>
        {dayLabel(day.day)}
      </span>
    </div>
  );
}
