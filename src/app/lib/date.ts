/**
 * Sana formatlash.
 *
 * `Intl` ning `uz-UZ` lokalida oy va hafta kuni nomlari yo'q — u har qanday
 * oy uchun "M09" qaytaradi (masalan `{ month: 'long' }` => "2026 M09 11").
 * Shuning uchun sanani raqamli qismlarga ajratib olamiz va oy nomini
 * o'zimiz qo'yamiz.
 */

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

const UZ_MONTHS_SHORT = [
  'yan', 'fev', 'mar', 'apr', 'may', 'iyn',
  'iyl', 'avg', 'sen', 'okt', 'noy', 'dek',
];

const UZ_WEEKDAYS = [
  'Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba',
];

interface UzDateParts {
  day: number;
  month: number;
  year: number;
  weekday: number;
}

/**
 * Sanani berilgan vaqt mintaqasidagi raqamli qismlarga ajratadi.
 * `en-GB` ishlatilgan, chunki u faqat raqamlarni olish uchun kerak —
 * ko'rinadigan matn bu yerdan chiqmaydi.
 */
function getUzDateParts(date: Date, timeZone?: string): UzDateParts {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');

  const day = read('day');
  const month = read('month');
  const year = read('year');

  // Hafta kunini o'sha mintaqadagi kalendar sanasidan hisoblaymiz.
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return { day, month, year, weekday };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** "11 sentabr" */
export function formatUzDayMonth(date: Date, timeZone?: string) {
  const { day, month } = getUzDateParts(date, timeZone);
  return `${day} ${UZ_MONTHS[month - 1]}`;
}

/** "11 sentabr, 2026" */
export function formatUzDate(date: Date, timeZone?: string) {
  const { day, month, year } = getUzDateParts(date, timeZone);
  return `${day} ${UZ_MONTHS[month - 1]}, ${year}`;
}

/** "11 sen, 2026" */
export function formatUzShortDate(date: Date, timeZone?: string) {
  const { day, month, year } = getUzDateParts(date, timeZone);
  return `${day} ${UZ_MONTHS_SHORT[month - 1]}, ${year}`;
}

/** "11.09.2026" */
export function formatUzNumericDate(date: Date, timeZone?: string) {
  const { day, month, year } = getUzDateParts(date, timeZone);
  return `${pad(day)}.${pad(month)}.${year}`;
}

/** "Shanba, 19 sentabr, 2026" */
export function formatUzWeekdayDate(date: Date, timeZone?: string) {
  const { weekday } = getUzDateParts(date, timeZone);
  return `${UZ_WEEKDAYS[weekday]}, ${formatUzDate(date, timeZone)}`;
}
