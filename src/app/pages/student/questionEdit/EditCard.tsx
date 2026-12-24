import type { ReactNode } from 'react';

/**
 * Tahrirlash qadamining kartasi — mobil `question_edit/widgets/edit_card.dart`.
 *
 * Turkuaz raqamli kvadrat, sarlavha, kerak bo'lsa qizil yulduzcha va o'ngda
 * kichik izoh ("1 / 2").
 */
export function EditCard({
  number, title, children, required = false, hint, trailing,
}: {
  number: number;
  title: string;
  children: ReactNode;
  /** Qizil yulduzcha qo'shadi. */
  required?: boolean;
  /** Sarlavhadan keyingi kulrang so'z, masalan "ixtiyoriy". */
  hint?: string;
  trailing?: string;
}) {
  return (
    <section
      style={{
        padding: 16,
        borderRadius: 22,
        background: 'var(--r-surface)',
        border: '1px solid var(--r-border)',
      }}
    >
      <div className="flex items-center" style={{ gap: 10 }}>
        <span
          aria-hidden="true"
          className="flex items-center justify-center shrink-0"
          style={{
            width: 26, height: 26, borderRadius: 9,
            // Mobil `r.primaryFill` — qorong'i mavzuda ham oq matn o'qiladi.
            background: 'var(--r-primary-fill)', color: '#FFFFFF',
            fontSize: 13, fontWeight: 800,
          }}
        >
          {number}
        </span>
        <h2 className="flex-1 min-w-0" style={{
          fontSize: 16, fontWeight: 800, color: 'var(--r-text)', margin: 0,
        }}>
          {title}
          {required && <span style={{ color: 'var(--r-error)' }}> *</span>}
          {hint !== undefined && (
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--r-text2)' }}>
              {'  '}{hint}
            </span>
          )}
        </h2>
        {trailing !== undefined && (
          <span className="tabular-nums shrink-0" style={{
            fontSize: 12, fontWeight: 800, color: 'var(--r-text2)',
          }}>
            {trailing}
          </span>
        )}
      </div>
      <div style={{ marginTop: 12 }}>{children}</div>
    </section>
  );
}
