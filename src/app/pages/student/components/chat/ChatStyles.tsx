import { useTheme } from '../../../../components/ThemeContext';

export function ChatStyles() {
  const { theme: t } = useTheme();

  return (
    <style>{`
      .chat-list-scroll::-webkit-scrollbar {
        width: 6px;
        display: none;
      }
      .chat-list-scroll {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
      @media (min-width: 1024px) {
        .chat-list-scroll::-webkit-scrollbar {
          display: block;
        }
        .chat-list-scroll {
          scrollbar-width: thin;
        }
        .chat-list-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .chat-list-scroll::-webkit-scrollbar-thumb {
          background: ${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'};
          border-radius: 3px;
        }
        .chat-list-scroll::-webkit-scrollbar-thumb:hover {
          background: ${t.isDark ? 'rgba(148,163,184,0.5)' : 'rgba(100,116,139,0.5)'};
        }
      }

      .messages-scroll::-webkit-scrollbar {
        width: 6px;
        display: none;
      }
      .messages-scroll {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
      @media (min-width: 1024px) {
        .messages-scroll::-webkit-scrollbar {
          display: block;
        }
        .messages-scroll {
          scrollbar-width: thin;
        }
        .messages-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .messages-scroll::-webkit-scrollbar-thumb {
          background: ${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'};
          border-radius: 3px;
        }
        .messages-scroll::-webkit-scrollbar-thumb:hover {
          background: ${t.isDark ? 'rgba(148,163,184,0.5)' : 'rgba(100,116,139,0.5)'};
        }
      }

      .emoji-scroll::-webkit-scrollbar {
        width: 6px;
      }
      .emoji-scroll::-webkit-scrollbar-track {
        background: transparent;
      }
      .emoji-scroll::-webkit-scrollbar-thumb {
        background: ${t.isDark ? 'rgba(148,163,184,0.3)' : 'rgba(100,116,139,0.3)'};
        border-radius: 3px;
      }
      .emoji-scroll::-webkit-scrollbar-thumb:hover {
        background: ${t.isDark ? 'rgba(148,163,184,0.5)' : 'rgba(100,116,139,0.5)'};
      }

      @supports (padding: env(safe-area-inset-top)) {
        .safe-top {
          padding-top: env(safe-area-inset-top);
        }
        .safe-bottom {
          padding-bottom: env(safe-area-inset-bottom);
        }
      }

      .no-bounce {
        overscroll-behavior: contain;
      }

      .mobile-vh {
        height: 100vh;
      }

      @supports (-webkit-touch-callout: none) {
        .mobile-vh {
          height: -webkit-fill-available;
        }
      }

      .message-container {
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }

      .message-content {
        -webkit-user-select: text;
        user-select: text;
      }

      button {
        touch-action: manipulation;
      }

      .smooth-scroll {
        -webkit-overflow-scrolling: touch;
      }

      @media screen and (max-width: 768px) {
        .mobile-header {
          padding-top: max(env(safe-area-inset-top), 1rem);
        }
        input, textarea {
          font-size: 16px !important;
        }
      }

      .reaction-picker-mobile {
        position: fixed !important;
        bottom: 50% !important;
        left: 50% !important;
        transform: translate(-50%, 50%) !important;
        z-index: 50 !important;
      }

      @media (min-width: 1024px) {
        .reaction-picker-mobile {
          position: absolute !important;
          bottom: auto !important;
          left: auto !important;
          transform: none !important;
        }
      }

      html, body {
        overscroll-behavior-y: contain;
        -webkit-overflow-scrolling: auto;
      }
    `}</style>
  );
}

