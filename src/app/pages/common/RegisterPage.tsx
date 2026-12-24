import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, Briefcase, Check, CircleAlert, GraduationCap, User } from 'lucide-react';
import { RegistonPage } from '../../components/registon';
import {
  Field, Hint, PasswordBox, PasswordMeter, RegisterHero, RuleChip, SubjectCounter, SubjectGrid,
  TextBox, type Role,
} from './RegisterSteps';

/**
 * Ro'yxatdan o'tish — kanvasdagi `Royxat`, `RoyxatXato`, `RoyxatTayyor`,
 * `RoyxatFanlar` va `RoyxatFanlarTanlangan` artbordlari.
 *
 * Kanvasda ikki qadam va faqat o'quvchi bor. Ilovada o'qituvchi ham
 * ro'yxatdan o'tadi, shuning uchun rol qadami saqlandi va uchinchi qadam
 * sifatida kanvas uslubiga moslandi: 1) ma'lumotlar 2) rol 3) fanlar.
 *
 * Mantiq o'zgarmadi: `GET /api/v1/subject/list/`, tekshiruvlar va
 * `POST /api/v1/auth/register/` ning tanasi avvalgidek.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';

interface Subject {
  id: number;
  label: string;
}

interface SubjectApiItem {
  id: number;
  name: string;
}

interface Step1Data {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  confirmPassword: string;
}

/*
  Chegaralar mobil `register_screen.dart` dan: ism/familiya kamida 2 ta harf,
  foydalanuvchi nomi 3–30 belgi, parol kamida 8 belgi.
*/
const NAME_MIN = 2;
const PASSWORD_MIN = 8;
const USERNAME_MIN = 3;
const USERNAME_MAX = 30;

function usernameOk(value: string): boolean {
  const length = value.trim().length;
  return length >= USERNAME_MIN && length <= USERNAME_MAX;
}

/**
 * Foydalanuvchi nomi yozilayotganda shakllanadi: kichik harfga tushadi va
 * bo'sh joy tashlanadi (mobil `_usernameFormatters`). Shuning uchun "katta
 * harf bor" yoki "bo'sh joy bor" degan xato holat umuman yuz bermaydi.
 */
