import { File, Image as ImageIcon, Music, Video, VideoIcon } from 'lucide-react';
import { useTheme } from '../../../../components/ThemeContext';
import type { AttachmentType } from '../../types/chat';

interface AttachmentOptionsProps {
  open: boolean;
  onClose: () => void;
  onSelectFiles: (accept: string, type?: AttachmentType) => void;
  onRecordVideoMessage: () => void;
}

export function AttachmentOptions({
  open,
  onClose,
  onSelectFiles,
  onRecordVideoMessage,
}: AttachmentOptionsProps) {
  const { theme: t } = useTheme();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-10" onClick={onClose} />
      <div
        className="absolute bottom-20 left-4 z-20 max-h-[60vh] overflow-y-auto rounded-lg p-2 shadow-xl lg:left-6"
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          minWidth: '180px',
        }}
      >
        {[
          { label: 'Rasm', icon: ImageIcon, color: '#EC4899', bg: t.isDark ? 'rgba(236,72,153,0.2)' : 'rgba(236,72,153,0.1)', action: () => onSelectFiles('image/*', 'image') },
          { label: 'Video', icon: Video, color: '#EF4444', bg: t.isDark ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.1)', action: () => onSelectFiles('video/*', 'video') },
          { label: 'Audio', icon: Music, color: '#14B8A6', bg: t.isDark ? 'rgba(20,184,166,0.2)' : 'rgba(20,184,166,0.1)', action: () => onSelectFiles('audio/*', 'audio') },
          { label: 'Video xabar', icon: VideoIcon, color: '#F59E0B', bg: t.isDark ? 'rgba(245,158,11,0.2)' : 'rgba(245,158,11,0.1)', action: onRecordVideoMessage },
          { label: 'Fayl', icon: File, color: '#6366F1', bg: t.isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)', action: () => onSelectFiles('*/*') },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left"
              style={{ background: 'transparent' }}
              onClick={() => {
                item.action();
                onClose();
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = t.bgButton;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: item.bg }}>
                <Icon className="w-5 h-5" style={{ color: item.color }} />
              </div>
              <span className="text-sm font-medium" style={{ color: t.textPrimary }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
