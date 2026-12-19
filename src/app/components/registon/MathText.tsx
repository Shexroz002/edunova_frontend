import type { CSSProperties } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Matn va LaTeX aralashgan savol matni.
 *
 * Manba: mobil `core/utils/math_segments.dart` va `core/widgets/quiz/math_text.dart`.
 * Ikkita tozalash mobildan ko'chirilgan:
 *
 * * **ANSI kodlar** — AI generator savol matnida terminal rang kodlarini
 *   qoldiradi (haqiqiy ESC bayt ham, `\u001b[23m` degan oddiy matn ham).
 *   `docs/BACKEND_ISSUES.md` #1: 30 ta savoldan 23 tasida uchragan.
 * * **`**qalin**`** — generator savolning kalit iborasini shunday belgilaydi.
 */

const ANSI_ESCAPE = /\x1B\[[0-9;]*m/g;
const ANSI_LITERAL = /\\u001b\[[0-9;]*m/gi;
const MATH = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$]+?)\$/g;
const BOLD = /\*\*(.+?)\*\*/g;

/** Terminal rang kodlarini olib tashlaydi. */
export function cleanQuestionText(input: string): string {
  return input.replace(ANSI_ESCAPE, '').replace(ANSI_LITERAL, '');
}

interface Segment {
  type: 'text' | 'math';
  value: string;
  display?: boolean;
}

/** Matnni oddiy va formula bo'laklariga ajratadi. */
export function parseMathSegments(input: string): Segment[] {
  const text = cleanQuestionText(input);
  const segments: Segment[] = [];
  let cursor = 0;

  MATH.lastIndex = 0;
  let match = MATH.exec(text);
  while (match !== null) {
    if (match.index > cursor) {
      segments.push({ type: 'text', value: text.slice(cursor, match.index) });
    }
    const display = match[1] ?? match[2];
    const inline = match[3] ?? match[4];
    const formula = (display ?? inline ?? '').trim();
    if (formula.length > 0) {
      segments.push({ type: 'math', value: formula, display: display !== undefined });
    }
    cursor = match.index + match[0].length;
    match = MATH.exec(text);
  }

  if (cursor < text.length) segments.push({ type: 'text', value: text.slice(cursor) });
  return segments.length > 0 ? segments : [{ type: 'text', value: text }];
}

/** `**qalin**` bo'laklarini qalin qilib chizadi. */
function withBold(value: string, key: string) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  BOLD.lastIndex = 0;
  let match = BOLD.exec(value);
  while (match !== null) {
    if (match.index > cursor) parts.push(value.slice(cursor, match.index));
    parts.push(<b key={`${key}-b-${match.index}`}>{match[1]}</b>);
    cursor = match.index + match[0].length;
    match = BOLD.exec(value);
  }
  if (cursor < value.length) parts.push(value.slice(cursor));
  return parts;
}

export function MathText({
  text, style, className = '',
}: {
  text: string;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <span className={className} style={style}>
      {parseMathSegments(text).map((segment, index) => {
        if (segment.type === 'text') {
          return (
            <span key={index} style={{ whiteSpace: 'pre-wrap' }}>
              {withBold(segment.value, String(index))}
            </span>
          );
        }
        return (
          <span
            key={index}
            className={segment.display ? 'block my-1 overflow-x-auto overflow-y-hidden' : 'inline-block align-middle'}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(segment.value, {
                throwOnError: false,
                displayMode: segment.display,
                strict: 'ignore',
              }),
            }}
          />
        );
      })}
    </span>
  );
}
