import { Button, Modal } from '../../../components/registon';
import type { QuizSummary } from './startTestApi';

/**
 * Tizim testi uchun izoh — mobil `system_quiz_notice.dart`.
 *
 * Kutubxona testining tafsilot sahifasi yo'q: u savollar ro'yxatini
 * ko'rsatardi, ya'ni hali ishlanmagan testning javoblar varag'ini.
 */
export function SystemQuizNotice({
  quiz, onClose, onStart,
}: {
  quiz: QuizSummary | null;
  onClose: () => void;
  onStart: () => void;
}) {
  const canStart = (quiz?.questionCount ?? 0) > 0;

  return (
    <Modal
      open={quiz !== null}
      onClose={onClose}
      title="Tizim testi"
      footer={
        <div className="flex gap-2">
          <Button variant="outline" block onClick={onClose}>Yopish</Button>
          {canStart && <Button block onClick={onStart}>Boshlash</Button>}
        </div>
      }
    >
      <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--r-text2)' }}>
        {canStart
          ? "Bu test EduNova kutubxonasidan. Savollarini oldindan ochib bo'lmaydi — testni boshlaganingizda ko'rasiz."
          : "Bu test EduNova kutubxonasidan. Unda hozircha savollar yo'q."}
      </p>
    </Modal>
  );
}
