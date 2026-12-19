import {
  Bell, Check, Eye, FileText, RefreshCw, Trash2, Trophy, UserPlus, X,
} from 'lucide-react';
import { formatDate } from '../../../lib/format';
import {
  COMPETITION_FALLBACK_MESSAGE, displayTitle, dueCountOf, friendIdOf, medalLabelOf,
  percentLabelOf, quizTitleOf, rankOf, resultSessionIdOf, sessionCodeOf,
  type AppNotification, type NotificationKind,
} from './api';

/**
 * Bitta bildirishnoma oq kartada — mobil
 * `notifications/presentation/widgets/notification_tile.dart`.
 *
 * Tur rangidagi belgi plitasi, o'qilmaganda qizil nuqtali sarlavha, kim va
 * qachon yuborgani, o'chirish tugmasi, xabar va turning o'z harakatlari.
 *
 * "Rad etish" va axlat tugmasi faqat mahalliy — backendda rad etish yoki
 * o'chirish endpointi yo'q, web ham shunday qiladi.
 */

const ICONS: Record<NotificationKind, { Icon: typeof Bell; ink: string; fill: string }> = {
  reminder: { Icon: RefreshCw, ink: 'var(--r-error)', fill: 'var(--r-err-tint)' },
  competitionResult: { Icon: Trophy, ink: 'var(--r-warn)', fill: 'var(--r-acc-tint)' },
  friendRequest: { Icon: UserPlus, ink: 'var(--r-success)', fill: 'var(--r-tint)' },
  testInvite: { Icon: FileText, ink: 'var(--r-primary)', fill: 'var(--r-tint)' },
  other: { Icon: Bell, ink: 'var(--r-text2)', fill: 'var(--r-bg)' },
};

function hasActions(n: AppNotification): boolean {
  switch (n.kind) {
    case 'competitionResult': return resultSessionIdOf(n) !== null;
    case 'testInvite': return sessionCodeOf(n) !== null;
    case 'friendRequest': return friendIdOf(n) !== null;
    default: return false;
  }
}

export function NotificationTile({
  notification: n, busy = false, actionsHidden = false,
  onOpen, onAccept, onDecline, onDismiss,
}: {
  notification: AppNotification;
  busy?: boolean;
  /** O'quvchi harakat qilgach tugmalar yo'qoladi. */
  actionsHidden?: boolean;
  /** Bildirishnoma nima haqidaligini ochadi. */
  onOpen: () => void;
  /** Sessiya taklifiga qo'shiladi yoki do'stlik so'rovini qabul qiladi. */
  onAccept: () => void;
  /** Taklifni rad etadi (faqat mahalliy). */
  onDecline: () => void;
  /** Qatorni ro'yxatdan olib tashlaydi (faqat mahalliy). */
  onDismiss: () => void;
}) {
  const { Icon, ink, fill } = ICONS[n.kind];
  const code = sessionCodeOf(n);
  const meta = [
    n.senderName !== null && n.kind !== 'competitionResult' ? n.senderName : null,
    // So'z biriktiruvchi "11-sentyabr" ni defis joyida uzilishdan saqlaydi.
    formatDate(n.createdAt).replace('-', '-⁠'),
  ].filter(Boolean).join(' · ');

  const card = (
    <div style={{ padding: '16px 8px 16px 16px' }}>
      <div className="flex items-start" style={{ gap: 14 }}>
        <span className="flex items-center justify-center shrink-0" style={{
          width: 52, height: 52, borderRadius: 14, background: fill, color: ink,
        }}>
          <Icon className="w-6 h-6" strokeWidth={2} />
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center" style={{ gap: 8 }}>
            {!n.isRead && (
              <span aria-label="O‘qilmagan" className="shrink-0" style={{
                width: 8, height: 8, borderRadius: 999, background: 'var(--r-error)',
              }} />
            )}
            <span className="flex-1 min-w-0" style={{
              fontSize: 17, fontWeight: 600, color: 'var(--r-text)',
            }}>
              {displayTitle(n)}
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>{meta}</p>
        </div>

        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); onDismiss(); }}
          aria-label="Olib tashlash"
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'transparent', border: 0, color: 'var(--r-text2)',
          }}
        >
          <Trash2 className="w-[22px] h-[22px]" strokeWidth={2} />
        </button>
      </div>

      <div style={{ paddingRight: 8, marginTop: 12 }}>
        <Message notification={n} />

        {n.kind === 'testInvite' && code !== null && <Code code={code} />}

        {!actionsHidden && hasActions(n) && (
          <Actions
            notification={n}
            busy={busy}
            onOpen={onOpen}
            onAccept={onAccept}
            onDecline={onDecline}
          />
        )}
      </div>
    </div>
  );

  const style = {
    borderRadius: 18,
    background: 'var(--r-surface)',
    border: `1px solid ${n.isRead ? 'var(--r-border)' : 'color-mix(in srgb, var(--r-primary) 30%, transparent)'}`,
    overflow: 'hidden',
  };

  // Eslatmaning o'z tugmasi yo'q: kartaning o'zi bankni ochadi.
  if (n.kind === 'reminder') {
    return (
      <div role="button" tabIndex={0} onClick={onOpen} className="text-left w-full"
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onOpen(); }}
        style={style}
      >
        {card}
      </div>
    );
  }
  return <div style={style}>{card}</div>;
}

