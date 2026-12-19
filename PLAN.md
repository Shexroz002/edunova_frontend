# Web frontendni mobil dizaynga o'tkazish — reja

**0-bosqich (reja). Kod yozilmadi. Tasdiq kutilmoqda.**

Manbalar: web `/home/shehroz/my_work/edunova_frontend` · mobil `/home/shehroz/my_work/edunova_mobile`
(45 ekran, `flutter analyze` toza, 475 test) · kanvas `claude.ai/artifact/Bx5rJAMAus8s76sMLy4ESm`
(45 artboard) · backend `/home/shehroz/my_work/quiz_app`.

---

## ✅ Qarorlar (2026-12-19)

> **"Hamma narsa mobile bilan bir xil bo'lishi kerak."**

| # | Savol | Qaror |
|---|---|---|
| Z1 | Tokenlar | **Flutter Registon** — `#0B6A6E`, `#E3A21A`, Literata + IBM Plex Sans. Topshiriq matnidagi kanvas palitrasi emas |
| Z2 | Natija ranglari | **Flutter `grade.dart`** — 5 pog'ona, yashil chegarasi 80 |
| Z3 | O'qituvchi sahifalari | Mobilda ularning ekvivalenti **yo'q**, shuning uchun qamrovdan tashqari |
| Z4 | Guruhlar, sessiya natijasi, chat, login/register | Mobilning o'zida ular **Registon'ga o'tkazilmagan** (eski web ko'rinishida). Qaror: **faqat mobil bilan bir xil qilinadi** — dizayn o'zgarmaydi, lekin mobil mantiqi olinadi va soxta ma'lumot olib tashlanadi |

Quyidagi bo'lim tarixi uchun saqlangan.

## ⛔ Hal qilingan ziddiyatlar

### Z1. Tokenlar: topshiriqdagi ro'yxat avvalgi qaroringizga zid

Topshiriqda: teal `#0F6B6B`, amber `#F2B12B`, fon `#F5F5F1`, Fraunces + Inter + Unbounded.
Bu — **kanvasning** palitrasi.

Siz esa 19-dekabrda aniq tanlagansiz: **Flutter (Registon)** — `#0B6A6E`, `#E3A21A`, fon
`#F2F5F4`, **Literata + IBM Plex Sans**. Yozilgan kod (tokenlar, komponentlar, 3 ta sahifa)
shunga qurilgan.

**Taklifim:** Registon qoladi (ishlab turgan ilova aynan shunday, kontrasti o'lchangan).
Boshqacha bo'lsa — `registon.css` dagi 25 ta qiymat va shriftlar almashadi, qolgan kod tegmaydi.

### Z2. Natija ranglari: topshiriq 3 pog'ona, Flutter 5 pog'ona

Topshiriqda: `<40%` qizil · `40–69%` sariq · `≥70%` yashil.
Flutter `grade.dart`: `≥90 A+` · `≥80 A (A'lo)` · `≥60 B (Yaxshi)` · `≥40 C (Qoniqarli)` · `<40 D (Kuchsiz)`.

Yashil chegarasi **70 emas, 80**. "Logika mobildagidek" qoidasiga tayanib Flutter variantini
yozdim (`lib/registon.ts` → `gradeOf`). Tasdiqlang yoki o'zgartiraman.

### Z3. O'qituvchi sahifalari: "hamma sahifa" ⟷ "tegilmasin"

Topshiriqning 4-qoidasi mos ekrani yo'q sahifalarni ham dizayn tizimi bilan qayta bezashni
so'raydi. O'qituvchi tomonida **16 ta route** bor va mobil ilova faqat o'quvchi uchun, ya'ni
ularning mobil ekvivalenti yo'q.

Siz esa aniq aytgandingiz: **"o'qtuvchilar sahifasiga umuman tegilmasin"**.

Rejada ular **qamrovdan tashqari** deb belgilandi. Agar ular ham ko'chirilsin desangiz —
alohida, 9-bosqich sifatida qo'shaman (taxminan o'quvchi tomoni hajmida ish).

### Z4. Guruhlar va Chat: mobilda Registon emas

(8-bosqichda hal qilindi — qarang 1-jadval.)

### Z5. Bellashuv dizayni: kanvas ⟷ mobil

2026-12-19 da siz kanvas havolasini berdingiz (`RaqibQidirish`, `BattleIntro`, `BattleQuiz`,
`BattleNatija`, `QBDizaynTizimi` artbordlari) va **"asosiy barbir mobile"** dedingiz.

Shunga ko'ra qabul qilingan tartib: **mobil — hakam**, kanvas — yordamchi.

