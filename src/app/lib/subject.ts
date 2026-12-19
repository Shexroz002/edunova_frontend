/**
 * Fan nomi bo'yicha belgi va rang — mobil `subject_style.dart`.
 *
 * Backenddagi `icon` maydoni deyarli doim bo'sh, shuning uchun tanlovni ilova
 * qiladi. Nomlar muallif yozganicha saqlanadi, shuning uchun saralash va
 * guruhlash saqlangan nom bo'yicha, faqat ko'rinadigan matn bosh harfli.
 */

import {
  Atom, BookOpen, Calculator, Computer, Globe, Languages, Leaf, Microscope, ScrollText,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface SubjectStyle {
  icon: LucideIcon;
  color: string;
}

/** Ko'rsatish uchun nom: birinchi harf katta. */
export function subjectName(subject: string | null | undefined): string {
  const name = (subject ?? '').trim();
  return name.length === 0 ? name : name[0].toUpperCase() + name.slice(1);
}

export function subjectStyle(subject: string | null | undefined): SubjectStyle {
  const name = (subject ?? '').toLowerCase();
  if (name.includes('matem') || name.includes('algebra') || name.includes('geometr')) {
    return { icon: Calculator, color: '#818CF8' };
  }
  if (name.includes('fizik')) return { icon: Atom, color: '#38BDF8' };
  if (name.includes('kimyo')) return { icon: Microscope, color: '#34D399' };
  if (name.includes('biolog')) return { icon: Leaf, color: '#22C55E' };
  if (name.includes('ingliz') || name.includes('english') || name.includes('til')) {
    return { icon: Languages, color: '#F472B6' };
  }
  if (name.includes('tarix')) return { icon: ScrollText, color: '#FBBF24' };
  if (name.includes('geograf')) return { icon: Globe, color: '#2DD4BF' };
  if (name.includes('informat')) return { icon: Computer, color: '#A78BFA' };
  return { icon: BookOpen, color: '#94A3B8' };
}
