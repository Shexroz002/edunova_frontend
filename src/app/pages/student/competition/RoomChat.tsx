import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ChevronRight, Flame, Frown, Heart, Lightbulb, MessageCircle, PartyPopper, Smile,
  SmilePlus, Sparkles, Star, ThumbsUp, Trophy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Modal, initialsOf } from '../../../components/registon';
import { formatTime } from '../../../lib/format';
import { avatarHue } from '../../../lib/registon';
import type { RoomChatMessage } from './api';

/**
 * Xona chati va reaksiyalari — mobil
 * `widgets/lobby/room_chat_sheet.dart`, `room_stickers.dart` va
 * `chat_entry_card.dart`.
 */

/**
 * Xona chatidagi tezkor reaksiya.
 *
 * U oddiy `chat_message` bo'lib ketadi, matni — emoji, shuning uchun web uni
 * o'sha emoji sifatida ko'rsatadi; bu yerda matni aynan shulardan biri
 * bo'lgan xabar stiker bo'lib chiziladi — belgi bilan, emojining o'zi bilan
 * emas.
 */
export interface RoomSticker {
  name: string;
  /** Ekran o'quvchisi aytadigan va chat qatorida ko'rinadigan so'z. */
  label: string;
  /** Socketdan nima ketadi. */
  wire: string;
  Icon: LucideIcon;
  fg: string;
  bg: string;
}

export const STICKERS: RoomSticker[] = [
  { name: 'like', label: 'Yoqdi', wire: '👍', Icon: ThumbsUp, fg: 'var(--r-primary)', bg: 'var(--r-tint)' },
  { name: 'heart', label: 'Yurak', wire: '❤️', Icon: Heart, fg: 'var(--r-error)', bg: 'var(--r-err-tint)' },
  { name: 'fire', label: 'Olov', wire: '🔥', Icon: Flame, fg: 'var(--r-error)', bg: 'var(--r-err-tint)' },
  { name: 'laugh', label: 'Kulgi', wire: '😂', Icon: Smile, fg: 'var(--r-warn)', bg: 'var(--r-acc-tint)' },
  { name: 'wow', label: 'Hayrat', wire: '😮', Icon: Lightbulb, fg: 'var(--r-text2)', bg: 'var(--r-tint)' },
  { name: 'sad', label: 'Afsus', wire: '😔', Icon: Frown, fg: 'var(--r-text2)', bg: 'var(--r-tint)' },
  { name: 'cheer', label: 'Tabrik', wire: '🎉', Icon: PartyPopper, fg: 'var(--r-warn)', bg: 'var(--r-acc-tint)' },
  { name: 'cup', label: 'Kubok', wire: '🏆', Icon: Trophy, fg: 'var(--r-warn)', bg: 'var(--r-acc-tint)' },
  { name: 'star', label: 'Yulduz', wire: '⭐', Icon: Star, fg: 'var(--r-success)', bg: 'color-mix(in srgb, var(--r-success) 12%, transparent)' },
  { name: 'luck', label: 'Omad!', wire: '🍀', Icon: Sparkles, fg: 'var(--r-primary)', bg: 'var(--r-tint)' },
];

/** Xabar qaysi stikerni bildiradi, agar matni aynan bittasi bo'lsa. */
export function stickerOf(text: string): RoomSticker | null {
  const value = text.trim();
  return STICKERS.find((sticker) => sticker.wire === value) ?? null;
}

/**
 * Kutish xonasidagi "Xona chati": belgisida o'qilmaganlar soni, sarlavha
 * ostida eng so'nggi xabar.
 */
