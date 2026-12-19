# Web frontendni mobil UI/UX'ga moslashtirish — audit

**Holat: 1-bosqich tugadi va tasdiqlandi. 2-bosqich (tokenlar va asos) boshlandi.**

## Egasining qarorlari (2026-12-19)

| # | Savol | Qaror |
|---|---|---|
| K1 | Tokenlar qaysi manbadan | **Flutter (Registon)** — `#0B6A6E`, `#E3A21A`, Literata + IBM Plex Sans. Kanvas tuzilish/oqim uchun manba bo'lib qoladi, rang va shrift uchun emas |
| K2 | Navigatsiya | **4 ta tab**: Asosiy, Testlar, Statistika, Profil |
| K3 | Gamifikatsiya | **Yashirin** — streak, kunlik maqsad, g'alabalar soni, XP, daraja ko'rsatilmaydi |
| K4 | Javob yuborish | **Mobil kabi**: `sessions/{id}/answer`, yakunda `finish-single-player` ga barcha javoblar |
| K6 | Qamrov | **1v1 Bellashuv** ✓ · **Xatolarim** ✓ · Masala yechimi ✗ (hozircha emas) |

### Qolganlari — "Flutter manba" qoidasidan kelib chiqib hal qilindi

| # | Qaror |
|---|---|
| K5 | **O'quvchi** varianti ko'chiriladi (Flutter ham, kanvas ham o'quvchi ekrani deydi). O'qituvchi sahifasiga tegilmaydi |
| K7 | Kutish xonasiga **chat va reaksiyalar qo'shiladi**; "Ready" tugmasi va "Kick" **olib tashlanadi** (`CLAUDE.md` 4-qarori) |
| K8 | Chat, Do'stlar, Guruhlar — brief ro'yxatida yo'q, **tegilmaydi** |
| K9 | Kanvasda artboardi yo'q ekranlar **Flutter kodidan** olinadi |
| K10 | `StudentQuizDetailPage` dagi `/teacher/quizzes/{id}/` → `/student/quizzes/{id}/` ga **tuzatiladi** |


Manbalar:

| Nomi | Yo'l | Nima |
|---|---|---|
| Web | `/home/shehroz/my_work/edunova_frontend` | React, o'qituvchi + o'quvchi |
| Mobil (kod) | `/home/shehroz/my_work/edunova_mobile` | Flutter, faqat o'quvchi. `flutter analyze` toza, 475 test o'tadi |
| Dizayn (kanvas) | `claude.ai/artifact/Bx5rJAMAus8s76sMLy4ESm` | 45 artboard, 3 sahifa |
| Backend | `/home/shehroz/my_work/quiz_app` | FastAPI, `http://127.0.0.1:8000` |

---

## ⛔ Avval hal qilinishi kerak — 10 ta savol

Brief'ning 2-qoidasi: *"Web va mobil o'rtasida farq topilsa — to'xta va ro'yxat qilib so'ra."* Mana ular.

### K1. "Mobil" — bu kanvasmi yoki Flutter kodimi?

Ikkalasi **boshqa dizayn tizimi** ishlatadi:

| | Kanvas (dizayn) | Flutter (ishlab turgan kod) |
|---|---|---|
| Asosiy rang | `#0F6B6B` | `#0B6A6E` |
| Urg'u | `#F2B12B` | `#E3A21A` |
| Fon | `#F5F5F1` | `#F2F5F4` |
| Chegara | `#E1E5E2` | `#D3DCDB` |
| Matn | `#1B2626` | `#14262A` |
| Sarlavha shrifti | Fraunces | **Literata** |
| Asosiy shrift | Inter | **IBM Plex Sans** |
| O'yin shrifti | Unbounded | yo'q |

Brief'dagi token ro'yxati — **kanvasniki**. Flutter'dagi `RegistonColors` boshqacha, va `CLAUDE.md` uni "Registon" deb nomlab, sahifama-sahifa ko'chirish jarayonini tasvirlaydi.

**Savol:** web qaysi biriga moslansin? Agar kanvasga — unda web va mobil bir-biriga o'xshamaydi. Agar Flutter'ga — brief'dagi token ro'yxatini almashtirish kerak.

### K2. Navigatsiya — uch xil spetsifikatsiya

- Kanvas `Main`: pastda **3 ta** tab (Asosiy, Statistika, Profil)
- `CLAUDE.md`: **4 ta** tab (Asosiy, Testlar, Statistika, Profil); Do'stlar/Guruhlar/Suhbatlar — to'liq ekran
- Brief: **5 ta** sidebar (Asosiy, Testlar, Statistika, Profil, Bellashuv)

**Savol:** qaysi biri?

### K3. Gamifikatsiya — kanvasda bor, mobil ilovada ataylab yashirilgan

Kanvas `Main` ekranida: "5 kun ketma-ket", "Bugungi maqsad 12 / 20 savol", "3 g'alaba", "Xatolarim 88".

`CLAUDE.md` 1-qarori (egasining qarori): *"Gamification is hidden: XP, streak, level, achievements, rank"* — va o'sha stat kartalari ham yashirilgan, chunki ular Statistika tabidagi raqamlarni takrorlaydi.

**Savol:** web'da streak/maqsad ko'rsatilsinmi?

### K4. Javob yuborish — endpoint farqi (logikaga tegadi)

- Web: `POST /student/sessions/multiplayer/{id}/answer`
- Mobil: `POST /student/sessions/{id}/answer`, yakunda `finish-single-player` ga barcha javoblar

Sabab `docs/BACKEND_ISSUES.md` #7 da: multiplayer `answer` javoblarni **saqlamaydi**, faqat Redis monitoringiga boradi.

**Savol:** web ham mobilning yo'liga o'tsinmi? Bu ishlab turgan oqimni o'zgartiradi.

### K5. "Savolni tahrirlash" — qaysi rol?

- Mobil: **o'quvchi** ekrani (`/questions/{id}/edit`), `CLAUDE.md` 6-qarori bo'yicha planshet-birinchi
- Web: **o'qituvchi** sahifasi (`/quizzes/:quizId/questions/:qnum/edit`) **va** o'quvchi `StudentQuizDetailPage` ichida o'sha endpointlar chaqiriladi

**Savol:** qaysi biri ko'chiriladi? (Men bu sessiyada o'qituvchi sahifasini `SavolTahrir` dizayniga moslab yozib qo'ygandim — u hali tekshirilmagan.)

### K6. Web'da umuman yo'q uchta feature

`grep` bilan tasdiqlandi — web'da bulardan birorta fayl yo'q:

| Feature | Mobil endpointlar | Kanvas |
|---|---|---|
| **1v1 Bellashuv** | `/student/duels/overview|subjects|history|{id}` + `/ws/duel` | 14 ta artboard |
| **Xatolarim** | `/student/mistakes/overview|review|{id}/answer` | `Main` da "Xatolarim 88" kartasi |
| **Masala yechimi** | `/student/solve/*`, `/student/questions/{id}/explanation/` | `Main` da "Masala yechish" |

Brief'ning ekranlar ro'yxatida faqat **Bellashuv** bor. Xatolarim va Masala yechimi yo'q, lekin ular mobil ilovada ishlaydi va kanvasning asosiy ekranida havolasi bor.

**Savol:** uchalasi ham qamrovdami, yoki faqat Bellashuv?

### K7. Kutish xonasi — chat va reaksiyalar

Mobilda bor (egasining 2026-12-18 qarori), web'da yo'q. Transport: `/ws/quiz/sessions/{id}` dagi alohida `chat_message` eventi (`/ws/chat` emas), saqlanmaydi. Backend issue 60 ga bog'liq.

Yana: `CLAUDE.md` 4-qarori — "Ready" tugmasi va "Kick" **yo'q**. Web'da ikkalasi ham bor (web bug #9: host hech qachon ready belgilanmaydi).

**Savol:** chat + reaksiyalar qo'shilsinmi, "Ready"/"Kick" olib tashlansinmi?

### K8. Chat, Do'stlar, Guruhlar — ro'yxatda yo'q

Ikkala ilovada ham bor, lekin brief'ning 17 ta ekrani orasida yo'q. Kanvasda ham ular uchun artboard yo'q.

**Savol:** qamrovdami yoki hozircha tegilmaydimi?

### K9. Dizayni yo'q ekranlar

Kanvasda artboard **yo'q**: Testlar ro'yxati (Testlarim), Do'stlar, Guruhlar, Guruh detali, Suhbatlar, Xatolarim, Masala yechimi, Login/Register.

Brief 3-qoidasi "UI mobildan olinadi" deydi, lekin bu ekranlar uchun manba yo'q.

**Savol:** ular uchun Flutter kodidan olinsinmi, yoki o'zim tokenlardan kelib chiqib chizaymi?

### K10. O'quvchi sahifasi o'qituvchi endpointini chaqiryapti

`StudentQuizDetailPage.tsx` `GET /api/v1/teacher/quizzes/{id}/` ni chaqiradi. Mobil `GET /student/quizzes/{id}/` ishlatadi.

**Savol:** bu xatomi? Tuzatilsinmi?

---

## Ekranlar jadvali

Qisqartmalar: **W** = web sahifasi, **M** = mobil, **D** = kanvas artboardlari.

### 1. Asosiy sahifa
- **W** `pages/student/StudentHomePage.tsx` (1712 q) → `/student`
- **D** `Main` (390×1250)
- **M** `features/home`
- **API (web)** `quizzes/analytics/subjects`, `quizzes/list`, `sessions/{id}/start-single-player/`, `sessions/multiplayer/join/`
- **API (mobil)** faqat `analytics/subjects` (1-qaror: home faqat fanlar ro'yxatini o'qiydi)
- **Farq** K2, K3. Kanvasda yana "Davom ettirish" hero (yarim qolgan sessiya) — web'da bunday blok yo'q, mobilda ham ko'rmadim.

### 2. Test yaratish (tanlov)
- **W** o'quvchi sahifasi **yo'q**. `pages/teacher/QuizzesPage.tsx` ichidagi `CreateQuizModal`
- **D** `TestYaratish`
- **M** `/quiz/new`, `features/quiz_create`
- **Farq** web'ning o'quvchi tomonida yangi sahifa. Modal mantig'i o'qituvchidan qayta ishlatiladi.

### 3. PDF fayldan test (bo'sh / tanlangan / xato)
- **W** o'sha `CreateQuizModal`
- **D** `PdfYuklash`, `PdfTanlangan`, `PdfXato`
- **M** `POST /quiz-generator/pdf-jobs`
- **Farq** cheklovlar (PDF ≤ 5 MB, savollar 5–50) web va mobilda bir xilligini tekshirish kerak. Brief drag&drop so'raydi — bu web qulayligi, ruxsat berilgan.

### 4. PDF → test jarayoni
- **W** `CreateQuizModal` + WS
- **D** `PdfJarayon`, `PdfJarayonAI`, `PdfTayyor`
- **M** `GET /quiz-generator/jobs/{id}` + `/ws/jobs/{id}/`
- **⚠ Web bug** `QuizzesPage.tsx:17-18` `import.meta.env.WEBSOCKET_BASE_URL` — `VITE_` prefiksi yo'q, shuning uchun Vite uni **hech qachon bermaydi** va socket doim `ws://127.0.0.1:8000` ga ketadi. `BACKEND_ISSUES.md` #14 da yozilgan.

### 5. Mavzudan test
- **W** o'sha modal
- **D** `MavzudanTest`, `MavzudanTestYozilgan`
- **M** `POST /quiz-generator/quiz/generate`

### 6. Savolni tahrirlash
- **W** `pages/teacher/QuizQuestionEditPage.tsx` + `StudentQuizDetailPage` ichidagi tahrir
- **D** `SavolTahrir`, `SavolOzgargan`, `SavolKorinishi`
- **M** `/questions/{id}/edit`, `features/question_edit` (1660 q)
- **API** `question/detail/{id}`, `question/{id}/edit` (PUT→202), `update-correct-option/{q}/{o}`, `upload-image/{id}`, `delete-image/{q}/{i}`
- **Farq** K5. Variant **matni** uchun endpoint yo'q — ikkala tomonda ham qulflangan.

### 7. Test ishlash (5 ko'rinish)
- **W** `StudentTestTakingPage.tsx` (1725 q)
- **D** `TestIshlash`, `TestJadval`, `TestRasm`, `TestDiagramma`, `TestRasmliVariant`
- **M** `features/session/play` (783 q)
- **API** `multiplayer/{id}/questions/`, `info/`, `change/question/order`, `finish-single-player/`, `/ws/quiz/sessions/{id}`
- **Farq** K4 (javob endpointi). Brief klaviatura qo'llab-quvvatlashini so'raydi (A/B/C/D, ←/→, Enter) — yangi web qulayligi.

### 8. Test natijasi
- **W** `StudentTestResultsPage.tsx` — o'z endpointi yo'q, route state'dan `FinishQuizResponse` oladi
- **D** `TestNatijasi`
- **M** `features/session/result_screen` (495 q)
- **Farq** natija ranglari qoidasi (<40% qizil, 40–69% sariq, ≥70% yashil) ikkala tomonda tekshirilishi kerak.

### 9. Natijalar
- **W** `StudentResultsPage.tsx` → `sessions/me/history/`, `sessions/{id}/leaderboard/`
- **D** `Natijalar`
- **M** `features/results` (540 q)
- **⚠ Backend** issue #8: `null` ballar birinchi keladi, `rank` yo'q, `spend_time_seconds` — satr. Ikkala klient ham o'zi saralaydi.

### 10. Natija tafsiloti
- **W** `StudentResultsPage` + `StudentSessionResultPage.tsx` ichidagi bo'lim
- **D** `NatijaTafsiloti` (pastki oyna)
- **M** sheet
- **Farq** brief: pastki oyna → desktopda o'ng panel yoki modal.

### 11. Xatolar tahlili
- **W** `StudentErrorAnalysisPage.tsx` → `sessions/{id}/single-player-error-analysis/`
- **D** `XatolarTahlili`
- **M** `features/session/review`
- **⚠ Backend** issue #6: `question_id` aslida **quiz id** ni saqlaydi; multiplayer qatnashchilari hostning javoblarini ko'radi. Mobil `id` ni ishlatadi va UI'da eslatma beradi.

### 12. Statistika
- **W** `StudentStatisticsPage.tsx` → `analytics/overall/cards`, `recommendation`, `subjects`
- **D** `Statistika` (390×1790)
- **M** `features/statistics`
- **⚠** `multiplayer/{id}/topic-statistic/` doim 500 (issue #10) — chaqirilmaydi.

### 13. Bildirishnomalar
- **W** `StudentNotificationsPage.tsx` → `notifications/`, `{id}/read`, `read-all/`, `multiplayer/join/`, `contact/create/{id}`
- **D** `Bildirishnomalar` (390×1560)
- **M** `features/notifications` + `/ws/notifications/{id}`
- **Farq** web'da WS bormi — tekshirish kerak.

### 14. Profil
- **W** `StudentProfilePage.tsx` (223 q) + `StudentProfileEditPage.tsx` (1154 q)
- **D** `Profil` (390×1010)
- **M** `features/profile` → `users/{id}/`, `users/{id}/avatar/`, `subject/list/`
- **Farq** `CLAUDE.md` 5-qarori: parol o'zgartirish va Google/Telegram login **butunlay yashirilgan** (endpoint yo'q). Web'da login sahifasida Google/Telegram tugmalari bor.

### 15. Musobaqa yaratish
- **W** `StudentCompetitionPage.tsx` (1588 q) → `quizzes/list`, `multiplayer/create/`
- **D** `MusobaqaYaratish`, `MusobaqaYaratishBosh`
- **M** `features/competition`

### 16. Kutish xonasi
- **W** `StudentWaitingRoomPage.tsx` + `components/InviteFriendsModal.tsx` → `info/`, `participants/`, `start/`, `leave/`, `invite/`, `contact/list/`
- **D** `Lobby`, `LobbyQatnashchi`, `LobbyChat`, `LobbyReaksiya`
- **M** `features/competition` + `/ws/quiz/sessions/{id}`
- **Farq** K7. ⚠ Backend issue #13: har `ping` ga `pong` + ortiqcha `error`; ready eventi `participant_read` deb nomlangan (imlo xatosi).

### 17. 1v1 Bellashuv
- **W** **yo'q**
- **D** `FanTanlash`, `RaqibQidirish`, `BattleIntro`, `BattleSavol`, `BattleQuiz`, `QB1…QB5`, `BattleNatija`, `BattleKadrlar`, `BattleSpec`, `QBDizaynTizimi`
- **M** `features/duel` → `/student/duels/overview|subjects|history|{id}` + `/ws/duel`
- **Farq** K6. Butunlay yangi. Unbounded shrifti va animatsiyalar shu yerda.

---

## Keyingi bosqichlar (tasdiqdan keyin)

2. Tokenlar va asos: tema fayli, shriftlar, sidebar + header + responsive grid
3. Umumiy komponentlar: Button, Card, Chip, Stepper, SegmentedControl, ProgressRing, OptionCard, EmptyState, Modal/Drawer, Toast, Skeleton
4. Sahifalar: Asosiy → Test yaratish → Test ishlash → Natijalar/Statistika → Bellashuv/Lobby → qolganlari
5. API integratsiya (mavjud hook'lar qayta ishlatiladi)
6. Tekshiruv: 375 / 768 / 1440 px, konsol toza, lokal backend bilan oxirigacha

## Hal qilinmagan savollar

K1–K10 yuqorida.
