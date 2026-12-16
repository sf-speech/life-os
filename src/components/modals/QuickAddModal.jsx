import { useEffect, useState } from 'react';
import { Bookmark, CheckSquare, Feather, X } from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { IDEAS_STATUS_OPTIONS, IDEAS_TABS } from '../../types/schema';
import { addDays, getLocalDateStr, getLocalISOString } from '../../utils/date';
import { createId } from '../../utils/id';

export function QuickAddModal() {
  const { data, updateData, isQuickAddOpen, setIsQuickAddOpen, navigate } = useLifeOS();
  const { showToast } = useToast();

  const [mode, setMode] = useState('todo'); // 'todo' | 'note' | 'idea'
  // Todo fields
  const [todoText, setTodoText] = useState('');
  const [todoDateMode, setTodoDateMode] = useState('today'); // 'today' | 'tomorrow'
  // Note fields
  const [noteText, setNoteText] = useState('');
  // Idea fields
  const [ideaTab, setIdeaTab] = useState('restaurants');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaStatus, setIdeaStatus] = useState('want_to_go');
  const [ideaUrl, setIdeaUrl] = useState('');
  const [ideaReason, setIdeaReason] = useState('');
  const [ideaDistrict, setIdeaDistrict] = useState('');
  const [ideaCuisine, setIdeaCuisine] = useState('');
  const [ideaTarget, setIdeaTarget] = useState('none'); // 'none' | 'partner' | `friend:${id}`

  useEffect(() => {
    const defaultStatus = IDEAS_STATUS_OPTIONS[ideaTab]?.[0]?.value || 'note';
    setIdeaStatus(defaultStatus);
  }, [ideaTab]);

  if (!isQuickAddOpen) return null;

  const partnerName = data.preferences.partnerName || '另一半';

  const close = () => {
    setIsQuickAddOpen(false);
  };

  const resetAll = () => {
    setTodoText('');
    setTodoDateMode('today');
    setNoteText('');
    setIdeaTitle('');
    setIdeaUrl('');
    setIdeaReason('');
    setIdeaDistrict('');
    setIdeaCuisine('');
    setIdeaTarget('none');
  };

  const handleSubmitTodo = (e) => {
    e.preventDefault();
    const trimmed = todoText.trim();
    if (!trimmed) return;
    const today = getLocalDateStr();
    const targetDate = todoDateMode === 'tomorrow' ? addDays(today, 1) : today;
    const nowIso = getLocalISOString();

    updateData((prev) => {
      const minOrder = prev.focus.todos.reduce((m, t) => Math.min(m, t.order ?? 0), 0);
      return {
        ...prev,
        focus: {
          ...prev.focus,
          todos: [
            {
              id: createId('todo'),
              text: trimmed,
              date: targetDate,
              completed: false,
              completedAt: null,
              archived: false,
              order: minOrder - 1,
              createdAt: nowIso,
            },
            ...prev.focus.todos,
          ],
        },
      };
    });

    resetAll();
    close();
    showToast({
      message: `已加入${todoDateMode === 'tomorrow' ? '明日' : '今日'}待辦`,
      tone: 'success',
      action: { label: '查看今日焦點', onClick: () => navigate('#/') },
    });
  };

  const handleSubmitNote = (e) => {
    if (e) e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const nowIso = getLocalISOString();

    updateData((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        items: [
          {
            id: createId('note'),
            content: trimmed,
            pinned: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ...prev.notes.items,
        ],
      },
    }));

    resetAll();
    close();
    showToast({
      message: '已發佈思緒碎片',
      tone: 'success',
      action: { label: '前往思緒碎片', onClick: () => navigate('#/notes') },
    });
  };

  const handleSubmitIdea = (e) => {
    e.preventDefault();
    const trimmedTitle = ideaTitle.trim();
    if (!trimmedTitle) return;
    const nowIso = getLocalISOString();

    let linkedTarget = null;
    if (ideaTab === 'restaurants' || ideaTab === 'gifts') {
      if (ideaTarget === 'partner') {
        linkedTarget = { type: 'partner' };
      } else if (ideaTarget.startsWith('friend:')) {
        linkedTarget = { type: 'friend', friendId: ideaTarget.slice(7) };
      }
    }

    const newItem = {
      id: createId('v'),
      tab: ideaTab,
      title: trimmedTitle,
      status: ideaStatus,
      url: ideaUrl.trim(),
      reason: ideaReason.trim(),
      ...(ideaTab === 'restaurants'
        ? { district: ideaDistrict.trim(), cuisine: ideaCuisine.trim() }
        : {}),
      linkedTarget,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    updateData((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        items: [newItem, ...prev.vault.items],
      },
    }));

    resetAll();
    close();
    showToast({
      message: '已收錄至靈感庫',
      tone: 'success',
      action: { label: '前往靈感庫', onClick: () => navigate('#/ideas') },
    });
  };

  const statusOptions = IDEAS_STATUS_OPTIONS[ideaTab] || [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-14 sm:items-center sm:pt-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={close} />
      <div className="animate-fade-in relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-float">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h2 className="text-base font-semibold text-ink">快速記低（Quick Add）</h2>
            <p className="text-[11px] text-muted">
              清楚分流：待辦行動 vs 內在思緒 vs 外部靈感收藏
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="關閉快速記低"
            className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* 3 Entry Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-paper p-1">
          {[
            { id: 'todo', label: '待辦 To-do', icon: CheckSquare },
            { id: 'note', label: '思緒碎片', icon: Feather },
            { id: 'idea', label: '靈感庫', icon: Bookmark },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={[
                  'inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all',
                  active
                    ? 'bg-matcha text-paper shadow-card'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <Icon size={14} strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Bodies */}
        {mode === 'todo' && (
          <form onSubmit={handleSubmitTodo} className="mt-4 space-y-4">
            <div>
              <label className="text-xs font-medium text-muted">
                要做啲乜？（加入《今日焦點》）
              </label>
              <input
                type="text"
                value={todoText}
                onChange={(e) => setTodoText(e.target.value)}
                placeholder="例如：放工順路買咖啡豆..."
                autoFocus
                className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-matcha"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                {[
                  { id: 'today', label: '今日處理' },
                  { id: 'tomorrow', label: '排入明日' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setTodoDateMode(d.id)}
                    className={[
                      'rounded-full border px-3 py-1 text-xs transition-colors',
                      todoDateMode === d.id
                        ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                        : 'border-line bg-paper text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!todoText.trim()}
                className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                加入待辦
              </button>
            </div>
          </form>
        )}

        {mode === 'note' && (
          <form onSubmit={handleSubmitNote} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-muted">
                內在想法與當下觀察（加入《思緒碎片》，支援 #Hashtag）
              </label>
              <textarea
                rows={4}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmitNote();
                  }
                }}
                placeholder="隨手記低一句感受或觀察... 例如：今日天氣涼咗好舒服 #日常觀察"
                autoFocus
                className="mt-1.5 w-full resize-none rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-matcha"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted">提示：按 Cmd/Ctrl + Enter 直接發佈</span>
              <button
                type="submit"
                disabled={!noteText.trim()}
                className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                發佈隨筆
              </button>
            </div>
          </form>
        )}

        {mode === 'idea' && (
          <form onSubmit={handleSubmitIdea} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-muted">收藏分類</label>
                <select
                  value={ideaTab}
                  onChange={(e) => setIdeaTab(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                >
                  {IDEAS_TABS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted">狀態標籤</label>
                <select
                  value={ideaStatus}
                  onChange={(e) => setIdeaStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted">標題／名稱 *</label>
              <input
                type="text"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder={
                  ideaTab === 'restaurants'
                    ? '例如：大坑手工意粉小店'
                    : ideaTab === 'gifts'
                    ? '例如：京都手作茶杯'
                    : '輸入貼文主題或靈感名稱...'
                }
                autoFocus
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
              />
            </div>

            {ideaTab === 'restaurants' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted">地區</label>
                  <input
                    type="text"
                    value={ideaDistrict}
                    onChange={(e) => setIdeaDistrict(e.target.value)}
                    placeholder="如：大坑、上環、深水埗"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted">菜式</label>
                  <input
                    type="text"
                    value={ideaCuisine}
                    onChange={(e) => setIdeaCuisine(e.target.value)}
                    placeholder="如：喫茶店、日本菜"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
              </div>
            )}

            {(ideaTab === 'restaurants' || ideaTab === 'gifts') && (
              <div>
                <label className="text-xs font-medium text-muted">
                  關聯對象（可同步顯示於愛情／友情頁）
                </label>
                <select
                  value={ideaTarget}
                  onChange={(e) => setIdeaTarget(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                >
                  <option value="none">只留給自己／暫不關聯</option>
                  <option value="partner">伴侶：{partnerName}</option>
                  {data.social.friends.map((f) => (
                    <option key={f.id} value={`friend:${f.id}`}>
                      朋友：{f.name}（{f.group}）
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-muted">參考網址（選填）</label>
              <input
                type="url"
                value={ideaUrl}
                onChange={(e) => setIdeaUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted">一句收藏原因</label>
              <input
                type="text"
                value={ideaReason}
                onChange={(e) => setIdeaReason(e.target.value)}
                placeholder="點解想收藏呢個點子？"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={!ideaTitle.trim()}
                className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                收藏至靈感庫
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
