import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Check, MessageCircle, Search, UserPlus, Users, X,
} from 'lucide-react';
import {
  Content, EmptyState, ErrorView, LoadingView, Modal, Toast, UserAvatar,
} from '../../../components/registon';
import { CHAT_ENABLED } from '../../../lib/features';
import {
  addContact, fetchFriends, fetchSuggestions, fullNameOf, handleOf, openPrivateChat, searchUsers,
  type FriendContact, type UserBrief, type UserSearchResult,
} from './api';

/**
 * Kontaktlar Registon uslubida — mobil `friends/presentation/friends_screen.dart`.
 *
 * Web'dagi yashil "Hozir onlayn — N do'st" banneri, qatordagi onlayn nuqta va
 * "Faol emas" yozuvi soxta: hech bir endpoint holatni bildirmaydi, shuning
 * uchun ular yashirilgan (`CLAUDE.md` 2-qarori). Qatordagi chat tugmasi
 * shaxsiy suhbatni ochadi.
 */

export function StudentFriendsPage() {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [items, setItems] = useState<FriendContact[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** Varaqda do'st qo'shilgach ro'yxat qayta yuklanadi. */
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchFriends({ search: debounced === '' ? undefined : debounced })
      .then((page) => {
        setItems(page.items);
        setTotal(page.total);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Do'stlarni yuklab bo'lmadi"))
      .finally(() => setLoading(false));
  }, [debounced, reload]);

  useEffect(load, [load]);

  return (
    <Content className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Do‘stlar
        </h1>
        {/*
          Bu o'rindagi gradientli tugma qidiruv maydoni bilan raqobatlashardi,
          holbuki do'st qo'shish bir marta, qidirish esa har safar bo'ladi.
        */}
        <button
          type="button"
          aria-label="Do‘st qo‘shish"
          onClick={() => setAdding(true)}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)', border: 0,
            background: 'var(--r-tint)', color: 'var(--r-primary)',
          }}
        >
          <UserPlus className="w-[22px] h-[22px]" strokeWidth={2} />
        </button>
      </div>

      {/* "Do'stlaringiz bilan raqobatlashing" shu yerda turardi — bezak edi,
          sahifa esa raqobatlashish yo'lini taklif qilmaydi. */}
      <SearchField value={query} onChange={setQuery} placeholder="Do‘st qidirish..." />

      {/*
        Bu yerda "Mening do'stlarim" sarlavhasi va son yorlig'i bor edi —
        Do'stlar deb atalgan sahifada bitta narsaga sarlavha. Endi faqat son.
      */}
      <p style={{ fontSize: 14, color: 'var(--r-text2)', margin: '14px 0 8px' }}>
        {total} ta do‘st
      </p>

      {loading && items === null ? (
        <LoadingView />
      ) : error !== null ? (
        <ErrorView message={error} onRetry={load} />
      ) : (items ?? []).length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8" strokeWidth={1.8} />}
          title={debounced === '' ? 'Hali do‘st yo‘q' : 'Do‘stlar topilmadi'}
          message={debounced !== ''
            ? `"${debounced}" bo‘yicha natija yo‘q`
            // Chat o'chirilgan paytda "ular bilan yozishasiz" deyish
            // bo'lmaydigan narsani va'da qilardi.
            : CHAT_ENABLED
              ? 'Do‘st qo‘shing — keyin ular bilan yozishasiz.'
              : 'Do‘st qo‘shing — ularni musobaqaga taklif qilasiz.'}
          action={debounced === '' ? { label: "Do'st qo'shish", onClick: () => setAdding(true) } : undefined}
        />
      ) : (
        // Planshetda bitta do'st qatori butun kenglikda asosan bo'sh joy.
        <div className="grid md:grid-cols-2" style={{ gap: 10 }}>
          {(items ?? []).map((contact) => (
            <FriendTile key={contact.id} friend={contact.friend} onError={setToast} />
          ))}
        </div>
      )}

      <AddFriendSheet
        open={adding}
        onClose={(added) => {
          setAdding(false);
          if (added) setReload((value) => value + 1);
        }}
        onToast={setToast}
      />

      <Toast open={toast !== null} onClose={() => setToast(null)}>{toast}</Toast>
    </Content>
  );
}

