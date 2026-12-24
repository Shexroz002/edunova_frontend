import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft, Building2, Check, CheckCircle2, GraduationCap, IdCard, Mail, Phone, PlusCircle, User,
} from 'lucide-react';
import { Button, Content, ErrorBanner, LoadingView, Modal, Toast } from '../../../components/registon';
import { fetchCurrentUser, useCurrentUser, type CurrentUser } from '../../../lib/currentUser';
import { avatarHue } from '../../../lib/registon';
import { subjectName, subjectStyle } from '../../../lib/subject';
import { useTelegramBack } from '../../../lib/telegramBack';
import {
  ApiError, EDUCATION_LEVELS, completionPercent, diffPatch, fetchSubjectOptions, formOf,
  patchIsEmpty, updateProfile, uploadAvatar, validateForm,
  type ProfileForm, type SubjectOption,
} from './api';
import { ProfileHeading, ProfileListCard, ProfilePanel, ProfilePhoto, fullNameOf } from './ProfilePanel';

/**
 * Profilni tahrirlash — mobil `profile/presentation/profile_edit_screen.dart`.
 *
 * Profil sahifasining tahrirlanadigan ko'rinishi: o'sha turkuaz panel va
 * rasm, so'ng o'sha belgili qatorlar, lekin qiymat — maydonning o'zi.
 *
 * Web'dagi "Parolni o'zgartirish" kartasi yashirilgan: unga endpoint yo'q
 * (`CLAUDE.md` 5-qarori). Web har saqlashda hamma maydonni yuborardi; bu
 * yerda faqat o'zgargani yuboriladi.
 */

export function StudentProfileEditPage() {
  const navigate = useNavigate();
  const { user, loading } = useCurrentUser();

  if (loading && user === null) {
    return <Content maxWidth={640} className="py-6"><LoadingView /></Content>;
  }
  if (user === null) return null;

  return <EditForm key={user.id ?? 0} user={user} onClose={() => navigate('/student/profile')} />;
}

