import { BarChart3, Bookmark, ChevronLeft, Moon, PhoneCall, Radio, Settings, User, UserPlus, Users, Wallet, X } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';

interface SideMenuProps {
  open: boolean;
  onClose: () => void;
  onOpenContacts: () => void;
}

export function SideMenu({ open, onClose, onOpenContacts }: SideMenuProps) {
  const { theme: t, toggleTheme } = useTheme();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-50" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      <div
        className="fixed top-0 left-0 bottom-0 z-50 w-80 max-w-[85vw] flex flex-col shadow-2xl animate-slide-in"
        style={{ background: t.bgCard, animation: 'slideInLeft 0.3s ease-out' }}
      >
        <div className="p-6 border-b" style={{ borderColor: t.border }}>
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden"
              style={{
                background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
              }}
            >
              <User className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h3 style={{ color: t.textPrimary, fontWeight: '600', fontSize: '18px' }}>Shehroz</h3>
              <button style={{ color: t.isDark ? '#818CF8' : '#6366F1', fontSize: '14px' }} className="hover:opacity-80 transition-opacity">
                Set Emoji Status
              </button>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-opacity-50 transition-all" style={{ color: t.textMuted }}>
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="py-2">
            {[
              { icon: User, label: 'My Profile' },
              { icon: Wallet, label: 'Wallet', badge: 'NEW' },
              { icon: Users, label: 'New Group' },
              { icon: Radio, label: 'New Channel' },
              { icon: UserPlus, label: 'Contacts', action: onOpenContacts },
              { icon: PhoneCall, label: 'Calls' },
              { icon: Bookmark, label: 'Saved Messages' },
              { icon: Settings, label: 'Settings' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  className="w-full flex items-center gap-3 px-6 py-3 hover:bg-opacity-50 transition-all justify-between"
                  style={{ background: 'transparent' }}
                  onClick={item.action}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.3)' : '#f9fafb';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" style={{ color: t.textSecondary }} />
                    <span style={{ color: t.textPrimary, fontSize: '15px' }}>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className="px-2 py-0.5 rounded text-xs"
                      style={{
                        background: t.isDark ? '#1E40AF' : '#3B82F6',
                        color: '#fff',
                        fontWeight: '600',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 border-t" style={{ borderColor: t.border }}>
          <button className="w-full flex items-center gap-3 justify-between" onClick={toggleTheme}>
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5" style={{ color: t.textSecondary }} />
              <span style={{ color: t.textPrimary, fontSize: '15px' }}>Night Mode</span>
            </div>
            <div className="relative w-11 h-6 rounded-full transition-all" style={{ background: t.isDark ? '#3B82F6' : '#D1D5DB' }}>
              <div
                className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
                style={{ left: t.isDark ? '24px' : '4px' }}
              />
            </div>
          </button>
        </div>

        <style>{`
          @keyframes slideInLeft {
            from { transform: translateX(-100%); }
            to { transform: translateX(0); }
          }
        `}</style>
      </div>
    </>
  );
}

