import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Building2, ChevronRight, GraduationCap, LogOut, Mail, Moon, Pencil, Phone,
} from 'lucide-react';
import { Content, LoadingView, Modal, Button } from '../../../components/registon';
import { useTheme } from '../../../components/ThemeContext';
import { clearStoredAuthSession } from '../../../lib/auth';
import { clearCurrentUserCache, useCurrentUser, type CurrentUser } from '../../../lib/currentUser';
import { avatarHue } from '../../../lib/registon';
import { subjectStyle } from '../../../lib/subject';
import { isTelegram } from '../../../lib/telegram';
import { DUEL_RECORDS_SHOWN } from '../../../lib/features';
import { fetchDuelOverview } from '../home/api';
import { fetchOverall } from '../stats/api';
import { fetchFriendsCount } from './api';
import { ProfileHeading, ProfileListCard, ProfilePanel, ProfilePhoto, fullNameOf } from './ProfilePanel';

/**
 * Profil — mobil `profile/presentation/profile_screen.dart`.
 *
 * Turkuaz panelda o'quvchi kimligi va uchta sanoq, o'qiydigan fanlari,
 * ma'lumotlari, tungi rejim va alohida turgan chiqish.
 *
 * Har bir ma'lumot qatori va qalam tahrirlashga olib boradi; yagona
 * qaytarib bo'lmaydigan harakat qolganlaridan ajratilgan.
 */

/** `/auth/me/` fanlari `[{id, subject:{...}}]` ko'rinishida keladi. */
function subjectNamesOf(user: CurrentUser): string[] {
  return (user.subjects ?? [])
    .map((row) => row.subject?.name ?? null)
    .filter((name): name is string => typeof name === 'string' && name.trim() !== '');
}

export function StudentProfilePage() {
  const navigate = useNavigate();
  const { user, loading } = useCurrentUser();

  const [sessions, setSessions] = useState<number | null>(null);
  const [duels, setDuels] = useState<{ games: number; wins: number } | null>(null);
  const [friends, setFriends] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    // Sanoqlar jim yiqiladi: biri kelmasa ham profil o'qiladi.
    fetchOverall().then((stats) => setSessions(stats.totalSessions)).catch(() => undefined);
    fetchDuelOverview().then((o) => setDuels({ games: o.games, wins: o.wins })).catch(() => undefined);
    fetchFriendsCount().then(setFriends).catch(() => undefined);
  }, []);

  if (loading && user === null) {
    return <Content className="py-6"><LoadingView /></Content>;
  }
  if (user === null) return null;

  const edit = () => navigate('/student/edit-profile');

  return (
    <Content className="py-4 pb-10">
      <h1 className="r-title" style={{
        fontSize: 24, fontWeight: 700, color: 'var(--r-text)', minHeight: 48, marginBottom: 4,
      }}>
        Profil
      </h1>

      {/* Planshetdan boshlab chapda kim ekani va ma'lumotlari, o'ngda fanlar,
          sozlamalar va chiqish. */}
      <div className="md:flex md:items-start" style={{ gap: 16 }}>
        <div className="flex-1 min-w-0">
          <Hero
            user={user}
            onEdit={edit}
            sessions={sessions}
            duels={duels?.games ?? null}
            duelWins={duels?.wins ?? null}
            friends={friends}
          />
          <div className="hidden md:block"><Details user={user} onEdit={edit} /></div>
        </div>

        <div className="flex-1 min-w-0">
          <Subjects names={subjectNamesOf(user)} onEdit={edit} />
          <div className="md:hidden"><Details user={user} onEdit={edit} /></div>
          <Settings />
          {/* Telegramda kirish avtomatik: chiqqan odam darhol qayta kirardi. */}
          {!isTelegram() && (
            <div style={{ marginTop: 24 }}>
              <LogoutButton onClick={() => setLoggingOut(true)} />
            </div>
          )}

          {/*
            Akkauntni o'chirish — chiqishdan pastda va xira: bu qaytarib
            bo'lmaydigan amal, shoshib bosilmasligi kerak. Sahifaning o'zi
            ochiq (`/delete-account`), shuning uchun Telegramda ham ishlaydi.
          */}
          <div className="flex justify-center" style={{ marginTop: 18 }}>
            <Link
              to="/delete-account"
              style={{ fontSize: 14, fontWeight: 600, color: 'var(--r-text2)', textDecoration: 'underline' }}
            >
              Akkauntni o‘chirish
            </Link>
          </div>
        </div>
      </div>

      <Modal
        open={loggingOut}
        onClose={() => setLoggingOut(false)}
        title="Hisobdan chiqish"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setLoggingOut(false)}>Bekor qilish</Button>
            <Button
              variant="ghost"
              style={{ color: 'var(--r-error)' }}
              onClick={() => {
                clearStoredAuthSession();
                clearCurrentUserCache();
                navigate('/login', { replace: true });
              }}
            >
              Chiqish
            </Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Hisobingizdan chiqmoqchimisiz?
        </p>
      </Modal>
    </Content>
  );
}

