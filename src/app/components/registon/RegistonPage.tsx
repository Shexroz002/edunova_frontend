import type { ReactNode } from 'react';
import { useTheme } from '../ThemeContext';

/**
 * To'liq ekranli Registon sahifasi — qobiqdan tashqarida ochiladiganlar uchun.
 *
 * `StudentLayout` `registon` va `dark` klasslarini o'z ildizida qo'yadi;
 * tab panelisiz ochiladigan sahifalar (test ishlash, chat) u yerda emas,
 * shuning uchun o'sha ikkala klassni o'zi oladi.
 */
export function RegistonPage({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <div
      className={`registon flex flex-col${theme.isDark ? ' dark' : ''}`}
      style={{
        minHeight: '100vh', background: 'var(--r-bg)', color: 'var(--r-text)',
        padding: 'var(--r-safe-top) var(--r-safe-right) var(--r-safe-bottom) var(--r-safe-left)',
      }}
    >
      {children}
    </div>
  );
}
