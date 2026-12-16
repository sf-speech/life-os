import { CalendarCheck2, Settings, X } from 'lucide-react';
import { MOBILE_PRIMARY_IDS, MODULES } from '../../types/schema';
import { useLifeOS } from '../../store/LifeOSContext';
import { ModuleIcon } from '../icons/ModuleIcon';

export function MobileMoreDrawer({ open, onClose }) {
  const { activeHash, navigate, setIsWeeklyReviewOpen, setIsSettingsOpen } = useLifeOS();

  if (!open) return null;

  const secondaryModules = MODULES.filter((m) => !MOBILE_PRIMARY_IDS.includes(m.id));

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/30 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer Sheet */}
      <div
        className="animate-fade-in absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-line bg-card px-5 pt-4 shadow-float"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">更多生活模組</h2>
            <p className="text-xs text-muted">日常洞察、財務狀況、關係與靈感庫</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉抽屜"
            className="rounded-full p-2 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {secondaryModules.map((mod) => {
            const active = activeHash === mod.hash;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  navigate(mod.hash);
                  onClose();
                }}
                className={[
                  'flex items-center gap-3 rounded-2xl border p-3 text-left transition-all',
                  active
                    ? 'border-matcha/50 bg-matcha/10 text-ink'
                    : 'border-line bg-paper/70 text-ink hover:border-matcha/30',
                ].join(' ')}
              >
                <ModuleIcon
                  name={mod.iconName}
                  size={18}
                  className={active ? 'text-matcha' : 'text-muted'}
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{mod.titleZh}</div>
                  <div className="truncate text-[11px] text-muted">{mod.titleEn}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              setIsWeeklyReviewOpen(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm font-medium text-ink"
          >
            <CalendarCheck2 size={16} strokeWidth={1.75} className="text-terracotta" />
            每週覆盤
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              setIsSettingsOpen(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm font-medium text-ink"
          >
            <Settings size={16} strokeWidth={1.75} className="text-muted" />
            系統設定
          </button>
        </div>
      </div>
    </div>
  );
}
