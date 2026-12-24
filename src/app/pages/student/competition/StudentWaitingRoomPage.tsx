import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  ArrowLeft, Check, Play, Search, Wifi, WifiOff,
} from 'lucide-react';
import {
  Button, Content, EmptyState, ErrorView, LoadingView, Modal, Toast, UserAvatar,
} from '../../../components/registon';
import { useCurrentUser } from '../../../lib/currentUser';
import { useTelegramBack } from '../../../lib/telegramBack';
import { ChatEntryCard, RoomChatSheet } from './RoomChat';
import { RoomCard } from './RoomCard';
import { SeatOrbit } from './SeatOrbit';
import { fetchContacts, type InvitableContact } from './api';
import { presentOf, readyCountOf, useLobby, type SocketStatus } from './useLobby';

/**
 * Musobaqa sessiyasining kutish xonasi — mobil
 * `competition/presentation/lobby_screen.dart`.
 *
 * Jonli qatorli sarlavha, kodli turkuaz xona kartasi, tayyorlik halqasi
 * atrofidagi odamlar, xona chati va qadalgan boshlash (host) yoki
 * "Tayyorsiz" qatori (qo'shilgan).
 *
 * Xona socketiga qo'shilishning o'zi o'quvchini serverda tayyor qiladi,
 * shuning uchun tayyorlik tugmasi yo'q (`CLAUDE.md` 4-qarori). Chat socket
 * orqali uzatiladi va hech kim saqlamaydi; chiqarib yuborish qamrovda emas.
 */

export function StudentWaitingRoomPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);
  const { user } = useCurrentUser();
  const myUserId = user?.id ?? null;

  const lobby = useLobby(sessionId, myUserId);

  const [leaving, setLeaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [chatOpen, setChat] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** 3-2-1 o'yin marshrutidan oldin ekranda turadi. */
  const [countdown, setCountdown] = useState(false);
  const navigated = useRef(false);

  const goToPlay = useCallback(() => {
    if (navigated.current) return;
    navigated.current = true;
    navigate(`/student/test-taking/${sessionId}`, { replace: true });
  }, [navigate, sessionId]);

  // Sessiya boshlangach xonani o'yin ekrani almashtiradi. Xonada ko'rilgan
  // boshlanish o'z 3-2-1 ini oladi; xona ochilganda allaqachon ketayotgan
  // sessiya to'g'ri ichkariga kiradi.
  const wasStarted = useRef<boolean | null>(null);
  useEffect(() => {
    if (lobby.loading) return;
    if (!lobby.started) {
      wasStarted.current = false;
      return;
    }
    if (navigated.current || countdown) return;
    if (wasStarted.current === false) setCountdown(true);
    else goToPlay();
  }, [lobby.loading, lobby.started, countdown, goToPlay]);

  useEffect(() => {
    if (lobby.finishedMessage !== null) setToast(lobby.finishedMessage);
  }, [lobby.finishedMessage]);

  const present = presentOf(lobby);
  const ready = readyCountOf(lobby);
  const isHost = lobby.info !== null && myUserId !== null && lobby.info.hostId === myUserId;
  /**
   * Host faqat yana bitta qatnashchi bo'lganda boshlay oladi.
   *
   * Backendning o'zi yakka boshlashni ham qabul qiladi (host qatnashchi
   * sanaladi), bu esa bir kishilik "musobaqa" chiqarardi.
   */
  const canStart = isHost && present.length >= 2;

  const start = async () => {
    setStarting(true);
    try {
      await lobby.start();
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : "Boshlab bo'lmadi");
    } finally {
      setStarting(false);
    }
  };

  const leave = async () => {
    setLeaving(false);
    try {
      await lobby.leave();
    } catch {
      setToast('Xonadan chiqishda xatolik yuz berdi');
      return;
    }
    navigate(-1);
  };

  // Hisob boshlangach xona o'zi o'yinga o'tadi — chiqish so'ralmaydi.
  useTelegramBack(() => { if (!countdown) setLeaving(true); });

  if (countdown) return <StartCountdown onDone={goToPlay} />;

  return (
    <Content className="py-3 pb-6">
      <Header
        socketStatus={lobby.socketStatus}
        present={present.length}
        onLeave={() => setLeaving(true)}
      />

      {lobby.loading ? (
        <LoadingView />
      ) : lobby.loadError !== null || lobby.info === null ? (
        <ErrorView message={lobby.loadError ?? 'Xona topilmadi'} onRetry={lobby.reload} />
      ) : (
        <div className="flex flex-col" style={{ gap: 12 }}>
          <RoomCard info={lobby.info} />

          <div style={{ padding: '8px 0' }}>
            <SeatOrbit
              present={present}
              currentUserId={myUserId}
              onInvite={isHost ? () => setInviting(true) : undefined}
            />
          </div>

          <ChatEntryCard
            last={lobby.messages.length === 0 ? null : lobby.messages[lobby.messages.length - 1]}
            unread={lobby.unread}
            onClick={() => {
              lobby.setChatOpen(true);
              setChat(true);
            }}
          />

          <BottomBar
            isHost={isHost}
            canStart={canStart}
            starting={starting}
            presentCount={present.length}
            readyCount={ready}
            socketStatus={lobby.socketStatus}
            onStart={start}
          />
        </div>
      )}

      <RoomChatSheet
        open={chatOpen}
        messages={lobby.messages}
        people={present.length}
        quizName={lobby.info?.quizName ?? 'Test'}
        onClose={() => {
          lobby.setChatOpen(false);
          setChat(false);
        }}
        onSend={lobby.sendChat}
      />

      <InviteFriendsSheet
        open={inviting}
        onClose={() => setInviting(false)}
        onInvite={lobby.invite}
        onToast={setToast}
      />

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Sessiyadan chiqasizmi?"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setLeaving(false)}>Bekor qilish</Button>
            <Button onClick={leave}>Chiqish</Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Chiqsangiz, qayta qo‘shilish uchun kod kerak bo‘ladi.
        </p>
      </Modal>

      <Toast open={toast !== null} onClose={() => setToast(null)}>{toast}</Toast>
    </Content>
  );
}

