"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { Sparkles, X, Zap } from "lucide-react";

interface XpToastItem {
  id: number;
  message: string;
  levelUpTo?: number;
}

interface XpToastContextValue {
  showXpToast: (
    message: string,
    options?: { prevXp?: number; nextXp?: number }
  ) => void;
}

const XpToastContext = createContext<XpToastContextValue>({
  showXpToast: () => {},
});

export function useXpToast() {
  return useContext(XpToastContext);
}

export function XpToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<XpToastItem[]>([]);
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showXpToast = useCallback(
    (message: string, options?: { prevXp?: number; nextXp?: number }) => {
      counterRef.current += 1;
      const id = counterRef.current;

      let levelUpTo: number | undefined;
      if (
        typeof options?.prevXp === "number" &&
        typeof options?.nextXp === "number"
      ) {
        const prevLevel = Math.floor(Math.max(0, options.prevXp) / 100) + 1;
        const nextLevel = Math.floor(Math.max(0, options.nextXp) / 100) + 1;
        if (nextLevel > prevLevel) {
          levelUpTo = nextLevel;
        }
      }

      setToasts((prev) => [...prev, { id, message, levelUpTo }]);

      window.setTimeout(() => {
        dismissToast(id);
      }, 3500);
    },
    [dismissToast]
  );

  return (
    <XpToastContext.Provider value={{ showXpToast }}>
      {children}

      {/* Floating XP Toast Container (Top Right) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-20 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-amber-200 bg-card p-4 shadow-lg ring-1 ring-slate-900/5 animate-[fadeIn_0.2s_ease-out]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/40 text-warning">
                <Zap className="h-5 w-5 fill-current" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-extrabold text-heading">
                  {toast.message}
                </p>
                {toast.levelUpTo !== undefined && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary">
                    <Sparkles className="h-3 w-3" />
                    <span>Selamat! Kamu naik ke Level {toast.levelUpTo}!</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi XP"
                className="rounded-lg p-1 text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </XpToastContext.Provider>
  );
}
