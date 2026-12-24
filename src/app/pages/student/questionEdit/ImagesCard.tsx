import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import type { QuestionImage } from '../tests/startTestApi';
import { MAX_QUESTION_IMAGES } from './api';
import { EditCard } from './EditCard';

/**
 * "4. Rasmlar" — mobil `question_edit/widgets/images_card.dart`.
 *
 * Biriktirilgan rasmlar ikkitadan qatorda, har birida o'chirish tugmasi,
 * joy qolsa — uzuq ramkali qo'shish katagi.
 *
 * Web moslashtirishi: mobilda ikkita katak bor — "Galereya" va "Kamera".
 * Brauzerda kamera alohida manba emas, shuning uchun bitta katak qoldirildi:
 * u bosilganda fayl tanlanadi, ustiga tashlab ham (drag & drop) bo'ladi;
 * kameradagi katakning izohi ("Chizma, grafik yoki jadval") shu yerga
 * ko'chdi.
 */

export function ImagesCard({
  images, busy, onAdd, onRemove,
}: {
  images: QuestionImage[];
  busy: boolean;
  onAdd: (file: File) => void;
  onRemove: (image: QuestionImage) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const full = images.length >= MAX_QUESTION_IMAGES;

  const take = (list: FileList | null) => {
    const file = list?.[0];
    if (file) onAdd(file);
  };

  return (
    <EditCard
      number={4}
      title="Rasmlar"
      hint="ixtiyoriy"
      trailing={`${images.length} / ${MAX_QUESTION_IMAGES}`}
    >
      <div className="flex flex-wrap" style={{ gap: 10 }}>
        {images.map((image) => (
          <Picture
            key={image.id}
            image={image}
            onRemove={busy ? undefined : () => onRemove(image)}
          />
        ))}

        {!full && (
          <button
            type="button"
            disabled={busy}
            onClick={() => picker.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              if (!busy) take(event.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center"
            style={{
              // Rasm bo'lsa — yoniga, bo'lmasa butun qatorga.
              flex: images.length === 0 ? '1 1 100%' : '1 1 calc(50% - 5px)',
              minWidth: 150, height: 92, borderRadius: 16,
              background: dragging
                ? 'var(--r-tint)'
                : 'color-mix(in srgb, var(--r-tint) 50%, transparent)',
              border: `2px dashed ${dragging ? 'var(--r-primary)' : 'color-mix(in srgb, var(--r-primary) 50%, transparent)'}`,
              color: 'var(--r-primary)',
              transition: 'background 160ms ease-out, border-color 160ms ease-out',
            }}
          >
            {busy ? (
              <Loader2 className="w-[22px] h-[22px] animate-spin" strokeWidth={2} />
            ) : (
              <ImagePlus className="w-6 h-6" strokeWidth={2} />
            )}
            <span style={{ marginTop: 6, fontSize: 13, fontWeight: 800 }}>
              {busy ? 'Yuklanmoqda…' : 'Rasm qo‘shish'}
            </span>
            {!busy && (
              <span style={{ marginTop: 2, fontSize: 11, color: 'var(--r-text2)' }}>
                Chizma, grafik yoki jadval · tashlab ham bo‘ladi
              </span>
            )}
          </button>
        )}
      </div>

      <input
        ref={picker}
        type="file"
        accept={Object.keys(TYPES).join(',')}
        className="hidden"
        onChange={(event) => {
          take(event.target.files);
          // Bir xil fayl ketma-ket tanlansa ham `change` ishlashi uchun.
          event.target.value = '';
        }}
      />

      <p style={{ marginTop: 10, fontSize: 12, color: 'var(--r-text2)' }}>
        JPG, PNG yoki WEBP · bitta savolga {MAX_QUESTION_IMAGES} tagacha
      </p>
    </EditCard>
  );
}

/** Fayl tanlagichga beriladigan turlar — `imageTypeOf` bilan bir xil ro'yxat. */
const TYPES: Record<string, true> = {
  '.jpg': true, '.jpeg': true, '.png': true, '.webp': true,
};

/** Biriktirilgan rasm va uning o'chirish tugmasi. */
function Picture({ image, onRemove }: {
  image: QuestionImage;
  onRemove?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="relative overflow-hidden"
      style={{
        flex: '1 1 calc(50% - 5px)', minWidth: 150, height: 92,
        borderRadius: 16, background: 'var(--r-bg)',
        border: '1px solid var(--r-border)',
      }}
    >
      {failed ? (
        <span className="absolute inset-0 flex items-center justify-center" style={{
          fontSize: 12, color: 'var(--r-text2)',
        }}>
          Rasm yuklanmadi
        </span>
      ) : (
        <img
          src={image.url}
          alt=""
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}

      <button
        type="button"
        aria-label="Rasmni o‘chirish"
        title="O‘chirish"
        disabled={onRemove === undefined}
        onClick={onRemove}
        className="absolute flex items-center justify-center"
        style={{
          top: 4, right: 4, width: 32, height: 32, borderRadius: 999,
          background: 'rgba(0,0,0,0.55)', border: 0, color: '#FFFFFF',
        }}
      >
        <Trash2 className="w-[18px] h-[18px]" strokeWidth={2} />
      </button>
    </div>
  );
}