| Nima | Manba |
|---|---|
| Ranglar (`DuelStageColors`), o'lchamlar, matnlar | **Mobil** (`lib/features/duel/**`) |
| Animatsiya vaqtlari (300/600/1500/1560/1900/2300 ms) | **Mobil** (`duel_vs_view.dart`) |
| Xatti-harakat: sovish, bosqichlar, tost mantiqi | **Mobil** (`duel_controller.dart`) |
| Bloklarning joylashuvi, web uchun kenglik | Kanvas (tasdiq uchun) |

Kanvas bilan mobil ziddiyatga tushsa — mobil olinadi.

---

## 1. Web sahifalar jadvali

Status: ✅ bajarildi · 🔨 qisman · ⬜ boshlanmagan · ⛔ qamrovdan tashqari

Holatlar ustunida har sahifa uchun kerakli holatlar: **Y** yuklanish · **B** bo'sh · **X** xato+qayta urinish · **M** muvaffaqiyat.

| # | Web sahifa (route) | Mos mobil ekran | Holatlar | Asosiy endpointlar | Web moslashtirish | Bosqich | Status |
|---|---|---|---|---|---|---|---|
| 1 | `/student` (index) | `home/home_screen` | Y B X | `analytics/subjects`, `sessions/me/history`, `mistakes/overview`, `analytics/overall/cards`, `duels/overview` | Bitta ustun, 960px | 2 | ✅ |
| 2 | — (modal) | `tests/start_test_sheet` + `quiz_picker_sheet` | Y B X M | `quizzes/list`, `sessions/{id}/start-single-player` | Bitta modal, ikki ko'rinish | 2 | ✅ |
| 3 | `/student/quiz/new` | `quiz_create/create_quiz_screen` | Y X M | `quiz-generator/pdf-jobs`, `quiz/generate`, `jobs/{id}`, `/ws/jobs/{id}/` | Drag&drop PDF | 3 | ✅ |
| 4 | `/student/tests` | `tests/tests_screen` + `system_quiz_notice` | Y B X | `quizzes/list` | Qator ro'yxat 720px, cheksiz aylantirish; FAB → sarlavha tugmasi | 3 | ✅ |
| 5 | `/student/tests/:id` | `tests/quiz_detail_screen` | Y B X | `quizzes/{id}/`, `question/detail/{id}` | Hero + savollar; ko'rinish modalda | 3 | ✅ |
| 6 | `/student/test-taking/:id` | `session/play_screen` | Y X M | `multiplayer/{id}/questions`, `info`, `sessions/{id}/answer`, `change/question/order`, `finish-single-player`, `/ws/quiz/sessions/{id}` | Savol markazda, o'ngda xarita+taymer; klaviatura A–D / ←→ / Enter | 4 | ✅ |
| 7 | `/student/test-results/:id` | `session/result_screen` | Y X | route state (`FinishQuizResponse`) | Ikki ustun ≥1200 | 4 | ✅ |
| 8 | `/student/error-analysis/:id` | `session/review_screen` | Y B X | `single-player-error-analysis` | Pager + xarita | 4 | ✅ |
| 9 | `/student/results` | `results/results_screen` + `result_detail_sheet` + `leaderboard_sheet` | Y B X | `sessions/me/history`, `sessions/{id}/leaderboard` | Ro'yxat + o'ng drawer | 5 | ✅ |
| 10 | `/student/statistics` | `statistics/statistics_screen` | Y B X | `analytics/overall/cards`, `subjects`, `recommendation` | Kartalar grid | 5 | ✅ |
| 11 | `/student/notifications` | `notifications/notifications_screen` | Y B X | `notifications/`, `{id}/read`, `read-all`, `multiplayer/join`, `/ws/notifications/{id}` | Ro'yxat + tafsilot | 5 | ✅ |
| 12 | `/student/profile` | `profile/profile_screen` | Y X | `auth/me` | Ikki ustun ≥1200 | 6 | ✅ |
| 13 | `/student/edit-profile` | `profile/profile_edit_screen` | Y X M | `users/{id}`, `users/{id}/avatar`, `subject/list` | Forma 720px | 6 | ✅ |
| 14 | `/student/friends` | `friends/friends_screen` + `add_friend_sheet` | Y B X | `contact/list`, `users/search`, `contact/suggestions`, `contact/create` | Ro'yxat + qo'shish paneli | 6 | ✅ |
| 15 | `/student/competition` | `competition/competition_create_screen` + `join_code_sheet` | Y X M | `quizzes/list`, `multiplayer/create`, `multiplayer/join` | Bitta ekran, qadalgan oyoq | 7 | ✅ |
| 16 | `/student/waiting-room/:id` | `competition/lobby_screen` + `room_chat_sheet` + `invite_friends_sheet` | Y X | `info`, `participants`, `start`, `leave`, `invite`, `contact/list`, `/ws/quiz/sessions/{id}` | Kod kartasi, orbit, chat | 7 | ✅ |
| 17 | `/student/group` | `groups/groups_screen` | Y B X | `student/group/` | Grid 2–3 ustun | 8 | ✅ (mantiq; dizayn mobildagidek eski) |
| 18 | `/student/group/:id` | `groups/group_detail_screen` | Y B X | `detail-card`, `sessions`, `students-performance` | Ikki ustun | 8 | ✅ (mantiq; dizayn mobildagidek eski) |
| 19 | `/student/session-results/:id` | `groups/group_session_result_screen` | Y B X | `results`, `question-accuracy`, `leaderboard` | Ikki ustun | 8 | ✅ (mantiq; dizayn mobildagidek eski) |
| 20 | `/student/chat` | `chat/chats_screen` + `chat_room_screen` + `chat_info_screen` | Y B X | `/chats`, `/messages`, `/ws/chat` | Ro'yxat + suhbat ikki panel | 8 | ⏸️ Vaqtincha **o'chirilgan** (`lib/features.ts` dagi `CHAT_ENABLED`). Mantiq tuzatilgan, marshrut va tugmalar yashirilgan |
| 21 | `/login` | `auth/login_screen` | Y X | `auth/me` (POST) | Markazdagi karta, 460px | 6 | ✅ (mobil Registon'ga o'tkazmagan — brend va o'lik tugmalar tuzatildi) |
| 22 | `/register` | `auth/register_screen` | Y X M | `subject/list`, `auth/register` | 2 qadamli karta, 520px | 6 | ✅ (brend tuzatildi; dizayn mobil bilan bir xil) |
| 23 | `*` (404) | **yo'q — dizayn tizimi bilan** | — | — | O'quvchi uchun Registon, o'qituvchi uchun eski | 6 | ✅ |
| 24 | Qobiq (sidebar/header) | `shell/student_shell` | — | `auth/me`, `notifications/` | 4 tab + rail + sidebar | 1 | ✅ |
| 25 | Tokenlar + komponentlar | `core/theme`, `core/widgets/registon` | — | — | CSS variables + 15 komponent | 1 | ✅ |
| T1–T16 | O'qituvchi routelari (`/`, `/students`, `/classes`, `/quizzes`, `/live`, `/analytics`, `/leaderboard`, `/settings` va h.k.) | **mobil ekvivalenti yo'q** | — | — | — | — | ⛔ Z3 |

---

## 2. Mobilda bor, web'da yo'q

| Mobil ekran | Nima | Endpointlar | Qaror |
|---|---|---|---|
| `duel/duel_screen`, `duel_subject_sheet`, `duel_review_screen` | 1v1 Bellashuv | `duels/overview|subjects|history|{id}`, `/ws/duel` | ✅ Bajarildi (9-bosqich): `/student/duel`, `/student/duel/:subject`, `/student/duel/review/:id` |
| `mistakes/mistakes_screen`, `review_screen` | Xatolarim (takrorlash banki) | `mistakes/overview|review|{id}/answer` | ✅ Bajarildi (9-bosqich): `/student/mistakes`, `/student/mistakes/review` |
| `solution/*` (5 ta ekran) | Masala yechimi (rasmdan yechish) | `solve/*`, `questions/{id}/explanation` | ⛔ Qamrovdan tashqari (siz tanlagansiz) |
| `question_edit/question_edit_screen` | O'quvchi savolni tahrirlashi | `question/{id}/edit`, `update-correct-option`, `upload-image`, `delete-image` | ⬜ Web'da `StudentQuizDetailPage` ichida bor — 5-sahifa bilan birga |
| `common/splash_screen` | Ishga tushish ekrani | — | ⛔ Web'ga kerak emas |

---

## 3. Web va mobil logikasi farq qiladigan joylar

| # | Joy | Web hozir | Mobil | Qaror |
|---|---|---|---|---|
| L1 | Javob yuborish | `multiplayer/{id}/answer` | `sessions/{id}/answer` + yakunda `finish-single-player` ga barchasi | ✅ Bajarildi (mobil). Sabab: backend issue #7 — multiplayer varianti javoblarni saqlamaydi |
| L2 | PDF chegarasi | "Maksimal: 10 MB" | **5 MB** (`settings.MAX_PDF_SIZE`) | Mobil. Web foydalanuvchiga noto'g'ri chegara ko'rsatyapti |
| L3 | Kutish xonasi | "Ready" tugmasi + "Kick" bor | Ikkalasi ham **yo'q**; xona chati va reaksiyalar **bor** | ✅ Bajarildi (mobil). Socketga ulanishning o'zi tayyor qiladi |
| L4 | Quiz detali | `/teacher/quizzes/{id}/` chaqiradi | `/student/quizzes/{id}/` | Mobil — o'quvchi sahifasi o'qituvchi endpointini chaqirmasligi kerak |
| L5 | Asosiy sahifa | Statistika kartalari, gamifikatsiya | Yashirin (`CLAUDE.md` 1-qarori) | ✅ Bajarildi |
| L6 | Bildirishnoma nuqtasi | Doim qizil (soxta) | O'qilmagan soni, WS bilan | ✅ Bajarildi |
| L7 | Vaqt limiti | Oldindan tanlangan | **Vaqtsiz** standart | ✅ Bajarildi |
| L8 | WS manzili | `WEBSOCKET_BASE_URL` — `VITE_` prefiksi yo'q, doim `ws://127.0.0.1:8000` | `API_BASE_URL` dan hosil qilinadi | ⛔ Qamrovdan tashqari: faqat `teacher/QuizzesPage.tsx` da. O'quvchi fayllari `VITE_API_BASE_URL` dan hosil qiladi |
| L9 | Natija mavzulari | `topics` / `name` / `total` o'qilardi (hech qachon kelmaydi) | `topic_statistic` / `topic_name` / `total_questions` / `correct_answers` | ✅ Tuzatildi (4-bosqich) |
| L10 | WS bildirishnoma freymi | `frame.count` o'qilardi; backend `{type, data:{count}}` yuboradi | `data.count` | ✅ Tuzatildi (5-bosqich) |
| L11 | Mavzu (light/dark) | Har marshrut o'z `ThemeProvider` ini yaratardi, tanlov saqlanmasdi | `theme_mode` kalitida saqlanadi | ✅ Tuzatildi (5-bosqich, o'qituvchi sahifalari o'zgarmagan) |
| L12 | Guruh rangi | Xarita `VIOLET` ni bilmaydi va uni indigo qilardi | Katta-kichik harf farqlanmaydi, standart — ko'k | ✅ Tuzatildi (8-bosqich) |
| L13 | Sana formati | `Intl('uz-UZ', month:'long')` → "2026 M09 11" | `formatDateTime` / `formatDayMonth` | ✅ Tuzatildi (8-bosqich) |
| L14 | Sessiya natijasi | `DEFAULT_META` soxta raqamlar bilan ("Mathematics Test", 32 ishtirokchi, 71%) yuklanish paytida ko'rinardi; `totalQ` o'ylab topilgan | Soxta raqam yo'q | ✅ Tuzatildi (8-bosqich) |
| L15 | Chat | Ro'yxat soxta chatlardan urug'lanardi va xatoda ularga qaytardi; kontaktlar va guruh a'zolari butunlay soxta | Haqiqiy `/chats`, `/chats/{id}` a'zolari, `/users/contact/list/` | ✅ Tuzatildi (8-bosqich) |
| L16 | Savol aniqligi | Tartiblanmasdi | Savol raqami bo'yicha | ✅ Tuzatildi (8-bosqich) |
| L17 | Bellashuv natijasi | — | Teng hisobda g'alaba matni "0 ta savol ko'proq topdingiz" bo'lib chiqardi (mobilda ham shunday) | ✅ Webda tuzatildi: "Teng hisob, lekin siz oldinroq yetdingiz!" — **mobilda ham tuzatish kerak** |

---

## 4. Bosqichlar

| Bosqich | Mazmun | Holat |
|---|---|---|
| **1** | Tokenlar, shriftlar, qobiq (4 tab + rail + sidebar), 15 ta umumiy komponent | ✅ |
| **2** | Asosiy sahifa + Test ishlash sheet | ✅ |
| **3** | Test yaratish oqimi · Testlar ro'yxati · Test detali | ✅ |
| **4** | Test ishlash (play) · Test natijasi · Xatolar tahlili | ✅ |
| **5** | Natijalar + tafsilot/leaderboard · Statistika · Bildirishnomalar | ✅ |
| **6** | Profil · Profil tahriri · Do'stlar · Login/Register · 404 | ✅ |
| **7** | Musobaqa yaratish · Kutish xonasi (chat + reaksiyalar) | ✅ |
| **8** | Guruhlar · Guruh detali · Sessiya natijasi · Chat | ✅ (Z4: mantiq) |
| **9** | **Yangi:** 1v1 Bellashuv · Xatolarim | ✅ |

Har bosqich oxirida: `tsc` toza · konsol toza · 375/768/1440 da ko'rib chiqish · ikkala mavzu ·
jonli backend bilan oqimni o'tkazish · `PLAN.md` statusini yangilash.

---

## 4b. Ikki kishilik oqimlar

Ikki kishi kerak bo'lgan oqimlar.

| Oqim | Holat |
|---|---|
| 1v1 Bellashuv | ✅ **To'liq tekshirildi** (2026-12-19, ikki hisob: `shehroz` ↔ `donk`, 4 ta duel). Navbat → VS sahnasi → poyga → reaksiya → natija → javoblar. Quyida tafsiloti |
| Kutish xonasi | ⬜ Ikkinchi qatnashchi qo'shilishi, 3-2-1 sanog'i, `session_started` |
| Xatolar banki | ⬜ Javob berish (`{id}/answer/`) — hukm, jadval va yakun ekrani |
| Test ishlash | ⬜ Yakunlash (`finish-single-player`) |

**Bellashuv sinovi (6-duel, Matematika, 5:5).** Ikkita dev server (5174 va 5200 —
boshqa origin, boshqa `localStorage`) bilan ikki hisob bir vaqtda ochildi. Tasdiqlangan:
navbatga qo'shilish va `waiting` sonining o'sishi; `duel:matched` kelganda tanlangan
raqibning navbat ro'yxatida belgilanishi; har ikki tomonda o'yin boshlanishi; javobdan
keyin `duel:answer_result` (hisob, keyingi savol) va qarshi tomonda `duel:progress`;
yetakchilik o'zgarganda ikkala tomonda to'g'ri tost ("Siz oldindasiz" ↔ "Shehroz oldinga
o'tdi"); reaksiya almashinuvi va 10 soniyalik sovish; "Siz tugatdingiz" kutish holati;
`duel:finished` ikkala tomonda; natija, javoblar sahifasi va yangilangan hisob.

**Dizayn qayta qurildi (2026-12-19).** Siz "Bellashuv UI/UX design mobile bilan bir xil
bo'lmagan" dedingiz — haq edingiz: mobilning 17 ta duel vidjeti oddiy kartalarga
qisqartirilgan edi. To'rt ko'rinish mobildan qayta yozildi:

| Fayl | Mobil manbasi | Nima qaytarildi |
|---|---|---|
| `duel/stage.tsx` | `DuelStageColors`, `vs_background.dart` | 16 ta rang, nurli avatar, VS nishoni, radar, suzuvchi nuqtalar |
| `duel/SearchView.tsx` | `duel_search_view.dart` | Radar sweep, 3 halqa, "?" blip, QOIDALAR, 45 s dan keyin "jim" kartasi, navbat ro'yxati va tanlov chizig'i |
| `duel/VsView.tsx` | `duel_vs_view.dart` | PLAYER 01/02, diagonal zarba, chaqnash, to'lqin, za'faron sanoq halqasi |
| `duel/PlayView.tsx` | `battle/*.dart` (8 ta) | Toj va gradient halqa, ikki yo'lakcha, savol segmentlari, 15 s da qizil puls, variant holatlari, 5 ta izohli stiker |
| `duel/ResultView.tsx` | `duel_result_view.dart` | Aylanuvchi nurlar ustidagi nishon, konfetti, tojli hisob, arqon tortish chizig'i |

Tekshiruv (7–9-duellar): VS sahnasi ikkala tomonda ko'zgudek (har kim o'zida PLAYER 01);
g'alaba ekranida tilla kubok + konfetti, mag'lubiyatda turkuaz qalqon; reaksiya pufagi
("Olov" tugmasi → "Zo'r!" yorlig'i — mobilda ham shunday, ikki xil jadval).

**Tuzatildi:** VS sahnasidagi `translateX(±150%)` sahifani gorizontal surib yuborardi.
Flutter buni `Stack` ichida kesadi; web'da `overflow-hidden` qo'yildi
(`VsView.tsx:24`). Endi `scrollWidth - clientWidth === 0`.

---

## 5. Hal qilinmagan savollar

- **Z1** Tokenlar: Registon qoladimi?
- **Z2** Natija chegaralari: 3 pog'onami, 5 pog'onami?
- **Z3** O'qituvchi sahifalari qamrovdami?
- **S4** "Boshlash" tugmasini real hisobingizda sinaymizmi (sessiya yaratiladi), yoki bo'sh
  akkaunt berasizmi?
- **S5** Chat (20-sahifa) katta ish — mobilda 5 ta ekran va to'liq WS protokoli.
  8-bosqichda qoladimi yoki keyinroqqa suriladimi?
