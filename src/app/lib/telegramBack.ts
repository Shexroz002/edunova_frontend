import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getTelegramApp } from './telegram';

/**
 * Telegramning sarlavhadagi "Orqaga" tugmasi — bitta, ilova bo'yicha umumiy.
 *
 * Ochiq oyna yoki tasdiq so'raydigan sahifa o'z amalini ro'yxatga qo'yadi va
 * oxirgi qo'yilgani ishlaydi (oyna ostidagi sahifadan oldin yopiladi). Ro'yxat
 * bo'sh bo'lsa, marshrutning odatiy amali bajariladi. Brauzerda hech narsa
 * qilmaydi: u yerda `BackButton` yo'q.
 */

type Action = { current: () => void };

const overrides: Action[] = [];
let routeAction: Action | null = null;
let listening = false;

function sync() {
  const button = getTelegramApp()?.BackButton;
  if (!button) return;

  if (!listening) {
    listening = true;
    button.onClick(() => (overrides[overrides.length - 1] ?? routeAction)?.current());
  }
  if (overrides.length > 0 || routeAction !== null) button.show();
  else button.hide();
}

/** `active` bo'lib turganda "Orqaga" ni shu amal ushlaydi. */
export function useTelegramBack(action: () => void, active = true) {
  const latest = useRef(action);
  latest.current = action;

  useEffect(() => {
    if (!active) return undefined;
    overrides.push(latest);
    sync();
    return () => {
      overrides.splice(overrides.indexOf(latest), 1);
      sync();
    };
  }, [active]);
}

/** Tab sahifalari — ulardan orqaga yo'l yo'q, tugma yashiriladi. */
const TABS = ['/student', '/student/tests', '/student/statistics', '/student/profile'];

/**
 * Tarix bo'yicha qaytib bo'lmaydigan sahifalar: ularga ichki sahifaning
 * "Orqaga" si ham olib keladi, `navigate(-1)` esa yana o'sha ichkarisiga
 * qaytarib, aylantirib yurardi.
 */
function parentOf(path: string): string | null {
  if (path === '/student/results' || path === '/student/group') return '/student';
  if (path.startsWith('/student/group/')) return '/student/group';
  return null;
}

/** Marshrutning odatiy amali. Router ichida bir marta chaqiriladi. */
export function useTelegramRouteBack() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';

  useEffect(() => {
    if (!path.startsWith('/student') || TABS.includes(path)) return undefined;

    const action: Action = {
      current: () => {
        const parent = parentOf(path);
        // `idx` ni React Router yozadi: 0 — ilova shu sahifadan ochilgan.
        const depth = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (parent !== null) navigate(parent);
        else if (depth > 0) navigate(-1);
        else navigate('/student', { replace: true });
      },
    };
    routeAction = action;
    sync();
    return () => {
      if (routeAction === action) routeAction = null;
      sync();
    };
  }, [path, navigate]);
}
