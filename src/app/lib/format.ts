/**
 * Matn formatlari — mobil `lib/core/utils/formatters.dart` dan.
 *
 * Bir xil qiymat ikkala ilovada bir xil yozilishi uchun bu yerdagilar
 * o'sha fayldan bir-ma-bir ko'chirilgan.
 */

/** `45 daqiqa`, `1 soat`, `1 soat 30 daqiqa`. */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} daqiqa`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} soat` : `${hours} soat ${rest} daqiqa`;
}

/** Tor joy uchun: `45 daq`, `2 soat`. Soatlar yaxlitlanadi. */
export function formatMinutesCompact(minutes: number): string {
  if (minutes < 60) return `${minutes} daq`;
  return `${Math.round(minutes / 60)} soat`;
}

/** `12:05` yoki `1:03:20` — mobil `formatClock`. */
export function formatClock(totalSeconds: number): string {
  const total = totalSeconds < 0 ? 0 : Math.round(totalSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const two = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${two(minutes)}:${two(seconds)}`;
}

/** Soniyalar `m:ss` ko'rinishida; noma'lum bo'lsa `—`. */
export function formatSeconds(seconds: number | null | undefined): string {
  return seconds == null ? '—' : formatClock(seconds);
}

/** Foiz butunga yaxlitlanadi: `72%`. */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr',
];

const two = (value: number) => String(value).padStart(2, '0');

/** `11-sentyabr, 2026` (mahalliy vaqt) — mobil `formatDate`. */
export function formatDate(date: Date): string {
  return `${date.getDate()}-${UZ_MONTHS[date.getMonth()]}, ${date.getFullYear()}`;
}

/** `17-dekabr` — yil o'z-o'zidan ayon bo'lgan joylar uchun. */
export function formatDayMonth(date: Date): string {
  return `${date.getDate()}-${UZ_MONTHS[date.getMonth()]}`;
}

/** `18:30` (mahalliy vaqt). */
export function formatTime(date: Date): string {
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** `11-sentyabr, 2026 · 18:30`. */
export function formatDateTime(date: Date): string {
  return `${formatDate(date)} · ${formatTime(date)}`;
}

/**
 * Tarix qatori qaysi sarlavha ostida turishi: `Bugun`, `Kecha`, `Bu hafta`,
 * so'ng oy — `Sentyabr`, yil o'zgargach `Sentyabr 2025`.
 *
 * Aks holda ro'yxat har qatorda bir xil sana shaklini takrorlaydi.
 */
export function historyGroup(date: Date, now: Date = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(date)) / 86_400_000);

  if (days === 0) return 'Bugun';
  if (days === 1) return 'Kecha';
  if (days < 7) return 'Bu hafta';
  const month = UZ_MONTHS[date.getMonth()];
  const name = month[0].toUpperCase() + month.slice(1);
  return date.getFullYear() === now.getFullYear() ? name : `${name} ${date.getFullYear()}`;
}

/**
 * `47s`, `12 daq`, `1 soat 5 daq` — plitaga yoki meta qatoriga sig'adigan
 * davomiylik; noma'lum bo'lsa `—`.
 */
export function formatShortDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  // Uzilmas bo'shliq: qator ko'chganda "3" va "daq" ajralib qolmasin.
  if (minutes < 60) return `${minutes} daq`;
  const rest = minutes % 60;
  const hours = Math.floor(minutes / 60);
  return rest === 0 ? `${hours} soat` : `${hours} soat ${rest} daq`;
}

/**
 * `bugun`, `ertaga`, `3 kundan keyin`, so'ng sana — mobil `formatUntil`.
 */
export function formatUntil(date: Date, now: Date = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(date) - day(now)) / 86_400_000);

  if (days <= 0) return 'bugun';
  if (days === 1) return 'ertaga';
  if (days < 7) return `${days} kundan keyin`;
  return formatDate(date);
}
