import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { BOOK_STATUS_META } from '../../types/schema';

export function BookFormModal({ open, initialBook = null, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('個人成長');
  const [status, setStatus] = useState('want_to_read');
  const [rating, setRating] = useState(0);
  const [coverImage, setCoverImage] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialBook) {
      setTitle(initialBook.title || '');
      setAuthor(initialBook.author || '');
      setCategory(initialBook.category || '個人成長');
      setStatus(initialBook.status || 'want_to_read');
      setRating(initialBook.rating || 0);
      setCoverImage(initialBook.coverImage || '');
    } else {
      setTitle('');
      setAuthor('');
      setCategory('個人成長');
      setStatus('want_to_read');
      setRating(0);
      setCoverImage('');
    }
  }, [open, initialBook]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      author: author.trim() || '未知作者',
      category: category.trim() || '綜合閱讀',
      status,
      rating,
      coverImage: coverImage.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={onClose} />
      <div className="animate-fade-in relative w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-float">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-base font-semibold text-ink">
            {initialBook ? '編輯書本資料' : '新增書本至書庫'}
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
          <div>
            <label className="text-xs font-medium text-muted">書名 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：納瓦爾寶典"
              autoFocus
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-medium text-muted">作者</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="作者姓名"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">分類</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="個人成長 / 心理哲學"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted">封面圖片網址（選填）</label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="./covers/book_01.jpg 或 https://..."
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted">閱讀狀態</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {Object.entries(BOOK_STATUS_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatus(key)}
                  className={[
                    'rounded-xl border py-2 text-xs font-medium transition-colors',
                    status === key
                      ? 'border-matcha bg-matcha/15 text-matcha'
                      : 'border-line bg-paper text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {meta.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted">個人評分（選填）</label>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating((cur) => (cur === n ? 0 : n))}
                  aria-label={`${n} 星`}
                  className="rounded-lg p-1 hover:bg-subtle"
                >
                  <Star
                    size={18}
                    strokeWidth={1.75}
                    className={
                      n <= rating ? 'fill-terracotta text-terracotta' : 'text-line'
                    }
                  />
                </button>
              ))}
            </div>
          </div>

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
              disabled={!title.trim()}
              className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper disabled:opacity-45"
            >
              {initialBook ? '儲存修改' : '加入書庫'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
