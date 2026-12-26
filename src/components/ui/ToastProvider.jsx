import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastContext } from '../../context/ToastContext';
import { createId } from '../../utils/id';

const VARIANT_META = {
  success: { icon: 'bi-check-circle-fill', bg: 'text-bg-success' },
  danger: { icon: 'bi-exclamation-octagon-fill', bg: 'text-bg-danger' },
  warning: { icon: 'bi-exclamation-triangle-fill', bg: 'text-bg-warning' },
  info: { icon: 'bi-info-circle-fill', bg: 'text-bg-primary' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (message, options = {}) => {
      const { variant = 'info', duration = 4000, action = null, title = '' } = options;
      const id = createId('toast');
      setToasts((current) => [...current.slice(-3), { id, message, variant, action, title }]);
      if (duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration),
        );
      }
      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(
    () => ({
      push,
      dismiss,
      success: (message, options) => push(message, { ...options, variant: 'success' }),
      error: (message, options) => push(message, { ...options, variant: 'danger' }),
      warning: (message, options) => push(message, { ...options, variant: 'warning' }),
      info: (message, options) => push(message, { ...options, variant: 'info' }),
    }),
    [push, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1100 }}>
        {toasts.map((toast) => {
          const meta = VARIANT_META[toast.variant] ?? VARIANT_META.info;
          return (
            <div
              key={toast.id}
              className={`toast show align-items-center border-0 mb-2 ${meta.bg}`}
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
            >
              <div className="d-flex">
                <div className="toast-body d-flex align-items-center gap-2">
                  <i className={`bi ${meta.icon}`} aria-hidden="true" />
                  <span>
                    {toast.title ? <strong className="me-1">{toast.title}</strong> : null}
                    {toast.message}
                  </span>
                  {toast.action ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-light ms-2"
                      onClick={() => {
                        toast.action.onClick();
                        dismiss(toast.id);
                      }}
                    >
                      {toast.action.label}
                    </button>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white me-2 m-auto"
                  aria-label="Close notification"
                  onClick={() => dismiss(toast.id)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;
