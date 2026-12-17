import { createContext, useCallback, useContext, useEffect, useRef, useState, type FC, type ReactNode } from "react";

export const EmptyState: FC<{ title: string; children?: ReactNode; action?: ReactNode }> = ({ title, children, action }) => (
  <div className="empty">
    <h3>{title}</h3>
    {children && <p className="small">{children}</p>}
    {action && <div style={{ marginTop: 16 }}>{action}</div>}
  </div>
);

export const ErrorState: FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="empty" role="alert">
    <h3>Something went wrong</h3>
    <p className="small">{message}</p>
    <div style={{ marginTop: 16 }}>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button>
    </div>
  </div>
);

export const LoadingGrid: FC = () => (
  <ul className="event-grid" aria-label="Loading events" aria-busy="true">
    {[0, 1, 2].map((i) => <li key={i} className="card skeleton" />)}
  </ul>
);

const ToastContext = createContext<(message: string) => void>(() => undefined);

/** One short message at a time, announced to screen readers. */
export const ToastProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(null), 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" role="status">
        {message && <div className="toast">{message}</div>}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
