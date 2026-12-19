import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { Sidebar } from '../components/Sidebar';
import { TopNavigation } from '../components/TopNavigation';
import { useTheme } from '../components/ThemeContext';
import { getStoredAuthSession } from '../lib/auth';
import { toDisplayProfile, useCurrentUser } from '../lib/currentUser';

export function DashboardLayout() {
  const { theme: t } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, error } = useCurrentUser();

  // Profil yuklanmaguncha soxta ism ko'rsatmaymiz — `null` skelet chiqaradi.
  const profile = user ? toDisplayProfile(user) : null;

  useEffect(() => {
    if (!error) return;

    // Token yangilash muvaffaqiyatsiz bo'lsa sessiya tozalangan bo'ladi —
    // bunday holatda foydalanuvchini kirish sahifasiga qaytaramiz.
    // Server xatosi (5xx) bo'lsa sessiya joyida, shunchaki xabar ko'rsatamiz.
    if (!getStoredAuthSession()?.access_token) {
      navigate('/login', { replace: true });
    }
  }, [error, navigate]);

  return (
    <div
      className="flex min-h-screen transition-colors duration-300"
      style={{ background: t.bgBase }}
    >
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNavigation
          onMenuClick={() => setMenuOpen(true)}
          profile={profile}
        />
        {error && (
          <div
            className="mx-4 lg:mx-7 mt-4 rounded-xl px-4 py-3 text-sm"
            style={{
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.25)',
              color: '#EF4444',
            }}
          >
            {error}
          </div>
        )}
        <main className="flex-1 p-4 lg:p-7 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
