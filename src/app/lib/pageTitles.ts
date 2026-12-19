/**
 * Yuqoridagi panel sarlavhasi uchun URL -> sarlavha moslamasi.
 *
 * `:param` bo'lagi istalgan qiymatga mos keladi. Bir nechta shablon mos kelsa,
 * aniq (literal) bo'laklari ko'proq bo'lgani tanlanadi.
 */

interface PageTitleRule {
  pattern: string;
  title: string;
}

const PAGE_TITLES: PageTitleRule[] = [
  { pattern: '/', title: 'Bosh sahifa' },
  { pattern: '/students', title: "O'quvchilar" },
  { pattern: '/students/:id', title: "O'quvchi profili" },
  { pattern: '/classes', title: 'Guruhlar' },
  { pattern: '/classes/:id', title: 'Guruh tafsilotlari' },
  { pattern: '/classes/:id/members', title: "Guruh a'zolari" },
  { pattern: '/quizzes', title: 'Testlar' },
  { pattern: '/quizzes/:id', title: 'Test tafsilotlari' },
  { pattern: '/quizzes/:quizId/questions/:qnum/edit', title: 'Savolni tahrirlash' },
  { pattern: '/live', title: 'Jonli sessionlar' },
  { pattern: '/live/session', title: 'Faol session' },
  { pattern: '/live/waiting-room', title: 'Kutish xonasi' },
  { pattern: '/live/results/:id', title: 'Session natijalari' },
  { pattern: '/analytics', title: 'Tahlil' },
  { pattern: '/leaderboard', title: 'Reyting' },
  { pattern: '/settings', title: 'Sozlamalar' },
];

function toSegments(path: string) {
  return path.split('/').filter(Boolean);
}

function countLiteralSegments(segments: string[]) {
  return segments.filter((segment) => !segment.startsWith(':')).length;
}

function matches(patternSegments: string[], pathSegments: string[]) {
  if (patternSegments.length !== pathSegments.length) return false;

  return patternSegments.every((segment, index) => (
    segment.startsWith(':') || segment === pathSegments[index]
  ));
}

export function resolvePageTitle(pathname: string, fallback = 'Bosh sahifa') {
  const pathSegments = toSegments(pathname);

  let best: PageTitleRule | null = null;
  let bestScore = -1;

  for (const rule of PAGE_TITLES) {
    const patternSegments = toSegments(rule.pattern);
    if (!matches(patternSegments, pathSegments)) continue;

    const score = countLiteralSegments(patternSegments);
    if (score > bestScore) {
      best = rule;
      bestScore = score;
    }
  }

  return best?.title ?? fallback;
}
