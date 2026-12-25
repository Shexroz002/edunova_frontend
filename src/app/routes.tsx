import { useCallback, useEffect, useReducer, useState } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation, useNavigate } from 'react-router';
import { ThemeProvider } from './components/ThemeContext';
import { CHAT_ENABLED } from './lib/features';
import { StudentMistakesPage } from './pages/student/mistakes/StudentMistakesPage';
import { MistakeReviewPage } from './pages/student/mistakes/MistakeReviewPage';
import { DuelLobbyPage } from './pages/student/duel/DuelLobbyPage';
import { DuelPage } from './pages/student/duel/DuelPage';
import { DuelReviewPage } from './pages/student/duel/DuelReviewPage';
import { TelegramSignIn } from './TelegramGate';
import { BotLinkPage } from './BotLinkPage';
import { parseBotLink } from './lib/botLink';
import { isTelegram } from './lib/telegram';
import { useTelegramRouteBack } from './lib/telegramBack';
import { DashboardLayout } from './layouts/DashboardLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { getDefaultRouteForRole, getStoredAuthSession, getStoredUserRole } from './lib/auth';
import { DeleteAccountPage } from './pages/common/DeleteAccountPage';
import { PrivacyPage } from './pages/common/PrivacyPage';
import { DashboardPage } from './pages/teacher/DashboardPage.tsx';
import { StudentsPage } from './pages/teacher/StudentsPage.tsx';
import { StudentProfilePage as TeacherStudentProfilePage } from './pages/teacher/StudentProfilePage.tsx';
import { ClassesPage } from './pages/teacher/ClassesPage.tsx';
import { ClassDetailPage } from './pages/teacher/ClassDetailPage.tsx';
import { ClassMembersPage } from './pages/teacher/ClassMembersPage.tsx';
import { QuizzesPage } from './pages/teacher/QuizzesPage.tsx';
import { QuizDetailPage } from './pages/teacher/QuizDetailPage.tsx';
import { QuizQuestionEditPage } from './pages/teacher/QuizQuestionEditPage.tsx';
import { LivePage } from './pages/teacher/LivePage.tsx';
import { ActiveSessionPage } from './pages/teacher/ActiveSessionPage.tsx';
import { SessionResultPage } from './pages/teacher/SessionResultPage.tsx';
import { WaitingRoomPage } from './pages/teacher/WaitingRoomPage.tsx';
import { AnalyticsPage } from './pages/teacher/AnalyticsPage.tsx';
import { LeaderboardPage } from './pages/teacher/LeaderboardPage.tsx';
import { SettingsPage } from './pages/teacher/SettingsPage.tsx';
import { LoginPage } from './pages/common/LoginPage.tsx';
import { RegisterPage } from './pages/common/RegisterPage.tsx';
import { NotFoundPage, RouteErrorBoundary } from './pages/common/ErrorPage.tsx';
import { RegistonPage } from './components/registon';
import { StudentHomePage } from './pages/student/home/StudentHomePage';
import { CreateQuizPage } from './pages/student/quizCreate/CreateQuizPage';
import { StudentTestsPage } from './pages/student/tests/StudentTestsPage';
import { StudentFriendsPage } from './pages/student/friends/StudentFriendsPage';
import { StudentStatisticsPage } from './pages/student/stats/StudentStatisticsPage';
import { StudentProfilePage } from './pages/student/profile/StudentProfilePage';
import { StudentResultsPage } from './pages/student/results/StudentResultsPage';
import { QuizDetailPage as StudentQuizDetailPage } from './pages/student/tests/QuizDetailPage';
import { QuestionEditPage } from './pages/student/questionEdit/QuestionEditPage';
import { StudentCompetitionPage } from './pages/student/competition/CompetitionCreatePage';
import { StudentWaitingRoomPage } from './pages/student/competition/StudentWaitingRoomPage';
import { PlayPage } from './pages/student/play/PlayPage';
import { StudentTestResultPage } from './pages/student/play/ResultPage';
import { StudentErrorAnalysisPage } from './pages/student/play/ReviewPage';
import { StudentNotificationsPage } from './pages/student/notifications/StudentNotificationsPage';
import { StudentProfileEditPage } from './pages/student/profile/StudentProfileEditPage';
import { StudentGroupsPage } from './pages/student/StudentGroupsPage';
import { StudentGroupDetailPage } from './pages/student/StudentGroupDetailPage';
import { StudentSessionResultPage } from './pages/student/StudentSessionResultPage';
import { StudentChatPage } from './pages/student/StudentChatPage';

