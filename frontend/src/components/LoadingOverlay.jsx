import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** Full-screen loader shown while Gemini is thinking. `messages` rotate every 2.5 seconds. */
export default function LoadingOverlay({ open, messages = ['Working on it...'] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!open) {
      setI(0);
      return undefined;
    }
    const t = setInterval(() => setI((n) => (n + 1) % messages.length), 2500);
    return () => clearInterval(t);
  }, [open, messages.length]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="mx-4 flex w-full max-w-xs flex-col items-center rounded-2xl bg-white px-8 py-9 text-center shadow-2xl dark:bg-ink-800">
        <div className="mb-5 flex h-10 items-end gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((b) => (
            <span key={b} className="h-10 w-1.5 origin-bottom animate-bar-bounce rounded-full bg-brand-500" style={{ animationDelay: `${b * 0.12}s` }} />
          ))}
        </div>
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">{messages[i]}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Gemini usually takes a few seconds.</p>
      </div>
    </div>,
    document.body,
  );
}