/**
 * O'quvchi kimligi turkuaz panelda: rasm, ism, username, maktab va sinf
 * yorliqlari, tahrirlashni ochadigan qalam va uchta sanoq — sessiyalar,
 * bellashuvlar g'alabalari bilan, do'stlar.
 *
 * Sanoqlar ijtimoiy: Statistika ko'rsatadigan ballar emas. Hali yuklanmagan
 * sanoq nol emas, chiziqcha ko'rsatadi.
 */
function Hero({ user, onEdit, sessions, duels, duelWins, friends }: {
  user: CurrentUser;
  onEdit: () => void;
  sessions: number | null;
  duels: number | null;
  duelWins: number | null;
  friends: number | null;
}) {
  const chips = [user.school_name?.trim(), user.education_level?.trim()].filter(Boolean) as string[];
  const n = (value: number | null) => (value === null ? '—' : String(value));

  return (
    <ProfilePanel>
      <div className="flex items-start" style={{ gap: 14 }}>
        <ProfilePhoto user={user} onPick={onEdit} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start" style={{ gap: 8 }}>
            <div className="flex-1 min-w-0">
              <p className="r-title line-clamp-2" style={{
                fontSize: 22, fontWeight: 700, color: 'var(--r-on-panel)',
              }}>
                {fullNameOf(user)}
              </p>
              <p className="truncate" style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: 2 }}>
                @{user.username}
              </p>
            </div>
            <button
              type="button"
              onClick={onEdit}
              aria-label="Profilni tahrirlash"
              className="flex items-center justify-center shrink-0"
              style={{
                width: 44, height: 44, borderRadius: 14, border: 0,
                background: 'color-mix(in srgb, var(--r-on-panel) 16%, transparent)',
                color: 'var(--r-on-panel)',
              }}
            >
              <Pencil className="w-[19px] h-[19px]" strokeWidth={2} />
            </button>
          </div>

          {chips.length > 0 && (
            <div className="flex flex-wrap" style={{ gap: 6, marginTop: 8 }}>
              {chips.map((chip) => (
                <span key={chip} style={{
                  padding: '4px 10px', borderRadius: 999,
                  background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
                  color: 'var(--r-on-panel)', fontSize: 12, fontWeight: 700,
                }}>
                  {chip}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        className="flex items-stretch"
        aria-label={`${n(sessions)} ta sessiya, ${DUEL_RECORDS_SHOWN ? `${n(duels)} ta bellashuv${duelWins === null ? '' : `, ${duelWins} g‘alaba`}, ` : ''}${n(friends)} ta do‘st`}
        style={{
          padding: '10px 4px', borderRadius: 16, marginTop: 16,
          background: 'color-mix(in srgb, var(--r-on-panel) 10%, transparent)',
        }}
      >
        <Count value={n(sessions)} label="Sessiya" />
        {DUEL_RECORDS_SHOWN && (
          <>
            <Divider />
            <Count
              value={n(duels)}
              extra={duelWins === null ? undefined : `/ ${duelWins} g‘alaba`}
              label="Bellashuv"
            />
          </>
        )}
        <Divider />
        <Count value={n(friends)} label="Do‘st" />
      </div>
    </ProfilePanel>
  );
}

function Divider() {
  return (
    <span style={{
      width: 1, alignSelf: 'stretch',
      background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
    }} />
  );
}

function Count({ value, label, extra }: { value: string; label: string; extra?: string }) {
  return (
    <span className="flex-1 min-w-0 flex flex-col items-center">
      <span className="r-title truncate" style={{
        fontSize: 20, fontWeight: 700, color: 'var(--r-on-panel)',
      }}>
        {value}
        {/* Raqamdan keyingi za'faron so'zlar, masalan "/ 2 g'alaba". */}
        {extra && <span style={{ fontSize: 13, color: '#F2B12B' }}> {extra}</span>}
      </span>
      <span style={{ fontSize: 11, color: 'var(--r-on-panel2)', marginTop: 1 }}>{label}</span>
    </span>
  );
}

/** "Ma'lumotlarim": aloqa va maktab faktlari, har biri tahrirlashni ochadi. */
function Details({ user, onEdit }: { user: CurrentUser; onEdit: () => void }) {
  return (
    <>
      <ProfileHeading action={{ label: 'Tahrirlash', onClick: onEdit }}>
        Ma’lumotlarim
      </ProfileHeading>
      <ProfileListCard>
        <DetailRow icon={<Mail className="w-[18px] h-[18px]" strokeWidth={2} />} label="Email" value={user.email} onClick={onEdit} />
        <DetailRow icon={<Phone className="w-[18px] h-[18px]" strokeWidth={2} />} label="Telefon" value={user.phone_number} onClick={onEdit} />
        <DetailRow icon={<Building2 className="w-[18px] h-[18px]" strokeWidth={2} />} label="Maktab" value={user.school_name} onClick={onEdit} />
        <DetailRow icon={<GraduationCap className="w-[18px] h-[18px]" strokeWidth={2} />} label="Sinf" value={user.education_level} onClick={onEdit} isLast />
      </ProfileListCard>
    </>
  );
}

/**
 * O'quvchi haqidagi bitta fakt va uni o'zgartirish yo'li: turkuaz belgi
 * plitasi, kichik yorliq ustidagi qiymat, strelka.
 *
 * Har qator tahrirlashni ochadi, bo'shi esa chiziqcha o'rniga "Kiritilmagan"
 * deydi.
 */
function DetailRow({ icon, label, value, onClick, isLast = false }: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
  onClick: () => void;
  isLast?: boolean;
}) {
  const filled = typeof value === 'string' && value.trim() !== '';
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center text-left"
      style={{
        gap: 12, minHeight: 60, padding: '12px 14px', background: 'transparent',
        border: 0, borderBottom: isLast ? 'none' : '1px solid var(--r-border)',
      }}
    >
      <span className="flex items-center justify-center shrink-0" style={{
        width: 36, height: 36, borderRadius: 11,
        background: 'var(--r-tint)', color: 'var(--r-primary)',
      }}>
        {icon}
      </span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>{label}</span>
        <span className="truncate" style={{
          fontSize: 15, fontWeight: 600, marginTop: 1,
          color: filled ? 'var(--r-text)' : 'var(--r-text2)',
        }}>
          {filled ? value!.trim() : 'Kiritilmagan'}
        </span>
      </span>
      <ChevronRight className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--r-text2)' }} />
    </button>
  );
}