function ThemedLayout() {
  return (
      <ThemeProvider>
        <DashboardLayout />
      </ThemeProvider>
  );
}

function ThemedLogin() {
  return (
      <ThemeProvider>
        <LoginPage />
      </ThemeProvider>
  );
}

function ThemedRegister() {
  return (
      <ThemeProvider>
        <RegisterPage />
      </ThemeProvider>
  );
}

function ThemedStudentLayout() {
  return (
      <ThemeProvider>
        <StudentLayout />
      </ThemeProvider>
  );
}

function ThemedPlayPage() {
  return (
      <ThemeProvider defaultRole="schoolboy">
        <RegistonPage surface>
          <PlayPage />
        </RegistonPage>
      </ThemeProvider>
  );
}

function ThemedQuestionEditPage() {
  return (
      <ThemeProvider defaultRole="schoolboy">
        <RegistonPage>
          <QuestionEditPage />
        </RegistonPage>
      </ThemeProvider>
  );
}

function ThemedDuelPage() {
  return (
    <ThemeProvider defaultRole="schoolboy">
      <RegistonPage>
        <DuelPage />
      </RegistonPage>
    </ThemeProvider>
  );
}

function ThemedStudentChatPage() {
  return (
      <ThemeProvider>
        <StudentChatPage />
      </ThemeProvider>
  );
}

/*
  Telegram rejimida login sahifasi yo'q: sessiya yo'qolsa, ikkala himoya ham
  shu joyning o'zida qayta kiradi. `/login` ga boradigan boshqa hamma yo'l
  (chiqish, xato sahifasi, qobiqlar) `PublicOnlyRoute` orqali o'tadi.
  Kirgandan keyin himoya qayta chiziladi va yangi sessiyani o'qiydi; manzil
  o'zgarmagani uchun o'quvchi turgan sahifasida qoladi.
*/
function PublicOnlyRoute() {
  const [, recheck] = useReducer((count: number) => count + 1, 0);
  const session = getStoredAuthSession();
  const role = getStoredUserRole();

  if (session?.access_token && role) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  if (isTelegram()) return <TelegramSignIn onReady={recheck} />;

  return <Outlet />;
}

function RequireRoleRoute({ allowedRole }: { allowedRole: 'teacher' | 'schoolboy' }) {
  const [, recheck] = useReducer((count: number) => count + 1, 0);
  const session = getStoredAuthSession();
  const currentRole = getStoredUserRole();

  if (!session?.access_token || !currentRole) {
    if (isTelegram()) return <TelegramSignIn onReady={recheck} />;
    return <Navigate to="/login" replace />;
  }

  if (currentRole !== allowedRole) {
    return <Navigate to={getDefaultRouteForRole(currentRole)} replace />;
  }

  return <Outlet />;
}

/*
  Ochiq huquqiy sahifalar — Google Play talabi.

  Ular `PublicOnlyRoute` dan ham, `RequireRoleRoute` dan ham **tashqarida**
  turadi: kirmagan odam ham, kirgan odam ham ochadi va Telegram rejimida
  `TelegramSignIn` ularni to'smaydi.
*/
function ThemedPrivacy() {
  return (
    <ThemeProvider>
      <PrivacyPage />
    </ThemeProvider>
  );
}

function ThemedDeleteAccount() {
  return (
    <ThemeProvider>
      <DeleteAccountPage />
    </ThemeProvider>
  );
}

function ThemedNotFound() {
  return (
      <ThemeProvider>
        <NotFoundPage />
      </ThemeProvider>
  );
}

function ThemedRouteError() {
  return (
      <ThemeProvider>
        <RouteErrorBoundary />
      </ThemeProvider>
  );
}

