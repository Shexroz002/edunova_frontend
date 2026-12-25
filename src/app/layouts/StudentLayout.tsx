import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  BarChart3,
  Bell,
  BookOpen,
  LayoutDashboard,
  Moon,
  Search,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { TelegramBars } from '../components/registon/TelegramBars';
import { useTheme } from '../components/ThemeContext';
import { toDisplayProfile, useCurrentUser } from '../lib/currentUser';
import { avatarHue } from '../lib/registon';
import { useUnreadCount } from '../lib/useUnreadCount';

/**
 * O'quvchi qobig'i — Registon dizayni.
 *
 * Tablar mobil `student_shell.dart` dagi `_destinations` bilan bir xil va
 * o'sha tartibda: Asosiy, Testlar, Statistika, Profil. Guruhlar, Do'stlar va
 * Suhbatlar tab emas — ular to'liq ekran sahifalari; Do'stlar har qanday tab
 * sahifasining header tugmasidan ochiladi.
 *
 * Web uchun moslashtirish (brief 3-qoidasi): telefon o'lchamida mobil kabi
 * pastki panel, 768–1199 da ikonkali rail, 1200 dan keng ekranda yozuvli
 * sidebar.
 */

const NAV_ITEMS = [
  { label: 'Bosh sahifa', short: 'Asosiy', icon: LayoutDashboard, path: '/student', end: true },
  { label: 'Testlar', short: 'Testlar', icon: BookOpen, path: '/student/tests', end: false },
  { label: 'Statistika', short: 'Statistika', icon: BarChart3, path: '/student/statistics', end: false },
  { label: 'Profil', short: 'Profil', icon: User, path: '/student/profile', end: false },
] as const;

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="r-title select-none"
      style={{
        fontSize: compact ? 20 : 24,
        fontWeight: 700,
        letterSpacing: '-0.5px',
        color: 'var(--r-primary)',
      }}
    >
      edunova
    </span>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme.isDark ? "Yorug' rejimga o'tish" : "Qorong'u rejimga o'tish"}
      className="flex items-center justify-center shrink-0"
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        background: 'var(--r-surface)',
        border: '1px solid var(--r-border)',
        color: 'var(--r-text)',
      }}
    >
      {theme.isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
}

/** Qo'ng'iroq — o'qilmagan soni bilan (soxta nuqta emas). */
function NotificationBell({ userId }: { userId: number | null }) {
  const navigate = useNavigate();
  const unread = useUnreadCount(userId);

  return (
    <button
      type="button"
      onClick={() => navigate('/student/notifications')}
      aria-label={unread > 0 ? `Bildirishnomalar, ${unread} ta o'qilmagan` : 'Bildirishnomalar'}
      className="relative flex items-center justify-center shrink-0"
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        background: 'var(--r-surface)',
        border: '1px solid var(--r-border)',
        color: 'var(--r-text)',
      }}
    >
      <Bell className="w-5 h-5" strokeWidth={1.75} />
      {unread > 0 && (
        <span
          className="absolute flex items-center justify-center tabular-nums"
          style={{
            top: 4,
            right: 4,
            minWidth: 18,
            height: 18,
            padding: '0 5px',
            borderRadius: 999,
            background: 'var(--r-error)',
            color: '#FFFFFF',
            fontSize: 11,
            fontWeight: 700,
            border: '2px solid var(--r-surface)',
          }}
        >
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  );
}

function FriendsButton() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate('/student/friends')}
      aria-label="Do'stlar"
      className="flex items-center justify-center shrink-0"
      style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        background: 'var(--r-surface)',
        border: '1px solid var(--r-border)',
        color: 'var(--r-text)',
      }}
    >
      <Users className="w-5 h-5" strokeWidth={1.75} />
    </button>
  );
}

function NavItem({
  item, variant,
}: {
  item: (typeof NAV_ITEMS)[number];
  variant: 'sidebar' | 'rail' | 'bottom';
}) {
  const Icon = item.icon;
  const label = variant === 'sidebar' ? item.label : item.short;

  return (
    <NavLink
      to={item.path}
      end={item.end}
      className="flex items-center transition-colors"
      style={({ isActive }) => {
        const active = {
          color: isActive ? 'var(--r-primary)' : 'var(--r-text2)',
          background: isActive && variant === 'sidebar' ? 'var(--r-tint)' : 'transparent',
          fontWeight: isActive ? 700 : 500,
        };
        if (variant === 'sidebar') {
          return { ...active, gap: 12, height: 48, padding: '0 14px', borderRadius: 'var(--r-radius-btn)', fontSize: 15 };
        }
        if (variant === 'rail') {
          return { ...active, flexDirection: 'column', gap: 4, height: 60, justifyContent: 'center', fontSize: 11 };
        }
        return { ...active, flexDirection: 'column', gap: 3, height: 58, justifyContent: 'center', flex: 1, fontSize: 11 };
      }}
    >
      {({ isActive }) => (
        <>
          <Icon className="w-6 h-6 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
          <span className={variant === 'sidebar' ? 'truncate' : ''}>{label}</span>
        </>
      )}
    </NavLink>
  );
}

