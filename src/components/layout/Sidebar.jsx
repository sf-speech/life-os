import { CalendarCheck2 } from 'lucide-react';
import { MODULES } from '../../types/schema';
import { useLifeOS } from '../../store/LifeOSContext';
import { ModuleIcon } from '../icons/ModuleIcon';

export function Sidebar() {
  const { activeHash, navigate, setIsWeeklyReviewOpen } = useLifeOS();

  return (
    <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-line lg:bg-card/60">
      <div className="sticky top-[92px] flex h-[calc(100vh-92px)] flex-col justify-between px-3 py-5">
        <div>
          {/* Brand Title */}
          <div className="mb-4 px-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-matcha/15 text-sm font-semibold text-matcha">
                日
              </span>
              <div>
                <h1 className="text-base font-semibold tracking-tight text-ink">Life OS</h1>
                <p className="text-[11px] text-muted">極簡日系溫潤手帳</p>
              </div>
            </div>
          </div>

          {/* 9 Core Modules Navigation */}
          <nav aria-label="主導覽列" className="space-y-1">
            {MODULES.map((mod, idx) => {
              const active = activeHash === mod.hash;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => navigate(mod.hash)}
                  className={[
                    'group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-all',
                    active
                      ? 'bg-matcha/12 text-ink shadow-card ring-1 ring-matcha/25'
                      : 'text-muted hover:bg-subtle/80 hover:text-ink',
                  ].join(' ')}
                >
                  <ModuleIcon
                    name={mod.iconName}
                    size={17}
                    className={active ? 'text-matcha' : 'text-muted group-hover:text-ink'}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`truncate text-sm ${active ? 'font-semibold text-ink' : 'font-medium'}`}>
                        {mod.titleZh}
                      </span>
                      <span className="tabular-nums text-[10px] text-muted/75">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-muted/85">{mod.titleEn}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Weekly Review Entry */}
        <div className="border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setIsWeeklyReviewOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-paper px-3 py-2.5 text-left text-sm font-medium text-ink transition-all hover:border-matcha/50 hover:bg-subtle"
          >
            <CalendarCheck2 size={17} strokeWidth={1.75} className="text-terracotta" />
            <div>
              <div className="text-xs font-semibold">每週覆盤</div>
              <div className="text-[10px] text-muted">1 分鐘溫和整理</div>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
}