function shapeUsername(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

const ROLES = [
  {
    value: 'schoolboy' as Role,
    label: "O'quvchi",
    sub: "Testlar va darslarni ko'rish, topshiriqlarni bajarish",
    Icon: GraduationCap,
    features: ['Testlarni yechish', "Natijalarni ko'rish", 'Reyting tahlili', "Fanlar bo'yicha statistika"],
  },
  {
    value: 'teacher' as Role,
    label: "O'qituvchi",
    sub: "Testlar yaratish, o'quvchilarni boshqarish, tahlil qilish",
    Icon: Briefcase,
    features: ['Test yaratish', "O'quvchilarni boshqarish", 'Klass ochish', 'Chuqur tahlil'],
  },
];

const TITLES: Record<1 | 2 | 3, [string, string]> = {
  1: ['Ro‘yxatdan o‘tish', 'Hisob yarating — bir daqiqa ham ketmaydi'],
  2: ['Qanday rol bilan?', 'Keyin ham o‘zgartirib bo‘lmaydi, diqqat bilan tanlang'],
  3: ['Qaysi fanlarni o‘rganasiz?', 'Testlar va tavsiyalar shularga moslanadi'],
};

export function RegisterPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [s1, setS1] = useState<Step1Data>({
    firstName: '', lastName: '', username: '', password: '', confirmPassword: '',
  });
  const [s1Errors, setS1Errors] = useState<Partial<Record<keyof Step1Data, string>>>({});
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);

  const [role, setRole] = useState<Role>(null);
  const [roleError, setRoleError] = useState('');

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsLoadError, setSubjectsLoadError] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [subjError, setSubjError] = useState('');

  useEffect(() => {
    if (subjError && selectedSubjects.length > 0) setSubjError('');
  }, [selectedSubjects, subjError]);

  useEffect(() => {
    let isMounted = true;

    async function loadSubjects() {
      setSubjectsLoading(true);
      setSubjectsLoadError('');
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/subject/list/`, {
          method: 'GET',
          headers: { accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(`Fanlar ro'yxatini olishda xatolik: ${response.status}`);
        }
        const data: SubjectApiItem[] = await response.json();
        if (isMounted) {
          setSubjects(data.map((item) => ({ id: item.id, label: item.name })));
        }
      } catch (error) {
        if (isMounted) {
          setSubjectsLoadError(
            error instanceof Error ? error.message : "Fanlar ro'yxatini yuklab bo'lmadi",
          );
        }
      } finally {
        if (isMounted) setSubjectsLoading(false);
      }
    }

    loadSubjects();
    return () => { isMounted = false; };
  }, []);

  function validateStep1(): boolean {
    const errs: Partial<Record<keyof Step1Data, string>> = {};
    const username = s1.username.trim();
    if (s1.firstName.trim().length < NAME_MIN) errs.firstName = 'Ism kamida 2 ta harf bo‘lsin';
    if (s1.lastName.trim().length < NAME_MIN) errs.lastName = 'Familiya kamida 2 ta harf bo‘lsin';
    if (username === '') errs.username = 'Foydalanuvchi nomi kiritilmadi';
    else if (!usernameOk(username)) errs.username = '3 tadan 30 tagacha belgi bo‘lsin';
    if (!s1.password) errs.password = 'Parol kiritilmadi';
    else if (s1.password.length < PASSWORD_MIN) errs.password = `Kamida ${PASSWORD_MIN} ta belgi bo‘lsin`;
    if (!s1.confirmPassword) errs.confirmPassword = 'Parolni tasdiqlang';
    else if (s1.password !== s1.confirmPassword) errs.confirmPassword = 'Parollar mos kelmadi';
    setS1Errors(errs);
    return Object.keys(errs).length === 0;
  }

  const required = role === 'teacher' ? 1 : 2;

  async function handleNext() {
    if (step === 1) {
      if (!validateStep1()) return;
      setSubmitError('');
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!role) { setRoleError('Iltimos, rol tanlang'); return; }
      setRoleError('');
      setSubmitError('');
      setStep(3);
      return;
    }

    if (subjectsLoading) { setSubjError('Fanlar hali yuklanmoqda'); return; }
    if (subjectsLoadError) {
      setSubjError("Fanlar ro'yxati olinmagan. Qayta urinib ko'ring");
      return;
    }
    if (selectedSubjects.length < required) {
      setSubjError(`Kamida ${required} ta fan tanlang`);
      return;
    }
    if (!role) { setRoleError('Iltimos, rol tanlang'); return; }

    setSubjError('');
    setSubmitError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register/`, {
        method: 'POST',
        headers: { accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: s1.username.trim(),
          password: s1.password,
          first_name: s1.firstName.trim(),
          last_name: s1.lastName.trim(),
          subjects: selectedSubjects.map((id) => ({ id })),
          role,
        }),
      });

      if (response.status !== 201) {
        let message = "Ro'yxatdan o'tishda xatolik yuz berdi";
        try {
          const errorData = await response.json();
          if (typeof errorData?.detail === 'string') {
            message = errorData.detail;
          } else if (typeof errorData?.message === 'string') {
            message = errorData.message;
          } else if (typeof errorData === 'object' && errorData !== null) {
            const firstValue = Object.values(errorData)[0];
            if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') {
              message = firstValue[0];
            }
          }
        } catch {
          message = `Ro'yxatdan o'tishda xatolik: ${response.status}`;
        }
        throw new Error(message);
      }

      setSubmitted(true);
      setTimeout(() => navigate('/login'), 1600);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Ro'yxatdan o'tishni yakunlab bo'lmadi",
      );
    } finally {
      setLoading(false);
    }
  }

  if (submitted) return <Success />;

  const [title, subtitle] = TITLES[step];
  const ready = step === 1
    ? true
    : step === 2 ? role !== null : selectedSubjects.length >= required;

  const cta = step === 3
    ? (loading ? 'Hisob yaratilmoqda…'
      : ready ? "Ro'yxatdan o'tish" : `Yana ${required - selectedSubjects.length} ta fan tanlang`)
    : 'Keyingi';

  return (
    <RegistonPage>
      <div className="auth-shell">
        <div className="auth-side">
        <RegisterHero
          step={step}
          progress={step > 1 ? 1 : (
            (s1.firstName.trim().length >= NAME_MIN && s1.lastName.trim().length >= NAME_MIN ? 0.34 : 0)
            + (usernameOk(s1.username) ? 0.33 : 0)
            + (s1.password.length >= PASSWORD_MIN ? 0.33 : 0)
          )}
          title={title}
          subtitle={subtitle}
          onBack={step > 1 ? () => setStep((value) => (value - 1) as 1 | 2) : undefined}
        />
        </div>

        <div className="auth-form">
        <div className="flex-1 flex flex-col" style={{ gap: 14, padding: '18px 22px 0' }}>
          {step === 1 && (
            <StepData
              data={s1}
              errors={s1Errors}
              showPass={showPass}
              showConf={showConf}
              onTogglePass={() => setShowPass((on) => !on)}
              onToggleConf={() => setShowConf((on) => !on)}
              onChange={(patch) => {
                setS1((current) => ({ ...current, ...patch }));
                setS1Errors((current) => {
                  const next = { ...current };
                  for (const key of Object.keys(patch)) delete next[key as keyof Step1Data];
                  return next;
                });
              }}
            />
          )}

          {step === 2 && (
            <StepRole
              role={role}
              error={roleError}
              onPick={(next) => { setRole(next); setRoleError(''); }}
            />
          )}

          {step === 3 && (
            <StepSubjects
              subjects={subjects}
              loading={subjectsLoading}
              loadError={subjectsLoadError}
              selected={selectedSubjects}
              required={required}
              error={subjError}
              onToggle={(id) => setSelectedSubjects((current) => (
                current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
              ))}
              onClear={() => setSelectedSubjects([])}
            />
          )}

          {submitError !== '' && (
            <div
              role="alert"
              className="auth-shake flex items-center"
              style={{
                gap: 10, padding: '11px 12px', borderRadius: 14,
                background: 'var(--r-err-tint)', color: 'var(--r-error)',
                fontSize: 13, fontWeight: 700,
              }}
            >
              <CircleAlert className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} />
              {submitError}
            </div>
          )}

          <div style={{ flex: 1 }} />

          <div
            className="flex flex-col"
            style={{
              margin: '0 -22px', padding: '12px 22px 24px', gap: 10,
              borderTop: '1px solid var(--r-border)', background: 'var(--r-surface)',
            }}
          >
            <button
              type="button"
              onClick={handleNext}
              disabled={!ready || loading}
              className="flex items-center justify-center"
              style={{
                height: 56, borderRadius: 16, gap: 10,
                background: ready && !loading ? 'var(--r-accent)' : 'var(--r-tint)',
                color: ready && !loading ? 'var(--r-on-accent)' : 'var(--r-text2)',
                border: ready && !loading ? 0 : '1.5px dashed var(--r-outline)',
                fontSize: 17, fontWeight: 800,
              }}
            >
              {loading && (
                <span
                  aria-hidden="true"
                  className="make-spin-fast rounded-full"
                  style={{ width: 18, height: 18, border: '2.5px solid currentColor', borderTopColor: 'transparent' }}
                />
              )}
              {cta}
              {step < 3 && !loading && <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.4} />}
            </button>

            <div className="flex items-center justify-center" style={{
              gap: 6, fontSize: 14, color: 'var(--r-text2)',
            }}>
              Hisobingiz bormi?
              <Link
                to="/login"
                className="flex items-center justify-center"
                style={{
                  height: 36, padding: '0 14px', borderRadius: 12,
                  border: '1.5px solid var(--r-primary)', background: 'var(--r-surface)',
                  color: 'var(--r-primary)', fontSize: 14, fontWeight: 800,
                }}
              >
                Kirish
              </Link>
            </div>

            {/* Google Play talab qiladigan ochiq sahifalar. */}
            <div className="flex items-center justify-center flex-wrap" style={{
              gap: 6, marginTop: 10, fontSize: 13, color: 'var(--r-text2)',
            }}>
              <Link to="/privacy" style={{ color: 'var(--r-text2)', textDecoration: 'underline' }}>
                Maxfiylik siyosati
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/delete-account" style={{ color: 'var(--r-text2)', textDecoration: 'underline' }}>
                Akkauntni o‘chirish
              </Link>
            </div>

          </div>
        </div>
        </div>
      </div>
    </RegistonPage>
  );
}

/** 1-qadam: ism, familiya, foydalanuvchi nomi va parol. */
function StepData({ data, errors, showPass, showConf, onTogglePass, onToggleConf, onChange }: {
  data: Step1Data;
  errors: Partial<Record<keyof Step1Data, string>>;
  showPass: boolean;
  showConf: boolean;
  onTogglePass: () => void;
  onToggleConf: () => void;
  onChange: (patch: Partial<Step1Data>) => void;
}) {
  const typed = data.username.trim() !== '';
  const tooLong = data.username.trim().length > USERNAME_MAX;
  const userOk = usernameOk(data.username);

  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <Field label="Ism" error={errors.firstName}>
          <TextBox
            label="Ism"
            value={data.firstName}
            onChange={(firstName) => onChange({ firstName })}
            placeholder="Ismingiz"
            invalid={errors.firstName !== undefined}
          />
        </Field>
        <Field label="Familiya" error={errors.lastName}>
          <TextBox
            label="Familiya"
            value={data.lastName}
            onChange={(lastName) => onChange({ lastName })}
            placeholder="Familiyangiz"
            invalid={errors.lastName !== undefined}
          />
        </Field>
      </div>

      <Field label="Foydalanuvchi nomi" error={errors.username}>
        <TextBox
          label="Foydalanuvchi nomi"
          value={data.username}
          onChange={(username) => onChange({ username: shapeUsername(username) })}
          placeholder="masalan: ali_valiyev"
          height={52}
          invalid={errors.username !== undefined || tooLong}
          valid={userOk}
          icon={<span style={{
            fontSize: 17, fontWeight: 800,
            color: tooLong ? 'var(--r-error)' : userOk ? 'var(--r-success)' : 'var(--r-text2)',
          }}>@</span>}
        />
        {/*
          Maydon yozilayotganda kichik harfga tushirib, bo'sh joyni tashlagani
          uchun birinchi ikki qoida yozilgan zahoti bajariladi — ular nima
          bo'lganini aytadi (mobil `register_screen.dart`).
        */}
        <span className="flex flex-wrap" style={{ gap: 6 }}>
          {!typed ? (
            <>
              <RuleChip state="idle">kichik harflar</RuleChip>
              <RuleChip state="idle">raqamlar</RuleChip>
              <RuleChip state="idle">_ belgisi</RuleChip>
            </>
          ) : (
            <>
              <RuleChip state="ok">kichik harflar</RuleChip>
              <RuleChip state="ok">bo‘sh joysiz</RuleChip>
              <RuleChip state={tooLong ? 'bad' : userOk ? 'ok' : 'idle'}>
                3–30 belgi
              </RuleChip>
            </>
          )}
        </span>
        <span style={{
          fontSize: 12,
          color: userOk ? 'var(--r-success)' : 'var(--r-text2)',
        }}>
          {userOk ? 'Ajoyib! Kirishda shu nomdan foydalanasiz' : 'Kirish uchun ishlatasiz'}
        </span>
      </Field>

      <Field label="Parol" error={errors.password}>
        <PasswordBox
          label="Parol"
          value={data.password}
          onChange={(password) => onChange({ password })}
          placeholder="Kamida 8 belgi"
          shown={showPass}
          onToggle={onTogglePass}
          invalid={errors.password !== undefined}
          valid={data.password.length >= 8}
        />
        <PasswordMeter length={data.password.length} />
        <span style={{
          fontSize: 12,
          color: data.password.length >= PASSWORD_MIN ? 'var(--r-success)' : 'var(--r-warn)',
        }}>
          {data.password.length >= PASSWORD_MIN
            ? 'Parol yetarlicha uzun'
            : `Yana ${PASSWORD_MIN - data.password.length} ta belgi qo‘shing`}
        </span>
      </Field>

      <Field label="Parolni tasdiqlang" error={errors.confirmPassword}>
        <PasswordBox
          label="Parolni tasdiqlang"
          value={data.confirmPassword}
          onChange={(confirmPassword) => onChange({ confirmPassword })}
          placeholder="Parolni qayta yozing"
          shown={showConf}
          onToggle={onToggleConf}
          invalid={errors.confirmPassword !== undefined}
          valid={data.confirmPassword !== '' && data.confirmPassword === data.password}
        />
      </Field>
    </>
  );
}

/** 2-qadam: rol. Kanvasda yo'q — ilovada o'qituvchi ham ro'yxatdan o'tadi. */
function StepRole({ role, error, onPick }: {
  role: Role;
  error: string;
  onPick: (next: Role) => void;
}) {
  return (
    <div className="flex flex-col" style={{ gap: 10 }}>
      {ROLES.map(({ value, label, sub, Icon, features }) => {
        const on = role === value;
        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(value)}
            className="relative flex flex-col text-left"
            style={{
              gap: 10, padding: 16, borderRadius: 20,
              background: on ? 'var(--r-tint)' : 'var(--r-surface)',
              border: `${on ? 2 : 1.5}px solid ${on ? 'var(--r-primary)' : 'var(--r-border)'}`,
              color: 'var(--r-text)',
            }}
          >
            <span className="flex items-center" style={{ gap: 12 }}>
              <span className="flex items-center justify-center shrink-0" style={{
                width: 44, height: 44, borderRadius: 14,
                background: on ? 'var(--r-primary-fill)' : 'var(--r-tint)',
                color: on ? '#FFFFFF' : 'var(--r-primary)',
              }}>
                <Icon className="w-[22px] h-[22px]" strokeWidth={2} />
              </span>
              <span className="flex-1 min-w-0 flex flex-col" style={{ gap: 2 }}>
                <span style={{ fontSize: 17, fontWeight: 800 }}>{label}</span>
                <span style={{ fontSize: 12.5, lineHeight: 1.35, color: 'var(--r-text2)' }}>{sub}</span>
              </span>
              {on && (
                <span className="flex items-center justify-center shrink-0" style={{
                  width: 24, height: 24, borderRadius: 999,
                  background: 'var(--r-primary-fill)', color: '#FFFFFF',
                }}>
                  <Check className="w-3 h-3" strokeWidth={3.4} />
                </span>
              )}
            </span>

            <span className="flex flex-wrap" style={{ gap: 6 }}>
              {features.map((feature) => (
                <span key={feature} style={{
                  padding: '4px 9px', borderRadius: 999,
                  background: on ? 'var(--r-surface)' : 'var(--r-bg)',
                  color: 'var(--r-text2)', fontSize: 11.5, fontWeight: 700,
                }}>
                  {feature}
                </span>
              ))}
            </span>
          </button>
        );
      })}

      {error !== '' && (
        <span className="flex items-center" style={{
          gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--r-error)',
        }}>
          <CircleAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          {error}
        </span>
      )}
    </div>
  );
}

/** 3-qadam: fanlar. */
function StepSubjects({ subjects, loading, loadError, selected, required, error, onToggle, onClear }: {
  subjects: Subject[];
  loading: boolean;
  loadError: string;
  selected: number[];
  required: number;
  error: string;
  onToggle: (id: number) => void;
  onClear: () => void;
}) {
  if (loading) {
    return (
      <p style={{ fontSize: 14, color: 'var(--r-text2)' }}>Fanlar yuklanmoqda…</p>
    );
  }

  if (loadError !== '') {
    return (
      <div className="flex items-center" style={{
        gap: 10, padding: '11px 12px', borderRadius: 14,
        background: 'var(--r-err-tint)', color: 'var(--r-error)', fontSize: 13, fontWeight: 700,
      }}>
        <CircleAlert className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} />
        {loadError}
      </div>
    );
  }

  return (
    <>
      <SubjectCounter count={selected.length} required={required} onClear={onClear} />
      <SubjectGrid subjects={subjects} selected={selected} onToggle={onToggle} />
      <Hint>Fanlarni keyinroq Profil’da o‘zgartirishingiz mumkin</Hint>
      {error !== '' && (
        <span className="flex items-center" style={{
          gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--r-error)',
        }}>
          <CircleAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
          {error}
        </span>
      )}
    </>
  );
}

/** Ro'yxatdan o'tgach ko'rinadigan ekran — so'ng kirishga o'tiladi. */
function Success() {
  return (
    <RegistonPage>
      <div className="flex-1 flex flex-col items-center justify-center text-center" style={{ padding: '32px 24px' }}>
        <span className="flex items-center justify-center" style={{
          width: 72, height: 72, borderRadius: 24,
          background: 'var(--r-success)', color: '#FFFFFF',
        }}>
          <Check className="w-9 h-9" strokeWidth={2.5} />
        </span>
        <h2 className="r-title" style={{
          fontSize: 24, fontWeight: 700, color: 'var(--r-text)', margin: '18px 0 0',
        }}>
          Muvaffaqiyatli!
        </h2>
        <p style={{
          fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)', maxWidth: 300, marginTop: 8,
        }}>
          Hisobingiz yaratildi. Endi kirish sahifasiga o‘tasiz.
        </p>
        <span className="flex items-center" style={{ gap: 8, marginTop: 18, color: 'var(--r-text2)' }}>
          <User className="w-4 h-4" strokeWidth={2} />
          <span style={{ fontSize: 13 }}>Kirish sahifasi ochilmoqda…</span>
        </span>
      </div>
    </RegistonPage>
  );
}