/**
 * "Kutish xonasi", chiqish yo'li va ostidagi jonli qator: ulanib turganda
 * nafas oladigan yashil nuqta va xonada nechta odam borligi, aks holda
 * ulanishning muammosi so'z bilan.
 */
function Header({ socketStatus, present, onLeave }: {
  socketStatus: SocketStatus;
  present: number;
  onLeave: () => void;
}) {
  const [line, color] = ((): [string, string] => {
    switch (socketStatus) {
      case 'connected': return [`Jonli · ${present} o‘quvchi xonada`, 'var(--r-success)'];
      case 'reconnecting': return ['Qayta ulanmoqda…', 'var(--r-warn)'];
      case 'closed': return ['Ulanish uzildi', 'var(--r-error)'];
      default: return ['Xonaga ulanmoqda…', 'var(--r-text2)'];
    }
  })();

  return (
    <div className="flex items-center" style={{ gap: 10, minHeight: 48, marginBottom: 12 }}>
      <button
        type="button"
        aria-label="Xonadan chiqish"
        onClick={onLeave}
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44, height: 44, borderRadius: 14,
          background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
        }}
      >
        <ArrowLeft className="w-5 h-5" strokeWidth={2} />
      </button>
      <div className="flex-1 min-w-0">
        <p className="r-title" style={{ fontSize: 20, fontWeight: 700, color: 'var(--r-text)' }}>
          Kutish xonasi
        </p>
        <p className="flex items-center" style={{ gap: 6 }}>
          <span
            className={socketStatus === 'connected' ? 'animate-pulse' : ''}
            style={{ width: 7, height: 7, borderRadius: 999, background: color }}
          />
          <span className="truncate" style={{ fontSize: 12, fontWeight: 600, color }}>{line}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Kutish xonasining qadalgan oyog'i.
 *
 * Hostga nechta odam tayyorligini aytadigan za'faron boshlash tugmasi
 * tegadi; u ikkinchi o'quvchini kutadi. Qo'shilganda bosadigan narsa yo'q —
 * xonaga kirishning o'zi uni tayyor qiladi — shuning uchun unga shuni
 * aytadigan qator, yoki ulanish jonli bo'lmaganda nima bo'layotgani.
 */