export function StudentLayout() {
  const { theme } = useTheme();
  const { user } = useCurrentUser();
  const profile = user ? toDisplayProfile(user) : null;
  const initials = profile
    ? profile.fullName.trim().split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase()
    : '';

  return (
    // `dark` klassi shu yerda qo'yiladi: `ThemeContext` uni DOM'ga yozmaydi,
    // faqat JS tokenlarini beradi, shuning uchun CSS o'zgaruvchilari undan
    // xabar topmaydi. Klass ildizda turgani uchun o'zgaruvchilar butun
    // o'quvchi daraxtiga tarqaladi; o'qituvchi sahifalariga ta'sir qilmaydi.
    <div
      className={`registon flex min-h-screen${theme.isDark ? ' dark' : ''}`}
      style={{
        background: 'var(--r-bg)',
        padding: 'var(--r-safe-top) var(--r-safe-right) 0 var(--r-safe-left)',
      }}
    >
      <TelegramBars surface />

      {/* ── Sidebar (≥1200) ────────────────────────────── */}
      <aside
        className="hidden xl:flex flex-col shrink-0"
        style={{ width: 248, background: 'var(--r-surface)', borderRight: '1px solid var(--r-border)' }}
      >
        <div className="px-5 h-20 flex items-center">
          <Logo />
        </div>
        <nav className="px-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => <NavItem key={item.path} item={item} variant="sidebar" />)}
        </nav>
      </aside>

      {/* ── Rail (768–1199) ────────────────────────────── */}
      <aside
        className="hidden md:flex xl:hidden flex-col shrink-0"
        style={{ width: 84, background: 'var(--r-surface)', borderRight: '1px solid var(--r-border)' }}
      >
        <div className="h-20 flex items-center justify-center">
          <span className="r-title" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-primary)' }}>e</span>
        </div>
        <nav className="flex flex-col gap-1 px-2">
          {NAV_ITEMS.map((item) => <NavItem key={item.path} item={item} variant="rail" />)}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Header ───────────────────────────────────── */}
        <header
          className="shrink-0 flex items-center gap-3 px-4 md:px-6"
          style={{ height: 80, background: 'var(--r-surface)', borderBottom: '1px solid var(--r-border)' }}
        >
          <div className="md:hidden">
            <Logo compact />
          </div>

          <label className="hidden md:flex items-center gap-2.5 flex-1 max-w-sm">
            <span className="sr-only">Qidiruv</span>
            <span
              className="flex items-center gap-2.5 w-full"
              style={{
                height: 44,
                padding: '0 14px',
                borderRadius: 'var(--r-radius-btn)',
                background: 'var(--r-bg)',
                border: '1px solid var(--r-border)',
              }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--r-text2)' }} />
              <input
                type="search"
                placeholder="Test yoki fan qidiring..."
                className="flex-1 min-w-0 bg-transparent outline-none"
                style={{ fontSize: 14, color: 'var(--r-text)' }}
              />
            </span>
          </label>

          <div className="flex items-center gap-2 ml-auto">
            <FriendsButton />
            <NotificationBell userId={user?.id ?? null} />
            <ThemeToggle />

            <NavLink
              to="/student/profile"
              className="hidden md:flex items-center gap-2.5 pl-1"
              aria-label="Profil"
            >
              {profile?.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt=""
                  className="object-cover"
                  style={{ width: 40, height: 40, borderRadius: '50%' }}
                />
              ) : (
                <span
                  className="flex items-center justify-center"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: profile ? avatarHue(profile.fullName) : 'var(--r-avatar)',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                >
                  {initials}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        {/* ── Kontent ──────────────────────────────────── */}
        <main className="flex-1 overflow-auto pb-[calc(58px+var(--r-safe-bottom))] md:pb-[var(--r-safe-bottom)]">
          <Outlet />
        </main>
      </div>

      {/* ── Pastki panel (<768) ────────────────────────── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex"
        style={{
          background: 'var(--r-surface)', borderTop: '1px solid var(--r-border)',
          padding: '0 var(--r-safe-right) var(--r-safe-bottom) var(--r-safe-left)',
        }}
      >
        {NAV_ITEMS.map((item) => <NavItem key={item.path} item={item} variant="bottom" />)}
      </nav>
    </div>
  );
}
