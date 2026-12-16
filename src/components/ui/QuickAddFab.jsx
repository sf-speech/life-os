import { Plus } from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';

export function QuickAddFab() {
  const { setIsQuickAddOpen } = useLifeOS();

  return (
    <button
      type="button"
      onClick={() => setIsQuickAddOpen(true)}
      aria-label="快速記低（Cmd/Ctrl + K 或按 /）"
      title="快速記低（Cmd/Ctrl + K 或按 /）"
      className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-matcha px-4 py-3 text-sm font-medium text-paper shadow-float transition-all hover:opacity-95 active:scale-95 lg:bottom-7 lg:right-7"
    >
      <Plus size={18} strokeWidth={2} />
      <span className="hidden sm:inline">快速記低</span>
      <kbd className="hidden rounded-md bg-paper/20 px-1.5 py-0.5 text-[10px] font-normal sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}
