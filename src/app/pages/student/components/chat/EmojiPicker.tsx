import { useTheme } from '../../../../components/ThemeContext';

interface EmojiPickerProps {
  open: boolean;
  message: string;
  onSelectEmoji: (emoji: string) => void;
  onClose: () => void;
}

const categories = [
  {
    title: '😊 Tabassum & Hissiyotlar',
    items: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻'],
  },
  {
    title: '❤️ Yuraklar & Belgilar',
    items: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💝', '💘', '💟', '✨', '⭐', '🌟', '💫', '⚡', '🔥', '💥', '💯', '✅', '✔️', '❌', '❎', '⚠️'],
  },
  {
    title: "👋 Qo'l belgilari",
    items: ['👋', '🤚', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾', '🦿'],
  },
  {
    title: '🐶 Hayvonlar & Tabiat',
    items: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🙈', '🙉', '🙊', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦀', '🦞', '🦐', '🐠', '🐟', '🐡', '🐬', '🦈', '🐳', '🐋', '🐊', '🐆', '🐅', '🐃', '🐂', '🐄', '🦌'],
  },
  {
    title: '🍕 Ovqat & Ichimliklar',
    items: ['🍎', '🍏', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🌰', '🍞', '🥐', '🥖', '🥨', '🥯', '🧇', '🥞', '🧈', '🍕', '🍔', '🍟', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧂', '🍱', '🍘', '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🍥', '🥮', '🍡', '🥟', '🥠', '🥡', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯', '🍼', '🥛', '☕', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤', '🧃', '🧉'],
  },
  {
    title: '⚽ Sport & Faoliyat',
    items: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '🤺', '⛹️', '🤾', '🏌️', '🏇', '🧘', '🏊', '🤽', '🚣', '🧗', '🚴', '🚵', '🎖️', '🏆', '🏅', '🥇', '🥈', '🥉'],
  },
  {
    title: '🚗 Sayohat & Joylar',
    items: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🚚', '🚛', '🚜', '🛴', '🚲', '🛵', '🏍️', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚞', '🚝', '🚄', '🚅', '🚈', '🚂', '🚆', '🚇', '🚊', '🚉', '✈️', '🛫', '🛬', '🛩️', '💺', '🚁', '🛰️', '🚀', '🛸', '⛵', '🚤', '🛥️', '🛳️', '⛴️', '🚢', '⚓', '⛽', '🚧', '🚦', '🚥', '🗺️', '🗿', '🗽'],
  },
  {
    title: '💻 Narsalar',
    items: ['⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💽', '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️', '⏰', '🕰️', '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯️', '🧯', '🛢️', '💸', '💵', '💴', '💶', '💷', '💰', '💳', '💎', '⚖️', '🧰', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️', '🧱', '⛓️', '🧲', '🔫', '💣', '🧨', '🔪', '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '⚱️', '🏺', '🔮', '📿', '🧿', '💈', '⚗️', '🔭', '🔬', '🕳️', '💊', '💉', '🩸', '🩹', '🩺', '🌡️', '🧬', '🦠', '🧫', '🧪', '🧻'],
  },
  {
    title: '🎵 Ramzlar',
    items: ['🎵', '🎶', '🎼', '🎹', '🎸', '🎺', '🎷', '🎻', '🥁', '🎭', '🎨', '🎬', '🎤', '🎧', '🎮', '👾', '🎯', '🎲', '🎰', '🎳', '♠️', '♥️', '♦️', '♣️', '🃏', '🀄', '🎴', '📚', '📖', '📝', '✏️', '✒️', '🖊️', '🖍️', '📌', '📍', '✂️', '📐', '📏', '📎', '🔗', '📔', '📕', '📗', '📘', '📙', '📓', '📒', '📃', '📄', '📰', '🗞️', '📑', '🔖', '🏷️', '💼', '📁', '📂', '🗂️', '📅', '📆', '🗒️', '🗓️', '📇', '📈', '📉', '📊', '📋', '🖇️'],
  },
];

const recent = ['🔥', '❤️', '👍', '😂', '😊', '🎉', '👏', '🙏'];

export function EmojiPicker({ open, message, onSelectEmoji, onClose }: EmojiPickerProps) {
  const { theme: t } = useTheme();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} style={{ background: 'rgba(0,0,0,0.1)' }} />
      <div
        className="fixed bottom-24 right-4 lg:right-6 rounded-2xl shadow-xl z-40 flex flex-col"
        style={{
          background: t.bgCard,
          border: `1px solid ${t.border}`,
          width: 'min(320px, calc(100vw - 32px))',
          maxHeight: 'min(450px, calc(100vh - 200px))',
        }}
      >
        <div
          className="overflow-y-auto flex-1 p-4 emoji-scroll"
          style={{
            maxHeight: 'min(380px, calc(100vh - 280px))',
            scrollbarWidth: 'thin',
            scrollbarColor: `${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'} transparent`,
          }}
        >
          {categories.map((category) => (
            <div className="mb-4" key={category.title}>
              <h3 className="text-xs font-semibold mb-2 px-1" style={{ color: t.textMuted }}>
                {category.title}
              </h3>
              <div className="grid grid-cols-8 gap-1">
                {category.items.map((emoji, index) => (
                  <button
                    key={`${category.title}-${index}`}
                    onClick={() => {
                      onSelectEmoji(emoji);
                      onClose();
                    }}
                    className="p-1.5 rounded-lg hover:bg-opacity-50 transition-all aspect-square flex items-center justify-center"
                    style={{ background: 'transparent' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = t.bgButton;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span className="text-2xl">{emoji}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t px-4 py-3" style={{ borderColor: t.border }}>
          <div className="flex items-center justify-between gap-1">
            {recent.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                onClick={() => {
                  onSelectEmoji(emoji);
                  onClose();
                }}
                className="p-2 rounded-lg hover:bg-opacity-50 transition-all"
                style={{ background: 'transparent' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = t.bgButton;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <span className="text-xl">{emoji}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <input type="hidden" value={message} readOnly />
    </>
  );
}