export function ChatEntryCard({ last, unread, onClick }: {
  last: RoomChatMessage | null;
  unread: number;
  onClick: () => void;
}) {
  const sticker = last === null ? null : stickerOf(last.text);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Xona chati${unread > 0 ? `, ${unread} ta yangi xabar` : ''}`}
      className="w-full flex items-center text-left"
      style={{
        gap: 12, padding: '10px 12px', borderRadius: 18,
        background: 'var(--r-surface)', border: '1px solid var(--r-border)',
      }}
    >
      <span className="relative shrink-0" style={{ width: 44, height: 44 }}>
        <span className="flex items-center justify-center w-full h-full" style={{
          borderRadius: 14, background: 'var(--r-tint)', color: 'var(--r-primary)',
        }}>
          <MessageCircle className="w-[21px] h-[21px]" strokeWidth={2} />
        </span>
        {unread > 0 && (
          <span className="absolute flex items-center justify-center tabular-nums" style={{
            top: -5, right: -5, minWidth: 20, height: 20, padding: '0 5px', borderRadius: 999,
            background: 'var(--r-error)', color: 'var(--r-surface)',
            border: '2px solid var(--r-surface)', fontSize: 11, fontWeight: 700,
          }}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </span>

      <span className="flex-1 min-w-0 flex flex-col">
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--r-text)' }}>Xona chati</span>
        <span className="truncate" style={{ fontSize: 12, color: 'var(--r-text2)', marginTop: 2 }}>
          {last === null ? 'Hali xabar yo‘q — salom bering!' : (
            <>
              <span style={{ fontWeight: 600, color: 'var(--r-text)' }}>
                {last.mine ? 'Siz' : last.sender}:{' '}
              </span>
              {sticker?.label ?? last.text}
            </>
          )}
        </span>
      </span>

      <ChevronRight className="w-5 h-5 shrink-0" strokeWidth={2} style={{ color: 'var(--r-text2)' }} />
    </button>
  );
}

/** Xona chati varag'i; ochiq turganda xabarlar o'qilgan sanaladi. */
export function RoomChatSheet({
  open, messages, people, quizName, onClose, onSend,
}: {
  open: boolean;
  messages: RoomChatMessage[];
  people: number;
  quizName: string;
  onClose: () => void;
  /** False — socket yiqilgan va hech narsa ketmadi. */
  onSend: (text: string) => boolean;
}) {
  const [draft, setDraft] = useState('');
  const [stickers, setStickers] = useState(false);
  const [failed, setFailed] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  // Yangi xabar kelganda oxirigacha suriladi.
  useEffect(() => {
    if (open) bottom.current?.scrollIntoView({ block: 'end' });
  }, [open, messages.length]);

  const send = (text: string) => {
    const sent = onSend(text);
    setFailed(!sent);
    if (sent && text === draft) setDraft('');
  };

  return (
    <Modal open={open} onClose={onClose} title="Xona chati">
      <div className="flex flex-col" style={{ gap: 12 }}>
        <p style={{ fontSize: 12, color: 'var(--r-text2)' }}>{people} kishi · {quizName}</p>

        <div className="overflow-y-auto flex flex-col" style={{ gap: 12, maxHeight: '42vh' }}>
          <div className="flex justify-center">
            <span style={{
              padding: '4px 10px', borderRadius: 999, background: 'var(--r-tint)',
              fontSize: 11, fontWeight: 600, color: 'var(--r-text2)',
            }}>
              Chatni faqat xonadagilar ko‘radi
            </span>
          </div>
          {messages.map((message) => <Bubble key={message.id} message={message} />)}
          <div ref={bottom} />
        </div>

        {failed && (
          <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--r-error)' }}>
            Ulanish yo‘q — xabar yuborilmadi
          </p>
        )}

        {stickers && (
          <div className="grid grid-cols-5" style={{ gap: 8 }}>
            {STICKERS.map((sticker) => (
              <button
                key={sticker.name}
                type="button"
                onClick={() => send(sticker.wire)}
                aria-label={`${sticker.label} yuborish`}
                className="flex items-center justify-center"
                style={{
                  aspectRatio: '1.4', borderRadius: 14, border: 0,
                  background: sticker.bg, color: sticker.fg,
                }}
              >
                <sticker.Icon className="w-6 h-6" strokeWidth={2} />
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center" style={{ gap: 8 }}>
          <button
            type="button"
            onClick={() => setStickers((value) => !value)}
            aria-pressed={stickers}
            aria-label="Reaksiyalar"
            className="flex items-center justify-center shrink-0"
            style={{
              width: 46, height: 46, borderRadius: 14,
              background: stickers ? 'var(--r-tint)' : 'var(--r-bg)',
              border: `${stickers ? 1.5 : 1}px solid ${stickers ? 'var(--r-primary)' : 'var(--r-border)'}`,
              color: stickers ? 'var(--r-primary)' : 'var(--r-text2)',
            }}
          >
            <SmilePlus className="w-[22px] h-[22px]" strokeWidth={2} />
          </button>

          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') send(draft); }}
            maxLength={500}
            placeholder="Xabar yozing…"
            aria-label="Xabar"
            className="flex-1 min-w-0 outline-none"
            style={{
              height: 46, padding: '0 14px', borderRadius: 14,
              background: 'var(--r-bg)', border: '1px solid var(--r-outline)',
              color: 'var(--r-text)', fontSize: 15,
            }}
          />

          <button
            type="button"
            onClick={() => send(draft)}
            aria-label="Yuborish"
            className="flex items-center justify-center shrink-0"
            style={{
              width: 46, height: 46, borderRadius: 14, border: 0,
              background: 'var(--r-primary-fill)', color: '#FFFFFF',
            }}
          >
            <ArrowRight className="w-5 h-5" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Bitta xabar: o'zinikilar o'ngda turkuaz pufakda, boshqalarniki chapda
 * ismi va bosh harflari bilan; stiker esa katta belgi plitasi.
 */
function Bubble({ message: m }: { message: RoomChatMessage }) {
  const sticker = stickerOf(m.text);
  const hue = avatarHue(m.sender);

  const body = sticker !== null ? (
    <span
      aria-label={sticker.label}
      className="flex items-center justify-center"
      style={{ width: 56, height: 56, borderRadius: 18, background: sticker.bg, color: sticker.fg }}
    >
      <sticker.Icon className="w-[30px] h-[30px]" strokeWidth={2} />
    </span>
  ) : (
    <span style={{
      display: 'inline-block', padding: '9px 12px',
      background: m.mine ? 'var(--r-primary-fill)' : 'var(--r-surface)',
      border: m.mine ? 'none' : '1px solid var(--r-border)',
      borderRadius: m.mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
      fontSize: 14, lineHeight: 1.4, color: m.mine ? '#FFFFFF' : 'var(--r-text)',
    }}>
      {m.text}
    </span>
  );

  return (
    <div className="flex items-end" style={{ gap: 8, justifyContent: m.mine ? 'flex-end' : 'flex-start' }}>
      {!m.mine && (
        <span className="flex items-center justify-center shrink-0" style={{
          width: 30, height: 30, borderRadius: 999, background: hue,
          color: '#FFFFFF', fontSize: 11, fontWeight: 700,
        }}>
          {initialsOf(m.sender)}
        </span>
      )}
      <div className="flex flex-col" style={{
        maxWidth: 250, alignItems: m.mine ? 'flex-end' : 'flex-start',
      }}>
        {!m.mine && (
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--r-text2)', marginBottom: 3 }}>
            {m.sender}
          </span>
        )}
        {body}
        <span style={{ fontSize: 10, color: 'var(--r-text2)', marginTop: 3 }}>{formatTime(m.at)}</span>
      </div>
    </div>
  );
}
