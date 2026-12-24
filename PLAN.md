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

**2026-12-20 — kanvasdan uchinchi dalil.** `Statistika` artbordi **3 pog'ona** ishlatadi
va chegaralari **40 / 70**, o'rta pog'onaning nomi esa **"O'rta"**:

| Manba | Pog'onalar | Chegaralar |
|---|---|---|
| Topshiriq | 3 | — |
| Flutter (`gradeOf`) va hozirgi web | 5 | 40 / 60 / 80 / 90 |
| Kanvas (`Statistika`) | 3 | 40 / 70 |

`gradeOf` butun ilovada ishlatiladi (natija halqalari, sessiya natijasi, statistika),
shuning uchun bu bitta sahifaning emas, umumiy qaror.

**✅ HAL QILINDI (2026-12-20):** egasi **5 pog'onani qoldirishni** tanladi. `gradeOf` va
`STEPS` o'zgarmaydi; kanvasning 3 pog'onali shkalasi shu bitta joyda olinmaydi.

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

### Z6. Test yaratish: kanvas mobildan ustun qo'yildi

2026-12-20 da siz Test yaratish sahifasi uchun kanvasdagi artbordlarni ko'rsatdingiz va
**mobilga tegilmasin** dedingiz. Bu 1-qoidadan (har web sahifa mobil ekvivalentining
dizaynini oladi) ataylab chekinish: shu bitta sahifada web va mobil dizayni **farq
qiladi**. Mobil o'z holicha qoldi.

Z5 dagi tartib (mobil — hakam) qolgan ekranlar uchun kuchda.

Ranglar va shriftlar bo'yicha qaroringiz: kanvasning tuzilishi, bloklari va matnlari
olinadi, ranglar esa Registon tokenlaridan — shunda qorong'i mavzu ishlaydi va sahifa
boshqa ekranlardan ajralib qolmaydi.

---

---

## 1. Web sahifalar jadvali

Status: ✅ bajarildi · 🔨 qisman · ⬜ boshlanmagan · ⛔ qamrovdan tashqari

Holatlar ustunida har sahifa uchun kerakli holatlar: **Y** yuklanish · **B** bo'sh · **X** xato+qayta urinish · **M** muvaffaqiyat.

