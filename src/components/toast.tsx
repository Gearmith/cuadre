"use client";

import { CircleCheck } from "lucide-react";
import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    setLeaving(false);
    timer.current = setTimeout(() => setLeaving(true), 3200);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8"
      >
        {message ? (
          <p
            data-closing={leaving ? "" : undefined}
            onAnimationEnd={() => {
              if (leaving) setMessage(null);
            }}
            className="toast flex min-h-[46px] items-center gap-2.5 rounded-full bg-ink px-[18px] text-support font-semibold text-bg shadow-[0_6px_20px_rgb(0_0_0/.12)]"
          >
            <CircleCheck size={18} strokeWidth={1.75} aria-hidden />
            {message}
          </p>
        ) : null}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  return use(ToastContext);
}