function EditForm({ user: initialUser, onClose }: { user: CurrentUser; onClose: () => void }) {
  const [user, setUser] = useState(initialUser);
  const [initial, setInitial] = useState<ProfileForm>(() => formOf(initialUser));
  const [form, setForm] = useState<ProfileForm>(() => formOf(initialUser));

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  /** Yuklashdan keyin `/auth/me/` kelguncha ko'rsatiladigan rasm. */
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);

  const patch = useMemo(() => diffPatch(initial, form), [initial, form]);
  const dirty = !patchIsEmpty(patch);

  // Saqlanmagan o'zgarishlar bo'lsa sahifadan chiqishdan oldin ogohlantiradi.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = useCallback((next: Partial<ProfileForm>) => {
    setForm((value) => ({ ...value, ...next }));
  }, []);

  const pickAvatar = async (file: File) => {
    setUploading(true);
    try {
      await uploadAvatar(user.id ?? 0, file);
      const refreshed = await fetchCurrentUser({ force: true });
      setUser(refreshed);
      setLocalAvatar(URL.createObjectURL(file));
      setToast('Rasm yangilandi');
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : "Rasmni yuklab bo'lmadi");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const problem = validateForm(form);
    if (problem !== null) {
      setError(problem);
      return;
    }
    // Backend bo'sh `subject_ids` ni e'tiborsiz qoldiradi, ya'ni hamma fanni
    // olib tashlash eskilarini jimgina saqlab qolardi.
    if (form.subjectIds.size === 0 && initial.subjectIds.size > 0) {
      setError('Kamida bitta fan tanlang');
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await updateProfile(user.id ?? 0, patch);
      const refreshed = await fetchCurrentUser({ force: true });
      setUser(refreshed);
      // Forma yana toza: chiqishdan oldin ogohlantirish kerak emas.
      setInitial(form);
      setToast('Profil saqlandi');
      window.setTimeout(onClose, 400);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : "Saqlab bo'lmadi");
      }
    } finally {
      setSaving(false);
    }
  };

  const leave = () => {
    if (dirty) setLeaving(true);
    else onClose();
  };
  useTelegramBack(leave);

  const hasAvatar = localAvatar !== null || Boolean(user.profile_image);

  return (
    <Content maxWidth={640} className="py-4 pb-10">
      <div className="flex items-center gap-3" style={{ minHeight: 48, marginBottom: 12 }}>
        <button
          type="button"
          aria-label="Orqaga"
          onClick={leave}
          className="flex items-center justify-center shrink-0"
          style={{
            width: 44, height: 44, borderRadius: 'var(--r-radius-btn)',
            background: 'var(--r-surface)', border: '1px solid var(--r-border)', color: 'var(--r-text)',
          }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2} />
        </button>
        <h1 className="r-title flex-1 min-w-0" style={{ fontSize: 22, fontWeight: 700, color: 'var(--r-text)' }}>
          Profilni tahrirlash
        </h1>
      </div>

      <Hero
        user={user}
        localAvatar={localAvatar}
        uploading={uploading}
        percent={completionPercent(form, hasAvatar)}
        onPick={uploading ? undefined : () => filePicker.current?.click()}
      />
      <input
        ref={filePicker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void pickAvatar(file);
        }}
      />

      <ProfileHeading>Shaxsiy ma’lumotlar</ProfileHeading>
      <ProfileListCard>
        <EditRow
          icon={<User className="w-[18px] h-[18px]" strokeWidth={2} />}
          label="Ism"
          value={form.firstName}
          error={fieldErrors.first_name}
          onChange={(value) => set({ firstName: value })}
        />
        <EditRow
          icon={<IdCard className="w-[18px] h-[18px]" strokeWidth={2} />}
          label="Familiya"
          value={form.lastName}
          error={fieldErrors.last_name}
          onChange={(value) => set({ lastName: value })}
        />
        <EditRow
          icon={<Mail className="w-[18px] h-[18px]" strokeWidth={2} />}
          label="Email"
          type="email"
          value={form.email}
          error={fieldErrors.email}
          onChange={(value) => set({ email: value })}
        />
        <EditRow
          icon={<Phone className="w-[18px] h-[18px]" strokeWidth={2} />}
          label="Telefon"
          type="tel"
          hint="+998 XX XXX XX XX"
          value={form.phone}
          error={fieldErrors.phone_number}
          onChange={(value) => set({ phone: value })}
          isLast
        />
      </ProfileListCard>

      <ProfileHeading>Ta’lim</ProfileHeading>
      <ProfileListCard>
        <EditRow
          icon={<Building2 className="w-[18px] h-[18px]" strokeWidth={2} />}
          label="Maktab / Muassasa"
          value={form.school}
          error={fieldErrors.school_name}
          onChange={(value) => set({ school: value })}
        />
        <LevelRow
          value={form.educationLevel}
          error={fieldErrors.education_level}
          onChange={(value) => set({ educationLevel: value })}
        />
      </ProfileListCard>

      <ProfileHeading>Mening fanlarim</ProfileHeading>
      <p style={{ fontSize: 13, color: 'var(--r-text2)' }}>Qiziqadigan fanlaringizni tanlang</p>
      <div style={{ marginTop: 10 }}>
        <SubjectsPicker
          selected={form.subjectIds}
          onToggle={(id) => {
            const next = new Set(form.subjectIds);
            if (next.has(id)) next.delete(id); else next.add(id);
            set({ subjectIds: next });
          }}
        />
      </div>

      {error !== null && <div style={{ marginTop: 14 }}><ErrorBanner>{error}</ErrorBanner></div>}

      <div style={{ marginTop: 22 }}>
        <Button
          block
          loading={saving}
          disabled={!dirty}
          icon={<Check className="w-5 h-5" strokeWidth={2.4} />}
          onClick={save}
        >
          Saqlash
        </Button>
      </div>
      <div style={{ marginTop: 6 }}>
        {/* Mobilda bu kulrang (`foregroundColor: r.text2`) — saqlash tugmasi
            bilan raqobatlashmasligi uchun. */}
        <Button
          block
          variant="ghost"
          disabled={saving}
          onClick={leave}
          style={{ minHeight: 48, color: 'var(--r-text2)', fontSize: 15 }}
        >
          Bekor qilish
        </Button>
      </div>

      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Saqlanmagan o‘zgarishlar"
        footer={(
          <div className="flex justify-end" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setLeaving(false)}>Qolish</Button>
            <Button variant="ghost" style={{ color: 'var(--r-error)' }} onClick={onClose}>
              Chiqish
            </Button>
          </div>
        )}
      >
        <p style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          O‘zgarishlarni saqlamasdan chiqasizmi?
        </p>
      </Modal>

      <Toast open={toast !== null} onClose={() => setToast(null)}>{toast}</Toast>
    </Content>
  );
}