function SearchField({ value, onChange, placeholder }: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex items-center" style={{
      gap: 10, height: 48, padding: '0 14px', borderRadius: 'var(--r-radius-card)',
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      <Search className="w-5 h-5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 outline-none bg-transparent"
        style={{ fontSize: 15, color: 'var(--r-text)' }}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label="Tozalash"
          onClick={() => onChange('')}
          className="shrink-0"
          style={{ background: 'transparent', border: 0, color: 'var(--r-text2)' }}
        >
          <X className="w-[18px] h-[18px]" strokeWidth={2} />
        </button>
      )}
    </label>
  );
}

/**
 * Bitta kontakt qatori: avatar, ism, username, o'qituvchi nishoni va chat
 * tugmasi.
 *
 * Qatorning o'zi hech narsa qilmasdi — yagona ishlaydigan nishon o'ng
 * chekkadagi chat belgisi edi. Endi butun qator chatni ochadi; belgi qoladi,
 * chunki u bosish nima qilishini aytadi.
 */
function FriendTile({ friend, onError }: {
  friend: UserBrief;
  onError: (message: string) => void;
}) {
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);
  const isTeacher = friend.role?.toLowerCase().trim() === 'teacher';

  const openChat = async () => {
    if (opening) return;
    setOpening(true);
    try {
      const chatId = await openPrivateChat(friend.id);
      navigate(`/student/chat?chat=${chatId}`);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Chatni ochib bo'lmadi");
    } finally {
      setOpening(false);
    }
  };

  // Chat o'chirilgan paytda qator hech qayerga olib bormaydi, shuning uchun
  // u bosiladigan bo'lib ko'rinmasligi kerak.
  const interactive = CHAT_ENABLED;

  return (
    <div
      {...(interactive ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick: openChat,
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') void openChat();
        },
      } : {})}
      className="flex items-center"
      style={{
        gap: 12, padding: '12px 10px 12px 14px', borderRadius: 16,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      <UserAvatar name={fullNameOf(friend)} imageUrl={friend.profileImage} size={46} />
      <div className="flex-1 min-w-0">
        <p className="truncate" style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-text)' }}>
          {fullNameOf(friend)}
        </p>
        <div className="flex items-center" style={{ gap: 7, marginTop: 3 }}>
          {/* Ism yonida nishon uni kesardi — ro'yxat 360 px da
              "Shehroz Toshp…" bo'lib o'qilardi. */}
          {isTeacher && (
            <span className="shrink-0" style={{
              padding: '2px 8px', borderRadius: 999,
              background: 'var(--r-acc-tint)', color: 'var(--r-warn)',
              fontSize: 12, fontWeight: 600,
            }}>
              O'qituvchi
            </span>
          )}
          <span className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)' }}>
            {handleOf(friend)}
          </span>
        </div>
      </div>
      {/* Yonida strelka yo'q: chat tugmasi qator nima qilishini allaqachon
          aytadi, bitta manzil uchun ikki strelka ortiqcha. */}
      {CHAT_ENABLED && (
      <button
        type="button"
        aria-label="Yozish"
        onClick={(event) => { event.stopPropagation(); void openChat(); }}
        disabled={opening}
        className="flex items-center justify-center shrink-0"
        style={{
          width: 44, height: 44, borderRadius: 12, border: 0,
          background: 'var(--r-tint)', color: 'var(--r-primary)',
        }}
      >
        {opening ? (
          <span className="animate-spin" style={{
            width: 18, height: 18, borderRadius: 999,
            border: '2px solid color-mix(in srgb, var(--r-primary) 30%, transparent)',
            borderTopColor: 'var(--r-primary)',
          }} />
        ) : (
          <MessageCircle className="w-5 h-5" strokeWidth={2} />
        )}
      </button>
      )}
    </div>
  );
}

/**
 * Foydalanuvchilarni qidirib kontaktga qo'shish — web'dagi `AddFriendModal`
 * kabi.
 *
 * Bo'sh so'rovda `contact/suggestions/` ko'rsatiladi; yozila boshlasa
 * `users/search` ga o'tadi, u allaqachon kontakt bo'lganlarni ham qaytaradi —
 * ular qo'shish tugmasi o'rniga "Do'st" deb turadi.
 */
