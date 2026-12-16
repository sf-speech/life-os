import { AlertCircle, X } from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';

export function ConfirmModal() {
  const { confirmState, closeConfirm } = useLifeOS();

  if (!confirmState) return null;

  const {
    title = '請確認操作',
    description = '',
    confirmLabel = '確定',
    cancelLabel = '取消',
    tone = 'terracotta',
    onConfirm,
  } = confirmState;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={closeConfirm} />
      <div className="animate-fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-float">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta/15 text-terracotta">
            <AlertCircle size={18} strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            {description && (
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={closeConfirm}
            aria-label="關閉"
            className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={closeConfirm}
            className="rounded-xl border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-subtle"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              closeConfirm();
            }}
            className={[
              'rounded-xl px-4 py-2 text-sm font-medium text-paper transition-opacity hover:opacity-90',
              tone === 'matcha' ? 'bg-matcha' : 'bg-terracotta',
            ].join(' ')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
