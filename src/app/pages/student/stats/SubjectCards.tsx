import { ChevronRight } from 'lucide-react';
import { avatarHue } from '../../../lib/registon';
import { subjectName, subjectStyle } from '../../../lib/subject';
import type { SubjectStats } from './api';

/**
 * Statistikadagi fanlar, har biriga bitta karta — mobil
 * `statistics/widgets/subject_cards.dart`.
 *
 * Fan belgisi, pog'ona rangidagi natijasi, chiziq, "39 / 139 to'g'ri" va
 * "Mashq". Qatorlar imlolar bo'yicha birlashtirilgan va eng kuchsizidan
 * boshlab keladi. Karta ham, "Mashq" ham fanni saqlangan ko'rinishida
 * qaytaradi — testlarni aynan shu filtrlaydi.
 */

/** 40 dan past qizil, 70 dan past za'faron, 70 dan yashil. */
export function subjectBand(percent: number): string {
  if (percent < 40) return 'var(--r-error)';
  if (percent < 70) return 'var(--r-warn)';
  return 'var(--r-success)';
}

export function SubjectCards({ subjects, onPractise }: {
  subjects: SubjectStats[];
  onPractise: (subject: string) => void;
}) {
  return (
    <div className="flex flex-col" style={{ gap: 10 }}>
      {subjects.map((stats) => (
        <SubjectCard key={stats.subject} stats={stats} onPractise={() => onPractise(stats.subject)} />
      ))}
    </div>
  );
}

function SubjectCard({ stats, onPractise }: { stats: SubjectStats; onPractise: () => void }) {
  const percent = Math.round(stats.percent);
  const name = subjectName(stats.subject);
  const hue = avatarHue(name);
  const tone = subjectBand(stats.percent);
  const Icon = subjectStyle(stats.subject).icon;

  return (
    <button
      type="button"
      onClick={onPractise}
      aria-label={`${name}, ${percent} foiz, ${stats.total} tadan ${stats.correct} to‘g‘ri. Mashq qilish`}
      className="w-full flex items-center text-left"
      style={{
        gap: 12, padding: 14, borderRadius: 20,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}
    >
      <span className="flex items-center justify-center shrink-0" style={{
        width: 44, height: 44, borderRadius: 14,
        background: `color-mix(in srgb, ${hue} 12%, transparent)`, color: hue,
      }}>
        <Icon className="w-[22px] h-[22px]" strokeWidth={2} />
      </span>

      <span className="flex-1 min-w-0 flex flex-col">
        <span className="flex items-center" style={{ gap: 8 }}>
          <span className="flex-1 min-w-0 truncate" style={{
            fontSize: 16, fontWeight: 700, color: 'var(--r-text)',
          }}>
            {name}
          </span>
          <span className="tabular-nums shrink-0" style={{ fontSize: 16, fontWeight: 700, color: tone }}>
            {percent}%
          </span>
        </span>
        <span className="block overflow-hidden" style={{
          height: 8, borderRadius: 4, background: 'var(--r-tint)', margin: '7px 0',
        }}>
          <span className="block h-full" style={{
            width: `${Math.min(100, Math.max(0, stats.percent))}%`,
            background: tone, borderRadius: 4,
          }} />
        </span>
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
          {stats.correct} / {stats.total} to‘g‘ri
        </span>
      </span>

      <span className="flex items-center justify-center shrink-0" style={{
        minHeight: 44, padding: '0 8px 0 12px', borderRadius: 12,
        background: 'var(--r-tint)', color: 'var(--r-primary)', fontSize: 13, fontWeight: 700,
      }}>
        Mashq
        <ChevronRight className="w-[18px] h-[18px]" strokeWidth={2} />
      </span>
    </button>
  );
}
