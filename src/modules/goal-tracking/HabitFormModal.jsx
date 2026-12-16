import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export function HabitFormModal({ open, initialHabit = null, onClose, onSave }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('count'); // 'timed' | 'count'
  const [unit, setUnit] = useState('次');
  const [linkToBooks, setLinkToBooks] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialHabit) {
      setName(initialHabit.name || '');
      setType(initialHabit.type || 'count');
      setUnit(initialHabit.unit || (initialHabit.type === 'timed' ? '分鐘' : '次'));
      setLinkToBooks(Boolean(initialHabit.linkToBooks));
    } else {
      setName('');
      setType('count');
      setUnit('次');
      setLinkToBooks(false);
    }
  }, [open, initialHabit]);

  if (!open) return null;

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (!initialHabit) {
      setUnit(nextType === 'timed' ? '分鐘' : '次');
      if (nextType === 'count') setLinkToBooks(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      type,
      unit: unit.trim() || (type === 'timed' ? '分鐘' : '次'),
      linkToBooks: type === 'timed' ? linkToBooks : false,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animate-fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-float">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-base font-semibold text-ink">
            {initialHabit ? '編輯習慣項目' : '新增日常習慣'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-xl p-1 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted">習慣名稱 *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：睡前閱讀、居家啞鈴、拉筋..."
              autoFocus
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted">紀錄模式</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { id: 'count', title: '計次型', desc: '一鍵點擊完成（如運動）' },
                { id: 'timed', title: '計時型', desc: '記錄分鐘數（如閱讀）' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTypeChange(opt.id)}
                  className={[
                    'rounded-xl border p-3 text-left transition-all',
                    type === opt.id
                      ? 'border-matcha bg-matcha/10'
                      : 'border-line bg-paper hover:border-matcha/40',
                  ].join(' ')}
                >
                  <div className="text-xs font-semibold text-ink">{opt.title}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted">顯示單位</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="次 / 分鐘"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
            />
          </div>

          {type === 'timed' && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-paper/70 px-3 py-2.5 text-xs text-ink">
              <input
                type="checkbox"
                checked={linkToBooks}
                onChange={(e) => setLinkToBooks(e.target.checked)}
                className="h-4 w-4 rounded accent-matcha"
              />
              <span>打卡時從《日常洞察》共用書庫揀選書本（自動累計閱讀分鐘）</span>
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-paper px-4 py-2 text-xs font-medium text-ink"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper disabled:opacity-45"
            >
              {initialHabit ? '儲存修改' : '新增習慣'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
