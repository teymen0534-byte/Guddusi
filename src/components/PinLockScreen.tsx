import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Delete, Lock } from 'lucide-react';
import { generateSalt, hashPin, savePinRecord } from '../lib/storage';
import type { PinRecord } from '../types';
import { AgentMark } from './BrandMark';

interface PinLockScreenProps {
  mode: 'setup' | 'unlock';
  pinRecord: PinRecord | null;
  onUnlock: (updatedRecord?: PinRecord) => void;
  onCancel: () => void;
  onResetAgent: () => void;
}

const KEYPAD_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'back'],
];

export function PinLockScreen({
  mode,
  pinRecord,
  onUnlock,
  onCancel,
  onResetAgent,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const triggerShake = useCallback((message: string) => {
    setError(message);
    setShaking(true);
    window.setTimeout(() => {
      setShaking(false);
      setDigits('');
    }, 340);
  }, []);

  const verifyOrAdvance = useCallback(
    async (entered: string) => {
      if (isBusy) return;
      setIsBusy(true);
      try {
        if (mode === 'setup') {
          if (firstPin === null) {
            setFirstPin(entered);
            setDigits('');
            setError(null);
            return;
          }
          if (entered !== firstPin) {
            setFirstPin(null);
            triggerShake('Şifreler eşleşmedi, baştan dene.');
            return;
          }
          const salt = generateSalt();
          const hash = await hashPin(entered, salt);
          const record: PinRecord = { enabled: true, salt, hash };
          savePinRecord(record);
          onUnlock(record);
          return;
        }

        if (!pinRecord) {
          onUnlock();
          return;
        }
        const candidateHash = await hashPin(entered, pinRecord.salt);
        if (candidateHash === pinRecord.hash) {
          setError(null);
          onUnlock();
        } else {
          triggerShake('Şifre yanlış, tekrar dene.');
        }
      } finally {
        setIsBusy(false);
      }
    },
    [firstPin, isBusy, mode, onUnlock, pinRecord, triggerShake],
  );

  const handleDigit = useCallback(
    (d: string) => {
      if (!/^[0-9]$/.test(d) || isBusy || showResetConfirm) return;
      setError(null);
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + d;
        if (next.length === 4) {
          window.setTimeout(() => {
            void verifyOrAdvance(next);
          }, 90);
        }
        return next;
      });
    },
    [isBusy, showResetConfirm, verifyOrAdvance],
  );

  const handleBackspace = useCallback(() => {
    if (isBusy || showResetConfirm) return;
    setError(null);
    setDigits((prev) => prev.slice(0, -1));
  }, [isBusy, showResetConfirm]);

  const handleClear = useCallback(() => {
    if (isBusy || showResetConfirm) return;
    setError(null);
    setDigits('');
  }, [isBusy, showResetConfirm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showResetConfirm) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (digits.length > 0) handleClear();
        else onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [digits.length, handleBackspace, handleClear, handleDigit, onCancel, showResetConfirm]);

  const title =
    mode === 'setup'
      ? firstPin === null
        ? 'Ajan Modu şifresi belirle'
        : 'Şifreyi tekrar gir'
      : 'Ajan Modu kilitli';

  const subtitle =
    mode === 'setup'
      ? firstPin === null
        ? 'Sadece Ajan Modu bu 4 rakamlık şifreyle açılır'
        : 'Onaylamak için aynı 4 rakamı tekrar gir'
      : 'Girmek için 4 haneli sayısal şifreni gir';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ajan Modu şifre ekranı"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black px-4 py-6 text-zinc-100"
    >
      <div className="flex w-full max-w-[340px] flex-col items-center">
        <button
          type="button"
          onClick={onCancel}
          className="mb-6 flex items-center gap-1.5 self-start rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Guddusi’ye dön</span>
        </button>

        <AgentMark size={64} />

        <div className="mt-4 flex items-center gap-1.5 text-zinc-400">
          <Lock className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Ajan Modu · Sadece rakamlar</span>
        </div>

        <h1 className="mt-2 text-center text-2xl font-bold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-1.5 text-center text-sm text-zinc-400">
          {subtitle}
        </p>

        {/* 4 numeric digit slots */}
        <div
          aria-label={`${digits.length} / 4 rakam girildi`}
          className={`mt-7 flex items-center justify-center gap-4 ${
            shaking ? 'animate-pin-shake' : ''
          }`}
        >
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < digits.length;
            return (
              <div
                key={slot}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors ${
                  filled
                    ? 'border-white bg-white'
                    : error
                      ? 'border-red-500/70 bg-red-950/40'
                      : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                {filled && <span className="h-3 w-3 rounded-full bg-black" />}
              </div>
            );
          })}
        </div>

        <div
          className="mt-3 min-h-[20px] text-center text-[13px] font-medium text-red-400"
          role="alert"
        >
          {error ?? ''}
        </div>

        {showResetConfirm ? (
          <div className="mt-4 w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-center">
            <p className="text-sm font-medium text-white">
              Ajan Modu şifresi sıfırlansın mı?
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Sadece Ajan Modu sohbetlerin temizlenir ve yeni 4 haneli şifre belirleyebilirsin. Normal Guddusi notların ve sohbetlerin korunur.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[40px] flex-1 rounded-xl border border-zinc-800 text-xs font-semibold text-zinc-300 transition-colors hover:bg-zinc-900"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirm(false);
                  setDigits('');
                  setFirstPin(null);
                  setError(null);
                  onResetAgent();
                }}
                className="min-h-[40px] flex-1 rounded-xl bg-red-600 text-xs font-semibold text-white transition-colors hover:bg-red-500"
              >
                Sıfırla
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid w-full grid-cols-3 gap-3">
              {KEYPAD_ROWS.flat().map((key) => {
                if (key === 'clear') {
                  return (
                    <button
                      key="clear"
                      type="button"
                      onClick={handleClear}
                      disabled={digits.length === 0 || isBusy}
                      aria-label="Temizle"
                      className="flex h-14 items-center justify-center rounded-2xl text-xs font-semibold text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-white disabled:opacity-35"
                    >
                      Temizle
                    </button>
                  );
                }

                if (key === 'back') {
                  return (
                    <button
                      key="back"
                      type="button"
                      onClick={handleBackspace}
                      disabled={digits.length === 0 || isBusy}
                      aria-label="Sil"
                      className="flex h-14 items-center justify-center rounded-2xl text-zinc-300 transition-colors hover:bg-zinc-900 hover:text-white disabled:opacity-35"
                    >
                      <Delete className="h-5 w-5" />
                    </button>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDigit(key)}
                    disabled={isBusy}
                    className="flex h-14 items-center justify-center rounded-2xl border border-zinc-800/90 bg-zinc-950 font-mono text-2xl font-medium text-white tabular-nums transition-transform hover:bg-zinc-900 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {key}
                  </button>
                );
              })}
            </div>

            {mode === 'unlock' && (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="mt-5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-200 hover:underline"
              >
                Şifremi unuttum
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