/** Xabar, muhim qismi qalin: savollar soni, test nomi yoki kim yuborgani. */
function Message({ notification: n }: { notification: AppNotification }) {
  const bold = { fontWeight: 600, color: 'var(--r-text)' };
  const style = { fontSize: 15, lineHeight: 1.5, color: 'var(--r-text)' };
  const sender = n.senderName;
  const due = dueCountOf(n);
  const quiz = quizTitleOf(n);
  const rank = rankOf(n);

  if (n.kind === 'reminder' && due !== null) {
    return (
      <p style={style}>
        Bugun <strong style={bold}>{due} ta savol</strong> takrorlashga tayyor.
      </p>
    );
  }
  if (n.kind === 'competitionResult') {
    if (quiz !== null && rank !== null) {
      return (
        <p style={style}>
          Tabriklaymiz! Siz <strong style={bold}>“{quiz}”</strong> musobaqasida {rank}-o‘rinni egalladingiz.
        </p>
      );
    }
    return <p style={style}>{COMPETITION_FALLBACK_MESSAGE}</p>;
  }
  if (n.kind === 'friendRequest' && sender !== null) {
    return (
      <p style={style}>
        <strong style={bold}>{sender}</strong> sizni do‘stlar safiga qo‘shdi.
        Siz ham uni do‘st qilib qo‘shishingiz mumkin.
      </p>
    );
  }
  if (n.kind === 'testInvite' && sender !== null) {
    return (
      <p style={style}>
        <strong style={bold}>{sender}</strong> sizni birgalikda test ishlashga taklif qilmoqda.
      </p>
    );
  }
  return <p style={style}>{n.message}</p>;
}

/** Taklif sessiya kodi, punktir chegarali och maydonda. */
function Code({ code }: { code: string }) {
  return (
    <div
      aria-label={`Kod ${code}`}
      className="flex items-center"
      style={{
        gap: 12, padding: '10px 16px', borderRadius: 12, marginTop: 12,
        background: 'var(--r-tint)',
        // Punktir — dizayndagidek: kod ko'chirib olinadigan narsa,
        // yoziladigan maydon emas.
        border: '1.5px dashed color-mix(in srgb, var(--r-primary) 45%, transparent)',
      }}
    >
      <span style={{ fontSize: 13, color: 'var(--r-text2)' }}>Kod</span>
      <span className="r-title flex-1 min-w-0 truncate" style={{
        fontSize: 22, fontWeight: 700, color: 'var(--r-primary)', letterSpacing: 4,
      }}>
        {code}
      </span>
    </div>
  );
}

function Actions({ notification: n, busy, onOpen, onAccept, onDecline }: {
  notification: AppNotification;
  busy: boolean;
  onOpen: () => void;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const filled = {
    minHeight: 52, padding: '0 16px', borderRadius: 12, border: 0,
    background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 15, fontWeight: 600,
  };

  if (n.kind === 'competitionResult') {
    return (
      <div className="flex items-stretch" style={{ gap: 10, marginTop: 14 }}>
        <Medal notification={n} />
        <button
          type="button"
          onClick={onOpen}
          disabled={busy}
          className="flex items-center justify-center shrink-0 disabled:opacity-50"
          style={{ ...filled, gap: 6 }}
        >
          <Eye className="w-[18px] h-[18px]" strokeWidth={2} />
          Ko‘rish
        </button>
      </div>
    );
  }

  return (
    <div className="flex" style={{ gap: 10, marginTop: 14 }}>
      <button
        type="button"
        onClick={onAccept}
        disabled={busy}
        className="flex-1 min-w-0 flex items-center justify-center disabled:opacity-50"
        style={{ ...filled, gap: 6 }}
      >
        <Check className="w-[18px] h-[18px] shrink-0" strokeWidth={2.4} />
        <span className="truncate">{busy ? 'Kutilmoqda...' : 'Qabul qilish'}</span>
      </button>
      <button
        type="button"
        onClick={onDecline}
        disabled={busy}
        className="flex-1 min-w-0 flex items-center justify-center disabled:opacity-50"
        style={{
          gap: 6, minHeight: 52, padding: '0 12px', borderRadius: 12,
          background: 'transparent',
          border: '1px solid color-mix(in srgb, var(--r-error) 40%, transparent)',
          color: 'var(--r-error)', fontSize: 15, fontWeight: 600,
        }}
      >
        <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2.4} />
        <span className="truncate">Rad etish</span>
      </button>
    </div>
  );
}

/** O'rin raqamli za'faron doirada, ballı ostida. */
function Medal({ notification: n }: { notification: AppNotification }) {
  const rank = rankOf(n);
  const medal = medalLabelOf(n);
  const percent = percentLabelOf(n);

  return (
    <div className="flex-1 min-w-0 flex items-center" style={{
      gap: 10, minHeight: 52, padding: '8px 12px', borderRadius: 12,
      background: 'var(--r-acc-tint)',
    }}>
      {rank !== null && (
        <span className="flex items-center justify-center shrink-0" style={{
          width: 30, height: 30, borderRadius: 999,
          background: 'var(--r-accent)', color: 'var(--r-on-accent)',
          border: '2px solid var(--r-surface)', fontSize: 14, fontWeight: 600,
        }}>
          {rank}
        </span>
      )}
      <span className="flex-1 min-w-0 flex flex-col">
        {medal !== null && (
          <span className="truncate" style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-warn)' }}>
            {medal}
          </span>
        )}
        {percent !== null && (
          <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text)' }}>{percent}</span>
        )}
      </span>
    </div>
  );
}
