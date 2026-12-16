import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { HIGHLIGHT_CATEGORIES, HIGHLIGHT_EMOJI_GROUPS } from '../../types/schema';
import {
  formatFullChineseDate,
  formatMonthLabel,
  getLocalDateStr,
  getLocalISOString,
  getLocalMonthStr,
  getMonthCalendarGrid,
  shiftMonth,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';

export function HighlightsModule() {
  const {
    data,
    updateData,
    mutateWithUndo,
    addCustomHighlightEmoji,
    removeCustomHighlightEmoji,
  } = useLifeOS();
  const { showToast } = useToast();

  const today = getLocalDateStr();
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'new_stuff'
  const [selectedMonth, setSelectedMonth] = useState(() => getLocalMonthStr());

  const highlightsByDate = useMemo(() => {
    const map = {};
    for (const item of data.highlights.items) {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    }
    return map;
  }, [data.highlights.items]);

  const [selectedDate, setSelectedDate] = useState(() => {
    const curMonthItem = data.highlights.items.find((i) =>
      i.date.startsWith(getLocalMonthStr())
    );
    return curMonthItem?.date || today;
  });

  // Editor state in detail panel
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [emoji, setEmoji] = useState('✨');
  const [emojiGroupId, setEmojiGroupId] = useState('nature');
  const [customEmojiInput, setCustomEmojiInput] = useState('');
  const [quickStampId, setQuickStampId] = useState(null);
  const [formDate, setFormDate] = useState(today);
  const [category, setCategory] = useState('play');
  const [isNewStuff, setIsNewStuff] = useState(false);
  const [personsText, setPersonsText] = useState('');
  const [description, setDescription] = useState('');
  const [emotion, setEmotion] = useState('');
  const [whatsSpecial, setWhatsSpecial] = useState('');

  const [year, month] = selectedMonth.split('-').map(Number);
  const calendarCells = useMemo(
    () => getMonthCalendarGrid(year, month),
    [year, month]
  );

  const selectedDayItems = highlightsByDate[selectedDate] || [];
  const newStuffItems = useMemo(
    () =>
      [...data.highlights.items]
        .filter((i) => i.isNewStuff)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.highlights.items]
  );

  const monthHighlightCount = data.highlights.items.filter((i) =>
    i.date.startsWith(selectedMonth)
  ).length;

  const companionSuggestions = useMemo(() => {
    const names = [];
    if (data.preferences.partnerName) names.push(data.preferences.partnerName);
    for (const f of data.social.friends) {
      if (f.name && !names.includes(f.name)) names.push(f.name);
    }
    return names;
  }, [data.preferences.partnerName, data.social.friends]);

  const openCreateForDate = (targetDate = selectedDate) => {
    setEditingId(null);
    setEmoji('☕');
    setFormDate(targetDate);
    setCategory('play');
    setIsNewStuff(false);
    setPersonsText('');
    setDescription('');
    setEmotion('');
    setWhatsSpecial('');
    setEditorOpen(true);
  };

  const openEditHighlight = (item) => {
    setEditingId(item.id);
    setEmoji(item.emoji || '✨');
    setFormDate(item.date || selectedDate);
    setCategory(item.category || 'play');
    setIsNewStuff(Boolean(item.isNewStuff));
    setPersonsText((item.persons || []).join(', '));
    setDescription(item.description || '');
    setEmotion(item.emotion || '');
    setWhatsSpecial(item.whatsSpecial || '');
    setEditorOpen(true);
  };

  const toggleCompanionChip = (name) => {
    const currentList = personsText
      .split(/[,，]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const nextList = currentList.includes(name)
      ? currentList.filter((n) => n !== name)
      : [...currentList, name];
    setPersonsText(nextList.join(', '));
  };

  const handleSaveHighlight = (e) => {
    e.preventDefault();
    if (!description.trim()) return;
    const persons = personsText
      .split(/[,，]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      date: formDate || selectedDate,
      emoji: emoji.trim() || '✨',
      category,
      isNewStuff,
      persons,
      description: description.trim(),
      emotion: emotion.trim(),
      whatsSpecial: whatsSpecial.trim(),
    };

    if (editingId) {
      updateData((prev) => ({
        ...prev,
        highlights: {
          ...prev.highlights,
          items: prev.highlights.items.map((h) =>
            h.id === editingId ? { ...h, ...payload } : h
          ),
        },
      }));
      showToast({ message: '已更新高光時刻', tone: 'success' });
    } else {
      updateData((prev) => ({
        ...prev,
        highlights: {
          ...prev.highlights,
          items: [
            {
              id: createId('hl'),
              ...payload,
              createdAt: getLocalISOString(),
            },
            ...prev.highlights.items,
          ],
        },
      }));
      showToast({ message: '已記錄呢個閃亮高光時刻！', tone: 'success' });
    }

    setSelectedDate(payload.date);
    setSelectedMonth(payload.date.slice(0, 7));
    setEditorOpen(false);
    setEditingId(null);
  };

  const handleDeleteHighlight = (item) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        highlights: {
          ...prev.highlights,
          items: prev.highlights.items.filter((h) => h.id !== item.id),
        },
      }),
      '已刪除高光時刻'
    );
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            06 · Highlights
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            高光時刻
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-line bg-card p-1">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all',
                viewMode === 'calendar'
                  ? 'bg-matcha text-paper shadow-card'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <CalendarIcon size={14} strokeWidth={1.75} />
              Emoji 心情月曆
            </button>
            <button
              type="button"
              onClick={() => setViewMode('new_stuff')}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all',
                viewMode === 'new_stuff'
                  ? 'bg-matcha text-paper shadow-card'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Sparkles size={14} strokeWidth={1.75} />
              人生新嘗試 ({newStuffItems.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setViewMode('calendar');
              openCreateForDate(selectedDate);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
          >
            <Plus size={14} strokeWidth={2} />
            記錄高光
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bento-gap grid grid-cols-1 lg:grid-cols-12">
          {/* Emoji Calendar */}
          <BentoCard className="lg:col-span-7">
            <div className="flex items-center justify-between border-b border-line/70 pb-3">
              <div>
                <h3 className="tabular-nums text-base font-semibold text-ink">
                  {formatMonthLabel(selectedMonth)}
                </h3>
                <p className="tabular-nums text-[11px] text-muted">
                  本月共記錄 {monthHighlightCount} 次閃亮瞬間・點擊任何日期新增或查看
                </p>
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  aria-label="上個月"
                  className="rounded-lg border border-line bg-paper p-1.5 text-muted hover:text-ink"
                >
                  <ChevronLeft size={15} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  aria-label="下個月"
                  className="rounded-lg border border-line bg-paper p-1.5 text-muted hover:text-ink"
                >
                  <ChevronRight size={15} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="mt-4 grid grid-cols-7 text-center text-xs font-medium text-muted">
              {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
                <div key={w} className="py-1.5">
                  {w}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                const dayItems = highlightsByDate[cell.dateStr] || [];
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === today;
                const hasHighlight = dayItems.length > 0;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      setEditorOpen(false);
                    }}
                    className={[
                      'flex min-h-[60px] flex-col items-center justify-between rounded-xl border p-1.5 transition-all sm:min-h-[68px]',
                      !cell.inCurrentMonth ? 'opacity-35' : '',
                      isSelected
                        ? 'border-matcha bg-matcha/10 ring-1 ring-matcha/30'
                        : hasHighlight
                        ? 'border-line bg-paper hover:border-matcha/40'
                        : 'border-transparent bg-transparent hover:bg-subtle/50',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'tabular-nums text-[11px] leading-none',
                        isToday
                          ? 'rounded-full bg-terracotta px-1.5 py-0.5 font-semibold text-paper'
                          : 'text-muted',
                      ].join(' ')}
                    >
                      {cell.day}
                    </span>
                    <div className="flex h-7 items-center justify-center text-xl leading-none">
                      {hasHighlight ? dayItems[0].emoji : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </BentoCard>

          {/* Highlight Detail & Editor Panel */}
          <div className="lg:col-span-5">
            <BentoCard className={editorOpen ? '' : 'lg:sticky lg:top-[110px]'}>
              <div className="flex items-center justify-between border-b border-line/70 pb-3">
                <div>
                  <span className="text-[11px] text-muted">
                    {editorOpen ? (editingId ? '編輯高光事件' : '記低高光事件') : '事件詳情卡'}
                  </span>
                  <h3 className="tabular-nums text-base font-semibold text-ink">
                    {formatFullChineseDate(editorOpen ? formDate : selectedDate)}
                  </h3>
                </div>
                {editorOpen ? (
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    aria-label="取消編輯"
                    className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
                  >
                    <X size={16} strokeWidth={1.75} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCreateForDate(selectedDate)}
                    className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-matcha"
                  >
                    <Plus size={12} strokeWidth={2} />
                    呢日加一筆
                  </button>
                )}
              </div>

              {editorOpen ? (
                <form onSubmit={handleSaveHighlight} className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-line bg-paper/75 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-matcha/40 bg-card text-2xl shadow-card">
                          {emoji || '✨'}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-ink">Hobonichi 心情印章</div>
                          <p className="text-[10px] text-muted">揀選印章貼落月曆，或貼上自訂 Emoji</p>
                        </div>
                      </div>
                    </div>

                    {/* Stamp Category Pills */}
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {HIGHLIGHT_EMOJI_GROUPS.map((grp) => (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => setEmojiGroupId(grp.id)}
                          className={[
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                            emojiGroupId === grp.id
                              ? 'border-matcha bg-matcha/15 text-matcha'
                              : 'border-line bg-card text-muted hover:text-ink',
                          ].join(' ')}
                        >
                          {grp.label}
                        </button>
                      ))}
                      {(data.preferences.customHighlightEmojis || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => setEmojiGroupId('custom')}
                          className={[
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                            emojiGroupId === 'custom'
                              ? 'border-terracotta bg-terracotta/15 text-terracotta'
                              : 'border-line bg-card text-muted hover:text-ink',
                          ].join(' ')}
                        >
                          我的專屬 ({data.preferences.customHighlightEmojis.length})
                        </button>
                      )}
                    </div>

                    {/* Stamp Grid */}
                    <div className="mt-2.5 grid grid-cols-8 gap-1.5">
                      {emojiGroupId === 'custom'
                        ? (data.preferences.customHighlightEmojis || []).map((em) => (
                            <div key={em} className="group relative">
                              <button
                                type="button"
                                onClick={() => setEmoji(em)}
                                className={[
                                  'flex h-8 w-full items-center justify-center rounded-xl border text-base transition-all hover:-translate-y-0.5',
                                  emoji === em
                                    ? 'border-matcha bg-matcha/18 ring-2 ring-matcha/30 scale-105'
                                    : 'border-line bg-card hover:bg-subtle',
                                ].join(' ')}
                              >
                                {em}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCustomHighlightEmoji(em)}
                                aria-label={`移除自訂印章 ${em}`}
                                className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-card text-[10px] text-muted shadow-card hover:text-terracotta group-hover:flex"
                              >
                                ×
                              </button>
                            </div>
                          ))
                        : (
                            HIGHLIGHT_EMOJI_GROUPS.find((g) => g.id === emojiGroupId)
                              ?.emojis || HIGHLIGHT_EMOJI_GROUPS[0].emojis
                          ).map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => setEmoji(em)}
                              className={[
                                'flex h-8 w-full items-center justify-center rounded-xl border text-base transition-all hover:-translate-y-0.5',
                                emoji === em
                                  ? 'border-matcha bg-matcha/18 ring-2 ring-matcha/30 scale-105'
                                  : 'border-line bg-card hover:bg-subtle',
                              ].join(' ')}
                            >
                              {em}
                            </button>
                          ))}
                    </div>

                    {/* Custom Emoji Adder */}
                    <div className="mt-2.5 flex items-center gap-1.5 border-t border-line/60 pt-2">
                      <input
                        type="text"
                        value={customEmojiInput}
                        onChange={(e) => setCustomEmojiInput(e.target.value)}
                        maxLength={4}
                        placeholder="自訂 Emoji (如 🪴)"
                        aria-label="輸入自訂 Emoji"
                        className="min-w-0 flex-1 rounded-xl border border-line bg-card px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha"
                      />
                      <button
                        type="button"
                        disabled={!customEmojiInput.trim()}
                        onClick={() => {
                          const val = customEmojiInput.trim();
                          if (!val) return;
                          setEmoji(val);
                          addCustomHighlightEmoji(val);
                          setCustomEmojiInput('');
                          showToast({ message: `已將 ${val} 加入專屬印章庫`, tone: 'success' });
                        }}
                        className="rounded-xl border border-matcha/40 bg-matcha/12 px-2.5 py-1 text-[11px] font-medium text-matcha transition-colors hover:bg-matcha/20 disabled:opacity-40"
                      >
                        加入印章庫
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-muted">日期</label>
                      <input
                        type="date"
                        value={formDate}
                        onChange={(e) => setFormDate(e.target.value)}
                        className="tabular-nums mt-1 w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted">分類</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                      >
                        {Object.entries(HIGHLIGHT_CATEGORIES).map(([k, meta]) => (
                          <option key={k} value={k}>
                            {meta.emoji} {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper/70 px-3 py-2 text-xs text-ink">
                    <input
                      type="checkbox"
                      checked={isNewStuff}
                      onChange={(e) => setIsNewStuff(e.target.checked)}
                      className="accent-matcha"
                    />
                    <span>🌱 標記為「人生新嘗試（New Stuff）」</span>
                  </label>

                  <div>
                    <label className="text-xs font-medium text-muted">發生了什麼事？ *</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="例如：放工同阿晴喺大坑試咗好好味嘅昭和布丁"
                      className="mt-1 w-full resize-none rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted">
                      同行者（逗號分隔，或快速點選）
                    </label>
                    <input
                      type="text"
                      value={personsText}
                      onChange={(e) => setPersonsText(e.target.value)}
                      placeholder="例如：阿晴, Jason"
                      className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                    />
                    {companionSuggestions.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {companionSuggestions.map((name) => {
                          const selected = personsText
                            .split(/[,，]+/)
                            .map((s) => s.trim())
                            .includes(name);
                          return (
                            <button
                              key={name}
                              type="button"
                              onClick={() => toggleCompanionChip(name)}
                              className={[
                                'rounded-full border px-2 py-0.5 text-[11px] transition-colors',
                                selected
                                  ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                                  : 'border-line bg-paper text-muted hover:text-ink',
                              ].join(' ')}
                            >
                              {name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-muted">當下情緒</label>
                      <input
                        type="text"
                        value={emotion}
                        onChange={(e) => setEmotion(e.target.value)}
                        placeholder="開心、治癒、平靜..."
                        className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted">特別之處</label>
                      <input
                        type="text"
                        value={whatsSpecial}
                        onChange={(e) => setWhatsSpecial(e.target.value)}
                        placeholder="最難忘嘅細節..."
                        className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                      />
                    </div>
                  </div>

                  <div className="flex justify-start gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={!description.trim()}
                      className="rounded-xl bg-matcha px-4 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                    >
                      {editingId ? '儲存修改' : '記低高光'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorOpen(false)}
                      className="rounded-xl border border-line px-3 py-1.5 text-xs text-muted"
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : selectedDayItems.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {selectedDayItems.map((item) => {
                    const cat =
                      HIGHLIGHT_CATEGORIES[item.category] || HIGHLIGHT_CATEGORIES.play;
                    return (
                      <div key={item.id} className="space-y-3 border-b border-line/60 pb-4 last:border-b-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setQuickStampId((cur) => (cur === item.id ? null : item.id))
                              }
                              title="點擊快速更換心情印章"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-paper text-xl transition-transform hover:scale-105 hover:border-matcha"
                            >
                              {item.emoji}
                            </button>
                            <Badge tone={cat.tone}>
                              {cat.emoji} {cat.label}
                            </Badge>
                            {item.isNewStuff && (
                              <Badge tone="terracotta">🌱 人生新嘗試</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditHighlight(item)}
                              aria-label="編輯高光"
                              className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
                            >
                              <Pencil size={13} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHighlight(item)}
                              aria-label="刪除高光"
                              className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-terracotta"
                            >
                              <Trash2 size={13} strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>

                        {quickStampId === item.id && (
                          <div className="animate-fade-in flex flex-wrap items-center gap-1 rounded-xl border border-matcha/35 bg-paper/90 p-2">
                            <span className="mr-1 text-[11px] font-medium text-muted">
                              快速換印章：
                            </span>
                            {[
                              '🌅',
                              '☕',
                              '🥂',
                              '🎨',
                              '🌿',
                              '⛰️',
                              '🍜',
                              '✨',
                              '💛',
                              '📸',
                              '🌱',
                              '🌙',
                              ...(data.preferences.customHighlightEmojis || []),
                            ]
                              .filter((v, idx, arr) => arr.indexOf(v) === idx)
                              .slice(0, 14)
                              .map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => {
                                    updateData((prev) => ({
                                      ...prev,
                                      highlights: {
                                        ...prev.highlights,
                                        items: prev.highlights.items.map((h) =>
                                          h.id === item.id ? { ...h, emoji: em } : h
                                        ),
                                      },
                                    }));
                                    setQuickStampId(null);
                                    showToast({ message: `已換上心情印章 ${em}`, tone: 'success' });
                                  }}
                                  className={[
                                    'flex h-7 w-7 items-center justify-center rounded-lg border text-sm transition-transform hover:scale-110',
                                    item.emoji === em
                                      ? 'border-matcha bg-matcha/15'
                                      : 'border-line bg-card',
                                  ].join(' ')}
                                >
                                  {em}
                                </button>
                              ))}
                          </div>
                        )}

                        <p className="text-sm font-medium leading-relaxed text-ink">
                          {item.description}
                        </p>

                        {item.persons?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                            <Users size={13} strokeWidth={1.75} />
                            <span>同行者：</span>
                            {item.persons.map((p) => (
                              <span
                                key={p}
                                className="rounded-md bg-subtle px-2 py-0.5 text-ink"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="space-y-2 rounded-xl bg-paper/80 p-3.5 text-xs">
                          <div>
                            <span className="font-semibold text-matcha">當時情緒：</span>
                            <span className="text-ink">{item.emotion || '—'}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-terracotta">特別之處：</span>
                            <span className="leading-relaxed text-ink">
                              {item.whatsSpecial || '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <p className="text-sm text-muted">呢一日保持留白</p>
                  <p className="mt-1 text-xs text-muted/80">
                    點擊右上角「+ 呢日加一筆」為呢日貼上心情 Emoji。
                  </p>
                </div>
              )}
            </BentoCard>
          </div>
        </div>
      ) : (
        /* New Stuff List View */
        <div>
          {newStuffItems.length > 0 ? (
            <div className="bento-gap grid grid-cols-1 md:grid-cols-2">
              {newStuffItems.map((item) => (
                <BentoCard key={item.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{item.emoji}</span>
                      <div>
                        <div className="tabular-nums text-xs text-muted">
                          {formatFullChineseDate(item.date)}
                        </div>
                        <h3 className="text-sm font-semibold text-ink">{item.description}</h3>
                      </div>
                    </div>
                    <Badge tone="sage">新嘗試</Badge>
                  </div>
                  <p className="mt-3 rounded-xl bg-paper/80 p-3 text-xs leading-relaxed text-muted">
                    <strong className="text-ink">特別之處：</strong>
                    {item.whatsSpecial || '—'}
                  </p>
                </BentoCard>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Sparkles}
              title="未有人生新嘗試紀錄"
              description="記錄高光時刻時勾選「人生新嘗試」，就會收集喺呢度。"
            />
          )}
        </div>
      )}
    </div>
  );
}
