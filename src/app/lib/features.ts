/**
 * Vaqtincha o'chirib qo'yilgan bo'limlar.
 *
 * Bu yerdagi bayroq `false` bo'lsa, bo'limga olib boradigan marshrut ham,
 * tugmalar ham chiqmaydi. Qayta yoqish uchun qiymatni `true` qilish kifoya —
 * kod o'chirilmagan, faqat berkitilgan.
 */

/**
 * Chat (`/student/chat`) — egasining so'roviga ko'ra hozircha o'chirilgan
 * (2026-12-19). Sahifaning o'zi va uning komponentlari joyida turibdi.
 */
export const CHAT_ENABLED = false;

/**
 * O'quvchiga bellashuv statistikasi ko'rsatiladimi: o'ynalgan va yutilgan
 * o'yinlar soni, oxirgi besh natija va VS sahnasidagi raqibning hisobi.
 *
 * 2026-12-23 dan o'chiq (egasining qarori, mobil `duel_records.dart` bilan bir
 * xil): navbatda hech kim bo'lmasa server o'rniga o'yinchi qo'yadi, umumiy
 * hisob esa o'sha o'yinlarni ham sanab ketardi. Server har bir bellashuvni
 * baribir yozib boradi, shuning uchun bayroqni qaytarish to'liq tarixni
 * tiklaydi. Tugagan bellashuvning o'z hisobi hamisha ko'rsatiladi.
 */
export const DUEL_RECORDS_SHOWN = false;