function BottomBar({
  isHost, canStart, starting, presentCount, readyCount, socketStatus, onStart,
}: {
  isHost: boolean;
  canStart: boolean;
  starting: boolean;
  presentCount: number;
  readyCount: number;
  socketStatus: SocketStatus;
  onStart: () => void;
}) {
  const live = socketStatus === 'connected' || socketStatus === 'idle';

  if (isHost) {
    return (
      <div className="flex flex-col" style={{ gap: 10 }}>
        {!live && <Connection status={socketStatus} />}
        <Button
          block
          loading={starting}
          disabled={!canStart}
          icon={<Play className="w-5 h-5" fill="currentColor" strokeWidth={0} />}
          onClick={onStart}
        >
          {!canStart
            ? 'Kamida 2 kishi kerak'
            : readyCount === presentCount
              ? 'Boshlash — hamma tayyor'
              : `Boshlash · ${readyCount} / ${presentCount} tayyor`}
        </Button>
      </div>
    );
  }

  if (!live) return <Connection status={socketStatus} />;

  return (
    <Line
      icon={<Check className="w-[18px] h-[18px]" strokeWidth={2.6} />}
      text="Tayyorsiz — xona egasi boshlaydi"
      color="var(--r-success)"
      background="color-mix(in srgb, var(--r-success) 10%, transparent)"
      border="var(--r-success)"
    />
  );
}

/** Xona socketi jonli bo'lmaganda nima qilayotgani. */
function Connection({ status }: { status: SocketStatus }) {
  if (status === 'reconnecting') {
    return (
      <Line
        icon={<Wifi className="w-[18px] h-[18px]" strokeWidth={2} />}
        text="Qayta ulanmoqda…"
        color="var(--r-warn)"
        background="var(--r-acc-tint)"
      />
    );
  }
  if (status === 'closed') {
    return (
      <Line
        icon={<WifiOff className="w-[18px] h-[18px]" strokeWidth={2} />}
        text="Ulanish uzildi — qayta ulanmoqda"
        color="var(--r-error)"
        background="var(--r-err-tint)"
      />
    );
  }
  return (
    <Line
      icon={<Wifi className="w-[18px] h-[18px]" strokeWidth={2} />}
      text="Xonaga ulanmoqda…"
      color="var(--r-primary)"
      background="var(--r-tint)"
    />
  );
}

function Line({ icon, text, color, background, border }: {
  icon: React.ReactNode;
  text: string;
  color: string;
  background: string;
  border?: string;
}) {
  return (
    <div className="flex items-center justify-center" style={{
      gap: 8, minHeight: 52, padding: '10px 14px', borderRadius: 16,
      background, color, border: border === undefined ? 'none' : `1.5px solid ${border}`,
    }}>
      <span className="shrink-0">{icon}</span>
      <span className="text-center" style={{ fontSize: 15, fontWeight: 600 }}>{text}</span>
    </div>
  );
}

/**
 * Sessiya boshlangach xona ustida katta 3-2-1, so'ng [onDone]. Sessiyaning
 * soati serverda allaqachon ketyapti, shuning uchun har qadam qisqa.
 */
