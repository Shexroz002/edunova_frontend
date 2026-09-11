import { Search, UserPlus, X } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { Contact } from '../../types/chat';

interface ContactsModalProps {
  open: boolean;
  contacts: Contact[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClose: () => void;
}

export function ContactsModal({ open, contacts, searchQuery, onSearchChange, onClose }: ContactsModalProps) {
  const { theme: t } = useTheme();

  if (!open) return null;

  const filteredContacts = contacts.filter((contact) => contact.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <>
      <div className="fixed inset-0 z-50" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      <div
        className="fixed z-50 flex flex-col"
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          borderRadius: '1rem',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(460px, 90vw)',
          maxHeight: 'min(680px, 85vh)',
        }}
      >
        <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: t.border }}>
          <h2 style={{ color: t.textPrimary, fontSize: '20px', fontWeight: '600' }}>Contacts</h2>
          <div className="flex items-center gap-2">
            <button
              className="px-4 py-2 rounded-lg hover:scale-105 active:scale-95 transition-all"
              style={{
                background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '500',
              }}
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>Add Friend</span>
              </div>
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-opacity-50 transition-all" style={{ color: t.textMuted }}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b" style={{ borderColor: t.border }}>
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg" style={{ background: t.bgInput, border: `1px solid ${t.border}` }}>
            <Search className="w-5 h-5" style={{ color: t.textMuted }} />
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="flex-1 bg-transparent outline-none"
              style={{ color: t.textPrimary, fontSize: '15px' }}
            />
            {searchQuery && (
              <button onClick={() => onSearchChange('')} style={{ color: t.textMuted }}>
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredContacts.map((contact) => (
            <button
              key={contact.id}
              className="w-full flex items-center gap-3 px-5 py-3 hover:bg-opacity-50 transition-all"
              style={{ background: 'transparent' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = t.isDark ? 'rgba(51,65,85,0.3)' : '#f9fafb';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <div className="relative">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{
                    background: t.isDark ? 'linear-gradient(135deg, #7C3AED, #6366F1)' : 'linear-gradient(135deg, #6366F1, #4F46E5)',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: '600',
                  }}
                >
                  {contact.avatar}
                </div>
                {contact.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2" style={{ background: '#22C55E', borderColor: t.bgCard }} />
                )}
              </div>

              <div className="flex-1 min-w-0 text-left">
                <p style={{ color: t.textPrimary, fontSize: '15px', fontWeight: '500' }}>{contact.name}</p>
                <p style={{ color: contact.isOnline ? '#22C55E' : t.textMuted, fontSize: '13px' }}>{contact.lastSeen}</p>
              </div>
            </button>
          ))}

          {filteredContacts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <UserPlus className="w-12 h-12 mb-3" style={{ color: t.textMuted, opacity: 0.5 }} />
              <p style={{ color: t.textMuted, fontSize: '15px' }}>No contacts found</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

