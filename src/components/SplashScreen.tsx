import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

interface SplashScreenProps {
  onDone?: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'gone'>('visible');

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 200);

    const removeTimer = window.setTimeout(() => {
      setPhase('gone');
      onDone?.();
    }, 340);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [onDone]);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3.5 bg-white dark:bg-[#0C0E12] ${
        phase === 'exiting' ? 'splash-exiting' : ''
      }`}
    >
      <BrandMark size={64} />
      <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        Guddusi
      </div>
      <div className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
        Hazırlanıyor...
      </div>
    </div>
  );
}
