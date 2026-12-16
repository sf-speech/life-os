import { useEffect, useState } from 'react';
import {
  Archive,
  CalendarArrowUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Plus,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import {
  addDays,
  formatChineseDate,
  formatDayMonth,
  getLocalDateStr,
  getLocalISOString,
  getWeekDates,
  getWeekStartMonday,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { Badge } from '../ui/Badge';

const CHALLENGE_CYCLE = ['none', 'success', 'missed', 'rest'];

export function WeeklyReviewModal() {
  const {
    data,
    updateData,
    mutateWithUndo,
    isWeeklyReviewOpen,
    setIsWeeklyReviewOpen,
  } = useLifeOS();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [newAccText, setNewAccText] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [nextWeekTheme, setNextWeekTheme] = useState('');

  const today = getLocalDateStr();
  const weekStart = getWeekStartMonday(today);
  const nextWeekStart = addDays(weekStart, 7);
  const weekDates = getWeekDates(weekStart);
  const weekDateSet = new Set(weekDates.map((d) => d.dateStr));

  useEffect(() => {
    if (!isWeeklyReviewOpen) return;
    const existingReview = data.focus.weeklyReviews.find(
      (r) => r.weekStart === weekStart
    );
    setReviewNote(existingReview?.note || '');
    setNextWeekTheme(
      data.rhythms.weeklyChallenges[nextWeekStart]?.theme || ''
    );
  }, [isWeeklyReviewOpen, weekStart, nextWeekStart, data.focus.weeklyReviews, data.rhythms.weeklyChallenges]);

  if (!isWeeklyReviewOpen) return null;

  const completedTodos = data.focus.todos.filter((t) => t.completed && !t.archived);
  const weekAccomplishments = data.focus.accomplishments.filter((a) =>
    weekDateSet.has(a.date)
  );
  const weekHighlights = data.highlights.items.filter((h) =>
    weekDateSet.has(h.date)
  );
  const pendingTodos = data.focus.todos.filter((t) => !t.completed && !t.archived);
  const currentChallenge = data.rhythms.weeklyChallenges[weekStart] || {
    weekStart,
    theme: '',
    days: { mon: 'none', tue: 'none', wed: 'none', thu: 'none', fri: 'none', sat: 'none', sun: 'none' },
    settled: false,
  };

  const closeAndReset = () => {
    setIsWeeklyReviewOpen(false);
    setStep(1);
    setNewAccText('');
  };

  const handleAddAccomplishment = (e) => {
    e.preventDefault();
    const trimmed = newAccText.trim();
    if (!trimmed) return;
    updateData((prev) => ({
      ...prev,
      focus: {
        ...prev.focus,
        accomplishments: [
          {
            id: createId('acc'),
            date: today,
            text: trimmed,
            createdAt: getLocalISOString(),
          },
          ...prev.focus.accomplishments,
        ],
      },
    }));
    setNewAccText('');
  };

  const handleCycleChallengeDay = (dayKey) => {
    const cur = currentChallenge.days?.[dayKey] || 'none';
    const next = CHALLENGE_CYCLE[(CHALLENGE_CYCLE.indexOf(cur) + 1) % CHALLENGE_CYCLE.length];
    updateData((prev) => {
      const existing = prev.rhythms.weeklyChallenges[weekStart] || currentChallenge;
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          weeklyChallenges: {
            ...prev.rhythms.weeklyChallenges,
            [weekStart]: {
              ...existing,
              days: { ...(existing.days || {}), [dayKey]: next },
            },
          },
        },
      };
    });
  };

  const handleUpdateChallengeTheme = (val) => {
    updateData((prev) => {
      const existing = prev.rhythms.weeklyChallenges[weekStart] || currentChallenge;
      return {
        ...prev,
        rhythms: {
          ...prev.rhythms,
          weeklyChallenges: {
            ...prev.rhythms.weeklyChallenges,
            [weekStart]: {
              ...existing,
              theme: val,
            },
          },
        },
      };
    });
  };

  const handlePostponeTodo = (todoId, targetDate, label) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          todos: prev.focus.todos.map((t) =>
            t.id === todoId ? { ...t, date: targetDate } : t
          ),
        },
      }),
      `已將待辦順延至${label}`
    );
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
      '已歸檔未完成待辦'
    );
  };

  const handleBatchPostpone = (targetDate, label) => {
    if (pendingTodos.length === 0) return;
    const pendingIds = new Set(pendingTodos.map((t) => t.id));
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          todos: prev.focus.todos.map((t) =>
            pendingIds.has(t.id) ? { ...t, date: targetDate } : t
          ),
        },
      }),
      `已批量將 ${pendingTodos.length} 項待辦順延至${label}`
    );
  };

  const handleBatchArchive = () => {
    if (pendingTodos.length === 0) return;
    const pendingIds = new Set(pendingTodos.map((t) => t.id));
    mutateWithUndo(
      (prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          todos: prev.focus.todos.map((t) =>
            pendingIds.has(t.id) ? { ...t, archived: true } : t
          ),
        },
      }),
      `已批量歸檔 ${pendingTodos.length} 項待辦`
    );
  };

  const handleCompleteReview = () => {
    const nowIso = getLocalISOString();
    const trimmedNote = reviewNote.trim();
    const trimmedNextTheme = nextWeekTheme.trim();

    updateData((prev) => {
      const existingChallenge = prev.rhythms.weeklyChallenges[weekStart] || currentChallenge;
      const nextChallenges = {
        ...prev.rhythms.weeklyChallenges,
        [weekStart]: {
          ...existingChallenge,
          settled: true,
        },
      };

      if (trimmedNextTheme) {
        const existingNext = prev.rhythms.weeklyChallenges[nextWeekStart] || {
          weekStart: nextWeekStart,
          theme: trimmedNextTheme,
          days: { mon: 'none', tue: 'none', wed: 'none', thu: 'none', fri: 'none', sat: 'none', sun: 'none' },
          settled: false,
        };
        nextChallenges[nextWeekStart] = {
          ...existingNext,
          theme: trimmedNextTheme,
        };
      }

      const otherReviews = prev.focus.weeklyReviews.filter(
        (r) => r.weekStart !== weekStart
      );

      return {
        ...prev,
        focus: {
          ...prev.focus,
          weeklyReviews: [
            {
              weekStart,
              completedAt: nowIso,
              note: trimmedNote,
            },
            ...otherReviews,
          ],
        },
        rhythms: {
          ...prev.rhythms,
          weeklyChallenges: nextChallenges,
        },
      };
    });

    closeAndReset();
    showToast({
      message: '已完成本週快速覆盤，新嘅一週輕裝出發！',
      tone: 'success',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]" onClick={closeAndReset} />
      <div className="animate-fade-in relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-card p-6 shadow-float">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-line pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-ink">每週快速覆盤</h2>
              <Badge tone="matcha" className="tabular-nums">
                Step {step} / 3
              </Badge>
            </div>
            <p className="tabular-nums mt-0.5 text-xs text-muted">
              本週週期：{formatChineseDate(weekDates[0].dateStr)} — {formatChineseDate(weekDates[6].dateStr)}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="關閉覆盤"
            className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* Step Content */}
        <div className="mt-5 space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CheckCircle2 size={17} strokeWidth={1.75} className="text-sage" />
                <span>步驟一：肯定本週完成嘅事（先睇見進展）</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-line bg-paper p-3">
                  <div className="tabular-nums text-xl font-semibold text-sage">
                    {completedTodos.length}
                  </div>
                  <div className="text-[11px] text-muted">已完成待辦</div>
                </div>
                <div className="rounded-xl border border-line bg-paper p-3">
                  <div className="tabular-nums text-xl font-semibold text-matcha">
                    {weekAccomplishments.length}
                  </div>
                  <div className="text-[11px] text-muted">本週成就</div>
                </div>
                <div className="rounded-xl border border-line bg-paper p-3">
                  <div className="tabular-nums text-xl font-semibold text-terracotta">
                    {weekHighlights.length}
                  </div>
                  <div className="text-[11px] text-muted">本週高光</div>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-line bg-paper/70 p-3.5">
                <p className="text-xs font-medium text-muted">本週成就與里程碑</p>
                {weekAccomplishments.map((item) => (
                  <div key={item.id} className="flex items-start gap-2 text-sm text-ink">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                    <span>{item.text}</span>
                  </div>
                ))}
                {weekAccomplishments.length === 0 && (
                  <p className="text-xs text-muted">
                    本週仲未記低成就，有咩做得不錯嘅小事可以即刻補寫！
                  </p>
                )}

                <form onSubmit={handleAddAccomplishment} className="mt-2 flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newAccText}
                    onChange={(e) => setNewAccText(e.target.value)}
                    placeholder="補記一項本週做得不錯嘅事..."
                    className="flex-1 rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                  />
                  <button
                    type="submit"
                    disabled={!newAccText.trim()}
                    className="inline-flex items-center gap-1 rounded-xl bg-matcha px-3 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                  >
                    <Plus size={13} strokeWidth={2} />
                    補記
                  </button>
                </form>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Target size={17} strokeWidth={1.75} className="text-matcha" />
                  <span>步驟二：結算本週主題挑戰＆設定下週</span>
                </div>
                {currentChallenge.settled && <Badge tone="sage">已結算</Badge>}
              </div>

              <div className="rounded-2xl border border-line bg-paper p-4">
                <label className="text-xs font-medium text-muted">
                  本週焦點主題（可直接修改，點擊圓點補打）
                </label>
                <input
                  type="text"
                  value={currentChallenge.theme || ''}
                  onChange={(e) => handleUpdateChallengeTheme(e.target.value)}
                  placeholder="輸入本週主題挑戰..."
                  className="mt-1.5 w-full rounded-xl border border-line bg-card px-3 py-2 text-sm font-medium text-ink outline-none focus:border-matcha"
                />

                <div className="mt-4 grid grid-cols-7 gap-2">
                  {weekDates.map((d) => {
                    const state = currentChallenge.days?.[d.key] || 'none';
                    const dotClass =
                      state === 'success'
                        ? 'bg-sage text-paper border-sage'
                        : state === 'rest'
                        ? 'bg-mist/20 text-mist border-mist/50'
                        : state === 'missed'
                        ? 'bg-terracotta/20 text-terracotta border-terracotta/40'
                        : 'bg-card text-muted border-line';
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => handleCycleChallengeDay(d.key)}
                        title={`${d.dateStr} · 點擊切換：成功 / 未達成 / 休息 / 空白`}
                        className="flex flex-col items-center gap-1"
                      >
                        <div className="flex flex-col items-center leading-tight">
                          <span className="text-[11px] font-medium text-muted">週{d.label}</span>
                          <span className="tabular-nums text-[10px] text-muted/85">
                            {formatDayMonth(d.dateStr)}
                          </span>
                        </div>
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-transform active:scale-90 ${dotClass}`}
                        >
                          {state === 'success' ? (
                            <Check size={14} strokeWidth={2.2} />
                          ) : state === 'rest' ? (
                            <Coffee size={13} strokeWidth={1.75} />
                          ) : state === 'missed' ? (
                            '—'
                          ) : (
                            '·'
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-muted">本週小結（選填）</label>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="今個星期節奏點樣？"
                    className="mt-1 w-full resize-none rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted">下週主題挑戰（選填）</label>
                  <textarea
                    rows={2}
                    value={nextWeekTheme}
                    onChange={(e) => setNextWeekTheme(e.target.value)}
                    placeholder="例如：每日午後散步 15 分鐘"
                    className="mt-1 w-full resize-none rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Sparkles size={17} strokeWidth={1.75} className="text-terracotta" />
                  <span>步驟三：整理未完成待辦（零壓力處理）</span>
                </div>

                {pendingTodos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleBatchPostpone(today, '今日')}
                      className="rounded-lg border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-ink hover:border-matcha"
                    >
                      全部順延今日
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchPostpone(nextWeekStart, '下週一')}
                      className="rounded-lg border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-ink hover:border-matcha"
                    >
                      全部順延下週一
                    </button>
                    <button
                      type="button"
                      onClick={handleBatchArchive}
                      className="rounded-lg border border-terracotta/30 bg-terracotta/10 px-2.5 py-1 text-[11px] font-medium text-terracotta hover:bg-terracotta/20"
                    >
                      全部歸檔
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-2xl border border-line bg-paper p-3.5">
                {pendingTodos.length > 0 ? (
                  pendingTodos.map((todo) => (
                    <div
                      key={todo.id}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-line/70 bg-card px-3 py-2.5 text-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-ink">{todo.text}</div>
                        <span className="tabular-nums text-[11px] text-muted">
                          {todo.date < today
                            ? `原定 ${todo.date.slice(5)}`
                            : todo.date === today
                            ? '今日待辦'
                            : `排期 ${todo.date.slice(5)}`}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePostponeTodo(todo.id, today, '今日')}
                          title="順延至今日"
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink hover:border-matcha"
                        >
                          <CalendarArrowUp size={12} strokeWidth={1.75} />
                          今日
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePostponeTodo(todo.id, nextWeekStart, '下週一')}
                          title="順延至下週一"
                          className="rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink hover:border-matcha"
                        >
                          下週一
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveTodo(todo.id)}
                          title="溫和歸檔"
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-muted hover:border-terracotta/40 hover:text-terracotta"
                        >
                          <Archive size={12} strokeWidth={1.75} />
                          歸檔
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-4 text-center text-sm text-muted">
                    所有待辦都已經清清爽爽，可以安心休息！
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-medium text-ink disabled:opacity-40"
          >
            <ChevronLeft size={14} strokeWidth={1.75} />
            上一步
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="inline-flex items-center gap-1 rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
            >
              下一步
              <ChevronRight size={14} strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteReview}
              className="rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
            >
              完成本週覆盤
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
