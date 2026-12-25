import { useEffect, useRef } from 'react';
import { isTelegramWindow, setTelegramBars } from '../../lib/telegram';
import { useTheme } from '../ThemeContext';

/**
 * To'liq ekranli Telegram oynasining tepa va past qatorlari.
 *
 * Sahifani oyna skroll qiladi, shuning uchun ildizdagi `--r-safe-top` chekkasi
 * kontent bilan yuqoriga ketadi. Qadalgan tasma o'sha joyni yopib turadi:
 * aks holda matn soat va Telegram tugmalari ostidan o'tardi. Oynalar (`z-50`)
 * uning ustida. Brauzerda hech narsa chizilmaydi.
 */
export function TelegramBars({ surface = false }: { surface?: boolean }) {
  const { theme } = useTheme();
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!strip.current) return;
    const css = getComputedStyle(strip.current);
    const color = css.getPropertyValue(surface ? '--r-surface' : '--r-bg').trim();
    setTelegramBars(color, color);
  }, [surface, theme.isDark]);

  if (!isTelegramWindow()) return null;
  return (
    <div
      ref={strip}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-40"
      style={{ height: 'var(--r-safe-top)', background: surface ? 'var(--r-surface)' : 'var(--r-bg)' }}
    />
  );
}
