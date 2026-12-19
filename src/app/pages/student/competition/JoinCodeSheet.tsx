import { useEffect, useRef, useState } from 'react';
import { LogIn } from 'lucide-react';
import { Button, ErrorBanner, Modal } from '../../../components/registon';
import { JOIN_CODE_LENGTH, joinByCode, normalizeCode } from './api';

/**
 * Sessiya kodini so'raydi va musobaqaga qo'shadi — mobil
 * `competition/presentation/join_code_sheet.dart`.
 */

export function JoinCodeSheet({ open, onClose, onJoined }: {
  open: boolean;
  onClose: () => void;
  onJoined: (sessionId: number) => void;
}) {
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setCode('');
    setError(null);
    // Varaq ochilishi bilan kod yoziladigan joy tayyor turadi.
    window.setTimeout(() => input.current?.focus(), 50);
  }, [open]);

  const ready = normalizeCode(code).length === JOIN_CODE_LENGTH;

  const join = async () => {
    if (!ready) return;
    setJoining(true);
    setError(null);
    try {
      const sessionId = await joinByCode(code);
      onClose();
      onJoined(sessionId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Qo'shilib bo'lmadi");
    } finally {
      setJoining(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kod bilan qo‘shilish"
      footer={(
        <Button
          block
          loading={joining}
          disabled={!ready}
          icon={<LogIn className="w-5 h-5" strokeWidth={2} />}
          onClick={join}
        >
          Qo‘shilish
        </Button>
      )}
    >
      <div className="flex flex-col" style={{ gap: 12 }}>
        <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--r-text2)' }}>
          Do‘stingiz bergan {JOIN_CODE_LENGTH} belgili kodni kiriting.
        </p>
        <input
          ref={input}
          value={code}
          onChange={(event) => {
            setCode(normalizeCode(event.target.value).slice(0, JOIN_CODE_LENGTH));
            setError(null);
          }}
          onKeyDown={(event) => { if (event.key === 'Enter') void join(); }}
          placeholder="ABC123"
          aria-label="Sessiya kodi"
          autoComplete="off"
          spellCheck={false}
          className="w-full outline-none text-center r-title"
          style={{
            height: 64, borderRadius: 'var(--r-radius-card)', letterSpacing: 8,
            background: 'var(--r-bg)', border: '1.5px solid var(--r-border)',
            color: 'var(--r-text)', fontSize: 26, fontWeight: 700,
          }}
        />
        {error !== null && <ErrorBanner>{error}</ErrorBanner>}
      </div>
    </Modal>
  );
}
