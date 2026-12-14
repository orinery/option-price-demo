import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Show = (message: string) => void;

const ToastContext = createContext<Show>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback<Show>((m) => {
    window.clearTimeout(timer.current);
    setMessage(m);
    timer.current = window.setTimeout(() => setMessage(null), 1600);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={`toast${message ? ' is-on' : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </ToastContext.Provider>
  );
}
