import { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  GripVertical,
  Plus,
  Sunrise,
  Sunset,
  SunMedium,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { MODULES } from '../../types/schema';
import {
  addDays,
  formatChineseDate,
  getLocalDateStr,
  getLocalISOString,
  getLocalMonthStr,
  getWeekDates,
  getWeekStartMonday,
  monthsSince,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { InlineEditable } from '../../components/ui/InlineEditable';
import { ModuleIcon } from '../../components/icons/ModuleIcon';

export function TodayFocusModule() {
  const { data, updateData, mutateWithUndo, navigate } = useLifeOS();
  const { showToast } = useToast();

  const [newTodoText, setNewTodoText] = useState('');
  const [newAccText, setNewAccText] = useState('');
  const [accDateMode, setAccDateMode] = useState('yesterday'); // 'yesterday' | 'today'
  const [newExpText, setNewExpText] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [justPoppedId, setJustPoppedId] = useState(null);

  const today = getLocalDateStr();
  const yesterday = addDays(today, -1);
  const tomorrow = addDays(today, 1);
  const curMonth = getLocalMonthStr();
  const weekStart = getWeekStartMonday(today);
  const weekDateSet = new Set(getWeekDates(weekStart).map((d) => d.dateStr));

  // Accomplishments (yesterday + today shown cleanly)
  const visibleAccomplishments = [...data.focus.accomplishments]
    .filter((a) => a.date === yesterday || a.date === today)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const displayAccomplishments =
    visibleAccomplishments.length > 0
      ? visibleAccomplishments
      : data.focus.accomplishments.slice(0, 3);

  // Active Todos sorted by completion then explicit order
  const activeTodos = [...data.focus.todos]
    .filter((t) => !t.archived)
    .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.order ?? 0) - (b.order ?? 0));

  const upcomingExpectations = [...data.focus.expectations]
    .filter((e) => e.targetDate >= today)
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate));

  // === Todo CRUD & Drag-and-Drop ===
  const handleAddTodo = (e) => {
    e.preventDefault();
    const trimmed = newTodoText.trim();
    if (!trimmed) return;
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
              date: today,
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
    setNewTodoText('');
  };

  const handleToggleTodo = (todoId) => {
    setJustPoppedId(todoId);
    setTimeout(() => setJustPoppedId((cur) => (cur === todoId ? null : cur)), 280);
    const nowIso = getLocalISOString();
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        todos: prev.focus.todos.map((t) =>
          t.id === todoId
            ? {
                ...t,
                completed: !t.completed,
                completedAt: !t.completed ? nowIso : null,
              }
            : t
        ),
      },
    }));
  };

  const handleEditTodo = (todoId, nextText) => {
    if (!nextText.trim()) return;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        todos: prev.focus.todos.map((t) =>
          t.id === todoId ? { ...t, text: nextText.trim() } : t
        ),
      },
    }));
  };

  const handlePostponeTodo = (todoId) => {
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        todos: prev.focus.todos.map((t) =>
          t.id === todoId ? { ...t, date: today } : t
        ),
      },
    }));
    showToast({ message: '已將待辦順延至今日', tone: 'success' });
  };

  const handleArchiveTodo = (todoId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          todos: prev.focus.todos.map((t) =>
            t.id === todoId ? { ...t, archived: true } : t
          ),
        },
      }),
      '已歸檔待辦項目'
    );
  };

  const handleDeleteTodo = (todoId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          todos: prev.focus.todos.filter((t) => t.id !== todoId),
        },
      }),
      '已刪除待辦項目'
    );
  };

  const reorderTodos = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const ids = activeTodos.map((t) => t.id);
    const fromIdx = ids.indexOf(sourceId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);

    const orderMap = Object.fromEntries(nextIds.map((id, idx) => [id, idx]));
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        todos: prev.focus.todos.map((t) =>
          orderMap[t.id] !== undefined ? { ...t, order: orderMap[t.id] } : t
        ),
      },
    }));
  };

  const moveTodoByStep = (todoId, delta) => {
    const idx = activeTodos.findIndex((t) => t.id === todoId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= activeTodos.length) return;
    reorderTodos(todoId, activeTodos[targetIdx].id);
  };

  // === Accomplishments CRUD ===
  const handleAddAccomplishment = (e) => {
    e.preventDefault();
    const trimmed = newAccText.trim();
    if (!trimmed) return;
    const targetDate = accDateMode === 'today' ? today : yesterday;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        accomplishments: [
          {
            id: createId('acc'),
            date: targetDate,
            text: trimmed,
            createdAt: getLocalISOString(),
          },
          ...prev.focus.accomplishments,
        ],
      },
    }));
    setNewAccText('');
  };

  const handleEditAccomplishment = (accId, nextText) => {
    if (!nextText.trim()) return;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        accomplishments: prev.focus.accomplishments.map((a) =>
          a.id === accId ? { ...a, text: nextText.trim() } : a
        ),
      },
    }));
  };

  const handleDeleteAccomplishment = (accId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          accomplishments: prev.focus.accomplishments.filter((a) => a.id !== accId),
        },
      }),
      '已刪除成就紀錄'
    );
  };

  // === Expectations CRUD ===
  const handleAddExpectation = (e) => {
    e.preventDefault();
    const trimmed = newExpText.trim();
    if (!trimmed) return;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        expectations: [
          {
            id: createId('exp'),
            targetDate: tomorrow,
            text: trimmed,
            createdAt: getLocalISOString(),
          },
          ...prev.focus.expectations,
        ],
      },
    }));
    setNewExpText('');
  };

  const handleEditExpectation = (expId, nextText) => {
    if (!nextText.trim()) return;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        expectations: prev.focus.expectations.map((e) =>
          e.id === expId ? { ...e, text: nextText.trim() } : e
        ),
      },
    }));
  };

  const handleDeleteExpectation = (expId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          expectations: prev.focus.expectations.filter((e) => e.id !== expId),
        },
      }),
      '已刪除明日期待'
    );
  };

  // === Computed Bento summaries for the other 8 modules ===
  const activeHabits = data.rhythms.habits.filter((h) => !h.archived);
  const weekDoneCount = data.rhythms.habitLogs.filter(
    (l) => weekDateSet.has(l.date) && (l.status === 'done' || l.status === 'rest')
  ).length;
  const maxWeekSlots = Math.max(1, activeHabits.length * 7);
  const weekRate = Math.min(100, Math.round((weekDoneCount / maxWeekSlots) * 100));
  const currentChallenge = data.rhythms.weeklyChallenges[weekStart];

  const readingBooks = data.library.books.filter((b) => b.status === 'reading');
  const completedBooksCount = data.library.books.filter((b) => b.status === 'completed').length;

  const monthTxs = data.money.transactions.filter((t) => t.date.startsWith(curMonth));
  const monthIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthSavings = monthIncome - monthExpense;
  const savingsRate = monthIncome > 0 ? Math.round((monthSavings / monthIncome) * 100) : 0;

  const latestNote = [...data.notes.items].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  )[0];

  const monthHighlights = data.highlights.items.filter((h) => h.date.startsWith(curMonth));
  const latestHighlightEmoji = monthHighlights[0]?.emoji || '✨';

  const activeGrievances = data.love.entries.filter(
    (e) => e.section === 'grievance' && !e.resolved
  ).length;
  const gratitudeCount = data.love.entries.filter((e) => e.section === 'gratitude').length;

  const overdueContactsCount = data.social.friends.filter((f) => {
    if (!f.isKeyContact) return false;
    const friendMeetups = data.social.meetups
      .filter((m) => m.friendId === f.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (friendMeetups.length === 0) return true;
    return monthsSince(friendMeetups[0].date, today) > 3;
  }).length;

  const totalIdeas = data.vault.items.length;
  const wantRestaurants = data.vault.items.filter(
    (v) => v.tab === 'restaurants' && v.status === 'want_to_go'
  ).length;

  const summaryCards = [
    {
      module: MODULES[1],
      kpi: `${weekRate}%`,
      kpiLabel: '本週節奏完成率',
      detail: currentChallenge
        ? `主題：${currentChallenge.theme}`
        : `${activeHabits.length} 個追蹤習慣`,
      tone: 'matcha',
    },
    {
      module: MODULES[2],
      kpi: `${readingBooks.length} 本在讀`,
      kpiLabel: `已完成 ${completedBooksCount} 本書`,
      detail: readingBooks[0]
        ? `正閱讀《${readingBooks[0].title}》`
        : '點擊瀏覽個人書庫與增值筆記',
      tone: 'mist',
    },
    {
      module: MODULES[3],
      kpi: `HK$${monthSavings.toLocaleString()}`,
      kpiLabel: `本月結餘・儲蓄率 ${savingsRate}%`,
      detail: `本月支出 HK$${monthExpense.toLocaleString()}`,
      tone: monthSavings >= 0 ? 'sage' : 'terracotta',
    },
    {
      module: MODULES[4],
      kpi: `${data.notes.items.length} 則`,
      kpiLabel: '思緒碎片庫',
      detail: latestNote ? latestNote.content : '暫未有隨筆紀錄',
      tone: 'neutral',
    },
    {
      module: MODULES[5],
      kpi: `${monthHighlights.length} 次`,
      kpiLabel: '本月高光時刻',
      detail: monthHighlights[0]
        ? `${latestHighlightEmoji} ${monthHighlights[0].description}`
        : '點擊開啟心情 Emoji 月曆',
      tone: 'terracotta',
    },
    {
      module: MODULES[6],
      kpi: `${gratitudeCount} 則感恩`,
      kpiLabel: activeGrievances > 0 ? `${activeGrievances} 項小氣待傾談` : '關係狀態平靜溫暖',
      detail: `與 ${data.preferences.partnerName || '另一半'} 嘅專屬紀錄`,
      tone: activeGrievances > 0 ? 'terracotta' : 'matcha',
    },
    {
      module: MODULES[7],
      kpi: overdueContactsCount > 0 ? `${overdueContactsCount} 位久未聯絡` : '保持聯繫中',
      kpiLabel: `共 ${data.social.friends.length} 位朋友`,
      detail: overdueContactsCount > 0 ? '超過 3 個月未見面・溫和提醒' : '查看 1–12 月見面矩陣',
      tone: overdueContactsCount > 0 ? 'terracotta' : 'sage',
    },
    {
      module: MODULES[8],
      kpi: `${totalIdeas} 項收藏`,
      kpiLabel: `${wantRestaurants} 間餐廳想去`,
      detail: '貼文、禮物點子、餐廳清單與隨手記',
      tone: 'mist',
    },
  ];

  return (
    <div className="section-stack animate-fade-in">
      {/* Page Title (compact on mobile so 3-tense focus sits cleanly above the fold) */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 sm:block">
          <p className="text-[11px] font-medium tracking-wider text-muted uppercase sm:text-xs">
            01 · Today&apos;s Focus
          </p>
          <h2 className="text-lg font-semibold tracking-tight text-ink sm:mt-0.5 sm:text-2xl">
            今日焦點
          </h2>
        </div>
        <p className="hidden tabular-nums text-xs text-muted sm:block">
          專注當下・可拖放排序待辦或按 Enter 即時新增
        </p>
      </div>

      {/* Top Half: Three-Tense Focus — mobile portrait: [Today] on top + [Yesterday | Tomorrow] side-by-side; landscape/desktop: 3 columns */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:gap-4">
        {/* Yesterday's Accomplishments */}
        <BentoCard
          noPad
          className="order-2 col-span-1 flex flex-col p-2.5 sm:order-1 sm:p-4 lg:p-5"
        >
          <div className="flex items-center justify-between gap-1 border-b border-line/70 pb-2 sm:pb-3">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <Sunset size={15} strokeWidth={1.75} className="shrink-0 text-muted" />
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-ink sm:text-sm">昨日成就</h3>
                <p className="hidden text-[11px] text-muted sm:block">Accomplishments</p>
              </div>
            </div>
            <div className="flex shrink-0 rounded-lg border border-line bg-paper p-0.5 text-[10px]">
              {[
                { id: 'yesterday', label: '昨' },
                { id: 'today', label: '今' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccDateMode(opt.id)}
                  className={[
                    'rounded-md px-1.5 py-0.5 transition-colors sm:px-2',
                    accDateMode === opt.id
                      ? 'bg-card font-semibold text-ink shadow-card'
                      : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddAccomplishment} className="mt-2 flex gap-1 sm:mt-3 sm:gap-1.5">
            <input
              type="text"
              value={newAccText}
              onChange={(e) => setNewAccText(e.target.value)}
              placeholder={accDateMode === 'yesterday' ? '昨日完成...' : '今日完成...'}
              className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-2 py-1 text-[11px] text-ink outline-none focus:border-matcha sm:px-3 sm:py-1.5 sm:text-xs"
            />
            <button
              type="submit"
              disabled={!newAccText.trim()}
              aria-label="新增成就"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-subtle px-2 text-ink transition-colors hover:bg-matcha hover:text-paper disabled:opacity-40 sm:px-2.5"
            >
              <Plus size={13} strokeWidth={2} />
            </button>
          </form>

          <ul className="mt-2 max-h-40 flex-1 space-y-1.5 overflow-y-auto pr-0.5 sm:mt-3 sm:max-h-none sm:space-y-2 sm:overflow-visible">
            {displayAccomplishments.map((item) => (
              <li
                key={item.id}
                className="group flex items-start justify-between gap-1.5 rounded-xl bg-paper/70 px-2 py-1.5 text-xs leading-snug text-ink sm:gap-2 sm:px-3 sm:py-2 sm:text-sm sm:leading-relaxed"
              >
                <div className="flex min-w-0 flex-1 items-start gap-1.5 sm:gap-2">
                  <CheckCircle2
                    size={13}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-sage sm:mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <InlineEditable
                      value={item.text}
                      onSave={(val) => handleEditAccomplishment(item.id, val)}
                      showIcon={false}
                      maxLength={120}
                      className="w-full px-0 py-0 text-xs sm:text-sm"
                      inputClassName="w-full text-xs"
                    />
                    <span className="tabular-nums hidden text-[10px] text-muted sm:block">
                      {formatChineseDate(item.date)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAccomplishment(item.id)}
                  aria-label="刪除成就"
                  className="hidden rounded-lg p-1 text-muted opacity-0 transition-opacity hover:bg-subtle hover:text-terracotta group-hover:opacity-100 focus:opacity-100 sm:inline-flex"
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                </button>
              </li>
            ))}
            {displayAccomplishments.length === 0 && (
              <li className="py-3 text-center text-[11px] text-muted sm:py-4 sm:text-xs">
                微小嘅完成都值得記低。
              </li>
            )}
          </ul>
        </BentoCard>

        {/* Today's To-do (Top Hero on mobile portrait, center Hero on landscape/desktop) */}
        <BentoCard
          noPad
          className="order-1 col-span-2 flex flex-col border-matcha/35 p-3 ring-1 ring-matcha/10 sm:order-2 sm:col-span-1 sm:p-4 lg:p-5"
        >
          <div className="flex items-center justify-between border-b border-line/70 pb-2 sm:pb-3">
            <div className="flex items-center gap-2">
              <SunMedium size={15} strokeWidth={1.75} className="text-matcha sm:size-4" />
              <div className="flex items-baseline gap-1.5 sm:block">
                <h3 className="text-xs font-semibold text-ink sm:text-sm">今日待辦</h3>
                <p className="text-[10px] text-muted sm:text-[11px]">Today&apos;s To-do</p>
              </div>
            </div>
            <Badge tone="matcha" className="tabular-nums">
              {activeTodos.filter((t) => t.completed).length} / {activeTodos.length}
            </Badge>
          </div>

          {/* Inline Enter Capture */}
          <form onSubmit={handleAddTodo} className="mt-2 flex gap-1.5 sm:mt-3">
            <input
              type="text"
              value={newTodoText}
              onChange={(e) => setNewTodoText(e.target.value)}
              placeholder="寫低今日待辦，按 Enter 新增..."
              className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha sm:px-3 sm:py-1.5"
            />
            <button
              type="submit"
              disabled={!newTodoText.trim()}
              aria-label="新增待辦"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-matcha px-2.5 text-paper transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Plus size={14} strokeWidth={2} />
            </button>
          </form>

          <ul className="mt-2 max-h-44 flex-1 space-y-1.5 overflow-y-auto pr-0.5 sm:mt-3 sm:max-h-none sm:space-y-2 sm:overflow-visible">
            {activeTodos.map((todo, index) => {
              const isOverdue = !todo.completed && todo.date < today;
              const isDropTarget = dragOverId === todo.id && draggedId !== todo.id;

              return (
                <li
                  key={todo.id}
                  draggable
                  onDragStart={() => setDraggedId(todo.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== todo.id) setDragOverId(todo.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === todo.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    reorderTodos(draggedId, todo.id);
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={[
                    'group flex flex-col gap-1 rounded-xl border px-2 py-1.5 text-xs transition-all sm:gap-1.5 sm:px-2.5 sm:py-2 sm:text-sm',
                    todo.completed
                      ? 'border-line/50 bg-subtle/40 text-muted'
                      : isOverdue
                      ? 'border-terracotta/30 bg-terracotta/5 text-ink'
                      : 'border-line bg-paper/70 text-ink',
                    isDropTarget ? 'border-matcha ring-2 ring-matcha/25' : '',
                    draggedId === todo.id ? 'opacity-50' : '',
                  ].join(' ')}
                >
                  <div className="flex items-start gap-1.5 sm:gap-2">
                    <span
                      title="拖放排序"
                      className="mt-1 hidden cursor-grab text-muted/50 hover:text-muted sm:inline-block"
                    >
                      <GripVertical size={13} strokeWidth={1.75} />
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleTodo(todo.id)}
                      aria-label={todo.completed ? '標記為未完成' : '標記為已完成'}
                      className={`mt-0.5 shrink-0 transition-transform ${
                        justPoppedId === todo.id ? 'animate-check-pop' : ''
                      }`}
                    >
                      {todo.completed ? (
                        <CheckCircle2 size={16} strokeWidth={1.75} className="text-sage" />
                      ) : (
                        <Circle
                          size={16}
                          strokeWidth={1.75}
                          className="text-muted hover:text-matcha"
                        />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <InlineEditable
                        value={todo.text}
                        onSave={(val) => handleEditTodo(todo.id, val)}
                        showIcon={false}
                        maxLength={120}
                        className={`w-full px-0 py-0 text-xs sm:text-sm ${
                          todo.completed ? 'line-through opacity-75' : ''
                        }`}
                        inputClassName="w-full text-xs"
                      />
                    </div>

                    {/* Row Actions */}
                    <div className="flex shrink-0 items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveTodoByStep(todo.id, -1)}
                        aria-label="上移"
                        className="hidden rounded p-1 text-muted hover:bg-subtle hover:text-ink disabled:opacity-25 sm:inline-flex"
                      >
                        <ArrowUp size={12} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        disabled={index === activeTodos.length - 1}
                        onClick={() => moveTodoByStep(todo.id, 1)}
                        aria-label="下移"
                        className="hidden rounded p-1 text-muted hover:bg-subtle hover:text-ink disabled:opacity-25 sm:inline-flex"
                      >
                        <ArrowDown size={12} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchiveTodo(todo.id)}
                        aria-label="歸檔待辦"
                        title="溫和歸檔"
                        className="rounded p-1 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <Archive size={12} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTodo(todo.id)}
                        aria-label="刪除待辦"
                        title="刪除"
                        className="rounded p-1 text-muted hover:bg-subtle hover:text-terracotta"
                      >
                        <Trash2 size={12} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {/* Forgiving Overdue Strip */}
                  {isOverdue && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pl-5 pt-0.5 sm:pl-6">
                      <span className="tabular-nums inline-flex items-center gap-1 text-[10px] text-terracotta sm:text-[11px]">
                        <Clock size={10} strokeWidth={1.75} />
                        原定 {todo.date.slice(5)}，唔使急
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handlePostponeTodo(todo.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-terracotta/15 px-2 py-0.5 text-[10px] font-medium text-terracotta transition-colors hover:bg-terracotta/25 sm:px-2.5 sm:text-[11px]"
                        >
                          <CalendarArrowUp size={10} strokeWidth={1.75} />
                          順延今日
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveTodo(todo.id)}
                          className="rounded-full bg-subtle px-2 py-0.5 text-[10px] text-muted hover:text-ink sm:text-[11px]"
                        >
                          歸檔
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
            {activeTodos.length === 0 && (
              <li className="py-3 text-center text-[11px] text-muted sm:py-4 sm:text-xs">
                今日待辦清單清空，留白俾自己唞唞。
              </li>
            )}
          </ul>
        </BentoCard>

        {/* Tomorrow's Expectations */}
        <BentoCard
          noPad
          className="order-3 col-span-1 flex flex-col p-2.5 sm:p-4 lg:p-5"
        >
          <div className="flex items-center justify-between gap-1 border-b border-line/70 pb-2 sm:pb-3">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <Sunrise size={15} strokeWidth={1.75} className="shrink-0 text-terracotta" />
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-ink sm:text-sm">明日期待</h3>
                <p className="hidden text-[11px] text-muted sm:block">To Expect</p>
              </div>
            </div>
            <span className="tabular-nums shrink-0 text-[10px] text-muted sm:text-xs">
              {formatChineseDate(tomorrow).split(' ')[0]}
            </span>
          </div>

          <form onSubmit={handleAddExpectation} className="mt-2 flex gap-1 sm:mt-3 sm:gap-1.5">
            <input
              type="text"
              value={newExpText}
              onChange={(e) => setNewExpText(e.target.value)}
              placeholder="值得期待..."
              className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-2 py-1 text-[11px] text-ink outline-none focus:border-matcha sm:px-3 sm:py-1.5 sm:text-xs"
            />
            <button
              type="submit"
              disabled={!newExpText.trim()}
              aria-label="新增明日期待"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-subtle px-2 text-ink transition-colors hover:bg-matcha hover:text-paper disabled:opacity-40 sm:px-2.5"
            >
              <Plus size={13} strokeWidth={2} />
            </button>
          </form>

          <ul className="mt-2 max-h-40 flex-1 space-y-1.5 overflow-y-auto pr-0.5 sm:mt-3 sm:max-h-none sm:space-y-2 sm:overflow-visible">
            {upcomingExpectations.map((exp) => (
              <li
                key={exp.id}
                className="group flex items-start justify-between gap-1.5 rounded-xl bg-paper/70 px-2 py-1.5 text-xs leading-snug text-ink sm:gap-2 sm:px-3 sm:py-2 sm:text-sm"
              >
                <div className="min-w-0 flex-1">
                  <InlineEditable
                    value={exp.text}
                    onSave={(val) => handleEditExpectation(exp.id, val)}
                    showIcon={false}
                    maxLength={120}
                    className="w-full px-0 py-0 text-xs sm:text-sm"
                    inputClassName="w-full text-xs"
                  />
                  <span className="tabular-nums mt-0.5 hidden text-[10px] text-muted sm:block">
                    預計：{formatChineseDate(exp.targetDate)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteExpectation(exp.id)}
                  aria-label="刪除期待"
                  className="hidden rounded-lg p-1 text-muted opacity-0 transition-opacity hover:bg-subtle hover:text-terracotta group-hover:opacity-100 focus:opacity-100 sm:inline-flex"
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                </button>
              </li>
            ))}
            {upcomingExpectations.length === 0 && (
              <li className="py-3 text-center text-[11px] text-muted sm:py-4 sm:text-xs">
                為聽日留一件期待小事。
              </li>
            )}
          </ul>
        </BentoCard>
      </div>

      {/* Bottom Half: 8 Module Bento Summary Cards */}
      <div>
        <div className="mb-2.5 flex items-center justify-between sm:mb-3">
          <h3 className="text-xs font-semibold text-ink sm:text-sm">
            生活各面相概覽（點擊卡片跳轉）
          </h3>
          <span className="text-[11px] text-muted sm:text-xs">8 個核心模組即時摘要</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4 xl:gap-4">
          {summaryCards.map(({ module, kpi, kpiLabel, detail, tone }) => (
            <BentoCard
              key={module.id}
              onClick={() => navigate(module.hash)}
              noPad
              className="group flex flex-col justify-between p-3 sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-subtle text-matcha sm:h-8 sm:w-8">
                      <ModuleIcon name={module.iconName} size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-ink sm:text-sm">
                        {module.titleZh}
                      </div>
                      <div className="truncate text-[9px] text-muted sm:text-[10px]">
                        {module.titleEn}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight
                    size={15}
                    strokeWidth={1.75}
                    className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-matcha"
                  />
                </div>

                <div className="mt-2.5 sm:mt-4">
                  <div className="tabular-nums text-base font-semibold tracking-tight text-ink sm:text-xl">
                    {kpi}
                  </div>
                  <div className="mt-0.5">
                    <Badge tone={tone}>{kpiLabel}</Badge>
                  </div>
                </div>
              </div>

              <p className="mt-2 line-clamp-2 border-t border-line/60 pt-2 text-[11px] leading-relaxed text-muted sm:mt-3 sm:pt-2.5 sm:text-xs">
                {detail}
              </p>
            </BentoCard>
          ))}
        </div>
      </div>
    </div>
  );
}
