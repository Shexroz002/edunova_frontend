/**
 * Botning tugmalari olib keladigan havolalar (`quiz_app`:
 * `app/bot/keyboards/inline.py`, `quiz_room.py`).
 *
 * Chatlarda allaqachon yuborilgan tugmalar o'zgarmaydi, shuning uchun bot
 * yangi manzillarga o'tkazilmagan — eski parametrlarni ilova tushunadi:
 *
 *   ?quiz_id=…[&duration_minutes=…]   testni boshlash
 *   ?quiz_id=…&room_session=…         xona yoki kanal testini ishlash
 *   ?quiz_id=…&mode=review            savollarni tekshirish
 *   ?session_id=…&mode=analysis       natija tahlili
 */
export type BotLink =
  | { kind: 'open'; path: string }
  | { kind: 'quiz'; quizId: number; minutes: number }
  | { kind: 'room'; sessionId: number }
  | { kind: 'invalid' };

/** Botda vaqt ko'rsatilmagan tugma eski Mini App'da 10 daqiqa edi. */
const DEFAULT_MINUTES = 10;

function idFrom(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** Bot havolasi bo'lmasa `null` — ilova odatdagidek ochiladi. */
export function parseBotLink({ pathname, search }: { pathname: string; search: string }): BotLink | null {
  const oldBase = pathname.startsWith('/bot/webapp');
  // Faqat ilovaning ildizi: ichki sahifalarning o'z parametrlari bor.
  if (pathname !== '/' && !oldBase) return null;

  const params = new URLSearchParams(search);
  if (params.get('mode') === 'analysis') {
    const sessionId = idFrom(params.get('session_id'));
    return sessionId === null
      ? { kind: 'invalid' }
      : { kind: 'open', path: `/student/test-results/${sessionId}` };
  }

  if (!params.has('quiz_id')) return oldBase ? { kind: 'open', path: '/student' } : null;

  const quizId = idFrom(params.get('quiz_id'));
  if (quizId === null) return { kind: 'invalid' };
  if (params.get('mode') === 'review') return { kind: 'open', path: `/student/tests/${quizId}` };

  if (params.has('room_session')) {
    const sessionId = idFrom(params.get('room_session'));
    return sessionId === null ? { kind: 'invalid' } : { kind: 'room', sessionId };
  }

  const minutes = params.has('duration_minutes')
    ? idFrom(params.get('duration_minutes'))
    : DEFAULT_MINUTES;
  return minutes === null ? { kind: 'invalid' } : { kind: 'quiz', quizId, minutes };
}

/**
 * Test qayerdan ochilgani — `/student/test-taking/:id?from=…`.
 *
 * Manzilda turadi, chunki sahifa qayta yuklansa ham saqlanishi shart: xona
 * boshqacha yakunlanadi (`play/api.ts`, `finishBotRoom`).
 */
export type PlayOrigin = 'bot' | 'bot-room' | null;

export function playOriginOf(params: URLSearchParams): PlayOrigin {
  const from = params.get('from');
  return from === 'bot' || from === 'bot-room' ? from : null;
}

function roomDoneKey(sessionId: number, userId: number | undefined) {
  return `bot_room_done_${userId ?? 0}_${sessionId}`;
}

/** Ochiq xona boshqalar uchun davom etadi, o'quvchining o'zi esa tugatgan. */
export function markRoomDone(sessionId: number, userId: number | undefined) {
  try {
    localStorage.setItem(roomDoneKey(sessionId, userId), '1');
  } catch {
    // Xotira yopiq: test qayta ochiladi, lekin natija serverda turibdi.
  }
}

export function isRoomDone(sessionId: number, userId: number | undefined): boolean {
  try {
    return localStorage.getItem(roomDoneKey(sessionId, userId)) === '1';
  } catch {
    return false;
  }
}