/**
 * Tahrirlash sahifasining boshi, profil bilan bir xil turkuaz panelda: rasm
 * (bosilsa almashadi), ism va username, hamda profil to'liq bo'lmaguncha
 * qanchasi to'ldirilgani za'faron rangda.
 */
function Hero({ user, localAvatar, uploading, percent, onPick }: {
  user: CurrentUser;
  localAvatar: string | null;
  uploading: boolean;
  /** Chiziq 100 da yashiriladi. */
  percent: number;
  onPick?: () => void;
}) {
  return (
    <ProfilePanel>
      <div className="flex items-center" style={{ gap: 14 }}>
        <ProfilePhoto user={user} onPick={onPick} localUrl={localAvatar} busy={uploading} />
        <div className="flex-1 min-w-0">
          <p className="r-title line-clamp-2" style={{
            fontSize: 22, fontWeight: 700, color: 'var(--r-on-panel)',
          }}>
            {fullNameOf(user)}
          </p>
          <p className="truncate" style={{ fontSize: 13, color: 'var(--r-on-panel2)', marginTop: 2 }}>
            @{user.username}
          </p>
          <p style={{ fontSize: 12, lineHeight: 1.35, color: 'var(--r-on-panel2)', marginTop: 6 }}>
            {uploading ? 'Rasm yuklanmoqda…' : 'Rasmni bosib almashtiring · JPG, PNG, WEBP'}
          </p>
        </div>
      </div>

      {percent < 100 && (
        <div
          aria-label={`Profil ${percent} foiz to‘ldirilgan`}
          style={{
            padding: '10px 14px 12px', borderRadius: 16, marginTop: 16,
            background: 'color-mix(in srgb, var(--r-on-panel) 10%, transparent)',
          }}
        >
          <div className="flex items-center" style={{ gap: 8 }}>
            <span className="flex-1" style={{ fontSize: 13, fontWeight: 600, color: 'var(--r-on-panel)' }}>
              Profil to‘ldirish
            </span>
            <span className="r-title tabular-nums" style={{ fontSize: 17, fontWeight: 700, color: '#F2B12B' }}>
              {percent}%
            </span>
          </div>
          <div className="overflow-hidden" style={{
            height: 8, borderRadius: 4, marginTop: 8,
            background: 'color-mix(in srgb, var(--r-on-panel) 14%, transparent)',
          }}>
            <span className="block h-full" style={{
              width: `${percent}%`, background: '#F2B12B', borderRadius: 4,
            }} />
          </div>
        </div>
      )}
    </ProfilePanel>
  );
}

/**
 * Tahrirlanadigan bitta fakt, profildagi "Ma'lumotlarim" qatori kabi:
 * belgi plitasi, kichik yorliq ustidagi qiymat, ostida chiziq. Qiymat —
 * maydonning o'zi. Fokusdagi qator turkuaz, rad etilgani qizil bo'ladi.
 */
