import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { IDEAS_STATUS_OPTIONS, IDEAS_TABS } from '../../types/schema';

export function IdeaFormModal({
  open,
  defaultTab = 'restaurants',
  initialIdea = null,
  partnerName,
  friends,
  onClose,
  onSave,
}) {
  const [tab, setTab] = useState(defaultTab);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('want_to_go');
  const [url, setUrl] = useState('');
  const [reason, setReason] = useState('');
  const [district, setDistrict] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [linkedTargetVal, setLinkedTargetVal] = useState('none');

  useEffect(() => {
    if (!open) return;
    if (initialIdea) {
      setTab(initialIdea.tab || defaultTab);
      setTitle(initialIdea.title || '');
      setStatus(
        initialIdea.status ||
          IDEAS_STATUS_OPTIONS[initialIdea.tab || defaultTab]?.[0]?.value ||
          'note'
      );
      setUrl(initialIdea.url || '');
      setReason(initialIdea.reason || '');
      setDistrict(initialIdea.district || '');
      setCuisine(initialIdea.cuisine || '');
      if (initialIdea.linkedTarget?.type === 'partner') {
        setLinkedTargetVal('partner');
      } else if (
        initialIdea.linkedTarget?.type === 'friend' &&
        initialIdea.linkedTarget.friendId
      ) {
        setLinkedTargetVal(`friend:${initialIdea.linkedTarget.friendId}`);
      } else {
        setLinkedTargetVal('none');
      }
    } else {
      setTab(defaultTab);
      setTitle('');
      setStatus(IDEAS_STATUS_OPTIONS[defaultTab]?.[0]?.value || 'note');
      setUrl('');
      setReason('');
      setDistrict('');
      setCuisine('');
      setLinkedTargetVal('none');
    }
  }, [open, initialIdea, defaultTab]);

  if (!open) return null;

  const statusOptions = IDEAS_STATUS_OPTIONS[tab] || [];

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setStatus(IDEAS_STATUS_OPTIONS[nextTab]?.[0]?.value || 'note');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    let linkedTarget = null;
    if (tab === 'restaurants' || tab === 'gifts') {
      if (linkedTargetVal === 'partner') {
        linkedTarget = { type: 'partner' };
      } else if (linkedTargetVal.startsWith('friend:')) {
        linkedTarget = { type: 'friend', friendId: linkedTargetVal.slice(7) };
      }
    }

    onSave({
      tab,
      title: title.trim(),
      status,
      url: url.trim(),
      reason: reason.trim(),
      ...(tab === 'restaurants'
        ? { district: district.trim(), cuisine: cuisine.trim() }
        : { district: '', cuisine: '' }),
      linkedTarget,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animate-fade-in relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-float">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-base font-semibold text-ink">
            {initialIdea ? '編輯收藏項目' : '新增靈感收藏'}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-medium text-muted">子分頁</label>
              <select
                value={tab}
                onChange={(e) => handleTabChange(e.target.value)}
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
              <label className="text-xs font-medium text-muted">強制狀態標籤</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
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
            <label className="text-xs font-medium text-muted">名稱／標題 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="輸入店名、禮物點子或貼文標題..."
              autoFocus
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
            />
          </div>

          {tab === 'restaurants' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium text-muted">地區</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="如：大坑、灣仔、上環"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted">菜式</label>
                <input
                  type="text"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  placeholder="如：喫茶店、烏冬、西餐"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                />
              </div>
            </div>
          )}

          {(tab === 'restaurants' || tab === 'gifts') && (
            <div>
              <label className="text-xs font-medium text-muted">
                關聯對象（同步顯示於愛情／友情頁）
              </label>
              <select
                value={linkedTargetVal}
                onChange={(e) => setLinkedTargetVal(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              >
                <option value="none">不關聯對象</option>
                <option value="partner">伴侶：{partnerName}</option>
                {friends.map((f) => (
                  <option key={f.id} value={`friend:${f.id}`}>
                    朋友：{f.name}（{f.group}）
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-muted">網址連結（選填）</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted">一句收藏原因</label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="點解想記低呢個項目？"
              className="mt-1 w-full resize-none rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-paper px-4 py-2 text-xs font-medium text-ink"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper disabled:opacity-45"
            >
              {initialIdea ? '儲存修改' : '加入收藏'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
