import { Link } from 'react-router';
import { Card } from '../../components/registon';
import { LegalHeading, LegalList, LegalPage, LegalText } from './LegalChrome';

/**
 * Maxfiylik siyosati — ochiq sahifa (`/privacy`), Google Play talabi.
 *
 * Matn loyihaning haqiqiy xatti-harakatiga tayanadi: qaysi maydonlar
 * saqlanadi, qaysi uchinchi tomonlarga nima yuboriladi va o'chirilganda nima
 * bo'ladi. Kvadrat qavsdagi joylar **ataylab to'ldirilmagan** — ularni
 * egasi o'zi yozadi.
 */

export function PrivacyPage() {
  return (
    <LegalPage
      title="Maxfiylik siyosati"
      lead="Bu hujjat EduNova qanday ma’lumot yig‘ishini, nima uchun ishlatishini va siz ularni qanday boshqarishingizni tushuntiradi."
    >
      <Card padding="14px 16px" style={{ marginTop: 14 }}>
        <div className="flex flex-col" style={{ gap: 6, fontSize: 15, lineHeight: 1.55 }}>
          <span style={{ color: 'var(--r-text2)' }}>
            <b style={{ color: 'var(--r-text)' }}>Xizmat:</b> EduNova (myedunova.uz)
          </span>
          <span style={{ color: 'var(--r-text2)' }}>
            <b style={{ color: 'var(--r-text)' }}>Operator:</b> [TASHKILOT/SHAXS NOMI]
          </span>
          <span style={{ color: 'var(--r-text2)' }}>
            <b style={{ color: 'var(--r-text)' }}>Aloqa:</b> [ALOQA EMAIL]
          </span>
          <span style={{ color: 'var(--r-text2)' }}>
            <b style={{ color: 'var(--r-text)' }}>Kuchga kirgan sana:</b> [SANA]
          </span>
        </div>
      </Card>

      <LegalHeading>Qanday ma’lumot yig‘iladi</LegalHeading>

      <LegalText>
        <b style={{ color: 'var(--r-text)' }}>Akkaunt uchun zarur:</b>
      </LegalText>
      <LegalList items={[
        'foydalanuvchi nomi (login);',
        'parol — faqat shifrlangan holda saqlanadi, asl matni hech qayerda turmaydi;',
        'ism va familiya.',
      ]} />

      <LegalText>
        <b style={{ color: 'var(--r-text)' }}>Ixtiyoriy — o‘zingiz kiritsangiz:</b>
      </LegalText>
      <LegalList items={[
        'telefon raqami va email;',
        'jins, tug‘ilgan sana, qisqa ma’lumot (bio);',
        'maktab yoki muassasa nomi va sinf;',
        'profil rasmi;',
        'qiziqadigan fanlaringiz.',
      ]} />

      <LegalText>
        Telegram bot orqali kirilsa, <b style={{ color: 'var(--r-text)' }}>Telegram ID</b> saqlanadi —
        shu orqali sizning akkauntingiz tanib olinadi.
      </LegalText>

      <LegalText>
        <b style={{ color: 'var(--r-text)' }}>Faoliyatingiz:</b>
      </LegalText>
      <LegalList items={[
        'test javoblari va natijalari;',
        'musobaqa va Bellashuv natijalari;',
        'xatolar banki va takrorlash tarixi;',
        'do‘stlar ro‘yxati va guruh a’zoligi;',
        'bildirishnomalar;',
        'o‘zingiz yaratgan testlar va shu uchun yuklagan PDF fayllar;',
        'chat xabarlari — chat ishlatilsa.',
      ]} />

      <LegalText>
        <b style={{ color: 'var(--r-text)' }}>Qurilma haqida:</b> push bildirishnoma tokeni,
        platforma va ilova versiyasi.
      </LegalText>

      <LegalHeading>Nima uchun ishlatiladi</LegalHeading>
      <LegalList items={[
        'xizmatning o‘zini ko‘rsatish;',
        'natija va statistikangizni hisoblash;',
        'takrorlash eslatmalarini yuborish;',
        'musobaqa va reytinglarni tuzish.',
      ]} />

      <LegalHeading>Uchinchi tomonlar</LegalHeading>
      <LegalList items={[
        <>
          <b style={{ color: 'var(--r-text)' }}>Google Firebase Cloud Messaging</b> — push
          bildirishnomalarni yetkazish uchun.
        </>,
        <>
          <b style={{ color: 'var(--r-text)' }}>AI xizmatlari</b> (Google Gemini, Anthropic
          Claude, Mistral AI) — test tuzish uchun yuklangan PDF matni yoki mavzu tavsifi,
          tushuntirish uchun esa savol matni yuboriladi. <b style={{ color: 'var(--r-text)' }}>
          Ismingiz yoki loginingiz yuborilmaydi.</b>
        </>,
        <>
          <b style={{ color: 'var(--r-text)' }}>Telegram</b> — xizmat bot orqali
          ishlatilganda.
        </>,
      ]} />

      <LegalHeading>Ma’lumot sotilmaydi</LegalHeading>
      <LegalText>
        Ma’lumotlaringiz sotilmaydi va reklama uchun ishlatilmaydi. Xizmatda reklama yo‘q.
      </LegalText>

      <LegalHeading>Xavfsizlik</LegalHeading>
      <LegalText>
        Ilova bilan server orasidagi aloqa HTTPS orqali shifrlanadi. Parollar shifrlangan
        holda saqlanadi.
      </LegalText>

      <LegalHeading>Qancha saqlanadi</LegalHeading>
      <LegalText>
        Ma’lumotlar akkauntingiz faol bo‘lgan davrda saqlanadi. Akkauntni o‘chirganingizda
        shaxsiy ma’lumotlaringiz darhol o‘chiriladi; test va musobaqa natijalari esa
        “O‘chirilgan foydalanuvchi” nomi bilan anonim holda qoladi, shunda boshqa
        ishtirokchilarning reytingi buzilmaydi. Zaxira nusxalardan ma’lumot [N] kun ichida
        chiqib ketadi.
      </LegalText>

      <LegalHeading>Yosh chegarasi</LegalHeading>
      <LegalText>
        Xizmat [13] yoshdan katta o‘quvchilar uchun mo‘ljallangan.
      </LegalText>

      <LegalHeading>Sizning huquqlaringiz</LegalHeading>
      <LegalList items={[
        'ma’lumotlaringizni profilda ko‘rish va tahrirlash;',
        <>
          akkauntni o‘chirish — ilovada yoki{' '}
          <Link to="/delete-account" style={{ color: 'var(--r-primary)', fontWeight: 600 }}>
            myedunova.uz/delete-account
          </Link>{' '}
          sahifasida;
        </>,
        'qolgan savollar bo‘yicha [ALOQA EMAIL] ga yozish.',
      ]} />

      <div style={{ marginTop: 28 }}>
        <Link
          to="/delete-account"
          className="flex items-center justify-center"
          style={{
            minHeight: 52, padding: '0 20px', borderRadius: 'var(--r-radius-btn)',
            border: '1.5px solid var(--r-outline)', color: 'var(--r-text)',
            fontSize: 15, fontWeight: 600,
          }}
        >
          Akkauntni o‘chirish
        </Link>
      </div>
    </LegalPage>
  );
}
