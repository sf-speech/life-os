import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export function FriendFormModal({
  open,
  groups,
  initialFriend = null,
  onClose,
  onSave,
}) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState('較親近');
  const [customGroup, setCustomGroup] = useState('');
  const [isKeyContact, setIsKeyContact] = useState(true);
  const [birthday, setBirthday] = useState('');
  const [likes, setLikes] = useState('');
  const [recentStatus, setRecentStatus] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialFriend) {
      setName(initialFriend.name || '');
      setGroup(initialFriend.group || groups[0] || '較親近');
      setCustomGroup('');
      setIsKeyContact(Boolean(initialFriend.isKeyContact));
      setBirthday(initialFriend.birthday || '');
      setLikes(initialFriend.likes || '');
      setRecentStatus(initialFriend.recentStatus || '');
    } else {
      setName('');
      setGroup(groups[0] || '較親近');
      setCustomGroup('');
      setIsKeyContact(true);
      setBirthday('');
      setLikes('');
      setRecentStatus('');
    }
  }, [open, initialFriend, groups]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const finalGroup = customGroup.trim() || group || '較親近';
    onSave({
      name: name.trim(),
      group: finalGroup,
      isKeyContact,
      birthday: birthday.trim(),
      likes: likes.trim(),
      recentStatus: recentStatus.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animate-fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-float">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-base font-semibold text-ink">
            {initialFriend ? '編輯朋友小檔案' : '新增朋友'}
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
              <label className="text-xs font-medium text-muted">姓名／稱呼 *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：Gloria"
                autoFocus
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">生日（MM-DD）</label>
              <input
                type="text"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                placeholder="如：04-18"
                className="tabular-nums mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-medium text-muted">關係分組</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              >
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted">或自訂新分組</label>
              <input
                type="text"
                value={customGroup}
                onChange={(e) => setCustomGroup(e.target.value)}
                placeholder="留空則用左側分組"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper/70 px-3 py-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={isKeyContact}
              onChange={(e) => setIsKeyContact(e.target.checked)}
              className="accent-matcha"
            />
            <span>設為重點聯絡人（超過 3 個月未見面會溫和提醒）</span>
          </label>

          <div>
            <label className="text-xs font-medium text-muted">對方喜好與話題</label>
            <input
              type="text"
              value={likes}
              onChange={(e) => setLikes(e.target.value)}
              placeholder="例如：單品咖啡、行山、日本電影..."
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted">近況備註</label>
            <textarea
              rows={2}
              value={recentStatus}
              onChange={(e) => setRecentStatus(e.target.value)}
              placeholder="最近轉咗工／準備旅行..."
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
              disabled={!name.trim()}
              className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper disabled:opacity-45"
            >
              {initialFriend ? '儲存檔案' : '新增朋友'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
