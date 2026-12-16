import { useMemo, useState } from 'react';
import { Check, Feather, Pencil, Pin, Search, Send, Trash2, X } from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { formatLocalDateTime, getLocalISOString } from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { EmptyState } from '../../components/ui/EmptyState';

function extractHashtags(text) {
  const matches = text.match(/#[\p{L}\p{N}_]+/gu) || [];
  return Array.from(new Set(matches));
}

function renderContentWithTags(text, onTagClick) {
  const parts = text.split(/(#[\p{L}\p{N}_]+)/gu);
  return parts.map((part, idx) => {
    if (part.startsWith('#') && part.length > 1) {
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onTagClick(part)}
          className="mx-0.5 inline-block rounded-md bg-matcha/12 px-1.5 py-0.5 text-xs font-medium text-matcha hover:bg-matcha/20"
        >
          {part}
        </button>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function QuickNotesModule() {
  const { data, updateData, mutateWithUndo } = useLifeOS();

  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');

  const draftTags = useMemo(() => extractHashtags(draft), [draft]);

  const allTags = useMemo(() => {
    const tagSet = new Set();
    for (const item of data.notes.items) {
      extractHashtags(item.content).forEach((t) => tagSet.add(t));
    }
    return Array.from(tagSet);
  }, [data.notes.items]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.notes.items]
      .filter((item) => {
        if (activeTag && !item.content.includes(activeTag)) return false;
        if (q && !item.content.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  }, [data.notes.items, query, activeTag]);

  const handlePublish = (e) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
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
    setDraft('');
  };

  const handleTogglePin = (noteId) => {
    updateData((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        items: prev.notes.items.map((n) =>
          n.id === noteId ? { ...n, pinned: !n.pinned } : n
        ),
      },
    }));
  };

  const handleSaveEdit = (noteId) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    updateData((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        items: prev.notes.items.map((n) =>
          n.id === noteId
            ? { ...n, content: trimmed, updatedAt: getLocalISOString() }
            : n
        ),
      },
    }));
    setEditingId(null);
    setEditDraft('');
  };

  const handleDeleteNote = (noteId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        notes: {
          ...prev.notes,
          items: prev.notes.items.filter((n) => n.id !== noteId),
        },
      }),
      '已刪除思緒碎片'
    );
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            05 · Quick Notes
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            思緒碎片
          </h2>
        </div>
        <span className="text-xs text-muted">
          Threads 風格私人時間軸・按 Cmd/Ctrl + Enter 即時發佈
        </span>
      </div>

      {/* Single-column Timeline Container */}
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Top Microblog Composer */}
        <BentoCard className="border-matcha/35">
          <form onSubmit={handlePublish}>
            <textarea
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handlePublish();
                }
              }}
              placeholder="無需標題，寫低此刻腦海閃過嘅念頭或觀察...（加入 #標籤 自動分類）"
              className="w-full resize-none bg-transparent text-sm leading-relaxed text-ink placeholder:text-muted/70 outline-none"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {draftTags.length > 0 ? (
                  draftTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-matcha/12 px-2 py-0.5 text-[11px] font-medium text-matcha"
                    >
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-muted">Cmd/Ctrl + Enter 發佈</span>
                )}
              </div>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-1.5 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <Send size={13} strokeWidth={1.75} />
                發佈隨筆
              </button>
            </div>
          </form>
        </BentoCard>

        {/* Search & Tag Filter Bar */}
        <BentoCard>
          <div className="relative flex items-center">
            <Search
              size={16}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 text-muted"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋過往隨筆關鍵字或 #標籤..."
              className="w-full rounded-xl border border-line bg-paper py-2 pl-9 pr-9 text-sm text-ink outline-none focus:border-matcha"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清除搜尋"
                className="absolute right-2.5 rounded-md p-1 text-muted hover:text-ink"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            )}
          </div>

          {allTags.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={[
                  'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
                  activeTag === null
                    ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                    : 'border-line bg-paper text-muted hover:text-ink',
                ].join(' ')}
              >
                全部 ({data.notes.items.length})
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag((cur) => (cur === tag ? null : tag))}
                  className={[
                    'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
                    activeTag === tag
                      ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                      : 'border-line bg-paper text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </BentoCard>

        {/* Timeline Stream */}
        {filteredNotes.length > 0 ? (
          <div className="space-y-3">
            {filteredNotes.map((note) => {
              const isEditing = editingId === note.id;
              return (
                <BentoCard
                  key={note.id}
                  className={note.pinned ? 'border-matcha/40 bg-card' : ''}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-nums text-xs text-muted">
                      {formatLocalDateTime(note.createdAt)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(note.id)}
                        title={note.pinned ? '取消釘選' : '釘選此隨筆'}
                        aria-label="切換釘選"
                        className={[
                          'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors',
                          note.pinned
                            ? 'bg-matcha/15 font-medium text-matcha'
                            : 'text-muted hover:bg-subtle hover:text-ink',
                        ].join(' ')}
                      >
                        <Pin size={12} strokeWidth={1.75} />
                        {note.pinned && <span>已釘選</span>}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditDraft(note.content);
                        }}
                        aria-label="編輯隨筆"
                        className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <Pencil size={13} strokeWidth={1.75} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        aria-label="刪除隨筆"
                        className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-terracotta"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-2.5 space-y-2">
                      <textarea
                        rows={3}
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        autoFocus
                        className="w-full resize-none rounded-xl border border-matcha/50 bg-paper p-2.5 text-sm leading-relaxed text-ink outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-line px-2.5 py-1 text-xs text-muted"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(note.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-matcha px-3 py-1 text-xs font-medium text-paper"
                        >
                          <Check size={12} strokeWidth={2} />
                          儲存
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-ink">
                      {renderContentWithTags(note.content, (tag) => setActiveTag(tag))}
                    </p>
                  )}
                </BentoCard>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Feather}
            title="搵唔到相符嘅思緒碎片"
            description="喺頂部輸入框即刻寫低一句，或清除篩選條件。"
          />
        )}
      </div>
    </div>
  );
}
