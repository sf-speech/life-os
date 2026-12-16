import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { BOOK_STATUS_META } from '../../types/schema';
import { getLocalDateStr, getLocalISOString } from '../../utils/date';
import { createId } from '../../utils/id';
import {
  exportBookReviewToDocx,
  exportBookReviewToMarkdown,
} from '../../utils/exportWord';
import { resolveBookCover } from '../../utils/bookCovers';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { InlineEditable } from '../../components/ui/InlineEditable';
import { BookFormModal } from './BookFormModal';

const KIND_LABELS = {
  skill: { label: '想學技能', tone: 'matcha' },
  course: { label: '進修課程', tone: 'mist' },
  reflection: { label: '自我反思', tone: 'terracotta' },
};

export function InsightsModule() {
  const { data, updateData, mutateWithUndo, focusedBookId, setFocusedBookId } = useLifeOS();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('books'); // 'books' | 'growth'
  const [statusFilter, setStatusFilter] = useState('all');
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBookId, setSelectedBookId] = useState(
    () => data.library.books[0]?.id || null
  );

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [exportingWord, setExportingWord] = useState(false);

  // Growth tab add form state
  const [addingGrowth, setAddingGrowth] = useState(false);
  const [growthKind, setGrowthKind] = useState('skill');
  const [growthTitle, setGrowthTitle] = useState('');
  const [growthContent, setGrowthContent] = useState('');
  const [growthTags, setGrowthTags] = useState('');

  const feelingRef = useRef(null);

  useEffect(() => {
    if (focusedBookId) {
      setActiveTab('books');
      setStatusFilter('all');
      setSelectedBookId(focusedBookId);
      setFocusedBookId(null);
    }
  }, [focusedBookId, setFocusedBookId]);

  const readingMinutesByBook = useMemo(() => {
    const map = {};
    for (const log of data.rhythms.habitLogs) {
      if (log.bookId && log.status === 'done') {
        map[log.bookId] = (map[log.bookId] || 0) + (log.durationMinutes || 0);
      }
    }
    return map;
  }, [data.rhythms.habitLogs]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return data.library.books.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (b.title || '').toLowerCase().includes(q) ||
        (b.author || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q)
      );
    });
  }, [data.library.books, statusFilter, bookSearch]);

  const selectedBook =
    data.library.books.find((b) => b.id === selectedBookId) || filteredBooks[0] || null;

  const focusReviewInput = () => {
    setTimeout(() => {
      feelingRef.current?.focus();
    }, 100);
  };

  // === Book CRUD & Status Prompt ===
  const handleSaveBook = (payload) => {
    const today = getLocalDateStr();
    const nowIso = getLocalISOString();

    if (editingBook) {
      const becameCompleted =
        editingBook.status !== 'completed' && payload.status === 'completed';

      updateData((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          books: prev.library.books.map((b) =>
            b.id === editingBook.id
              ? {
                  ...b,
                  ...payload,
                  startedAt:
                    b.startedAt || (payload.status !== 'want_to_read' ? today : null),
                  finishedAt:
                    payload.status === 'completed' ? b.finishedAt || today : b.finishedAt,
                }
              : b
          ),
        },
      }));

      if (becameCompleted) {
        setSelectedBookId(editingBook.id);
        showToast({
          message: `恭喜讀完《${payload.title}》！趁印象最深寫低閱書後感？`,
          tone: 'success',
          action: { label: '寫閱書後感', onClick: focusReviewInput },
        });
      } else {
        showToast({ message: `已更新《${payload.title}》`, tone: 'success' });
      }
    } else {
      const newId = createId('book');
      const newBook = {
        id: newId,
        ...payload,
        startedAt: payload.status !== 'want_to_read' ? today : null,
        finishedAt: payload.status === 'completed' ? today : null,
        review: { feeling: '', takeaways: '', insights: '', updatedAt: null },
        createdAt: nowIso,
      };

      updateData((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          books: [newBook, ...prev.library.books],
        },
      }));
      setSelectedBookId(newId);

      if (payload.status === 'completed') {
        showToast({
          message: `已加入並完成《${payload.title}》！要唔要順手寫埋閱書後感？`,
          tone: 'success',
          action: { label: '寫閱書後感', onClick: focusReviewInput },
        });
      } else {
        showToast({ message: `已將《${payload.title}》加入書庫`, tone: 'success' });
      }
    }
    setEditingBook(null);
  };

  const handleChangeBookStatus = (book, nextStatus) => {
    if (book.status === nextStatus) return;
    const today = getLocalDateStr();
    const becameCompleted = book.status !== 'completed' && nextStatus === 'completed';

    updateData((prev) => ({
      ...prev,
      library: {
        ...prev.library,
        books: prev.library.books.map((b) =>
          b.id === book.id
            ? {
                ...b,
                status: nextStatus,
                startedAt: b.startedAt || (nextStatus !== 'want_to_read' ? today : null),
                finishedAt: nextStatus === 'completed' ? b.finishedAt || today : b.finishedAt,
              }
            : b
        ),
      },
    }));

    if (becameCompleted) {
      showToast({
        message: `恭喜讀完《${book.title}》！趁熱辣辣寫低閱書後感？`,
        tone: 'success',
        action: { label: '聚焦寫後感', onClick: focusReviewInput },
      });
    }
  };

  const handleSetBookRating = (book, rating) => {
    updateData((prev) => ({
      ...prev,
      library: {
        ...prev.library,
        books: prev.library.books.map((b) =>
          b.id === book.id ? { ...b, rating: b.rating === rating ? 0 : rating } : b
        ),
      },
    }));
  };

  const handleUpdateReviewField = (bookId, field, value) => {
    const nowIso = getLocalISOString();
    updateData((prev) => ({
      ...prev,
      library: {
        ...prev.library,
        books: prev.library.books.map((b) =>
          b.id === bookId
            ? {
                ...b,
                review: {
                  ...(b.review || {}),
                  [field]: value,
                  updatedAt: nowIso,
                },
              }
            : b
        ),
      },
    }));
  };

  const handleDeleteBook = (book) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        library: {
          ...prev.library,
          books: prev.library.books.filter((b) => b.id !== book.id),
        },
      }),
      `已從書庫刪除《${book.title}》`
    );
  };

  const handleExportWord = async () => {
    if (!selectedBook || exportingWord) return;
    try {
      setExportingWord(true);
      await exportBookReviewToDocx(
        selectedBook,
        readingMinutesByBook[selectedBook.id] || 0
      );
      showToast({
        message: `已匯出《${selectedBook.title}》Word 檔 (.docx)`,
        tone: 'success',
      });
    } catch (err) {
      console.error(err);
      showToast({ message: '匯出 Word 檔失敗，請改試匯出 Markdown', tone: 'warning' });
    } finally {
      setExportingWord(false);
    }
  };

  const handleExportMarkdown = () => {
    if (!selectedBook) return;
    exportBookReviewToMarkdown(
      selectedBook,
      readingMinutesByBook[selectedBook.id] || 0
    );
    showToast({
      message: `已匯出《${selectedBook.title}》Markdown (.md)`,
      tone: 'success',
    });
  };

  // === Growth Items CRUD ===
  const handleAddGrowthItem = (e) => {
    e.preventDefault();
    if (!growthTitle.trim()) return;
    const nowIso = getLocalISOString();
    const tags = growthTags
      .split(/[,，\s]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);

    updateData((prev) => ({
      ...prev,
      library: {
        ...prev.library,
        growthItems: [
          {
            id: createId('gr'),
            kind: growthKind,
            title: growthTitle.trim(),
            status: 'learning',
            content: growthContent.trim(),
            tags,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ...prev.library.growthItems,
        ],
      },
    }));

    setGrowthTitle('');
    setGrowthContent('');
    setGrowthTags('');
    setAddingGrowth(false);
    showToast({ message: '已新增探索與增值筆記', tone: 'success' });
  };

  const handleUpdateGrowthItem = (id, patch) => {
    updateData((prev) => ({
      ...prev,
      library: {
        ...prev.library,
        growthItems: prev.library.growthItems.map((g) =>
          g.id === id ? { ...g, ...patch, updatedAt: getLocalISOString() } : g
        ),
      },
    }));
  };

  const handleDeleteGrowthItem = (item) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        library: {
          ...prev.library,
          growthItems: prev.library.growthItems.filter((g) => g.id !== item.id),
        },
      }),
      `已刪除「${item.title}」`
    );
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header & Sub-tabs */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            03 · Insights
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            日常洞察
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-line bg-card p-1">
            <button
              type="button"
              onClick={() => setActiveTab('books')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all',
                activeTab === 'books'
                  ? 'bg-matcha text-paper shadow-card'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <BookOpen size={14} strokeWidth={1.75} />
              個人書庫與閱後感
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('growth')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all',
                activeTab === 'growth'
                  ? 'bg-matcha text-paper shadow-card'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <GraduationCap size={14} strokeWidth={1.75} />
              探索與增值
            </button>
          </div>

          {activeTab === 'books' ? (
            <button
              type="button"
              onClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
            >
              <Plus size={14} strokeWidth={2} />
              新增書本
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAddingGrowth((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
            >
              <Plus size={14} strokeWidth={2} />
              新增探索筆記
            </button>
          )}
        </div>
      </div>

      {activeTab === 'books' ? (
        <div className="space-y-4">
          {/* Status Filter Pills + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: `全部 (${data.library.books.length})` },
                {
                  id: 'reading',
                  label: `閱讀中 (${data.library.books.filter((b) => b.status === 'reading').length})`,
                },
                {
                  id: 'completed',
                  label: `已完成 (${data.library.books.filter((b) => b.status === 'completed').length})`,
                },
                {
                  id: 'want_to_read',
                  label: `想讀 (${data.library.books.filter((b) => b.status === 'want_to_read').length})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={[
                    'tabular-nums rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    statusFilter === f.id
                      ? 'border-matcha bg-matcha/15 text-matcha'
                      : 'border-line bg-card text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                size={13}
                strokeWidth={1.75}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="搜尋書名、作者、分類..."
                className="w-full rounded-xl border border-line bg-card py-1.5 pl-8 pr-3 text-xs text-ink outline-none focus:border-matcha"
              />
            </div>
          </div>

          {filteredBooks.length > 0 ? (
            <div className="bento-gap grid grid-cols-1 lg:grid-cols-12">
              {/* Book Inventory List */}
              <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1 lg:col-span-5">
                {filteredBooks.map((book) => {
                  const statusMeta = BOOK_STATUS_META[book.status] || BOOK_STATUS_META.want_to_read;
                  const minutes = readingMinutesByBook[book.id] || 0;
                  const active = selectedBook?.id === book.id;

                  return (
                    <BentoCard
                      key={book.id}
                      onClick={() => setSelectedBookId(book.id)}
                      className={active ? 'border-matcha/60 ring-1 ring-matcha/25' : ''}
                    >
                      <div className="flex items-start gap-3">
                        {book.coverImage ? (
                          <img
                            src={resolveBookCover(book.coverImage)}
                            alt={`《${book.title}》封面`}
                            className="h-[68px] w-12 shrink-0 rounded-lg border border-line object-cover shadow-card"
                          />
                        ) : (
                          <div className="flex h-[68px] w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-matcha">
                            <BookOpen size={18} strokeWidth={1.75} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold text-ink sm:text-base">
                                《{book.title}》
                              </h3>
                              <p className="mt-0.5 truncate text-xs text-muted">
                                {book.author} · {book.category}
                              </p>
                            </div>
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  size={12}
                                  strokeWidth={1.75}
                                  className={
                                    n <= (book.rating || 0)
                                      ? 'fill-terracotta text-terracotta'
                                      : 'text-line'
                                  }
                                />
                              ))}
                            </div>
                            <span className="tabular-nums inline-flex items-center gap-1">
                              <Clock size={12} strokeWidth={1.75} />
                              累計閱讀 {minutes} 分鐘
                            </span>
                          </div>
                        </div>
                      </div>
                    </BentoCard>
                  );
                })}
              </div>

              {/* Built-in Book Review Editor + Word/Markdown Export */}
              <div className="lg:col-span-7">
                {selectedBook && (
                  <BentoCard className="sticky top-[110px]">
                    <div className="flex flex-col gap-3 border-b border-line pb-4">
                      {/* Row 1: Cover + Title/Author + Edit/Delete */}
                      <div className="flex items-start gap-3.5">
                        {selectedBook.coverImage ? (
                          <img
                            src={resolveBookCover(selectedBook.coverImage)}
                            alt={`《${selectedBook.title}》封面`}
                            className="h-24 w-16 shrink-0 rounded-xl border border-line object-cover shadow-card"
                          />
                        ) : (
                          <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-matcha">
                            <BookOpen size={22} strokeWidth={1.75} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-semibold leading-snug text-ink sm:text-lg">
                            《{selectedBook.title}》閱書後感
                          </h3>
                          <p className="tabular-nums mt-1 text-xs text-muted">
                            {selectedBook.author} · {selectedBook.category} · 累計閱讀{' '}
                            {readingMinutesByBook[selectedBook.id] || 0} 分鐘
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBook(selectedBook);
                              setBookModalOpen(true);
                            }}
                            aria-label="編輯書本資料"
                            className="rounded-xl border border-line bg-paper p-1.5 text-muted hover:text-ink"
                          >
                            <Pencil size={14} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBook(selectedBook)}
                            aria-label="刪除書本"
                            className="rounded-xl border border-line bg-paper p-1.5 text-muted hover:text-terracotta"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Single-Line Status Switch & Star Rating + Word/MD Export Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="inline-flex shrink-0 rounded-xl border border-line bg-paper p-0.5">
                            {Object.entries(BOOK_STATUS_META).map(([stKey, meta]) => (
                              <button
                                key={stKey}
                                type="button"
                                onClick={() => handleChangeBookStatus(selectedBook, stKey)}
                                className={[
                                  'whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                                  selectedBook.status === stKey
                                    ? 'bg-matcha text-paper shadow-card'
                                    : 'text-muted hover:text-ink',
                                ].join(' ')}
                              >
                                {meta.label}
                              </button>
                            ))}
                          </div>

                          <div className="flex shrink-0 items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => handleSetBookRating(selectedBook, n)}
                                aria-label={`評分 ${n} 星`}
                                className="rounded p-0.5 hover:bg-subtle"
                              >
                                <Star
                                  size={15}
                                  strokeWidth={1.75}
                                  className={
                                    n <= (selectedBook.rating || 0)
                                      ? 'fill-terracotta text-terracotta'
                                      : 'text-line'
                                  }
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleExportWord}
                            disabled={exportingWord}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-matcha/40 bg-matcha/12 px-3 py-1.5 text-xs font-medium text-matcha transition-colors hover:bg-matcha/20 disabled:opacity-50"
                          >
                            <Download size={13} strokeWidth={1.75} />
                            匯出 Word (.docx)
                          </button>
                          <button
                            type="button"
                            onClick={handleExportMarkdown}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-matcha/40"
                          >
                            <FileText size={13} strokeWidth={1.75} />
                            匯出 .md
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Live Editable Review Sections */}
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="text-xs font-semibold text-matcha">
                          一、閱讀感覺（Feeling）
                        </label>
                        <textarea
                          ref={feelingRef}
                          rows={3}
                          value={selectedBook.review?.feeling || ''}
                          onChange={(e) =>
                            handleUpdateReviewField(selectedBook.id, 'feeling', e.target.value)
                          }
                          placeholder="讀完本書嘅第一感覺、氣氛同情緒共鳴..."
                          className="mt-1.5 w-full resize-y rounded-xl border border-line bg-paper/80 p-3 text-sm leading-relaxed text-ink outline-none focus:border-matcha"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-mist">
                          二、核心筆記與啟發（Takeaways）
                        </label>
                        <textarea
                          rows={4}
                          value={selectedBook.review?.takeaways || ''}
                          onChange={(e) =>
                            handleUpdateReviewField(selectedBook.id, 'takeaways', e.target.value)
                          }
                          placeholder="記低印象最深嘅概念、金句或思考框架..."
                          className="mt-1.5 w-full resize-y rounded-xl border border-line bg-paper/80 p-3 text-sm leading-relaxed text-ink outline-none focus:border-matcha"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-terracotta">
                          三、生活實踐與 Insights
                        </label>
                        <textarea
                          rows={3}
                          value={selectedBook.review?.insights || ''}
                          onChange={(e) =>
                            handleUpdateReviewField(selectedBook.id, 'insights', e.target.value)
                          }
                          placeholder="可以點樣應用喺自己嘅生活、工作或習慣？"
                          className="mt-1.5 w-full resize-y rounded-xl border border-line bg-paper/80 p-3 text-sm leading-relaxed text-ink outline-none focus:border-matcha"
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] text-muted">
                      所有筆記內容即時自動保存於本機，並支援一鍵匯出為 Word 或 Markdown 保存。
                    </p>
                  </BentoCard>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="此分類暫時未有書本"
              description="切換其他狀態或點擊右上角「+ 新增書本」。"
            />
          )}
        </div>
      ) : (
        /* Growth & Exploration Tab with CRUD */
        <div className="space-y-4">
          {addingGrowth && (
            <BentoCard className="border-matcha/45">
              <form onSubmit={handleAddGrowthItem} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-12">
                  <select
                    value={growthKind}
                    onChange={(e) => setGrowthKind(e.target.value)}
                    className="rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha sm:col-span-3"
                  >
                    <option value="skill">想學技能</option>
                    <option value="course">進修課程</option>
                    <option value="reflection">自我反思</option>
                  </select>
                  <input
                    type="text"
                    value={growthTitle}
                    onChange={(e) => setGrowthTitle(e.target.value)}
                    placeholder="標題（如：手沖咖啡萃取實驗）..."
                    autoFocus
                    className="rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha sm:col-span-9"
                  />
                </div>
                <textarea
                  rows={3}
                  value={growthContent}
                  onChange={(e) => setGrowthContent(e.target.value)}
                  placeholder="寫低學習重點、進度或自我反思..."
                  className="w-full resize-none rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={growthTags}
                    onChange={(e) => setGrowthTags(e.target.value)}
                    placeholder="標籤（用逗號分隔，如：生活美學, 設計）"
                    className="min-w-[220px] flex-1 rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingGrowth(false)}
                      className="rounded-xl border border-line px-3 py-1.5 text-xs text-muted"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={!growthTitle.trim()}
                      className="rounded-xl bg-matcha px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                    >
                      儲存筆記
                    </button>
                  </div>
                </div>
              </form>
            </BentoCard>
          )}

          {data.library.growthItems.length > 0 ? (
            <div className="bento-gap grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {data.library.growthItems.map((item) => {
                const kindMeta = KIND_LABELS[item.kind] || { label: '探索', tone: 'neutral' };
                return (
                  <BentoCard key={item.id} className="group flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={kindMeta.tone}>{kindMeta.label}</Badge>
                        <div className="flex items-center gap-1">
                          <Sparkles size={14} strokeWidth={1.75} className="text-muted" />
                          <button
                            type="button"
                            onClick={() => handleDeleteGrowthItem(item)}
                            aria-label="刪除筆記"
                            className="rounded p-1 text-muted opacity-0 transition-opacity hover:text-terracotta group-hover:opacity-100 focus:opacity-100"
                          >
                            <Trash2 size={13} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3">
                        <InlineEditable
                          value={item.title}
                          onSave={(val) => val && handleUpdateGrowthItem(item.id, { title: val })}
                          showIcon={false}
                          className="w-full px-0 py-0 text-base font-semibold"
                          inputClassName="w-full text-sm"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={item.content}
                        onChange={(e) =>
                          handleUpdateGrowthItem(item.id, { content: e.target.value })
                        }
                        className="mt-2 w-full resize-none rounded-xl border border-transparent bg-transparent p-1.5 text-sm leading-relaxed text-muted outline-none transition-colors hover:bg-paper/70 focus:border-line focus:bg-paper focus:text-ink"
                      />
                    </div>
                    {item.tags?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/60 pt-3">
                        {item.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-subtle px-2 py-0.5 text-[11px] text-muted"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </BentoCard>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={GraduationCap}
              title="未有探索與增值筆記"
              description="點擊「+ 新增探索筆記」記錄想學技能、進修課程或反思。"
            />
          )}
        </div>
      )}

      <BookFormModal
        open={bookModalOpen}
        initialBook={editingBook}
        onClose={() => {
          setBookModalOpen(false);
          setEditingBook(null);
        }}
        onSave={handleSaveBook}
      />
    </div>
  );
}
