import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Show = (text: string, kind?: 'ok' | 'error') => void;
const Ctx = createContext<Show>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; kind: string; id: number } | null>(null);
  const timer = useRef(0);
  const show = useCallback<Show>((text, kind = 'ok') => {
    clearTimeout(timer.current);
    setToast({ text, kind, id: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 6000 : 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{toast && <div key={toast.id} className={`toast ${toast.kind}`}>{toast.text}</div>}</div>
    </Ctx.Provider>
  );
}
