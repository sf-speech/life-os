import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * @param {{
   *   message: string,
   *   tone?: 'info' | 'success' | 'warning',
   *   onUndo?: () => void,
   *   undoLabel?: string,
   *   action?: { label: string, onClick: () => void },
   *   duration?: number,
   * }} options
   */
  const showToast = useCallback(
    ({
      message,
      tone = 'info',
      onUndo = null,
      undoLabel = '撤銷',
      action = null,
      duration = 5000,
    }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, tone, onUndo, undoLabel, action, duration },
      ]);

      timersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, duration);

      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