function EditRow({ icon, label, value, onChange, hint, type = 'text', error, isLast = false }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Maydon bo'shligida ko'rinadi; standart — profildagidek "Kiritilmagan". */
  hint?: string;
  type?: string;
  /** Server shu maydon uchun yuborgan xabar. */
  error?: string;
  isLast?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const tone = error ? 'var(--r-error)' : focused ? 'var(--r-primary)' : null;

  return (
    <label
      className="flex items-center"
      style={{
        gap: 12, minHeight: 64, padding: '11px 14px', cursor: 'text',
        borderBottom: isLast && !error ? 'none' : '1px solid var(--r-border)',
        background: tone === null ? 'transparent' : `color-mix(in srgb, ${tone} 6%, transparent)`,
      }}
    >
      <span className="flex items-center justify-center shrink-0" style={{
        width: 36, height: 36, borderRadius: 11,
        background: error ? 'var(--r-err-tint)' : 'var(--r-tint)',
        color: error ? 'var(--r-error)' : 'var(--r-primary)',
      }}>
        {icon}
      </span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 12, color: tone ?? 'var(--r-text2)' }}>{label}</span>
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={hint ?? 'Kiritilmagan'}
          className="w-full outline-none bg-transparent"
          style={{ fontSize: 15, fontWeight: 600, color: 'var(--r-text)', marginTop: 1 }}
        />
        {error && (
          <span style={{ fontSize: 12, color: 'var(--r-error)', marginTop: 2 }}>{error}</span>
        )}
      </span>
    </label>
  );
}

/** "Sinf" — boshqalar kabi qator, qiymati backend ro'yxatidan tanlanadi. */
function LevelRow({ value, onChange, error }: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <label className="flex items-center" style={{ gap: 12, minHeight: 64, padding: '11px 14px' }}>
      <span className="flex items-center justify-center shrink-0" style={{
        width: 36, height: 36, borderRadius: 11,
        background: error ? 'var(--r-err-tint)' : 'var(--r-tint)',
        color: error ? 'var(--r-error)' : 'var(--r-primary)',
      }}>
        <GraduationCap className="w-[18px] h-[18px]" strokeWidth={2} />
      </span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 12, color: 'var(--r-text2)' }}>Sinf</span>
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full outline-none bg-transparent"
          style={{
            fontSize: 15, fontWeight: value === '' ? 500 : 600, marginTop: 1,
            color: value === '' ? 'var(--r-text2)' : 'var(--r-text)',
          }}
        >
          <option value="">Tanlanmagan</option>
          {EDUCATION_LEVELS.map((level) => (
            <option key={level} value={level}>{level}</option>
          ))}
        </select>
        {error && (
          <span style={{ fontSize: 12, color: 'var(--r-error)', marginTop: 2 }}>{error}</span>
        )}
      </span>
    </label>
  );
}

/** O'quvchi kuzatadigan fanlar — bosilganda yoqiladigan yorliqlar. */
function SubjectsPicker({ selected, onToggle }: {
  selected: Set<number>;
  onToggle: (id: number) => void;
}) {
  const [options, setOptions] = useState<SubjectOption[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    fetchSubjectOptions()
      .then(setOptions)
      .catch((err: unknown) => setFailed(err instanceof Error ? err.message : "Fanlarni yuklab bo'lmadi"));
  }, []);

  if (failed !== null) return <ErrorBanner>{failed}</ErrorBanner>;
  if (options === null) return <LoadingView />;

  return (
    <div className="flex flex-wrap" style={{ gap: 8 }}>
      {options.map((option) => {
        const on = selected.has(option.id);
        const hue = avatarHue(option.name);
        const Icon = subjectStyle(option.name).icon;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(option.id)}
            className="flex items-center"
            style={{
              height: 44, padding: '0 12px 0 6px', borderRadius: 14,
              background: on ? 'var(--r-tint)' : 'var(--r-surface)',
              border: `${on ? 1.5 : 1}px solid ${on ? 'var(--r-primary)' : 'var(--r-border)'}`,
            }}
          >
            <span className="flex items-center justify-center shrink-0" style={{
              width: 32, height: 32, borderRadius: 10,
              background: `color-mix(in srgb, ${hue} 12%, transparent)`, color: hue,
            }}>
              <Icon className="w-[17px] h-[17px]" strokeWidth={2} />
            </span>
            <span style={{
              fontSize: 14, fontWeight: 700, margin: '0 8px',
              color: on ? 'var(--r-text)' : 'var(--r-text2)',
            }}>
              {subjectName(option.name)}
            </span>
            {on
              ? <CheckCircle2 className="w-[18px] h-[18px] shrink-0" strokeWidth={2} style={{ color: 'var(--r-primary)' }} />
              : <PlusCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />}
          </button>
        );
      })}
    </div>
  );
}
