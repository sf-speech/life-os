import { ArrowRight, RotateCcw, X } from 'lucide-react';
import { useToast } from '../../store/ToastContext';

export function UndoToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md flex-col items-center gap-2 lg:bottom-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto animate-fade-in flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3 text-sm text-ink shadow-float"
        >
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action.onClick?.();
                  dismissToast(toast.id);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-matcha/15 px-2.5 py-1 text-xs font-medium text-matcha transition-colors hover:bg-matcha/25"
              >
                <span>{toast.action.label}</span>
                <ArrowRight size={12} strokeWidth={1.75} />
              </button>
            )}
            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo();
                  dismissToast(toast.id);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-terracotta/15 px-2.5 py-1 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta/25"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                {toast.undoLabel || '撤銷'}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="關閉提示"
              className="rounded-md p-1 text-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