/**
 * O'quvchi tanlagan fanlar, har biri o'z belgisi bilan.
 *
 * "Mening fanlarim": asosiy sahifa va Statistika fanlar bo'yicha *ballarni*
 * "Fanlar bo'yicha" deb ataydi, shuning uchun ikkalasi bir nomni ulashmaydi.
 */
function Subjects({ names, onEdit }: { names: string[]; onEdit: () => void }) {
  return (
    <>
      <ProfileHeading action={{ label: names.length === 0 ? 'Tanlash' : 'O‘zgartirish', onClick: onEdit }}>
        Mening fanlarim
      </ProfileHeading>
      {names.length === 0 ? (
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Hali fan tanlanmagan — tanlansa, test yaratishda taklif qilinadi.
        </p>
      ) : (
        <div className="flex flex-wrap" style={{ gap: 8 }}>
          {names.map((name) => {
            const hue = avatarHue(name);
            const Icon = subjectStyle(name).icon;
            return (
              <span key={name} className="flex items-center" style={{
                height: 44, padding: '0 14px 0 6px', borderRadius: 14,
                background: 'var(--r-surface)', border: '1px solid var(--r-border)',
              }}>
                <span className="flex items-center justify-center shrink-0" style={{
                  width: 32, height: 32, borderRadius: 10,
                  background: `color-mix(in srgb, ${hue} 12%, transparent)`, color: hue,
                }}>
                  <Icon className="w-[17px] h-[17px]" strokeWidth={2} />
                </span>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--r-text)', marginLeft: 8 }}>
                  {name}
                </span>
              </span>
            );
          })}
        </div>
      )}
    </>
  );
}

/**
 * Ilovaning o'zida o'zgartirsa bo'ladigan narsalar.
 *
 * Parolni almashtirish ataylab yo'q: unga endpoint mavjud emas
 * (`CLAUDE.md` 5-qarori).
 */
function Settings() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme.isDark;

  return (
    <>
      <ProfileHeading>Sozlamalar</ProfileHeading>
      <ProfileListCard>
        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={isDark}
          className="w-full flex items-center text-left"
          style={{ gap: 12, padding: '12px 14px', background: 'transparent', border: 0 }}
        >
          <span className="flex items-center justify-center shrink-0" style={{
            width: 36, height: 36, borderRadius: 11,
            background: 'var(--r-acc-tint)', color: 'var(--r-warn)',
          }}>
            <Moon className="w-[18px] h-[18px]" strokeWidth={2} />
          </span>
          <span className="flex-1 min-w-0 flex flex-col">
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--r-text)' }}>Tungi rejim</span>
            <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>
              {isDark ? 'Yoqilgan' : 'O‘chirilgan'}
            </span>
          </span>
          <span className="shrink-0 flex items-center" style={{
            width: 44, height: 26, borderRadius: 999, padding: 3,
            background: isDark ? 'var(--r-primary-fill)' : 'var(--r-border)',
            justifyContent: isDark ? 'flex-end' : 'flex-start',
          }}>
            <span style={{ width: 20, height: 20, borderRadius: 999, background: '#FFFFFF' }} />
          </span>
        </button>
      </ProfileListCard>
    </>
  );
}

/** Chiqish — ustidagi tugmadan ajralgan holda, o'zicha. */
function LogoutButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center"
      style={{
        gap: 8, height: 52, borderRadius: 16, background: 'var(--r-surface)',
        border: '1.5px solid color-mix(in srgb, var(--r-error) 45%, transparent)',
        color: 'var(--r-error)', fontSize: 15, fontWeight: 700,
      }}
    >
      <LogOut className="w-[18px] h-[18px]" strokeWidth={2} />
      Hisobdan chiqish
    </button>
  );
}
