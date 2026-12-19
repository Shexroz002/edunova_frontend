/**
 * Registon dizayn tizimining mantiqiy qismi.
 *
 * Har bir funksiya mobil ilovadagi aynan o'sha fayldan ko'chirilgan —
 * web va mobil bir xil natija berishi shart. Manbalar havolada ko'rsatilgan.
 */

/** Natija darajasi — `../edunova_mobile/lib/core/utils/grade.dart`. */
export interface Grade {
  /** `A+`, `A`, `B`, `C` yoki `D`. */
  letter: string;
  /** Yonida ko'rsatiladigan so'z. */
  label: string;
  /** Mobildagi aynan shu rang (token emas — mobil ham qattiq yozgan). */
  color: string;
}

/**
 * [percent] (0..100) uchun baho.
 *
 * Chegaralar mobildan: ≥90 A+, ≥80 A, ≥60 B, ≥40 C, aks holda D.
 * DIQQAT: topshiriq matnidagi "≥70% yashil" qoidasi boshqacha edi; mobil
 * kodi manba bo'lgani uchun shu chegaralar ishlatiladi.
 */
export function gradeOf(percent: number): Grade {
  if (percent >= 90) return { letter: 'A+', label: "A'lo", color: '#22C55E' };
  if (percent >= 80) return { letter: 'A', label: "A'lo", color: '#34D399' };
  if (percent >= 60) return { letter: 'B', label: 'Yaxshi', color: '#FBBF24' };
  if (percent >= 40) return { letter: 'C', label: 'Qoniqarli', color: '#FB923C' };
  return { letter: 'D', label: 'Kuchsiz', color: '#EF4444' };
}

/**
 * Ism bo'yicha avatar rangi — `registon_colors.dart` dagi `avatarColor`.
 *
 * Bir xil ism ikkala ilovada bir xil rang olishi uchun hash ham aynan o'sha:
 * `name.codeUnits.fold(0, (a, b) => (a * 31 + b) & 0x7fffffff) % 6`.
 */
export function avatarHue(name: string): string {
  // Dart'dagi `codeUnits` — UTF-16 birliklari, shuning uchun `charCodeAt`
  // bo'yicha yuriladi (`for..of` kod nuqtalarini beradi va emojida farq qiladi).
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0x7fffffff;
  }
  return `var(--r-hue-${hash % 6})`;
}

/**
 * Brief'dagi breakpointlar. Mobil `Responsive` 600 dp da bo'linadi; web'da
 * uchta pog'ona: telefon, planshet (rail), desktop (ochiq sidebar).
 */
export const BREAKPOINTS = {
  phone: 768,
  desktop: 1200,
} as const;