function StartCountdown({ onDone }: { onDone: () => void }) {
  const [count, setCount] = useState(3);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCount((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          onDone();
          return value;
        }
        return value - 1;
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      aria-live="polite"
      style={{ background: 'color-mix(in srgb, var(--r-bg) 94%, transparent)' }}
    >
      <p style={{
        fontSize: 13, fontWeight: 700, letterSpacing: 2, color: 'var(--r-primary)',
      }}>
        BELLASHUV BOSHLANMOQDA
      </p>
      <div className="r-title flex items-center justify-center" style={{
        width: 140, height: 140, borderRadius: 999, margin: '22px 0',
        background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 64, fontWeight: 700,
        // Avval kengroq za'faron halo, ustida turkuazi.
        boxShadow: '0 0 0 22px rgba(242,177,43,0.18), 0 0 0 10px color-mix(in srgb, var(--r-primary) 12%, transparent)',
      }}>
        {count}
      </div>
      <p style={{ fontSize: 14, color: 'var(--r-text2)' }}>Omad tilaymiz!</p>
    </div>
  );
}

/** Host kutayotgan sessiyaga kontaktlarini taklif qiladi. */
function InviteFriendsSheet({ open, onClose, onInvite, onToast }: {
  open: boolean;
  onClose: () => void;
  onInvite: (userId: number) => Promise<void>;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [contacts, setContacts] = useState<InvitableContact[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<number | null>(null);
  /** Shu varaqda taklif qilinganlar — har biriga bir marta yuboriladi. */
  const [invited, setInvited] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setDebounced('');
    setInvited(new Set());
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(() => {
    if (!open) return;
    setError(null);
    fetchContacts(debounced === '' ? undefined : debounced)
      .then(setContacts)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Do'stlarni yuklab bo'lmadi"));
  }, [open, debounced]);

  useEffect(load, [load]);

  const invite = async (contact: InvitableContact) => {
    setSending(contact.userId);
    try {
      await onInvite(contact.userId);
      setInvited((ids) => new Set(ids).add(contact.userId));
      onToast(`${contact.fullName} taklif qilindi`);
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : "Taklif yuborib bo'lmadi");
    } finally {
      setSending(null);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Do‘stlarni taklif qilish">
      <div className="flex flex-col" style={{ gap: 12 }}>
        <label className="flex items-center" style={{
          gap: 10, height: 48, padding: '0 14px', borderRadius: 'var(--r-radius-card)',
          background: 'var(--r-bg)', border: '1px solid var(--r-border)',
        }}>
          <Search className="w-5 h-5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Do‘stlarni izlash..."
            aria-label="Do‘stlarni izlash"
            className="flex-1 min-w-0 outline-none bg-transparent"
            style={{ fontSize: 15, color: 'var(--r-text)' }}
          />
        </label>

        {error !== null ? (
          <ErrorView message={error} onRetry={load} />
        ) : contacts === null ? (
          <LoadingView />
        ) : contacts.length === 0 ? (
          <EmptyState
            icon={<Search className="w-8 h-8" strokeWidth={1.8} />}
            title={debounced === '' ? "Do‘stlar yo‘q" : 'Hech kim topilmadi'}
            message={debounced === ''
              ? "Avval «Do‘stlar» bo‘limida do‘st qo‘shing"
              : 'Boshqa ism bilan qidirib ko‘ring'}
          />
        ) : (
          <div className="flex flex-col" style={{ gap: 8, maxHeight: '48vh', overflowY: 'auto' }}>
            {contacts.map((contact) => {
              const done = invited.has(contact.userId);
              return (
                <div key={contact.userId} className="flex items-center" style={{ gap: 12 }}>
                  <UserAvatar name={contact.fullName} imageUrl={contact.profileImage} size={40} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate" style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-text)' }}>
                      {contact.fullName}
                    </p>
                    <p className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
                      @{contact.username}
                    </p>
                  </div>
                  {done ? (
                    <span className="flex items-center justify-center shrink-0" style={{
                      width: 44, height: 44, color: 'var(--r-success)',
                    }}>
                      <Check className="w-5 h-5" strokeWidth={2.6} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void invite(contact)}
                      disabled={sending !== null}
                      className="shrink-0 disabled:opacity-50"
                      style={{
                        minHeight: 44, padding: '0 14px', borderRadius: 12, border: 0,
                        background: 'transparent', color: 'var(--r-primary)',
                        fontSize: 14, fontWeight: 600,
                      }}
                    >
                      {sending === contact.userId ? '…' : 'Taklif'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