| # | Web sahifa (route) | Mos mobil ekran | Holatlar | Asosiy endpointlar | Web moslashtirish | Bosqich | Status |
|---|---|---|---|---|---|---|---|
| 1 | `/student` (index) | `home/home_screen` | Y B X | `analytics/subjects`, `sessions/me/history`, `mistakes/overview`, `analytics/overall/cards`, `duels/overview` | Bitta ustun, 960px | 2 | ✅ |
| 2 | — (modal) | `tests/start_test_sheet` + `quiz_picker_sheet` | Y B X M | `quizzes/list`, `sessions/{id}/start-single-player` | Bitta modal, ikki ko'rinish | 2 | ✅ |
| 3 | `/student/quiz/new` | `quiz_create/create_quiz_screen` | Y X M | `quiz-generator/pdf-jobs`, `quiz/generate`, `jobs/{id}`, `/ws/jobs/{id}/` | Drag&drop PDF | 3, 11 | ✅ (11-bosqichda **kanvas dizayniga** o'tkazildi — Z6) |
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
| 21 | `/login` | `auth/login_screen` | Y X | `auth/me` (POST) | Markazdagi ustun 460px | 6, 12 | ✅ (12-bosqichda **kanvas dizayniga** o'tkazildi — Z6) |
| 22 | `/register` | `auth/register_screen` | Y X M | `subject/list`, `auth/register` | 3 qadam, ustun 460px | 6, 12 | ✅ (12-bosqichda **kanvas dizayniga** o'tkazildi — Z6) |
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
| `question_edit/question_edit_screen` | O'quvchi savolni tahrirlashi | `question/{id}/edit`, `update-correct-option`, `upload-image`, `delete-image` | ✅ Bajarildi (10-bosqich): `/student/questions/:id/edit` |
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
| **10** | **Yangi:** Savolni tahrirlash (buzuq havola yopildi) | ✅ |
| **11** | Test yaratish — kanvas dizayniga o'tkazish (faqat web) | ✅ |
| **12** | Qolgan sahifalarni kanvas dizayniga o'tkazish | 🔨 Kirish ✅ · Ro'yxat ✅ · Asosiy ✅ · Natijalar ✅ · Bildirishnomalar ✅ · Statistika ✅ · Test natijasi ✅ · Xatolar tahlili ✅ · Kutish xonasi ✅ · Musobaqa yaratish ✅ · Test ishlash ✅ · Savol tahriri ✅ |

Har bosqich oxirida: `tsc` toza · konsol toza · 375/768/1440 da ko'rib chiqish · ikkala mavzu ·
jonli backend bilan oqimni o'tkazish · `PLAN.md` statusini yangilash.

---

## 4b. Ikki kishilik oqimlar

Ikki kishi kerak bo'lgan oqimlar.

| Oqim | Holat |
|---|---|
| 1v1 Bellashuv | ✅ **To'liq tekshirildi** (2026-12-19, ikki hisob: `shehroz` ↔ `donk`, 4 ta duel). Navbat → VS sahnasi → poyga → reaksiya → natija → javoblar. Quyida tafsiloti |
| Kutish xonasi | ✅ **To'liq tekshirildi** (2026-12-20, `shehroz` ↔ `donk`, sessiya 143). Quyida tafsiloti |
| Xatolar banki | ✅ Tekshirildi (2026-12-20): `POST mistakes/{id}/answer/` — xato va to'g'ri javob tarmoqlari |
| Test ishlash | ✅ Tekshirildi (2026-12-20): `finish-single-player` → natija sahifasi, mavzular tahlili (L9) |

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

**Kutish xonasi sinovi (sessiya 143, kod `QM585S`).** Ikkita dev server (5174 va 5200)
bilan ikki hisob bir vaqtda ochildi. Tasdiqlangan:

| Qadam | Natija |
|---|---|
| Xona yaratish | `multiplayer/create` → kod `QM585S`, "1/1 tayyor", Boshlash o'chiq ("Kamida 2 kishi kerak") |
| Kod bilan qo'shilish | `multiplayer/join` → ikkinchi hisob xonada |
| Jonli yangilanish | Ikkala tomonda darhol "2/2 tayyor"; egada "DQ Donyor · Tayyor", qo'shilganida "Shehroz · Xona egasi" va toj |
| Xona chati | `donk` yozdi → egada "Donyor Qayumov: Salom! Tayyorman" va o'qilmagan belgisi "1" |
| Boshlash | Egada tugma "Boshlash — hamma tayyor" ga aylandi |
| 3-2-1 sanog'i | Ikkala tomonda "BELLASHUV BOSHLANMOQDA" halqasi, sinxron |
| `session_started` | Ikkalasi ham `/student/test-taking/143` ga o'tdi, bir xil savol va bir xil taymer (29:53) |

**Topilgan backend nuqsoni (frontend emas).** Kutish xonasida qo'shilgan o'quvchi
"Fizika · **0 ta savol**" ko'radi, xona egasi esa "5 ta savol". Bitta endpoint, ikki xil
javob:

```
GET /api/v1/student/sessions/multiplayer/143/info/
  xona egasi  → "questions_count": 5
  qo'shilgan  → "questions_count": 0
```

Sababi: `get_multiplayer_player_quiz_info` → `get_single_player_quiz_info`
(`quiz_session.py:711`) savollarni `question_repo.list_with_details` bilan oladi, u esa
`Question.quiz.has(user_id=user_id)` sharti bilan **faqat o'sha o'quvchining o'z
testidagi** savollarni qaytaradi (`question_repo.py:31`). Boshqa birovning testiga
qo'shilganda ro'yxat bo'sh chiqadi va `len(questions)` → 0.

Yonidagi `list_quiz_session_questions` (`question_repo.py:41`) da bu shart yo'q —
ko'p o'yinchili yo'l uchun o'sha kerak. Test ishlash ekrani boshqa endpointdan oladi,
shuning uchun o'yin o'zi to'g'ri ishlaydi.

Frontend kelgan raqamni ko'rsatadi; soxta son qo'yilmadi.

---

## 4c. Savolni tahrirlash (10-bosqich, 2026-12-20)

**Nega kerak bo'ldi.** 3-bosqichda `QuizDetailPage` ning "Tahrirlash" tugmasi
`/student/questions/:id/edit` ga yuborardi, lekin bunday route yo'q edi — o'quvchi o'z
testidagi savolni tahrirlamoqchi bo'lsa 404 ga tushardi. Mobilda bu ekran to'liq bor.

**Manba:** `question_edit/presentation/question_edit_screen.dart` va uning to'rtta vidjeti,
`data/question_edit_repository.dart`, `domain/question_patch.dart`.

| Web fayl | Nima |
|---|---|
| `questionEdit/api.ts` | `QuestionPatch` farqi, `formOf`, `validateForm`, to'rtta so'rov, backend `detail` larining o'zbekcha tarjimasi |
| `questionEdit/EditCard.tsx` | Raqamli qadam kartasi |
| `questionEdit/QuestionTextCard.tsx` | Matn, `$…$` belgilanishi, 6 ta formula tugmasi, jonli ko'rinish |
| `questionEdit/MetaCards.tsx` | Mavzu + uch pog'onali qiyinlik; to'g'ri javob (variant matni qulflangan) |
| `questionEdit/ImagesCard.tsx` | Rasmlar, o'chirish, qo'shish |
| `questionEdit/QuestionEditPage.tsx` | Sarlavha, holat belgisi, tablar/ikki ustun, saqlash paneli, chiqish ogohlantirishi |

**Web moslashtirishlari (mobildan ataylab farq qiladi):**

1. **Tab qobig'idan tashqarida.** Avval route `StudentLayout` ichida edi: pastdagi tab
   paneli saqlash tugmasini yopib qo'yardi, bundan ham yomoni — tab bosilsa saqlanmagan
   o'zgarish ogohlantirishi chetlab o'tilardi. Mobilda ham bu ekran o'z `Scaffold` ida,
   tabsiz. Endi `/student/questions/:id/edit` — butun ekranli sahifa.
2. **Matn belgilanishi.** Flutterda `TextEditingController.buildTextSpan` matnning ichini
   bo'yaydi; `<textarea>` buni qila olmaydi. Matn shaffof yoziladi, ortida aynan o'sha
   o'lchamdagi qatlam bo'yalgan nusxani chizadi.
3. **Rasm qo'shish.** Mobilda ikkita katak — galereya va kamera. Brauzerda kamera alohida
   manba emas: bitta katak qoldi, u bosilganda fayl tanlanadi yoki ustiga tashlab
   bo'ladi; kameradagi katakning izohi shu yerga ko'chdi.
4. **Fayl nomi tozalanadi.** Backend nomni o'zgartirmasdan `media/image/{savol}/` ichiga
   yozadi (`question_service.py:28`), shuning uchun yo'l bo'laklari va g'alati belgilar
   olib tashlanadi: `../../ham yomon nom.PNG` → `ham_yomon_nom.PNG`.

**Tahrirlash paytida topilgan va tuzatilgan nuqson.** Rasm qo'shilganda yoki o'chirilganda
savol qayta o'qilardi va butun tahrirchi almashardi — o'quvchining **saqlanmagan matni
yo'qolardi**. Mobilda `ref.invalidate` eski ma'lumotni ekranda qoldiradi
(`skipLoadingOnRefresh`); web'da ham endi yangilanish yuklanish ekraniga o'tmaydi.

**Tekshiruv.** Backend (8000-port) bu seansda ishlamagani uchun sahifa brauzerda `fetch`
o'ralgan holda sinaldi: 420 va 1280 kengligida, ikkala mavzuda. Tasdiqlangan: formula
tugmasi `$\sqrt{}$` ni to'g'ri joyga qo'yadi va kursorni 103-belgiga qo'yadi; holat
belgisi va saqlash paneli uch holatda; saqlashda **faqat o'zgargan maydon** ketadi
(`{question_text, difficulty}` — `topic` tegilmagani uchun yo'q), keyin
`update-correct-option`; rasm o'chirish tasdig'i va hisoblagich 1/2 → 0/2; yuklashda
`FormData[image]` tozalangan nom bilan; chiqish ogohlantirishi.

⬜ **Qolgan:** jonli backend bilan bir marta o'tkazish (so'rovlar haqiqiy javob bilan).

---

## 4d. O'lik kodni tozalash (2026-12-20)

Migratsiya tugagach hech qayerdan chaqirilmay qolgan fayllar o'chirildi — jami **13 fayl,
6 906 qator**. Hammasi git tarixida qoladi.

| Fayl | Qator | Nima uchun o'lik |
|---|---|---|
| `student/StudentQuizDetailPage.tsx` | 2 179 | `tests/QuizDetailPage.tsx` almashtirgan (3-bosqich) |
| `student/StudentTestTakingPage.tsx` | 1 725 | `play/PlayPage.tsx` almashtirgan (4-bosqich) |
| `student/InviteFriendsModal.tsx` | 521 | Kutish xonasining o'z paneli (7-bosqich) |
| `components/AddFriendModal.tsx` | 651 | `friends/StudentFriendsPage.tsx` (6-bosqich) |
| `components/CreateQuizModal.tsx` | 597 | `quizCreate/CreateQuizPage.tsx` (3-bosqich) |
| `components/AIRecommendations.tsx` | 474 | `stats/AdviceBlock.tsx` (5-bosqich) |
| `components/RecentActivity.tsx` | 240 | Asosiy sahifaning tarix bo'limi (2-bosqich) |
| `components/WeakTopics.tsx` | 154 | `stats/SubjectCards.tsx` (5-bosqich) |
| `components/QuickActions.tsx` | 143 | Asosiy sahifaning o'z tugmalari (2-bosqich) |
| `components/LogoutModal.tsx` | 76 | Profil sahifasidagi tasdiq (6-bosqich) |
| `components/ErrorBoundary.tsx` | 80 | `ErrorPage.tsx` dagi `RouteErrorBoundary` (6-bosqich) |
| `components/figma/ImageWithFallback.tsx` | 27 | Figma qoldig'i, hech kim chaqirmagan |
| `data/studentQuizzes.ts` | 217 | Soxta testlar ro'yxati |

**O'chirishdan oldin tekshirilgani.** Eski fayllardagi 14 ta endpoint yangi kod bilan
solishtirildi: oltitasi topilmagandek ko'rindi, lekin hammasi yangi kodda `BASE`
konstantasi orqali yozilgan ekan (`play/api.ts`, `competition/api.ts`). Yagona haqiqiy
farq — `multiplayer/{id}/answer`, u L1 qarori bilan ataylab `sessions/{id}/answer` ga
almashtirilgan. Ya'ni hech qanday imkoniyat yo'qolmadi.

**Qoldirilganlari (ataylab):**

- `components/ui/*` — 38 fayl, ~4 400 qator shadcn/ui to'plami. Bu vendor kutubxona:
  hozir ishlatilmasa ham, keyin komponent kerak bo'lganda joyida turgani ma'qul.
- `src/imports/pasted_text/*` — 10 fayl, ~1 240 qator Figma pastasi. Hech qachon
  ulanmagan; o'chirish mumkin, lekin shoshilinch emas.

**Tuzatilgan noto'g'ri baho.** `components/ErrorBoundary.tsx` dastlab "ulanmagan xato
tutqichi" deb baholangandi. Aslida router ildizida xato chegarasi allaqachon bor
(`routes.tsx:173` → `ThemedRouteError` → `ErrorPage.tsx` dagi `RouteErrorBoundary`), va u
6-bosqichda Registon dizayniga o'tkazilgan. Eski faylni ulash yangi xato sahifasini eski
palitradagisiga almashtirar edi — shuning uchun ulanmadi, o'chirildi.

---

## 4e. Test yaratish — kanvas dizayni (11-bosqich, 2026-12-20)

**Manba:** kanvasdagi `TestYaratish`, `PdfYuklash` (+ `PdfTanlangan`, `PdfXato`),
`PdfJarayon` (+ `PdfJarayonAI`, `PdfTayyor`), `MavzudanTest` (+ `MavzudanTestYozilgan`).

| Web fayl | Nima |
|---|---|
| `quizCreate/MethodStep.tsx` | "Nimadan boshlaymiz?" — turkuaz PDF kartasi (qog'oz dastasi, halqalar, ikki belgi) va za'faron Mavzudan kartasi (beshta qiya plitka), pastda "Testlarim" eslatmasi |
| `quizCreate/CreateChrome.tsx` | Qadam chizig'i, sarlavha bloki, yulduzcha nishoni, pastdagi qadalgan tugma |
| `quizCreate/PdfStep.tsx` | Uzuq ramkali maydon (suzuvchi qog'oz), talab kartalari, fayl kartasi va tekshiruv qatorlari |
| `quizCreate/TopicStep.tsx` | 1·FAN qatori va fan ro'yxati, 2·MAVZU maydoni, 3·SAVOLLAR SONI (yirik raqam, −/+, 10/20/30/50) |
| `quizCreate/JobProgress.tsx` | Gradient panel: PDF → AI yadrosi → savol kartalari sahnasi, foiz, chiziq, bosqichlar ro'yxati |
| `styles/registon.css` | Sakkizta animatsiya (`make-float`, `make-scan`, `make-flow`, `make-glow`, `make-spin`, `make-card`, `make-shine`) va `prefers-reduced-motion` bloki |

**Mantiq tegilmadi.** `startPdfJob` / `startAiJob` / `useJob`, 5 MB chegarasi, 5–50 oralig'i,
qadamlar tartibi va orqaga qaytish — hammasi avvalgidek.

**Dizayndan ataylab olinmagan uchta narsa** (ularni qo'yish uchun yangi mantiq kerak edi):

1. **"18 bet · matn o'qildi"** va yuklashdan oldingi tekshiruv qatorlari — backend faylni
   yuborishdan oldin tekshirmaydi, bet sonini ham bermaydi. Buni bilish uchun PDF'ni
   brauzerda parslash kerak bo'lardi. Faqat bilinadigani qoldi: nomi va hajmi.
2. **"AI 7 / 20 savol tuzdi"** — backend har savol haqida xabar bermaydi va PDF ishida
   savol soni oldindan noma'lum. Bosqich haqiqiy `progress` dan chiqariladi, ishlayotgan
   bosqich ostida esa backendning o'z `message` i turadi.
3. **"2.4 MB · 65% yuborildi"** — `fetch` yuklash foizini bermaydi (XHR kerak bo'lardi).
4. **Mavzu takliflari chiplari** — kanvasda har fan uchun qo'lda yozilgan matnlar edi;
   backenddan sakkizta fan keladi, ular uchun matnlarni o'ylab topish kerak bo'lardi.

**Fan tanlagichi** kanvasda to'rtta fanni navbat bilan almashtiradi; bu yerda fanlar
`subject/list` dan keladi, shuning uchun qator bosilganda ro'yxat ochiladi.

**Qadalgan tugma — kutilmagan xulosa.** Kanvasda tugma 390x844 ramkaning pastiga
qadalgan. Avval `position: sticky; bottom: 0` qo'yildi, keyin tab paneli ostida qolmasin
deb `bottom: 58px` ga ko'tarildi. Jonli o'lchov esa boshqa narsani ko'rsatdi:
`StudentLayout` dagi `main` ga `overflow-auto` qo'yilgan bo'lsa-da, **balandligi
cheklanmagan** — u kontent bilan birga o'sadi (o'lchovda `main` 810px, ota-element
890px, oyna 600px) va hech qachon skroll qilmaydi; sahifani oyna skroll qiladi.

Demak `sticky` bu yerda **hech qachon ishlamaydi**: u eng yaqin skroll idishiga
(`main`) nisbatan hisoblanadi, u esa to'lib ketmaydi. `fixed` qilinsa keng ekranda yon
panel ustiga chiqib ketardi, `main` ning balandligini cheklash esa butun o'quvchi
qobig'iga tegish degani.

Shuning uchun tugma oddiy oqimda qoldirildi: `.make-bar` faqat `margin-top: auto`
beradi — joy bo'lsa pastga tushadi, kalta ekranda kontentdan keyin keladi. Bu kanvasdan
chekinish, lekin qobiqni buzmaydigan yagona yo'l.

**Tekshiruv (2026-12-20, jonli backend):**

| Nima | Natija |
|---|---|
| Tanlov ekrani · 420px · qorong'i | ✅ |
| PDF — bo'sh (drop-zona, talab kartalari) | ✅ |
| PDF — fayl tanlangan (yashil karta, tekshiruv qatori) | ✅ |
| PDF — 7 MB fayl (qizil karta, "Hajmi 7.0 MB — 5 MB dan katta", tugma o'chiq) | ✅ |
| Mavzudan — fan ro'yxati (8 ta haqiqiy fan, rangli belgilar), mavzu maydoni, 5–50 hisoblagich, presetlar | ✅ |
| Jarayon — jonli AI ishi: 65% → 100%, bosqichlar, ishlayotgan bosqich ostida backendning `message` i ("AI savollar yaratmoqda... (1/3)") | ✅ |
| Tugash holati — yashil panel, uchala bosqich "Tayyor", "Testni ochish" → test 147 ochildi | ✅ |
| Yorug' mavzu · 330px | ✅ |
| Keng ekran 1180px — gorizontal overflow yo'q, kontent 720px, tab paneli yashiringan | ✅ |
| Tugma tab panelidan yuqorida (420x900: tugma 816, panel 841) | ✅ |

---

## 4f. Qolgan sahifalar — kanvas dizayni (12-bosqich, 2026-12-20)

Z6 dagi qaror butun ilovaga tarqatildi: kanvasdagi artbordlar bor sahifalar web'da
o'shanga o'tkaziladi, mobil tegilmaydi. Shu bilan 1-qoida ("har web sahifa mobil
ekvivalentining dizaynini oladi") amalda teskarisiga aylanadi — bu siz tanlagan yo'l.

Tartib: Kirish/Ro'yxat → Asosiy → Natijalar/Statistika/Bildirishnomalar → Test natijasi/
Xatolar tahlili → Kutish xonasi/Musobaqa → Test ishlash va savol turlari → Savol tahriri.

### Kirish ✅

**Manba:** `Kirish`, `KirishXato`, `KirishYuklanmoqda`.

| Fayl | Nima |
|---|---|
| `common/AuthHero.tsx` | 318px turkuaz panel: pastki burchaklari yumaloq, za'faron yorug'lik va ikki halqa, "edunova" yozuvi, mavzu almashtirgich, to'rtta suzuvchi stiker (x²+y², kitob, A+, "To'g'ri!"), pastda salomlashuv |
| `common/LoginPage.tsx` | Xato banneri (silkinish bilan), belgili ikki maydon, ko'z tugmasi, za'faron tugma (bo'sh bo'lsa uzuq ramka va strelka o'rniga maslahat), pastda ro'yxatga yo'l |
| `styles/registon.css` | `auth-hover` (stikerlar), `auth-shake` (xato) + `prefers-reduced-motion` |

**Mantiq o'zgarmadi:** `POST /api/v1/auth/me/`, `x-www-form-urlencoded`,
`grant_type=password`, so'ng `persistAuthSession` → `clearCurrentUserCache` → rolga mos
sahifa.

**Bitta qo'shimcha.** Backend xatoni inglizcha qaytaradi ("Invalid credentials"),
kanvasda esa o'zbekcha matn turibdi. Tanilgan to'rtta xabar o'giriladi, qolganlari o'z
holicha ko'rsatiladi — o'ylab topilgan matn qo'yilmaydi.

**Tekshiruv (330px, jonli backend):** bo'sh holat (uzuq ramkali tugma, "Ikkala maydonni
to'ldiring") ✅ · xato holati (qizil banner, qizil maydon ramkalari va belgilari,
"Foydalanuvchi nomi yoki parol noto'g'ri") ✅ · yorug' mavzu ✅.

### Ro'yxatdan o'tish ✅

**Manba:** `Royxat`, `RoyxatXato`, `RoyxatTayyor`, `RoyxatFanlar`, `RoyxatFanlarTanlangan`.

| Fayl | Nima |
|---|---|
| `common/RegisterSteps.tsx` | Turkuaz hero (orqaga tugmasi, suzuvchi qalpoq, qadamlar chizig'i), maydon va parol qutilari, 8 ustunchali parol o'lchagich, qoida yorlig'i, fanlar panjarasi va sanoq |
| `common/RegisterPage.tsx` | Uch qadam, tekshiruvlar, so'rovlar va muvaffaqiyat ekrani |

**Kanvasdan farq — rol qadami saqlandi.** Kanvasda ikki qadam bor va rol tanlash yo'q:
u faqat o'quvchi uchun chizilgan ("O'quvchi hisobini yarating"). Ilovada o'qituvchi
ham shu sahifadan ro'yxatdan o'tadi, uni olib tashlash imkoniyatni yo'q qilardi
(2-qoida). Shuning uchun qadamlar uchta: **1) ma'lumotlar 2) rol 3) fanlar**, va rol
kartalari kanvas uslubida chizildi. Kerakli fanlar soni ham avvalgidek: o'quvchiga 2 ta,
o'qituvchiga 1 ta.

**Yana ikki farq.** Kanvasda parolni tasdiqlash maydoni yo'q — ilovada bor va
tekshiriladi, shuning uchun qoldirildi. Kanvasda foydalanuvchi nomi uchun uchta qoida
yorlig'i bor ("kichik harflar", "raqamlar", "_ belgisi"), lekin `validateStep1` faqat
bo'sh joyni tekshiradi — ko'rsatilmaydigan qoidani va'da qilmaslik uchun bitta yorliq
qoldirildi.

**Mantiq o'zgarmadi:** `GET /api/v1/subject/list/`, `validateStep1` ning barcha
qoidalari, `POST /api/v1/auth/register/` ning tanasi (`subjects: [{id}]`, `role`) va
muvaffaqiyatdan keyin 1600 ms dan so'ng `/login` ga o'tish.

**Tuzatilgan nuqson.** Ism/Familiya panjarasi `1fr 1fr` edi; ichidagi `<input>` o'z
eng kichik kengligini yo'lakka majburlagani uchun u `200px 200px` ga aylanib, 330px
ekranda **102px gorizontal overflow** bergan. `repeat(2, minmax(0, 1fr))` qilindi —
endi 0. Qalpoq stikeri sarlavha ustiga tushmasligi uchun sarlavhaga o'ng tomondan joy
qo'shildi.

**Tekshiruv (330px, qorong'i, jonli backend):** bo'sh forma — beshta maydon xatosi
qizil ramka va belgilar bilan ✅ · bo'sh joyli nom — qizil "✗ bo'sh joysiz" yorlig'i va
"Masalan: ali_valiyev" maslahati ✅ · qisqa parol — 6/8 za'faron ustunchalar ✅ ·
2-qadam: rol kartalari, 1-qadam yashil belgi ✅ · 3-qadam: 8 ta fan backenddan, tanlash
belgilari, "2 ta tanlandi — zo'r!", "Tozalash", CTA "Ro'yxatdan o'tish" ga aylanishi ✅.

⬜ **Yakuniy `POST /auth/register/` yuborilmadi** — u haqiqiy hisob yaratadi. Sinov
hisobi kerak bo'lsa aytilsin.

### Asosiy sahifa ✅ (bitta savol ochiq)

**Manba:** `Main`.

Sahifa 2-bosqichda allaqachon shu kanvasga qarab qurilgan edi, shuning uchun uchta
aniq o'zgarish qilindi:

| Nima | Oldin | Endi |
|---|---|---|
| Hero | radius 16, ichki 14/16, sarlavha 21px | radius 22, ichki 20, sarlavha 24px — kanvasdagidek |
| Xatolarim | "Testlar bilan ishlash" ro'yxatining bir qatori | **Alohida karta**: qizil belgili kvadrat, izoh va yirik qizil raqam |
| Bellashish | bitta kartada ikki qator | **Ikki ustunli panjara**: chapda turkuaz ramkali "Bellashuv", o'ngda "Musobaqa" |

**Kanvasdan olinmaganlar:**

1. **Ketma-ketlik va kunlik maqsad kartasi** ("5 kun ketma-ket", "Bugungi maqsad 12 / 20
   savol"). Ikki sabab: (a) API'da bunday ma'lumot yo'q — `home/api.ts` faqat fanlar,
   tugallanmagan sessiyalar, xatolar, urinishlar va bellashuvni biladi; (b) mobil
   `CLAUDE.md` ning 1-qarori gamifikatsiyani (XP, **streak**, daraja, yutuqlar, reyting)
   ataylab yashiradi va o'zgartirishdan oldin egadan so'rashni talab qiladi.
   **Savol ochiq.**
2. **"20 savol · 10 daqiqa"** qatori — `duels/overview` savol sonini ham, vaqtni ham
   bermaydi; qo'lda yozilsa server sozlamasi sahifaga qotib qolardi.
3. **"Masala yechish"** — `solution/*` qamrovdan tashqari (2-jadval).
4. **Sahifa tepasidagi sarlavha** — kanvasda `edunova` va ikkita tugma bor, ilovada
   ularni qobiq (`TopNavigation`) chizadi, takrorlanmasin.

**Saqlab qolingan:** "Fanlarim" bo'limi — kanvasda yo'q, lekin haqiqiy ma'lumotga
tayanadi va testga kirishning asosiy yo'li (`CLAUDE.md` 1-qarorida shunday yozilgan).

**Tuzatilgan nuqson.** Bellashish kartalariga belgi qo'shgandim va 330px da sarlavhalar
"Bell…", "Musob…" bo'lib kesilgan edi. Kanvasda bu kartalarda belgi yo'q — olib
tashlandi, sarlavha o'z qatoriga chiqdi.

**Tekshiruv (330px, qorong'i, `donk` hisobi):** hero, ikki ustunli Bellashish, to'liq
sarlavhalar, gorizontal overflow 0 ✅.
⬜ **Xatolarim kartasi ko'rilmadi** — `donk` da xato yo'q (0 ta). `shehroz` da 108 ta
bor, u kirgach ko'rinadi.

### Natijalar ✅

**Manba:** `Natijalar`. Sahifa 5-bosqichda mobildan qurilgan va kanvas bilan deyarli
bir xil chiqqan: turkuaz uch raqamli karta, uchta tartib yorlig'i, sana bo'yicha
guruhlar, halqali ball, fan belgisi va musobaqa o'rni. Shuning uchun faqat o'lchamlar
kanvasga tenglashtirildi (karta radiusi 22, yorliqlar yo'lakchasi 14/10, yorliq matni
13px/700).

**Tuzatilgan nuqson:** 330px da "O'rtacha ball" yorlig'i `truncate` sababli
"O'rtacha ..." bo'lib kesilardi. Kanvasdagidek 12px qilindi va ikki qatorga sig'adi.

**Tekshiruv (330px, qorong'i, `donk`):** uch raqamli karta to'liq yorliqlar bilan,
tartib yorlig'i, "Bugun · 1 ta test" guruhi, halqa va musobaqa nishoni ✅.

### Bildirishnomalar ✅

**Manba:** `Bildirishnomalar`. Karta allaqachon kanvasdagidek edi — o'qilmagan nuqtasi,
tur belgisi, medal qatori, punktir kodli quti, qabul/rad tugmalari va "Ko'rish".
`NotificationTile` izohida backendda rad etish va o'chirish endpointi yo'qligi, bu
ikkalasi faqat mahalliy ekani allaqachon yozilgan — backend tekshiruvi buni tasdiqladi:
`notification.py` da faqat `GET /`, `PATCH /{id}/read/` va `PATCH /read-all/` bor.

**Tuzatilgan nuqson:** to'rtta filtr yorlig'i 330px da kesilardi ("Musoba…",
"Takrorl…"). 12.5px/700 qilindi — to'rttasi ham to'liq sig'adi.

⬜ **Kartalarning o'zi ko'rilmadi** — `donk` da bildirishnoma yo'q.

### Statistika ✅

**Manba:** `Statistika`. Sahifa 5-bosqichda qurilgan va kanvasning har bir bo'lagi
allaqachon bor ekan: 96px za'faron halqa (ichida foiz va "o'rtacha", chetida keyingi
daraja belgisi), baho yorlig'i, "N ta savoldan M tasi to'g'ri", "Keyingi daraja: … · N%",
"ketma-ket ~N ta to'g'ri", pog'ona shkalasi, uchta chip (Sessiya / To'g'ri javob / Fan),
"Haftalik faollik" ustunli diagrammasi, "Fanlar bo'yicha" va "AI tavsiyasi".

**Tuzatilgan nuqson:** chipdagi "To'g'ri javob" uchdan bir ustunga sig'may
"To'g'ri jav…" bo'lib kesilardi — `truncate` olib tashlandi, ikki qatorga tushadi.

**Pog'onalar sxemasi (Z2) — ✅ hal qilindi:** egasi 5 pog'onani qoldirdi, kanvasning
3 pog'onali varianti olinmadi.

**Tekshiruv (330px, qorong'i):** `donk` da tugallangan test yo'q, shuning uchun javoblar
vaqtincha o'ralib sinaldi (o'rtacha 30%, 215/65, 3 fan). Halqa, baho yorlig'i, shkala,
chiplar, haftalik diagramma va fanlar ro'yxati — hammasi kanvasdagidek ✅.

### Test natijasi ✅

**Manba:** `TestNatijasi`. Sahifa 4-bosqichda qurilgan va kanvasning bo'laklari joyida
edi: 112px halqa, baho yorlig'i, "N ta savoldan M tasi to'g'ri", maslahat qatori, uch
rangli bo'lingan chiziq, to'rtta ko'rsatkich, "Xatolar tahlili" tugmasi sonli nishon
bilan, "Mavzular tahlili" (Barchasi / Kuchsiz) va tavsiya bloki.

**Tuzatilgan nuqson:** to'rtta ko'rsatkich 330px da kesilardi — "To'…", "Ja…" va vaqt
"0…". Kanvasdagidek ustun shaklida qoldi, lekin yorliq 12px bo'lib ikki qatorga
tushadigan, raqam 18px qilindi. Endi "3 To'g'ri · 5 Xato · 2 Javobsiz · 00:48 Vaqt"
to'liq ko'rinadi.

### Xatolar tahlili ✅

**Manba:** `XatolarTahlili`. Deyarli aynan mos edi: orqaga + sarlavha + xarita tugmasi,
uchta sonli yorliq, "Savol N / M" turkuaz raqam bilan, holat nishoni, fan va qiyinlik
chiplari, variantlar (qizil "Sizning javobingiz" ✗, yashil "To'g'ri javob" ✓, qolganlari
bo'sh doira) va Oldingi / Keyingi.

**Tuzatilgan nuqson:** birinchi yorliq "Barch…" bo'lib kesilardi — yorliq 13px, soni
12px qilindi (kanvasdagi o'lchamlar). Endi uchalasi ham to'liq.

**Tekshiruv (330px, qorong'i, jonli backend).** `donk` hisobida 89-test (10 savol,
tizim testi) ishlandi: 8 ta javob, 2 tasi ataylab javobsiz → natija 30%, 3 to'g'ri,
5 xato, 2 javobsiz. Ikkala sahifa ham haqiqiy ma'lumot bilan ko'rildi ✅.

**Yo'l-yo'lakay tasdiq:** tizim testi (`is_update: false`) muammosiz boshlandi va
ishladi — ya'ni `start_single_player_quiz` dagi egalik filtri (4b dagi ochiq backend
masalasi) o'yinga ta'sir qilmaydi, chunki savollar boshqa endpointdan (`/questions/`)
olinadi. Nuqson yashirin holicha qolyapti.

### Oxirgi to'rttasi (2026-12-23)

Kanvas 20-dekabrdan keyin yangilangan (yangi versiya), shuning uchun to'rtta artbord
qaytadan o'qildi va kod bilan solishtirildi.

| Sahifa | Natija |
|---|---|
| **Kutish xonasi** (`Lobby`) | Tuzilishi mos — xona kartasi, kod, orbit, "N/N tayyor" halqasi, chat, sanoq. 20-dekabrda ikki hisob bilan jonli tekshirilgan |
| **Musobaqa yaratish** (`MusobaqaYaratish`) | Mos — tanlangan test kartasi, ISHTIROKCHILAR va DAVOMIYLIK bloklari, presetlar, pastdagi xulosa qatori |
| **Test ishlash** (`TestIshlash`) | Mos — "Savol N / M", "Vaqtsiz" chipi, xarita va yakunlash tugmalari, progress chizig'i (`PlayPage.tsx:330`), javob berilganda "Keyingi" ning za'faronga o'tishi (`PlayPage.tsx:306`) |
| **Savol tahriri** (`SavolTahrir`) | Mos — mobil `question_edit_screen.dart` ning o'zi shu kanvasdan qurilgan ekan |

**Yagona to'qnashuv — `Lobby` dagi XP qatori.** Artbordda pastki panelda daraja va XP
bor: turkuaz "7" plitkasi, "Siz · 7-daraja", "340 / 500 XP" va 68% chiziq. Ikki sabab
bilan qo'yilmadi: (a) API'da daraja ham, XP ham yo'q; (b) `CLAUDE.md` ning 1-qarori
gamifikatsiyani — **XP, streak, daraja, yutuqlar, reyting** — ataylab yashiradi va
o'zgartirishdan oldin egadan so'rashni talab qiladi. Asosiy sahifadagi ketma-ketlik
kartasi bilan bir xil savol.

**Tuzatilgan nuqson — Savol tahriri sarlavhasi.** 330px da "Savolni t…" bo'lib
kesilardi: qator 298px, kerak 347px (orqaga 44 + sarlavha 175 + holat yorlig'i 104).
Ikki o'zgarish: sarlavha kanvasdagidek 22px dan **19px** ga tushirildi, va 380px dan
tor ekranda holat yorlig'ining **so'zlari** yashiriladi (`.edit-status-label`) —
rangli nuqta qoladi, matn `aria-label` da va pastdagi saqlash panelida saqlanadi.
Tekshirildi: 330px da sahifada **bitta ham kesilgan matn yo'q**, overflow 0.

⬜ **Eslatma:** kanvasning yangi versiyasida avval tugatilgan 8 ta sahifaning
artbordlari ham o'zgargan bo'lishi mumkin — ular qayta solishtirilmadi.

---

## 5. Hal qilinmagan savollar

- **Z1** Tokenlar: Registon qoladimi?
- ~~**Z2** Natija chegaralari~~ — ✅ 5 pog'ona qoldirildi (2026-12-20)
- **Z3** O'qituvchi sahifalari qamrovdami?
- **S4** "Boshlash" tugmasini real hisobingizda sinaymizmi (sessiya yaratiladi), yoki bo'sh
  akkaunt berasizmi?
- **S5** Chat (20-sahifa) katta ish — mobilda 5 ta ekran va to'liq WS protokoli.
  8-bosqichda qoladimi yoki keyinroqqa suriladimi?

---

## 6. Mobil bilan sinxronlash (2026-12-23)

Manba yana **mobil** (kanvas ikkinchi darajali). Quyida web sahifalari mobil ekran kodi
bilan birinchi marta solishtirildi. Kod yozilmadi — egasining tasdig'i kutilyapti.

**Muhit:** lokal backend o'chiq, Docker'da konteyner ham, volume ham yo'q
(mobil `PROGRESS.md` ham shuni yozadi: `postgres_data` yo'qolgan). Shuning uchun jonli
tekshiruv qilinmadi; quyidagilar kod o'qish asosida.

| Web route | Mobil ekran fayli | Farqlar | Holat |
|---|---|---|---|
| `/login` | `auth/presentation/login_screen.dart` | Stiker 700 px dan past ekranda yashirildi (`.auth-sticker-pill`). Parol menejeri: web'da `finishAutofillContext()` ekvivalenti yo'q, uning o'rnini `autoComplete` atributlari bosadi va ular to'g'ri qo'yilgan (`username`/`current-password`/`new-password`) — xatti-harakat o'zgarmadi, izoh qoldirildi | ✅ |
| `/register` | `auth/presentation/register_screen.dart`, `widgets/register_parts.dart` | Username yozilayotganda shakllanadi (`shapeUsername`), uchta qoida yorlig'i, 3–30 chegarasi, "Yana N ta belgi qo'shing", qadam chizig'i to'lib boradi (0.34/0.33/0.33). Tekshiruv matnlari mobilnikiga tenglashtirildi: ism/familiya ≥2, username "3 tadan 30 tagacha belgi bo'lsin". **Ataylab farq:** rol qadami qoladi (ISTISNO) va **parolni tasdiqlash maydoni** saqlandi — mobilda yo'q, lekin uni olib tashlash himoyani kamaytirardi, ro'yxatda ham yozilmagan | ✅ |
| `/student/duel`, `/student/duel/:subject` | `duel/domain/duel_records.dart`, `duel_subject_sheet.dart`, `vs_player.dart`, `queue_candidates.dart` | `DUEL_RECORDS_SHOWN = false` qo'shildi (`lib/features.ts`) va beshta joyga qo'llandi: lobby raqamlari, fan qatori ("Bellashuvga tayyor" / "Savollar hali yetarli emas"), oxirgi besh natija nuqtalari, VS sahnasi (faqat maktab), navbat kartalari. Kod o'chirilmadi — bayroqni qaytarsa tarix tiklanadi. Bot oqimi uchun o'zgarish kerak emas: web navbat kartasi va `pick_at` sanog'ini odamdagidek chizadi, hech qanday belgi yo'q | ✅ |
| `/student/profile` | `profile/presentation/widgets/identity_card.dart` | "Bellashuv" ustuni va `aria-label` dagi qismi `DUEL_RECORDS_SHOWN` bilan yashirildi — mobildagidek ustun butunlay chiqmaydi | ✅ |
| `/student/questions/:id/edit` | `question_edit/presentation/question_edit_screen.dart` | Raqam endi `?n=` query'da ketadi (mobildagidek), route `state` zaxira sifatida qoldi — eski havolalar ham ishlaydi | ✅ |
| `/student` (1) | `home/home_screen`, `widgets/hello_row`, `today_card`, `compete_card`, `work_list`, `analytics/presentation/subject_results` | To'liq qayta yozildi. (a) **Bellashish** kanvasdagi ikkita yonma-yon kartadan mobildagi **bitta ikki qatorli kartaga** qaytarildi: chapda bellashuv emblemi (avatar + "?" + VS), birinchi qatorda turkuaz chekka, tugmalar o'ngda. (b) **Xatolarim** alohida kartadan "Testlar bilan ishlash" ro'yxatining qatoriga qaytdi (mobil `WorkList`), qizil nishon o'rniga sarlavha shriftidagi son. (c) `HelloRow` profil bo'sh bo'lsa "Maktab va sinfni kiriting" deydi (ilgari "Profilni to'ldiring"), sarlavha Literata 18 px, avatar umumiy `UserAvatar` dan. (d) `TodayCard`: burchak 22→16, sarlavha 24→21 px, sana ham za'faron rangda, ikkilamchi tugma tabiiy kenglikda. (e) Panel bezagi mobil `_TilePainter` dagi ikkita sakkiz burchakli girih yulduziga almashtirildi. (f) Fan nomlari `subjectName` orqali chiqadi, ajratgich chiziqlar 12 px ichkaridan. (g) Tor ekranda tugmalar so'zlar ostiga tushadi (355 / 343 px) — mobil `LayoutBuilder` dagi `stacked`. Bellashuv g'alabalari `DUEL_RECORDS_SHOWN` bilan yashirinligicha qoldi. **So'rovlar o'zgarmadi** | ✅ |
| `/student/quiz/new` (3) | `quiz_create/` (`job_progress_view`, `domain/job_stage`, `widgets/stage_list`, `source_card`, `create_steps`) | Jarayon ekrani to'liq qayta yozildi. (a) Bosqichlar ikkala usulda ham **to'rtta** bo'ldi (ilgari PDF 4, mavzudan 3) va chegaralar mobilnikiga tenglashtirildi: `<15 / <50 / <85 / qolgani`. (b) Har bosqichning uch sarlavhasi va uch izoh qatori mobil `JobStage` dan ko'chirildi. (c) **`job.message` endi ekranda ko'rsatilmaydi** — unda AI xizmatining nomi bor edi ("PDF Mistral serveriga yuklanmoqda"); undan faqat qayta urinish o'qiladi va qator "Qayta urinilmoqda" bo'ladi. (d) Manba kartasi qo'shildi (fayl nomi va hajmi yoki fan va savollar soni) — ilgari o'quvchi noto'g'ri fayl tanlaganini ikki daqiqadan keyin bilardi; u xato ekranida ham chiqadi. (e) 90 soniyadan keyin yoki qayta urinishda "Odatdagidan uzoqroq" holati. (f) Tugagach 2 soniyada test **o'zi ochiladi**, eslatma esa darhol ochadigan tugmaga aylanadi; sanoq to'xtaydi va "0:48 ichida tayyor bo'ldi" deb qotadi. (g) Tugagan "Savollar yaratildi" qatori "20 ta savol tuzildi" deydi. (h) Xato kartasi mobilnikiga keltirildi: "Test yaratilmadi", sabab va "Nima qilish mumkin" maslahatlari (usulga qarab). **So'rovlar o'zgarmadi** | ✅ |
| `/student/edit-profile` (13) | `profile/profile_edit_screen`, `widgets/edit_hero`, `edit_rows`, `profile_pickers` | Bo'limlar, maydonlar va tartib mos edi. Uchta tuzatish: (a) fan tanlagichidagi nomlar endi bosh harf bilan (`subjectName`) — mobil `displayName` chizadi, web esa saqlangan "matematika" ni ko'rsatardi; (b) "Bekor qilish" kulrang bo'ldi (mobil `foregroundColor: r.text2`), ilgari turkuaz bo'lib saqlash tugmasi bilan raqobatlashardi; (c) tahrirlash qatorlari 60→64 px, to'ldirish 12→11 px. "Parolni o'zgartirish" ikkalasida ham yo'q (endpoint yo'q, `CLAUDE.md` 5-qarori) | ✅ |
| `/student/tests` (4), `/student/tests/:id` (5) | `tests/tests_screen`, `widgets/quiz_row`, `quiz_detail_screen`, `start_test_sheet`, `quiz_picker_sheet`, `core/utils/subject_style` | Tuzilish allaqachon mos edi; **belgilar** mos emasdi. Web to'rtta joyda doimiy `BookOpen` chizardi, mobil esa har joyda `SubjectStyle.of(quiz.subject).icon` ni: (a) ro'yxat qatori, (b) test detali hero'sidagi fan nomi yonida (16 px, za'faron), (c) "Test ishlash" oynasidagi tanlangan test (tanlanmaganida lupa qoladi), (d) test tanlash ro'yxati — unda belgi plitasi umuman yo'q edi. Rang bitta: turkuaz plita, mobildagidek — fanning o'z rangi ishlatilmaydi. Yana: fan nomi hamma joyda `subjectName` orqali bosh harfli, boshlash tugmasi turkuaz to'ldirilgan oq uchburchak bo'ldi va savoli yo'q testda **qulf** belgisi chiqadi (ilgari xira uchburchak edi); bosiladigan maydon 44 px qolib, ko'rinadigan kvadrat 40 px. **So'rovlar o'zgarmadi** | ✅ |
| `/student/test-taking/:id` (6) | `session/play_screen`, `core/widgets/quiz/registon_question` | (a) **Savol umumiy `QuestionView` ga o'tdi.** Bu sahifa yagona bo'lib, savolni o'zi qo'lda chizardi — shu sababli savol oq kartasiz qolar, **jadval xom markdown** ko'rinishida `<pre>` da chiqar, faqat rasmdan iborat variantlar esa havola matni bo'lib ko'rinardi. Mobil (`RegistonQuestionView`) va web'ning boshqa uchta ekrani allaqachon shu komponentni chizardi. (b) Mobilda bo'lmagan **mavzu yorlig'i** olib tashlandi, savol matni 17→18 px, qalinligi 500→400. (c) **Jarayon chizig'i holat paneliga qo'shildi** — ilgari u faqat 1280 px dan keng ekrandagi yon panelda bor edi, telefonda umuman ko'rinmasdi. (d) Sarlavha 20→24 px (mobil `r.title(24)`). (e) Tor ekranda (432 px) yorliqlar bittadan bo'lak beradi: taymer belgisini, "Vaqtsiz" so'zini; sarlavha 20 px ga tushadi va **chiqish tugmasi yashiriladi** — mobilda u umuman yo'q, web'da esa 330 px da sarlavhani "Savo…" qilib kesardi. (f) Pastki tugmalar: `Keyingi` endi doim turkuaz (ilgari javob berilganda za'faronga aylanardi — mobilda bunday emas), ikkalasi teng kenglikda, 54→52 px, radius 16→12; `Yakunlash` yuklanish holatini oladi. (g) Savolsiz test endi xato emas, bo'sh holat. (h) Yon panel mobil tartibiga keltirildi: "Savollar" / "N / M javob berildi" / afsona / xarita / "Testni yakunlash". **So'rovlar o'zgarmadi** | ✅ |
| `/student/test-results/:id` (7) | `session/result_screen`, `widgets/score_panel` | Deyarli aniq ko'chirilgan edi — halqa, baho yorlig'i, bo'lingan chiziq, to'rtta sanoq, mavzular tahlili, "Takrorlash tavsiya etiladi" hammasi mos. Ikkita o'lcham tuzatildi: "Yangi test yechish" tugmasi **turkuaz chegara va turkuaz yozuv** oldi (umumiy `outline` varianti kulrang chegara va oddiy matn rangi berardi), sanoq plitasining burchagi 14→12. **Ataylab farq:** sanoq plitasidagi raqam 20→18 px, yozuvi 13→12 px — mobil `FittedBox` bilan kichraytiradi, web'da bunday imkon yo'q va 330 px da to'rtta plita "Javobsiz" ni kesib qo'yardi. Mobildagi `PushAsk` (bildirishnomaga ruxsat so'rash) web'da yo'q | ✅ |
| `/student/error-analysis/:id` (8) | `session/review_screen` | (a) **Savol almashganda sahifa tepasiga qaytadi.** Mobil buni aylantirish ko'rinishining kaliti bilan qiladi; web'da bu yo'q edi, ya'ni uzun savolni oxirigacha o'qib "Keyingi" ni bosgan o'quvchi keyingisini yarmidan ko'rardi. (b) Saralash tanlagichi mobil o'lchamiga yaqinlashtirildi: balandlik 42→44, burchak 10→12 / 14→16, yozuv 13→14 px va qalinligi tanlanganda ham 600 (ilgari 700 bo'lib "sakrab" ketardi). **Ataylab farq:** mobilda yozuv 15 px va sig'masa `FittedBox` kichraytiradi; web'da 14 px oldindan qo'yilgan, shunda uchta bo'lim 330 px da ham butun qoladi. **Mobilda bor, web'da yo'q:** noto'g'ri savol ostidagi "Nega?" tugmasi — u `solution/*` ekranlarini ochadi, ular esa qamrovdan tashqari (2-bo'lim); kodda izoh qoldirildi | ✅ |
| `/student/results` (9) | `results/results_screen`, `widgets/result_row` | Tuzilish mos edi; beshta tafsilot tuzatildi: (a) **reyting yorlig'i 44 px bosiladigan maydon** ichiga olindi — mobil buni ataylab qilgan ("ko'rinadigan yorliq 26 dp, atrofidagi bosiladigan maydon 44 dp gacha kengaytirilgan"), web'da esa 26 px ning o'zi edi; (b) qidiruv maydoniga lupa qo'shildi (mobil `SearchField` prefixIcon) va burchagi 14 ga keltirildi; (c) tartib tanlagichi 40→44 px, burchak 10→12 / 14→16, yozuv 13/700 → 14/600; (d) qatorlar orasidagi chiziq endi 14 px ichkaridan (mobil `Divider(indent: 14)`), ilgari butun kenglikda edi; (e) panel burchagi 22→20 va to'ldirishi mobilnikiga teng. **Ataylab farq:** paneldagi "O'rtacha ball" yozuvi 13→12 px va ikki qatorga chiqadi — mobil `FittedBox` bilan kichraytiradi | ✅ |
| `/student/statistics` (10) | `statistics/statistics_screen`, `widgets/stats_hero`, `weekly_chart`, `subject_cards`, `advice_block` | **O'zgartirish kerak bo'lmadi.** Beshta fayl ham qatorma-qator solishtirildi: bo'sh holat sharti, sarlavha va ikkinchi qator o'lchamlari, halqa (96/10, belgi), baho pog'onalari (`steps`, `nextStep`, `toReach`), shkala, sanoqlar qutisi (10% fon, 14% ajratgich, burchak 16), haftalik grafik (148 px, ustun burchagi 12/9, nishon 22/11, kun yorlig'i 24/12), fan kartalari (burchak 20, belgi plitasi 44/14, 12% fon, "Mashq" 44 px), tavsiya bloklari (burchak 20, 14/14/14/8, belgi 18 px, harakat 44 px) — hammasi mos. Halqa bezagining radiuslari ham aynan (`0.46`/`0.3`, 10% shaffoflik) | ✅ |
| `/student/notifications` (11) | `notifications/notifications_screen`, `widgets/notification_tile` | Kartalar (16/16/8/16, belgi 52/14, sarlavha 17, matn 15/1.5, kod qutisi, tugmalar 52/12) qatorma-qator mos edi. Faqat bo'limlar tanlagichi: burchak 14→16 / 10→12, yozuv qalinligi 700→600. Sarlavha 24→22 px — 330 px da sanoq va "barchasini o'qilgan qilish" tugmasi bilan birga "Bildirishnoma…" bo'lib kesilardi (mobilda u 19 px) | ✅ |
| `/student/friends` (14) | `friends/friends_screen`, `widgets/friend_tile`, `add_friend_sheet` | **O'zgartirish kerak bo'lmadi.** Qidiruv, "N ta do'st" qatori, bo'sh holat matnlari, do'st kartasi (burchak 16, 14/12/10/12, avatar 46, nom 16/600, yorliq 12/600) va "Do'st qo'shish" oynasi (sarlavha, 'Ism yoki username...', "N foydalanuvchi topildi", qatorlar) — hammasi mos. Qatordagi chat tugmasi `CHAT_ENABLED` o'chiq bo'lgani uchun chiqmaydi | ✅ |
| `/student/competition` (15) | `competition/competition_create_screen`, `widgets/setting_card`, `quiz_choice_card` | Matnlar, sozlama kartalari (ISHTIROKCHILAR / DAVOMIYLIK, oldindan tanlovlar, `barMax`), xulosa qatori va qulflangan tugma (56/16, nuqtali chekka, qulf 20, 17/700) mobilnikiga teng edi. **Tuzatildi:** pastki panelda `position: sticky` turgan, lekin u hech qachon ishlamagan — qobiqdagi `main` ga `overflow-auto` qo'yilgan, balandligi cheklanmagan, ya'ni u aylanmaydi va sticky yopishadigan narsa topolmaydi. Yolg'on va'da olib tashlandi; sabab kodda va quyida yozilgan | ✅ |
| `/student/waiting-room/:id` (16) | `competition/lobby_screen`, `widgets/lobby/room_card`, `seat_orbit`, `chat_entry_card`, `lobby_bottom_bar` | **O'zgartirish kerak bo'lmadi.** Xona kartasi (burchak 24, to'ldirish 16, 46/14 plita, sarlavha 16/1.25, kod qutisi), o'rindiqlar orbitasi, chat kirishi va pastki panel mos. Mobilda pastki panel ekran oyog'iga qadalgan, web'da esa oqimda — sababi yuqoridagi qobiq cheklovi. XP qatori qo'yilmadi (CLAUDE.md 1-qaror) | ✅ |
| `/student/mistakes`, `/mistakes/review` | `mistakes/mistakes_screen`, `review_screen`, `widgets/due_card`, `subject_row`, `review_question`, `review_summary` | (a) **Takrorlash ekranida jadval xom markdown bo'lib chiqardi** — `<pre>` ichida, monospace. Mobil u yerda `MarkdownTable` chizadi. Web'ning jadval chizg'ichi `QuestionView` ichida yopiq edi; u `MarkdownTable` va `parseTable` sifatida ochildi va shu yerda ishlatildi. (b) Fanlar orasidagi chiziq endi belgidan keyin, 64 px dan boshlanadi (mobil `Divider(indent: 64)`), ilgari butun kenglikda edi. (c) "Bugungi takror tugadi" kartasining to'ldirishi 12→16, "O'zlashtirilgan" kartasiniki 12→12/14/14. Qolgani (turkuaz navbat kartasi, fan qatori, yakun ekrani) mos edi | ✅ |
| `*` (23), qobiq (24), tokenlar (25) | `shell/student_shell`, `core/theme/registon_colors` | **Tokenlar**: `registon.css` dagi 40 ga yaqin qiymat `registon_colors.dart` bilan qatorma-qator solishtirildi — bittasi chetga chiqqan edi: qorong'u mavzudagi `--r-avatar` `#2A3A38` o'rniga `#28403E` bo'lishi kerak ekan, tuzatildi. Avatar ranglari (`--r-hue-0…5`) va `avatarHue` hashi mos. **Qobiq**: to'rtta bo'lim (Bosh sahifa/Asosiy, Testlar, Statistika, Profil) nomi va tartibi bilan mos. **404**: mobilda ekvivalenti yo'q (ilovada noto'g'ri manzil bo'lmaydi) — Registon ko'rinishida qoladi, 4-qoida bo'yicha belgilab qo'yiladi | ✅ |
| `/student/group`, `/group/:id`, `/session-results/:id` (17–19) | `groups/` | Mobilda ham eski ko'rinishda — **tegilmaydi** (Z4) | ⛔ |
| `/student/chat` (20) | `chat/` | `CHAT_ENABLED` o'chiq — **tegilmaydi** | ⏸️ |
| O'qituvchi routelari | — | **tegilmaydi** (Z3) | ⛔ |

### Tekshiruv (2026-12-23)

Jonli backend yo'q, shuning uchun javoblar brauzerda vaqtincha o'ralib sinaldi.
Bellashuv lobbysi: statistika raqamlari yo'qoldi, fanlar "Bellashuvga tayyor" va
"Savollar hali yetarli emas" deb o'qiladi ✅. Ro'yxatdan o'tish: "Ali Valiyev" →
**"alivaliyev"**, uchta yorliq "kichik harflar / bo'sh joysiz / 3–30 belgi",
"Yana 3 ta belgi qo'shing", "Ajoyib! …" ✅. 360 / 768 / 1280 px va ikkala mavzuda
gorizontal scroll yo'q, kesilgan matn yo'q. `tsc` toza, build o'tdi.

⬜ Jonli server bilan o'tkazilmagan: bot bilan bellashuv (70 s), ro'yxatdan o'tishning
yakuniy `POST /auth/register/`, profil va lobby haqiqiy ma'lumot bilan.

**Sahifa sarlavhalari.** Mobilda ilova paneli sarlavhasi tab sahifada 22 px,
to'liq ekranlisida 19 px. Web'da ilova paneli yo'q — sahifaning o'z sarlavhasi
bor, shuning uchun bitta o'lcham, 22 px ishlatiladi. Natijalar, Statistika va
Do'stlarda 24 px bo'lib qolib ketgan edi; uchalasi ham 22 ga keltirildi.

**Jadval chizg'ichi (hammasiga taalluqli).** Xatolar bankini solishtirayotganda
ma'lum bo'ldiki, xom markdown `<pre>` ichida chiqadigan joylar bitta emas ekan.
O'quvchi tomonida hammasi tuzatildi: **Test ishlash**, **Takrorlash**,
**Bellashuv o'yini** va **test detalidagi savol ko'rinishi**. Endi savol
ko'rsatiladigan har bir ekran bitta chizg'ichni ishlatadi (`MarkdownTable`,
`parseTable` — ilgari `QuestionView` ichida yopiq edi). O'qituvchi sahifalariga
tegilmadi (Z3).

**Musobaqa, Kutish xonasi va tokenlar.** Musobaqa yaratish 390x760 px da
tekshirildi: sozlama kartalari, oldindan tanlovlar va qulflangan tugma joyida;
pastki panel endi aylantirilganda ko'rinadi (ilgari ham ko'rinardi — sticky
ishlamasdi, faqat kodda yozilgani yolg'on edi).

**Profilni tahrirlash va Do'stlar.** Javoblar o'ralib tekshirildi: to'rtta fan
tanlagichi, sinf ro'yxati, uchta do'st. 390 px da gorizontal scroll yo'q, hech
narsa kesilmaydi; "Bekor qilish" rangi o'lchab tasdiqlandi (`text2`).

**Bildirishnomalar va Xatolarim.** Javoblar o'ralib tekshirildi: uchta
bildirishnoma (taklif, natija, eslatma) va 34 savollik bank. 330 px da to'rtta
bo'lim ham, sarlavha ham butun; fan qatorlari orasidagi chiziq belgidan keyin
boshlanadi. Takrorlash ekranida jadvalli savol endi haqiqiy jadval bo'lib chiqdi.

**Natijalar va Statistika.** Javoblar o'ralib tekshirildi (to'rtta tarix qatori:
yakunlangan, musobaqa, eski, davom ettiriladigan; uchta fan va to'liq tavsiya).
Natijalarda sana guruhlari, tartib tanlagichi, reyting yorlig'i va "Davom ettirish"
qatori joyida; qidiruv lupasi bilan ochiladi. Statistikada panel, shkala, haftalik
grafik, fan kartalari va tavsiya bloklari chizildi. 330 / 390 px da gorizontal
scroll yo'q; 330 px da fan kartasida "Matematika" qisqaradi — mobilda ham aynan
shu kenglikda shunday (`maxLines: 1`).

**Test natijasi va Xatolar tahlili.** Javoblar o'ralib tekshirildi (to'rtta savol:
to'g'ri, xato, javobsiz, uchta mavzu). Natija sahifasi: halqa 50%, "Qoniqarli",
bo'lingan chiziq, to'rtta sanoq, mavzular eng pastdan boshlab, kuchsiz mavzu qizil
0%, "Takrorlash tavsiya etiladi". 900 px da hisob chapda, mavzular o'ngda. Tahlil
sahifasi: saralash sonlari to'g'ri (4 / 1 / 1), to'g'ri javob yashil "To'g'ri javob",
tanlangan xato qizil "Sizning javobingiz"; "Keyingi" bosilganda sahifa tepaga
qaytishi o'lchab tasdiqlandi (scrollY 7 → 0). 330 / 390 / 900 px da gorizontal
scroll yo'q va hech narsa kesilmaydi.

**Test ishlash.** Javoblar o'ralib tekshirildi (uchta savol: jadvalli, rasm
variantli va oddiy). Jadval endi haqiqiy jadval bo'lib chiqadi, rasm variantlari
ikkitadan kartaga tushdi, savol oq kartada. 330 / 375 / 760 / 1280 px, qorong'i va
yorug' mavzuda gorizontal scroll yo'q va hech narsa kesilmaydi; 1280 px da yon panel
mobil tartibida. Taymer 10 daqiqadan kam qolganda za'faron bo'ldi.
⬜ Jonli sessiya bilan sinalmagan (S4 javobsiz) — javob yuborish va yakunlash
so'rovlari tegilmagan.

**Testlar.** Haqiqiy ma'lumot bilan tekshirildi (egasining sessiyasida): ro'yxatda
Fizika atom, Matematika kalkulyator, Tarix o'ram belgilarini oldi; "Test ishlash"
oynasi tanlangan testning fan belgisini ko'rsatadi; tanlash ro'yxatida plitalar
paydo bo'ldi; detal hero'sida "Fizika" yonida atom turibdi. 330 px va yorug'
mavzuda gorizontal scroll yo'q — meta qatori mobildagidek bir qatorda qisqaradi.

**Asosiy sahifa.** Brauzerda javoblar o'ralib tekshirildi: davom ettiriladigan test,
tavsiya va bo'sh holat; navbatda turganlar yozuvi; xatolar banki bor va yo'q holati.
330 / 375 / 649 px, qorong'i va yorug' mavzuda gorizontal scroll yo'q. 330 px da
tugmalar pastga tushadi va hech narsa kesilmaydi; 375 px da "Do'stlar bilan, kod
orqali" bir qatorga sig'may qisqaradi — mobilda ham aynan shunday (`maxLines: 1`).

**Test yaratish jarayoni (2-guruh).** Brauzerda javoblar o'ralib, ishning beshta holati
ham ko'rildi: boshlanish (1/4, "Fayl tekshirilmoqda"), qayta urinish (3/4, qator
"Qayta urinilmoqda", hero "odatdagidan uzoqroq"), tugash (yashil hero, 4/4,
"20 ta savol tuzildi", "Test ochilmoqda…") va 2 soniyadan keyin test sahifasiga
**o'zi o'tdi** ✅. Xato holati: "Test yaratilmadi", maslahatlar, manba kartasi qizil
belgi bilan; `error` dagi inglizcha provayder matni ("Mistral API returned 500")
**ko'rinmadi** ✅. Mavzudan test yo'li: "So'rov tayyorlanmoqda", manba "Fizika ·
20 ta savol · AI yordamida" ✅. 375 va 664 px, qorong'i va yorug' mavzuda gorizontal
scroll yo'q; faqat fayl nomi ataylab bir qatorda kesiladi (mobilda ham shunday).

### Kirish va ro'yxat — keng ekran uchun (2026-12-24)

Egasining so'rovi bo'yicha. Mobilda bu ikki ekran bitta ustun: tepasida turkuaz
panel, ostida forma. Web'da katta monitorda shu ustun 460 px bo'lib markazda
turardi va ekranning uchdan ikki qismi bo'sh qolardi.

**1024 px dan keng ekranda** sahifa ikkiga bo'linadi: chapda panel butun
balandlikka cho'ziladi (46 %), o'ngda forma markazda (460 px gacha). Panelda
sarlavha 30→40 px (ro'yxatda 27→36), stikerlar panelning o'rtasiga yig'iladi,
nom va salomlashuv bitta 48 px chiziqdan boshlanadi. Kirishdagi pastki qator
ekran oyog'iga yopishgan tasma emas, yumaloq kartaga aylanadi.

**1023 px gacha hech narsa o'zgarmadi** — o'sha 460 px li ustun, o'sha 318 px li
panel, o'sha yumaloq pastki burchaklar. Tekshirildi: 390 px da panel 390×318,
pastki qator butun kenglikda; 1023 px da qobiq hamon `flex` va 460 px.

Diqqat: panelning balandligi, burchagi va shriftlari komponentda `style` bilan
yozilgani uchun klass ularni bosib o'tolmaydi. Shuning uchun o'zgaradigan
qiymatlar CSS o'zgaruvchilariga (`--auth-hero-h`, `--auth-hero-r`,
`--auth-cap-top`) yoki klasslarga ko'chirildi. **Forma mantig'i, so'rovlar va
tekshiruvlar tegilmadi.**

### Ochiq texnik savol: qobiqdagi `main` aylanmaydi

`StudentLayout` da `<main className="flex-1 overflow-auto …">` turibdi, lekin uning
tashqi idishi `min-h-screen` (ya'ni balandligi cheklanmagan). Shuning uchun `main`
hech qachon aylanmaydi — aylanadigani oynaning o'zi. Oqibati: `main` ichidagi
hech qanday `position: sticky` ishlamaydi.

Bu allaqachon ikki joyda sezilgan: savolni tahrirlashdagi saqlash paneli
(11-bosqichda oddiy oqimga qaytarilgan) va musobaqa yaratishdagi pastki panel
(bugun olib tashlandi). Mobilda ikkalasi ham ekran oyog'iga qadalgan.

Tuzatish bitta qatorlik: tashqi idishga `h-screen`, ustunga `min-h-0`. Lekin bu
**butun ilovaning aylanishini o'zgartiradi** — sarlavha va pastki menyu qotib
qoladi, sahifa esa ular orasida aylanadi. Bu mahsulot qarori, shuning uchun
o'zim qilmadim. Egasining javobi kerak.

### Bu bo'lim uchun hal qilinishi kerak

- **Z6 ga qaytish.** 11–12-bosqichlarda kanvas mobildan ustun qo'yilgandi (Z6, egasining
  qarori). Bu topshiriq mobilni yana ustun qo'yadi. Ikkalasi mos bo'lmagan joyda endi
  mobil olinadi — Z6 shu bilan bekor bo'ladi.
- **Jonli tekshiruv bloklangan:** lokal baza yo'q, test hisobi uchun `EDUNOVA_TEST_USER` /
  `EDUNOVA_TEST_PASS` ham berilmagan.

---

## 7. Telegram Mini App (brif — 2026-12-24)

> Bu bo'lim **yangi sessiya uchun topshiriq**. Ish boshlanmagan; quyida nima bor,
> nima qilinadi va qaysi qarorlar egasidan kutilayotgani yozilgan.
>
> Sessiyani **`edunova_frontend` papkasida** oching va **`quiz_app` ni qo'shimcha
> ish papkasi** qilib qo'shing — ish ikkala repoga tegadi.

### 7.1 Maqsad va asosiy qaror

O'quvchi tomonidagi hamma narsa Telegram ichida ishlasin. Auth esa Telegramdan
keladi: login va ro'yxatdan o'tish sahifalari Telegram rejimida ochilmaydi.

**Kod ko'chirilmaydi.** React ilovasini `quiz_app/app/bot/webapp/` ichiga
nusxalash 25 ta ekranning ikkinchi nusxasini yaratadi va ularni abadiy sinxron
tutishga majbur qiladi — ya'ni 6-bo'limda mobil bilan web orasida tuzatilgan
muammoning aynan o'zi, endi o'z repomiz ichida.

Telegram ilovani "ichiga olmaydi", shunchaki HTTPS havolani o'z webview'ida
ochadi. Shuning uchun:

> **Bitta kod, bitta build, ikkita kirish rejimi.** `myedunova.uz` brauzerda
> ham ochilaveradi; Telegram ham o'shani ochadi, ilova esa ish vaqtida
> `window.Telegram.WebApp` borligini aniqlab, boshqa auth yo'lidan ketadi.

### 7.2 Nima allaqachon bor (`quiz_app`)

| Nima | Qayerda | Hajm |
|---|---|---|
| Bot (aiogram): start, menyu, PDF/AI dan test, test xonalari, `challenge`, kanal | `app/bot/` | 6 632 qator |
| Mini App (Vite + React): `QuizPage`, `ReviewPage`, `AnalysisPage` | `app/bot/webapp/src/` | 1 462 qator |
| **Auth ko'prigi** | `app/bot/handlers/webapp.py` | — |

Auth ko'prigi hal qiluvchi bo'lak:

```
POST /api/v1/bot/auth/   { init_data }
  → validate_init_data()           # app/bot/services/webapp_auth.py
  → create_access_token(user.id)   # oddiy login beradigan JWT ning AYNAN O'ZI
  → { access_token, token_type, user_id }
```

Ya'ni frontend uchun yangi auth tizimi kerak emas — faqat tokenni boshqa yo'l
bilan olish kerak. Bot foydalanuvchini `telegram_id` bilan haqiqiy `User` qilib
yozadi (`app/bot/utils/registration.py`), roli `schoolboy`; frontend esa
`schoolboy` ni allaqachon `/student` ga olib boradi (`lib/auth.ts:39,51`).

Mini App havolalari `TELEGRAM_WEBAPP_URL` dan quriladi va `?quiz_id=…`,
`?session_id=…`, `?mode=review|analysis` parametrlarini olib yuradi
(`app/bot/keyboards/inline.py:214`).

### 7.3 Qilinadigan ish

**1. Telegram kirish nuqtasi** ✅ (2026-12-24: `lib/telegram.ts`, `lib/auth.ts`, `TelegramGate.tsx`)
`window.Telegram.WebApp` aniqlansa: `initData` ni `/api/v1/bot/auth/` ga
yuborish, javobni `persistAuthSession` bilan saqlash, login sahifasini
o'tkazib yuborish. Telegram SDK `index.html` ga qo'shiladi.

**2. 30 daqiqalik muammo** ✅ frontend (2026-12-24), backend deploy kutilmoqda
`/bot/auth/` **`refresh_token` qaytarmaydi**, access token esa **30 daqiqa**
yashaydi (`ACCESS_TOKEN_EXPIRE_MINUTES`). Brauzerda buni refresh oqimi
qutqaradi (`lib/auth.ts:122,141`), Telegramda esa qutqaradigan narsa yo'q —
**45 daqiqalik testning o'rtasida o'quvchi tushib qoladi.**

Ikki yechim bor. Tavsiya etilgani — ikkinchisi:
- backend `/bot/auth/` dan refresh token ham qaytarsin; yoki
- frontend 401 da `initData` bilan jimgina qayta auth qilsin. Telegram
  `initData` ni butun sessiya davomida beradi, backend esa o'zgarmaydi.

> **Tuzatish (2026-12-24).** Ikkinchi yechimning o'zi yetmaydi: backend
> `initData` ni **1 soatdan keyin rad etadi** (`webapp_auth.py`, `age > 3600`),
> Telegram esa uni sessiya davomida yangilamaydi. Shuning uchun ikkalasi ham
> ishlatiladi: asosiy yo'l — refresh token (`quiz_app` da yozilgan, hali commit
> qilinmagan), zaxira — `initData` bilan jimgina qayta kirish. Backend deploy
> qilinmaguncha himoya faqat ilova ochilgandan keyingi ~1–1,5 soatga yetadi.

**3. `/login` ga yo'naltirishlar** ✅ (2026-12-24: `routes.tsx` dagi ikkala himoya va `ErrorPage`; qolganlari `/login` orqali o'sha yerda ushlanadi; qobiq ichida sessiya yo'qolsa `getValidAccessToken` o'zi qayta kiradi)
Telegram rejimida bularning hammasi qayta auth qilishi kerak:
- `routes.tsx:139` va `:143` — `RequireRoleRoute`
- `routes.tsx:123` — `PublicOnlyRoute` (Telegramda keraksiz)
- `layouts/DashboardLayout.tsx:25`
- `components/Sidebar.tsx:46`
- `pages/student/profile/StudentProfilePage.tsx:104`
- `pages/common/ErrorPage.tsx:45`

**4. "Chiqish" tugmasi** ✅ (2026-12-24)
`StudentProfilePage.tsx:102` — Telegram rejimida yashirilsin. Chiqqan odam
qaytib kira olmaydi: login oynasi yo'q.

**5. Telegram chrome** ✅ (2026-12-24: `TelegramGate.tsx`, `ThemeContext.tsx`, `lib/telegramBack.ts`, `registon.css` dagi `--r-safe-*`; qurilmada sinalmagan)
`ready()`, `expand()`, mavzuni Telegramdan olish (o'shanda profildagi
kunduzgi/tungi tugmasi yashiriladi), `BackButton`, xavfsiz chekkalar.

> **Mavzu (egasining qarori, 2026-12-24).** Telegramda standart mavzu — kunduzgi,
> Telegramning o'z mavzusiga ergashilmaydi. Almashtirish tugmasi ko'rinadi va
> tanlov saqlanadi. Brauzerda standart avvalgidek tungi.

**6. Botdagi eski havolalar** ✅ (2026-12-24: frontend qabul qiladi — `lib/botLink.ts`, `BotLinkPage.tsx`; bot o'zgarmadi)
Bot tugmalari `?quiz_id=…&mode=review|analysis` olib yuradi. Frontendda shu
parametrlarni tushunadigan kirish nuqtalari bo'lmasa, **botdagi mavjud
havolalar buziladi**. Yo frontend ularni qabul qilsin, yo
`app/bot/keyboards/inline.py` yangi manzillarga o'tsin.

> **Xona havolalari (`room_session`).** Rejada yo'q edi, lekin bot ularni ham
> yuboradi. Ular `/bot/rooms/{id}/finish/` bilan yakunlanadi: oddiy
> `finish-single-player` butun sessiyani yopadi va birinchi tugatgan o'quvchi
> testni hammaga yopib qo'yardi. Botdan ochilgan yakka test natijasi avvalgidek
> chatga ham yuboriladi. Qo'llanma `public/qollanma.html` ga nusxalandi; eski
> nusxasi 8-ishda o'chadi.

**7. `TELEGRAM_WEBAPP_URL`** ✅ (2026-12-24: serverda ham qo'llandi; haqiqiy telefonda sinalmagan)
Qiymat `https://myedunova.uz/`. Tartib `quiz_app/docker/prod/DEPLOY.md` 11.9 da:
avval frontend deploy, keyin nginx sarlavhasi (`X-Frame-Options` Telegram Web'ni
bloklaydi, o'rniga `frame-ancestors`), oxirida serverdagi `.env` va
`docker compose up -d`. Eski manzil 8-ishda yo'naltirishga o'tdi.

**8. Eski Mini App** ✅ repoda (2026-12-24)
Telefonda loginsiz kirish, test va chatga kelgan natija jonli logdan tasdiqlangach
`app/bot/webapp/`, uning Docker fayllari va `quiz_webapp` servisi olib tashlandi.
`app.myedunova.uz` yangi ilovaga yo'naltiradi va **o'chirilmaydi**: chatlardagi
eski tugmalar shu manzilga qaraydi.

### 7.4 Egasidan kutilayotgan qarorlar

- **Profilni tahrirlash.** Bot foydalanuvchisida email, telefon va parol yo'q,
  `username` esa `tg_<telegram_id>`. Maydonlar ochiladi-yu, bo'sh bo'ladi.
  Yashiramizmi, yoki Telegram ismi bilan to'ldiramizmi?
- **Brauzer versiyasi qoladimi?** Agar ha, login/ro'yxat sahifalari saqlanadi
  va faqat Telegram rejimida yashiriladi. Agar yo'q — ularni butunlay olib
  tashlash mumkin.
- **Do'stlar va musobaqa** Telegram kontaktlari bilan bog'lanadimi, yoki
  ilovaning o'z ro'yxati qoladimi?

### 7.5 Sinalmagan, tekshirish kerak

- PDF yuklash Telegram webview'ida (test yaratish oqimi).
- WebSocket: bellashuv va kutish xonasi (`wss://api.myedunova.uz`).
- iOS va Android Telegram klientlarida xavfsiz chekkalar va klaviatura.

### 7.6 O'zgarmaydigan qoidalar

1–5 bo'limlardagi qoidalar kuchida qoladi: **mantiq va so'rovlar o'zgarmaydi**,
o'qituvchi sahifalariga tegilmaydi (Z3), guruh ekranlari qamrovdan tashqari
(Z4), gamifikatsiya yashirin (`CLAUDE.md` 1-qaror).
