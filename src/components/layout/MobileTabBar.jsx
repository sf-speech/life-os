import { LayoutGrid } from 'lucide-react';
import { MOBILE_PRIMARY_IDS, MODULES } from '../../types/schema';
import { useLifeOS } from '../../store/LifeOSContext';
import { ModuleIcon } from '../icons/ModuleIcon';

export function MobileTabBar({ onOpenMore, isMoreOpen }) {
  const { activeHash, navigate } = useLifeOS();

  const primaryModules = MOBILE_PRIMARY_IDS.map((id) =>
    MODULES.find((m) => m.id === id)
  ).filter(Boolean);

  const isSecondaryActive = !primaryModules.some((m) => m.hash === activeHash);

  return (
    <nav
      aria-label="手機底部導覽"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-5">
        {primaryModules.map((mod) => {
          const active = activeHash === mod.hash && !isMoreOpen;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigate(mod.hash)}
              className={[
                'flex flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors',
                active ? 'font-semibold text-matcha' : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <ModuleIcon name={mod.iconName} size={18} />
              <span className="truncate">{mod.shortZh}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMore}
          className={[
            'flex flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors',
            isMoreOpen || isSecondaryActive ? 'font-semibold text-matcha' : 'text-muted hover:text-ink',
          ].join(' ')}
        >
          <LayoutGrid size={18} strokeWidth={1.75} />
          <span>更多</span>
        </button>
      </div>
    </nav>
  );
}