function Root() {
  useTelegramRouteBack();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [link, setLink] = useState(() => (isTelegram() ? parseBotLink(window.location) : null));
  const [target, setTarget] = useState<string | null>(null);

  const open = useCallback((path: string) => {
    setTarget(path.split('?')[0]);
    // Avval bosh sahifa: ochilgan sahifadan "Orqaga" shu yerga qaytadi.
    navigate('/student', { replace: true });
    if (path !== '/student') navigate(path);
  }, [navigate]);

  // Marshrutlar faqat yangi manzilda chiziladi: ildizdagi rol himoyasi
  // ertaroq chizilsa, ochilgan sahifani `/student` bilan almashtirib yuboradi.
  useEffect(() => {
    if (pathname === target) setLink(null);
  }, [pathname, target]);

  if (link !== null) return <BotLinkPage link={link} onOpen={open} />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    // Butun daraxt uchun bitta xato chegarasi: aks holda React Router
    // o'zining dev xato ekranini ko'rsatadi.
    ErrorBoundary: ThemedRouteError,
    Component: Root,
    children: [
  {
    Component: PublicOnlyRoute,
    children: [
      {
        path: '/login',
        Component: ThemedLogin,
      },
      {
        path: '/register',
        Component: ThemedRegister,
      },
    ],
  },
  {
    Component: () => <RequireRoleRoute allowedRole="schoolboy" />,
    children: [
      // Chat vaqtincha o'chirilgan: `CHAT_ENABLED` ni `true` qilish uni
      // qaytaradi (`lib/features.ts`).
      ...(CHAT_ENABLED ? [{
        path: '/student/chat',
        Component: ThemedStudentChatPage,
      }] : []),
      {
        // Mobilda bu ekran tab qobig'i ustidan ochiladi: test ishlash paytida
        // tablar tasdiqsiz chiqib ketishga yo'l qo'ymasligi kerak.
        path: '/student/test-taking/:id',
        Component: ThemedPlayPage,
      },
      {
        // Bellashuv ham butun ekranli sahna: navbat, VS va poyga tab
        // qobig'isiz chiziladi (mobil `duel_screen.dart`).
        path: '/student/duel/:subject',
        Component: ThemedDuelPage,
      },
      {
        // Savol tahriri ham qobiqdan tashqarida: mobilda ham tab paneli
        // yo'q, va tab bosilishi saqlanmagan o'zgarish ogohlantirishini
        // chetlab o'tardi (`question_edit_screen.dart`).
        path: '/student/questions/:id/edit',
        Component: ThemedQuestionEditPage,
      },
      {
        path: '/student',
        Component: ThemedStudentLayout,
        children: [
          { index: true, Component: StudentHomePage },
          { path: 'tests', Component: StudentTestsPage },
          { path: 'tests/:id', Component: StudentQuizDetailPage },
          { path: 'group', Component: StudentGroupsPage },
          { path: 'group/:id', Component: StudentGroupDetailPage },
          { path: 'session-results/:id', Component: StudentSessionResultPage },
          { path: 'friends', Component: StudentFriendsPage },
          { path: 'competition', Component: StudentCompetitionPage },
          { path: 'statistics', Component: StudentStatisticsPage },
          { path: 'profile', Component: StudentProfilePage },
          { path: 'edit-profile', Component: StudentProfileEditPage },
          { path: 'results', Component: StudentResultsPage },
          { path: 'mistakes', Component: StudentMistakesPage },
          { path: 'mistakes/review', Component: MistakeReviewPage },
          { path: 'duel', Component: DuelLobbyPage },
          { path: 'duel/review/:id', Component: DuelReviewPage },
          { path: 'waiting-room/:id', Component: StudentWaitingRoomPage },
          { path: 'test-results/:id', Component: StudentTestResultPage },
          { path: 'error-analysis/:id', Component: StudentErrorAnalysisPage },
          { path: 'notifications', Component: StudentNotificationsPage },
          { path: 'quiz/new', Component: CreateQuizPage },
        ],
      },
    ],
  },
  {
    Component: () => <RequireRoleRoute allowedRole="teacher" />,
    children: [
      {
        path: '/',
        Component: ThemedLayout,
        children: [
          { index: true, Component: DashboardPage },
          { path: 'students',     Component: StudentsPage },
          { path: 'students/:id', Component: TeacherStudentProfilePage },
          { path: 'classes',      Component: ClassesPage },
          { path: 'classes/:id',  Component: ClassDetailPage },
          { path: 'classes/:id/members', Component: ClassMembersPage },
          { path: 'quizzes',      Component: QuizzesPage },
          { path: 'quizzes/:id',  Component: QuizDetailPage },
          { path: 'quizzes/:quizId/questions/:qnum/edit',     Component: QuizQuestionEditPage },
          { path: 'live',                Component: LivePage },
          { path: 'live/session',        Component: ActiveSessionPage },
          { path: 'live/waiting-room',   Component: WaitingRoomPage },
          { path: 'live/results/:id',    Component: SessionResultPage },
          { path: 'analytics',    Component: AnalyticsPage },
          { path: 'leaderboard',  Component: LeaderboardPage },
          { path: 'settings',     Component: SettingsPage },
        ],
      },
    ],
  },
  {
    path: '/privacy',
    Component: ThemedPrivacy,
  },
  {
    path: '/delete-account',
    Component: ThemedDeleteAccount,
  },
  {
    path: '*',
    Component: ThemedNotFound,
  },
    ],
  },
]);
