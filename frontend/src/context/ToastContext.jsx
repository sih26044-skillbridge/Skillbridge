import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);
let nextToastId = 0;

const toastStyles = {
  success: {
    icon: CheckCircle2,
    className: 'border-emerald-300/70 bg-emerald-50/95 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/90 dark:text-emerald-100',
    iconClassName: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    className: 'border-rose-300/70 bg-rose-50/95 text-rose-950 dark:border-rose-500/40 dark:bg-rose-950/90 dark:text-rose-100',
    iconClassName: 'text-rose-600 dark:text-rose-400',
  },
  info: {
    icon: Info,
    className: 'border-sky-300/70 bg-sky-50/95 text-sky-950 dark:border-sky-500/40 dark:bg-sky-950/90 dark:text-sky-100',
    iconClassName: 'text-sky-600 dark:text-sky-400',
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message, type = 'info') => {
    if (!message) return;
    const id = ++nextToastId;
    const toast = { id, message: String(message), type: toastStyles[type] ? type : 'info' };
    setToasts((current) => [...current.slice(-3), toast]);
    timers.current.set(id, setTimeout(() => dismiss(id), type === 'error' ? 7000 : 5000));
  }, [dismiss]);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <div
        className="fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map((toast) => {
          const style = toastStyles[toast.type];
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-xl ${style.className}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconClassName}`} />
              <p className="min-w-0 flex-1 text-sm font-medium leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
