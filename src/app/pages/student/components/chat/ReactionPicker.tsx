import { useTheme } from '../../../../components/ThemeContext';

interface ReactionPickerProps {
  open: boolean;
  isMine: boolean;
  quickReactions: string[];
  onPickReaction: (emoji: string) => void;
  onClose: () => void;
}

export function ReactionPicker({ open, isMine, quickReactions, onPickReaction, onClose }: ReactionPickerProps) {
  const { theme: t } = useTheme();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div
        className={`reaction-picker-mobile absolute ${isMine ? 'right-0' : 'left-0'} top-full mt-2 rounded-xl shadow-xl z-30 p-2 sm:p-3 flex flex-wrap gap-1 sm:gap-2`}
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          borderRadius: 'var(--radius-lg)',
          maxWidth: 'min(320px, 90vw)',
        }}
      >
        {quickReactions.map((emoji) => (
          <button
            key={emoji}
            onClick={() => onPickReaction(emoji)}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
            style={{ background: t.bgButton, borderRadius: 'var(--radius-md)' }}
          >
            <span className="text-xl sm:text-2xl">{emoji}</span>
          </button>
        ))}
      </div>
    </>
  );
}

