import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { CircleCheck, CircleExclamationPoint, Info, X } from 'lucide-react';

type Tone = 'success' | 'error' | 'info';
interface Toast { id: number; tone: Tone; message: string; action?: { label: string; onClick: () => void } }

const Ctx = createContext<(t: Omit<Toast, 'id'> & { duration?: number }) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Snackbar with optional Undo (Golden Rule 6). Announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const n = useRef(0);
  const dismiss = (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id));
  const show = useCallback((t: Omit<Toast, 'id'> & { duration?: number }) => {
    const id = ++n.current;
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    setTimeout(() => dismiss(id), t.duration ?? (t.action ? 8000 : 5000));
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="toasts" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CircleCheck : t.tone === 'error' ? CircleExclamationPoint : Info;
          return (
            <div key={t.id} className={`toast ${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
              <Icon aria-hidden="true" />
              <span className="msg">{t.message}</span>
              {t.action && (
                <button
                  className="btn btn-text btn-sm"
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button className="btn btn-ghost btn-icon close" aria-label="Dismiss message" onClick={() => dismiss(t.id)}>
                <X aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