function AddFriendSheet({ open, onClose, onToast }: {
  open: boolean;
  onClose: (added: boolean) => void;
  onToast: (message: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [results, setResults] = useState<UserSearchResult[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  /** Shu varaqda qo'shilganlar — qatorlari qayta so'rovsiz o'zgaradi. */
  const added = useRef<Set<number>>(new Set());
  const addedAny = useRef(false);

  useEffect(() => {
    if (!open) return;
    added.current = new Set();
    addedAny.current = false;
    setQuery('');
    setDebounced('');
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    const request = debounced === ''
      ? fetchSuggestions()
      : searchUsers({ search: debounced });
    request
      .then((page) => {
        setResults(page.items);
        setTotal(page.total);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Qidirib bo'lmadi"))
      .finally(() => setLoading(false));
  }, [open, debounced]);

  useEffect(load, [load]);

  const add = async (user: UserBrief) => {
    setPending(user.id);
    try {
      await addContact(user.id);
      added.current = new Set(added.current).add(user.id);
      addedAny.current = true;
      onToast(`${fullNameOf(user)} do'stlarga qo'shildi`);
      // Qatorni darhol yangilash uchun holatni qayta chizamiz.
      setResults((rows) => (rows === null ? rows : [...rows]));
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : "Qo'shib bo'lmadi");
    } finally {
      setPending(null);
    }
  };

  return (
    <Modal open={open} onClose={() => onClose(addedAny.current)} title="Do‘st qo‘shish">
      <div className="flex flex-col">
        <p style={{ fontSize: 13, color: 'var(--r-text2)', marginBottom: 10 }}>
          Yangi do‘stlar toping
        </p>
        <SearchField value={query} onChange={setQuery} placeholder="Ism yoki username..." />

        <p style={{ fontSize: 14, color: 'var(--r-text2)', margin: '10px 0' }}>
          {debounced === ''
            ? `${total} foydalanuvchi topildi`
            : `${total} foydalanuvchi, "${debounced}" bo‘yicha`}
        </p>

        {loading && results === null ? (
          <LoadingView />
        ) : error !== null ? (
          <ErrorView message={error} onRetry={load} />
        ) : (results ?? []).length === 0 ? (
          <EmptyState
            icon={<Search className="w-8 h-8" strokeWidth={1.8} />}
            title="Foydalanuvchi topilmadi"
            message={debounced === ''
              ? 'Taklif qilinadigan foydalanuvchilar topilmadi'
              : `"${debounced}" bo‘yicha natija yo‘q`}
          />
        ) : (
          <div className="flex flex-col" style={{ gap: 10 }}>
            {(results ?? []).map((result) => (
              <UserRow
                key={result.user.id}
                user={result.user}
                isContact={result.isContact || added.current.has(result.user.id)}
                loading={pending === result.user.id}
                onAdd={() => void add(result.user)}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Qidiruv natijasi, qo'shish yoki "allaqachon do'st" belgisi bilan. */
function UserRow({ user, isContact, loading, onAdd }: {
  user: UserBrief;
  isContact: boolean;
  loading: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="flex items-center" style={{
      gap: 12, padding: '10px 10px 10px 12px', borderRadius: 16,
      background: 'var(--r-surface)', border: '1px solid var(--r-border)',
    }}>
      <UserAvatar name={fullNameOf(user)} imageUrl={user.profileImage} size={44} />
      <div className="flex-1 min-w-0">
        <p className="truncate" style={{ fontSize: 16, fontWeight: 600, color: 'var(--r-text)' }}>
          {fullNameOf(user)}
        </p>
        <p className="truncate" style={{ fontSize: 13, color: 'var(--r-text2)', marginTop: 2 }}>
          {handleOf(user)}
        </p>
      </div>
      {isContact ? (
        <span className="flex items-center shrink-0" style={{
          gap: 5, padding: '8px 12px', borderRadius: 10,
          background: 'color-mix(in srgb, var(--r-success) 12%, transparent)',
          color: 'var(--r-success)', fontSize: 14, fontWeight: 600,
        }}>
          <Check className="w-4 h-4" strokeWidth={2.4} />
          Do‘st
        </span>
      ) : (
        <button
          type="button"
          onClick={onAdd}
          disabled={loading}
          className="flex items-center justify-center shrink-0 disabled:opacity-60"
          style={{
            gap: 6, minHeight: 44, padding: '0 14px', borderRadius: 12, border: 0,
            background: 'var(--r-primary-fill)', color: '#FFFFFF', fontSize: 14, fontWeight: 600,
          }}
        >
          {loading ? (
            <span className="animate-spin" style={{
              width: 14, height: 14, borderRadius: 999,
              border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#FFFFFF',
            }} />
          ) : (
            <UserPlus className="w-[18px] h-[18px]" strokeWidth={2} />
          )}
          Qo‘shish
        </button>
      )}
    </div>
  );
}
