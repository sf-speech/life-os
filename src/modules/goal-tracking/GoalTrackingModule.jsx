import { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Flame,
  History,
  Mountain,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import {
  addDays,
  formatChineseDate,
  formatDayMonth,
  formatMonthLabel,
  getLocalDateStr,
  getLocalISOString,
  getLocalMonthStr,
  getLocalYear,
  getWeekDates,
  getWeekStartMonday,
  shiftMonth,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { InlineEditable } from '../../components/ui/InlineEditable';
import { HabitFormModal } from './HabitFormModal';

const CHALLENGE_CYCLE = ['none', 'success', 'missed', 'rest'];

export function GoalTrackingModule() {
  const { data, updateData, mutateWithUndo, openBookReview } = useLifeOS();
  const { showToast } = useToast();

  const today = getLocalDateStr();
  const curMonth = getLocalMonthStr();
  const prevMonth = shiftMonth(curMonth, -1);
  const defaultWeekStart = getWeekStartMonday(today);

  const [goalsExpanded, setGoalsExpanded] = useState(true);
  const [selectedWeekStart, setSelectedWeekStart] = useState(defaultWeekStart);
  const [addingGoal, setAddingGoal] = useState(false);
  const [goalCat, setGoalCat] = useState('健康');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalProgress, setGoalProgress] = useState(0);

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);

  // Timed check-in inline popover per habit
  const [timedOpenId, setTimedOpenId] = useState(null);
  const [timedMinutes, setTimedMinutes] = useState('30');
  const [timedBookId, setTimedBookId] = useState('');
  const [timedNote, setTimedNote] = useState('');

  // History log collapse per habit
  const [logsOpenId, setLogsOpenId] = useState(null);
  const [popKey, setPopKey] = useState(null);

  const weekDates = getWeekDates(selectedWeekStart);
  const currentChallenge = data.rhythms.weeklyChallenges[selectedWeekStart] || {
    weekStart: selectedWeekStart,
    theme: '',
    days: { mon: 'none', tue: 'none', wed: 'none', thu: 'none', fri: 'none', sat: 'none', sun: 'none' },
    settled: false,
  };

  const activeHabits = data.rhythms.habits.filter((h) => !h.archived);
  const bookTitleById = Object.fromEntries(
    data.library.books.map((b) => [b.id, b.title])
  );

  // === Ultimate & Yearly Goals ===
  const handleSaveUltimateGoal = (val) => {
    updateData((prev) => ({
      ...prev,
      rhythms: { ...prev.rhythms, ultimateGoal: val },
    }));
  };

  const handleAddYearlyGoal = (e) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      rhythms: {
        ...prev.rhythms,
        yearlyGoals: [
          ...prev.rhythms.yearlyGoals,
          {
            id: createId('yg'),
            year: getLocalYear(),
            category: goalCat.trim() || '個人',
            title: goalTitle.trim(),
            status: 'in_progress',
            progress: Number(goalProgress) || 0,
          },
        ],
      },
    }));
    setGoalTitle('');
    setGoalProgress(0);
    setAddingGoal(false);
  };

  const handleUpdateYearlyGoal = (goalId, patch) => {
    updateData((prev) => ({
      ...prev,
      rhythms: {
        ...prev.rhythms,
        yearlyGoals: prev.rhythms.yearlyGoals.map((g) =>
          g.id === goalId ? { ...g, ...patch } : g
        ),
      },
    }));
  };

  const handleDeleteYearlyGoal = (goalId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        rhythms: {
          ...prev.rhythms,
          yearlyGoals: prev.rhythms.yearlyGoals.filter((g) => g.id !== goalId),
        },
      }),
      '已刪除年度目標'
    );
  };

  const goalsByCategory = data.rhythms.yearlyGoals.reduce((acc, goal) => {
    const cat = goal.category || '其他';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(goal);
    return acc;
  }, {});

  // === Weekly Challenge ===
  const handleSaveChallengeTheme = (val) => {
    updateData((prev) => {
      const existing = prev.rhythms.weeklyChallenges[selectedWeekStart] || currentChallenge;
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          weeklyChallenges: {
            ...prev.rhythms.weeklyChallenges,
            [selectedWeekStart]: {
              ...existing,
              theme: val,
            },
          },
        },
      };
    });
  };

  const handleCycleChallengeDay = (dayKey) => {
    setPopKey(`ch_${dayKey}`);
    setTimeout(() => setPopKey((c) => (c === `ch_${dayKey}` ? null : c)), 260);

    const cur = currentChallenge.days?.[dayKey] || 'none';
    const next = CHALLENGE_CYCLE[(CHALLENGE_CYCLE.indexOf(cur) + 1) % CHALLENGE_CYCLE.length];

    updateData((prev) => {
      const existing = prev.rhythms.weeklyChallenges[selectedWeekStart] || currentChallenge;
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          weeklyChallenges: {
            ...prev.rhythms.weeklyChallenges,
            [selectedWeekStart]: {
              ...existing,
              days: { ...(existing.days || {}), [dayKey]: next },
            },
          },
        },
      };
    });
  };

  // === Habit CRUD & Check-ins ===
  const handleSaveHabit = (payload) => {
    if (editingHabit) {
      updateData((prev) => ({
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habits: prev.rhythms.habits.map((h) =>
            h.id === editingHabit.id ? { ...h, ...payload } : h
          ),
        },
      }));
      showToast({ message: `已更新習慣「${payload.name}」`, tone: 'success' });
    } else {
      updateData((prev) => ({
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habits: [
            ...prev.rhythms.habits,
            {
              id: createId('hab'),
              ...payload,
              archived: false,
              createdAt: getLocalISOString(),
            },
          ],
        },
      }));
      showToast({ message: `已新增習慣「${payload.name}」`, tone: 'success' });
    }
    setEditingHabit(null);
  };

  const handleDeleteHabit = (habit) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habits: prev.rhythms.habits.filter((h) => h.id !== habit.id),
        },
      }),
      `已刪除習慣「${habit.name}」`
    );
  };

  const toggleTodayCountOrRest = (habit, targetStatus) => {
    setPopKey(`hab_${habit.id}_${targetStatus}`);
    setTimeout(() => setPopKey(null), 260);

    updateData((prev) => {
      const existingToday = prev.rhythms.habitLogs.find(
        (l) => l.habitId === habit.id && l.date === today
      );
      if (existingToday && existingToday.status === targetStatus) {
        return {
          ...prev,
          rhythms: {
            ...prev.rhythms,
            habitLogs: prev.rhythms.habitLogs.filter((l) => l.id !== existingToday.id),
          },
        };
      }
      if (existingToday) {
        return {
          ...prev,
          rhythms: {
            ...prev.rhythms,
            habitLogs: prev.rhythms.habitLogs.map((l) =>
              l.id === existingToday.id
                ? {
                    ...l,
                    status: targetStatus,
                    durationMinutes: targetStatus === 'rest' ? 0 : l.durationMinutes,
                  }
                : l
            ),
          },
        };
      }
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habitLogs: [
            {
              id: createId('hlog'),
              habitId: habit.id,
              date: today,
              status: targetStatus,
              durationMinutes: 0,
              bookId: null,
              note: '',
            },
            ...prev.rhythms.habitLogs,
          ],
        },
      };
    });
  };

  const openTimedCheckin = (habit) => {
    if (timedOpenId === habit.id) {
      setTimedOpenId(null);
      return;
    }
    const existing = data.rhythms.habitLogs.find(
      (l) => l.habitId === habit.id && l.date === today
    );
    const defaultBook =
      existing?.bookId ||
      data.library.books.find((b) => b.status === 'reading')?.id ||
      data.library.books[0]?.id ||
      '';
    setTimedMinutes(String(existing?.durationMinutes > 0 ? existing.durationMinutes : 30));
    setTimedBookId(habit.linkToBooks ? defaultBook : '');
    setTimedNote(existing?.note || '');
    setTimedOpenId(habit.id);
  };

  const submitTimedCheckin = (e, habit) => {
    e.preventDefault();
    const mins = Math.max(1, Number(timedMinutes) || 0);
    setPopKey(`hab_${habit.id}_done`);
    setTimeout(() => setPopKey(null), 260);

    updateData((prev) => {
      const existing = prev.rhythms.habitLogs.find(
        (l) => l.habitId === habit.id && l.date === today
      );
      if (existing) {
        return {
          ...prev,
          rhythms: {
            ...prev.rhythms,
            habitLogs: prev.rhythms.habitLogs.map((l) =>
              l.id === existing.id
                ? {
                    ...l,
                    status: 'done',
                    durationMinutes: mins,
                    bookId: habit.linkToBooks ? timedBookId || null : null,
                    note: timedNote.trim(),
                  }
                : l
            ),
          },
        };
      }
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habitLogs: [
            {
              id: createId('hlog'),
              habitId: habit.id,
              date: today,
              status: 'done',
              durationMinutes: mins,
              bookId: habit.linkToBooks ? timedBookId || null : null,
              note: timedNote.trim(),
            },
            ...prev.rhythms.habitLogs,
          ],
        },
      };
    });

    setTimedOpenId(null);
    showToast({
      message: `已記錄「${habit.name}」${mins} 分鐘`,
      tone: 'success',
    });
  };

  const handleDeleteLog = (logId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        rhythms: {
          ...prev.rhythms,
          habitLogs: prev.rhythms.habitLogs.filter((l) => l.id !== logId),
        },
      }),
      '已移除該筆打卡紀錄'
    );
  };

  const computeHabitStats = (habit) => {
    const logs = data.rhythms.habitLogs.filter((l) => l.habitId === habit.id);
    const curLogs = logs
      .filter((l) => l.date.startsWith(curMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
    const prevLogs = logs.filter((l) => l.date.startsWith(prevMonth));

    const curDoneDays = curLogs.filter((l) => l.status === 'done').length;
    const curRestDays = curLogs.filter((l) => l.status === 'rest').length;
    const prevDoneDays = prevLogs.filter((l) => l.status === 'done').length;

    const curMinutes = curLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0);
    const prevMinutes = prevLogs.reduce((s, l) => s + (l.durationMinutes || 0), 0);

    const linkedBookIds = Array.from(
      new Set(curLogs.filter((l) => l.bookId && bookTitleById[l.bookId]).map((l) => l.bookId))
    );

    const todayLog = logs.find((l) => l.date === today);

    return {
      curLogs,
      curDoneDays,
      curRestDays,
      prevDoneDays,
      curMinutes,
      prevMinutes,
      dayDelta: curDoneDays - prevDoneDays,
      minuteDelta: curMinutes - prevMinutes,
      linkedBookIds,
      todayLog,
    };
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            02 · Goal Tracking
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            目標追蹤
          </h2>
        </div>
        <div className="tabular-nums text-xs text-muted">
          統計對比：{formatMonthLabel(curMonth)} vs {formatMonthLabel(prevMonth)}
        </div>
      </div>

      {/* Top Collapsible: Ultimate Goal & Yearly Goals */}
      <BentoCard>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setGoalsExpanded((v) => !v)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-matcha/15 text-matcha">
              <Mountain size={17} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">終極北極星與年度目標</h3>
              <p className="truncate text-xs text-muted">
                {data.rhythms.ultimateGoal || '點擊右側展開並寫低你嘅長期方向'}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setGoalsExpanded(true);
                setAddingGoal((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-matcha"
            >
              <Plus size={13} strokeWidth={2} />
              年度目標
            </button>
            <button
              type="button"
              onClick={() => setGoalsExpanded((v) => !v)}
              aria-label="展開或摺疊目標"
              className="rounded-lg p-1.5 text-muted hover:bg-subtle"
            >
              {goalsExpanded ? (
                <ChevronUp size={17} strokeWidth={1.75} />
              ) : (
                <ChevronDown size={17} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {goalsExpanded && (
          <div className="mt-4 space-y-4 border-t border-line/70 pt-4">
            <div className="rounded-xl bg-paper/80 px-4 py-3">
              <span className="text-[11px] font-medium text-muted">
                終極目標（Ultimate Goal・點擊即時編輯）
              </span>
              <div className="mt-1">
                <InlineEditable
                  value={data.rhythms.ultimateGoal}
                  onSave={handleSaveUltimateGoal}
                  placeholder="寫低你最想活出嘅生活狀態..."
                  maxLength={120}
                  className="w-full px-0 text-sm font-medium"
                  inputClassName="w-full text-sm"
                />
              </div>
            </div>

            {addingGoal && (
              <form
                onSubmit={handleAddYearlyGoal}
                className="grid gap-2.5 rounded-xl border border-matcha/40 bg-paper p-3.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={goalCat}
                  onChange={(e) => setGoalCat(e.target.value)}
                  placeholder="範疇（如 健康）"
                  className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-3"
                />
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="年度目標內容..."
                  autoFocus
                  className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-6"
                />
                <div className="flex items-center gap-2 sm:col-span-3">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={goalProgress}
                    onChange={(e) => setGoalProgress(e.target.value)}
                    className="tabular-nums w-16 rounded-xl border border-line bg-card px-2 py-1.5 text-xs text-ink outline-none"
                  />
                  <span className="text-xs text-muted">%</span>
                  <button
                    type="submit"
                    disabled={!goalTitle.trim()}
                    className="flex-1 rounded-xl bg-matcha px-3 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                  >
                    新增
                  </button>
                </div>
              </form>
            )}

            {Object.keys(goalsByCategory).length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Object.entries(goalsByCategory).map(([category, goals]) => (
                  <div
                    key={category}
                    className="rounded-xl border border-line/80 bg-paper/50 p-3.5"
                  >
                    <Badge tone="neutral">{category}</Badge>
                    <div className="mt-2.5 space-y-3.5">
                      {goals.map((g) => (
                        <div key={g.id} className="group">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <InlineEditable
                              value={g.title}
                              onSave={(val) =>
                                val && handleUpdateYearlyGoal(g.id, { title: val })
                              }
                              showIcon={false}
                              maxLength={100}
                              className="min-w-0 flex-1 px-0 py-0 text-sm font-medium"
                              inputClassName="w-full text-xs"
                            />
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="tabular-nums text-xs font-semibold text-matcha">
                                {g.progress}%
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteYearlyGoal(g.id)}
                                aria-label="刪除目標"
                                className="rounded p-1 text-muted opacity-0 transition-opacity hover:text-terracotta group-hover:opacity-100 focus:opacity-100"
                              >
                                <Trash2 size={12} strokeWidth={1.75} />
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={g.progress}
                            aria-label={`${g.title} 進度`}
                            onChange={(e) =>
                              handleUpdateYearlyGoal(g.id, {
                                progress: Number(e.target.value),
                              })
                            }
                            className="mt-1.5 h-1.5 w-full cursor-pointer accent-matcha"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">暫無年度目標，點擊右上角「+ 年度目標」加入。</p>
            )}
          </div>
        )}
      </BentoCard>

      {/* Middle: Weekly Theme Challenge (Interactive Mon-Sun Dots + Week Switcher) */}
      <BentoCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame size={17} strokeWidth={1.75} className="text-terracotta" />
            <div>
              <h3 className="text-sm font-semibold text-ink">每週主題挑戰（點擊圓點打卡）</h3>
              <p className="tabular-nums text-[11px] text-muted">
                {formatChineseDate(weekDates[0].dateStr).split(' ')[0]} –{' '}
                {formatChineseDate(weekDates[6].dateStr).split(' ')[0]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden items-center gap-2 text-[11px] text-muted sm:flex">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-sage" /> 成功
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full border border-mist bg-mist/40" /> 休息
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-terracotta/30" /> 未達成
              </span>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper px-1.5 py-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSelectedWeekStart((w) => addDays(w, -7))}
                aria-label="上一週"
                className="rounded-lg p-1 text-muted hover:text-ink"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeekStart(defaultWeekStart)}
                className="px-1.5 text-[11px] font-medium text-ink hover:text-matcha"
              >
                本週
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeekStart((w) => addDays(w, 7))}
                aria-label="下一週"
                className="rounded-lg p-1 text-muted hover:text-ink"
              >
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <InlineEditable
            value={currentChallenge.theme}
            onSave={handleSaveChallengeTheme}
            placeholder="點擊設定今個星期嘅焦點主題..."
            maxLength={80}
            className="text-base font-medium"
            inputClassName="w-full max-w-lg text-sm"
          />

          <div className="mt-4 grid grid-cols-7 gap-2 sm:gap-3">
            {weekDates.map((d) => {
              const status = currentChallenge.days?.[d.key] || 'none';
              const isToday = d.dateStr === today;
              const badgeStyle =
                status === 'success'
                  ? 'bg-sage text-paper border-sage'
                  : status === 'rest'
                  ? 'bg-mist/20 text-mist border-mist/50'
                  : status === 'missed'
                  ? 'bg-terracotta/15 text-terracotta border-terracotta/40'
                  : 'bg-paper text-muted border-line hover:border-matcha/50';
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => handleCycleChallengeDay(d.key)}
                  title={`${d.dateStr} · 點擊循環：成功 → 未達成 → 休息 → 清空`}
                  className={[
                    'flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors sm:p-2',
                    isToday ? 'border-matcha/50 bg-matcha/5' : 'border-transparent hover:bg-subtle/40',
                  ].join(' ')}
                >
                  <div className="flex flex-col items-center leading-tight">
                    <span className="text-[11px] font-medium text-muted sm:text-xs">週{d.label}</span>
                    <span
                      className={[
                        'tabular-nums text-[10px]',
                        isToday ? 'font-semibold text-matcha' : 'text-muted/85',
                      ].join(' ')}
                    >
                      {formatDayMonth(d.dateStr)}
                    </span>
                  </div>
                  <span
                    className={[
                      'mt-0.5 flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold transition-transform active:scale-90',
                      badgeStyle,
                      popKey === `ch_${d.key}` ? 'animate-check-pop' : '',
                    ].join(' ')}
                  >
                    {status === 'success' ? (
                      <Check size={15} strokeWidth={2.2} />
                    ) : status === 'rest' ? (
                      <Coffee size={14} strokeWidth={1.75} />
                    ) : status === 'missed' ? (
                      '—'
                    ) : (
                      <span className="tabular-nums text-[10px]">{formatDayMonth(d.dateStr)}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </BentoCard>

      {/* Bottom: Habit Builders */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">習慣養成表（Habit Builders）</h3>
            <p className="text-xs text-muted">
              支持計時型（關聯共用書庫）與計次型，隨時可設為休息日
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingHabit(null);
              setHabitModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
          >
            <Plus size={14} strokeWidth={2} />
            新增習慣
          </button>
        </div>

        {activeHabits.length > 0 ? (
          <div className="bento-gap grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {activeHabits.map((habit) => {
              const st = computeHabitStats(habit);
              const primaryDelta = habit.type === 'timed' ? st.minuteDelta : st.dayDelta;
              const isDoneToday = st.todayLog?.status === 'done';
              const isRestToday = st.todayLog?.status === 'rest';

              return (
                <BentoCard key={habit.id} className="flex flex-col justify-between">
                  <div>
                    {/* Habit Header + Edit/Delete */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-semibold text-ink">{habit.name}</h4>
                          <Badge tone={habit.type === 'timed' ? 'mist' : 'matcha'}>
                            {habit.type === 'timed' ? '計時型' : '計次型'}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {isDoneToday
                            ? `今日已打卡${
                                st.todayLog.durationMinutes > 0
                                  ? `（${st.todayLog.durationMinutes} 分鐘）`
                                  : ''
                              }`
                            : isRestToday
                            ? '今日設為休息日（不計中斷）'
                            : '今日待打卡'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHabit(habit);
                            setHabitModalOpen(true);
                          }}
                          aria-label="編輯習慣"
                          className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
                        >
                          <Pencil size={13} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHabit(habit)}
                          aria-label="刪除習慣"
                          className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-terracotta"
                        >
                          <Trash2 size={13} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {/* Check-in Action Buttons */}
                    <div className="mt-3 flex gap-2">
                      {habit.type === 'count' ? (
                        <button
                          type="button"
                          onClick={() => toggleTodayCountOrRest(habit, 'done')}
                          className={[
                            'flex-1 rounded-xl border py-2 text-xs font-medium transition-all',
                            isDoneToday
                              ? 'border-sage bg-sage text-paper'
                              : 'border-matcha/40 bg-matcha/10 text-matcha hover:bg-matcha/20',
                            popKey === `hab_${habit.id}_done` ? 'animate-check-pop' : '',
                          ].join(' ')}
                        >
                          {isDoneToday ? '✓ 今日已完成' : '一鍵打卡完成'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openTimedCheckin(habit)}
                          className={[
                            'flex-1 rounded-xl border py-2 text-xs font-medium transition-all',
                            isDoneToday
                              ? 'border-sage bg-sage text-paper'
                              : 'border-matcha/40 bg-matcha/10 text-matcha hover:bg-matcha/20',
                            popKey === `hab_${habit.id}_done` ? 'animate-check-pop' : '',
                          ].join(' ')}
                        >
                          {isDoneToday
                            ? `✓ 已記 ${st.todayLog.durationMinutes} 分鐘（修改）`
                            : '記錄今日時間'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleTodayCountOrRest(habit, 'rest')}
                        title="休息日不會扣分或製造挫敗感"
                        className={[
                          'inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition-all',
                          isRestToday
                            ? 'border-mist bg-mist/20 text-mist'
                            : 'border-line bg-paper text-muted hover:text-ink',
                          popKey === `hab_${habit.id}_rest` ? 'animate-check-pop' : '',
                        ].join(' ')}
                      >
                        <Coffee size={13} strokeWidth={1.75} />
                        休息
                      </button>
                    </div>

                    {/* Inline Timed Check-in Drawer */}
                    {timedOpenId === habit.id && (
                      <form
                        onSubmit={(e) => submitTimedCheckin(e, habit)}
                        className="mt-3 space-y-2.5 rounded-xl border border-matcha/40 bg-paper p-3"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[15, 30, 45, 60].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setTimedMinutes(String(m))}
                              className={[
                                'tabular-nums rounded-lg border px-2 py-1 text-[11px]',
                                Number(timedMinutes) === m
                                  ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                                  : 'border-line bg-card text-muted',
                              ].join(' ')}
                            >
                              {m}分
                            </button>
                          ))}
                          <input
                            type="number"
                            min="1"
                            max="600"
                            value={timedMinutes}
                            onChange={(e) => setTimedMinutes(e.target.value)}
                            className="tabular-nums w-16 rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-matcha"
                          />
                          <span className="text-[11px] text-muted">分鐘</span>
                        </div>

                        {habit.linkToBooks && (
                          <div>
                            <label className="text-[11px] text-muted">
                              選擇閱讀書本（共用《日常洞察》書庫）
                            </label>
                            <select
                              value={timedBookId}
                              onChange={(e) => setTimedBookId(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                            >
                              <option value="">不指定書本</option>
                              {data.library.books.map((b) => (
                                <option key={b.id} value={b.id}>
                                  《{b.title}》
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <input
                          type="text"
                          value={timedNote}
                          onChange={(e) => setTimedNote(e.target.value)}
                          placeholder="簡短備註（選填）"
                          className="w-full rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                        />

                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTimedOpenId(null)}
                            className="rounded-lg px-2.5 py-1 text-xs text-muted hover:bg-subtle"
                          >
                            取消
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-matcha px-3 py-1 text-xs font-medium text-paper"
                          >
                            儲存打卡
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Current Month Metrics */}
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-paper p-3">
                        <div className="text-[11px] text-muted">本月完成天數</div>
                        <div className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                          {st.curDoneDays} 天
                        </div>
                      </div>
                      <div className="rounded-xl bg-paper p-3">
                        <div className="text-[11px] text-muted">
                          {habit.type === 'timed' ? '本月總時數' : '上月同期天數'}
                        </div>
                        <div className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                          {habit.type === 'timed'
                            ? `${st.curMinutes} 分鐘`
                            : `${st.prevDoneDays} 天`}
                        </div>
                      </div>
                    </div>

                    {/* Linked Books for reading habit */}
                    {habit.linkToBooks && st.linkedBookIds.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <BookOpen size={13} strokeWidth={1.75} className="text-mist" />
                        <span className="text-[11px] text-muted">本月共讀書目：</span>
                        {st.linkedBookIds.map((bId) => (
                          <button
                            key={bId}
                            type="button"
                            onClick={() => openBookReview(bId)}
                            className="rounded-md bg-mist/12 px-2 py-0.5 text-[11px] font-medium text-mist hover:bg-mist/20"
                          >
                            《{bookTitleById[bId]}》
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Month-over-month Comparison Footer + Monthly Log Toggle */}
                  <div className="mt-4 border-t border-line/60 pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setLogsOpenId((cur) => (cur === habit.id ? null : habit.id))
                        }
                        className="inline-flex items-center gap-1 text-muted hover:text-ink"
                      >
                        <History size={12} strokeWidth={1.75} />
                        <span>本月紀錄 ({st.curLogs.length})</span>
                      </button>

                      <span
                        className={[
                          'tabular-nums inline-flex items-center gap-1 font-medium',
                          primaryDelta >= 0 ? 'text-sage' : 'text-terracotta',
                        ].join(' ')}
                      >
                        {primaryDelta >= 0 ? (
                          <TrendingUp size={13} strokeWidth={1.75} />
                        ) : (
                          <TrendingDown size={13} strokeWidth={1.75} />
                        )}
                        上月對比{' '}
                        {habit.type === 'timed'
                          ? `${primaryDelta >= 0 ? '+' : ''}${primaryDelta} 分鐘`
                          : `${primaryDelta >= 0 ? '+' : ''}${primaryDelta} 天`}
                      </span>
                    </div>

                    {logsOpenId === habit.id && (
                      <div className="mt-2.5 max-h-36 space-y-1.5 overflow-y-auto rounded-xl bg-paper p-2.5">
                        {st.curLogs.map((log) => (
                          <div
                            key={log.id}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0 truncate text-ink">
                              <span className="tabular-nums text-muted">
                                {log.date.slice(5)}
                              </span>{' '}
                              {log.status === 'rest'
                                ? '休息日'
                                : log.durationMinutes > 0
                                ? `${log.durationMinutes}分`
                                : '已完成'}
                              {log.bookId && bookTitleById[log.bookId]
                                ? ` · 《${bookTitleById[log.bookId]}》`
                                : ''}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteLog(log.id)}
                              aria-label="刪除紀錄"
                              className="shrink-0 text-muted hover:text-terracotta"
                            >
                              <Trash2 size={11} strokeWidth={1.75} />
                            </button>
                          </div>
                        ))}
                        {st.curLogs.length === 0 && (
                          <p className="text-center text-[11px] text-muted">本月暫無打卡紀錄。</p>
                        )}
                      </div>
                    )}
                  </div>
                </BentoCard>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Mountain}
            title="未有習慣追蹤項目"
            description="點擊右上角「+ 新增習慣」，建立屬於自己嘅日常節奏。"
          />
        )}
      </div>

      <HabitFormModal
        open={habitModalOpen}
        initialHabit={editingHabit}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={handleSaveHabit}
      />
    </div>
  );
}
