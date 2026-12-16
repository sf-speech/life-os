import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Cloud,
  CloudOff,
  Columns2,
  Compass,
  Download,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { DAY_TONE_PRESETS } from '../../types/schema';
import {
  formatChineseDate,
  getDailyGanZhi,
  getPersonalDailyAdvice,
} from '../../utils/date';
import { InlineEditable } from '../ui/InlineEditable';

export function DailyPulseBar() {
  const {
    data,
    todayStr,
    updateData,
    syncState,
    toggleTheme,
    toggleDensity,
    setDayTone,
    cycleQuote,
    addCustomQuote,
    toggleFavoriteQuote,
    setWuxingNote,
    openSettings,
    setIsConflictModalOpen,
    backupReminder,
    exportManualBackup,
  } = useLifeOS();

  const [addingQuote, setAddingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [toneMenuOpen, setToneMenuOpen] = useState(false);
  const [toneDraft, setToneDraft] = useState('');
  const [favQuotesOpen, setFavQuotesOpen] = useState(false);
  const [ganZhiOpen, setGanZhiOpen] = useState(false);

  const headerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setToneMenuOpen(false);
        setFavQuotesOpen(false);
        setGanZhiOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setToneMenuOpen(false);
        setFavQuotesOpen(false);
        setGanZhiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const todayLabel = useMemo(() => formatChineseDate(todayStr), [todayStr]);
  const ganZhi = useMemo(() => getDailyGanZhi(new Date()), [todayStr]);
  const advice = useMemo(
    () => getPersonalDailyAdvice(ganZhi, data.preferences.birthDate || '1998-09-23'),
    [ganZhi, data.preferences.birthDate]
  );

  const dayTone = data.dailyPulse.logsByDate[todayStr]?.dayTone ?? '';
  const quotes = data.preferences.customQuotes || [];
  const activeQuote =
    quotes[(data.preferences.activeQuoteIndex || 0) % Math.max(1, quotes.length)] ||
    '慢慢來，比較快。';
  const favoriteQuotes = data.preferences.favoriteQuotes || [];
  const isQuoteFavorited = favoriteQuotes.includes(activeQuote);

  const isDark = data.preferences.theme === 'dark';
  const isCompact = data.preferences.density === 'compact';

  const handleSaveCustomQuote = (e) => {
    e.preventDefault();
    if (quoteDraft.trim()) {
      addCustomQuote(quoteDraft);
      setQuoteDraft('');
    }
    setAddingQuote(false);
  };

  const handleSelectTone = (tone) => {
    const trimmed = tone.trim();
    if (!trimmed) return;
    setDayTone(trimmed);
    setToneDraft('');
    setToneMenuOpen(false);
  };

  const handleSelectFavoriteQuote = (quote) => {
    updateData((prev) => {
      const list = prev.preferences.customQuotes || [];
      const idx = list.indexOf(quote);
      const nextList = idx >= 0 ? list : [quote, ...list];
      const nextIdx = idx >= 0 ? idx : 0;
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          customQuotes: nextList,
          activeQuoteIndex: nextIdx,
        },
      };
    });
    setFavQuotesOpen(false);
  };

  const renderSyncPill = () => {
    if (syncState === 'conflict') {
      return (
        <button
          type="button"
          onClick={() => setIsConflictModalOpen(true)}
          title="偵測到雲端同步衝突，點擊選擇保留版本"
          className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/50 bg-terracotta/12 px-2.5 py-1.5 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta/20"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-terracotta" />
          <AlertTriangle size={14} strokeWidth={1.75} />
          <span className="hidden sm:inline">同步衝突</span>
        </button>
      );
    }

    if (syncState === 'error') {
      return (
        <button
          type="button"
          onClick={() => openSettings('sync')}
          title="雲端同步異常，點擊檢查設定"
          className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/40 bg-terracotta/10 px-2.5 py-1.5 text-xs font-medium text-terracotta"
        >
          <span className="h-2 w-2 rounded-full bg-terracotta" />
          <CloudOff size={14} strokeWidth={1.75} />
          <span className="hidden sm:inline">同步異常</span>
        </button>
      );
    }

    if (syncState === 'pending' || syncState === 'syncing') {
      return (
        <button
          type="button"
          onClick={() => openSettings('sync')}
          title="正在背景同步至 GitHub Private Repo"
          className="inline-flex items-center gap-1.5 rounded-xl border border-matcha/40 bg-card px-2.5 py-1.5 text-xs text-matcha"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-matcha" />
          <RefreshCw size={13} strokeWidth={1.75} className="animate-spin" />
          <span className="hidden sm:inline">同步中...</span>
        </button>
      );
    }

    if (syncState === 'synced' || syncState === 'idle') {
      return (
        <button
          type="button"
          onClick={() => openSettings('sync')}
          title="已連接私人 GitHub Repo（點擊檢視或手動同步）"
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs text-ink transition-colors hover:border-matcha/40"
        >
          <span className="h-2 w-2 rounded-full bg-sage" />
          <Cloud size={14} strokeWidth={1.75} className="text-sage" />
          <span className="hidden sm:inline">已同步</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => openSettings('sync')}
        title="目前僅本機儲存（點擊設定 GitHub 雲端同步）"
        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-matcha/40 hover:text-ink"
      >
        <span className="h-2 w-2 rounded-full bg-muted/60" />
        <CloudOff size={14} strokeWidth={1.75} />
        <span className="hidden sm:inline">本機模式</span>
      </button>
    );
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-3 py-2 sm:gap-2 sm:px-4 sm:py-2.5 lg:px-6 lg:py-3">
        {/* Top Row: Day Tone (10 presets + custom) + Right Utility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="tabular-nums rounded-full border border-line bg-card px-2 py-0.5 text-[11px] font-medium text-muted sm:px-2.5 sm:text-xs">
              {todayLabel}
            </span>
            <div className="relative flex flex-wrap items-center text-[13px] font-medium text-ink sm:text-base">
              <span>今天是一個</span>
              <button
                type="button"
                onClick={() => {
                  setToneMenuOpen((v) => !v);
                  setFavQuotesOpen(false);
                  setGanZhiOpen(false);
                }}
                title="點擊揀選 10 個常用定調或自訂"
                className="mx-1 inline-flex items-center gap-1 rounded-lg border border-matcha/35 bg-matcha/10 px-2 py-0.5 font-semibold text-matcha transition-colors hover:bg-matcha/18"
              >
                <span>{dayTone || '平靜、有方向'}</span>
                <ChevronDown size={13} strokeWidth={1.75} />
              </button>
              <span>的一天</span>

              {toneMenuOpen && (
                <div className="animate-fade-in absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-3 shadow-float sm:w-80">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">
                      今日定調・10 個常用選項
                    </span>
                    <button
                      type="button"
                      onClick={() => setToneMenuOpen(false)}
                      className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
                    >
                      <X size={13} strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {DAY_TONE_PRESETS.map((preset) => {
                      const active = dayTone === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleSelectTone(preset)}
                          className={[
                            'rounded-full border px-2.5 py-1 text-xs transition-colors',
                            active
                              ? 'border-matcha bg-matcha text-paper font-medium'
                              : 'border-line bg-paper text-ink hover:border-matcha/50 hover:bg-matcha/8',
                          ].join(' ')}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSelectTone(toneDraft);
                    }}
                    className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2.5"
                  >
                    <input
                      type="text"
                      value={toneDraft}
                      onChange={(e) => setToneDraft(e.target.value)}
                      placeholder="或輸入自訂字詞..."
                      maxLength={24}
                      className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-matcha px-2.5 py-1 text-xs font-medium text-paper transition-opacity hover:opacity-90"
                    >
                      套用
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {renderSyncPill()}

            <button
              type="button"
              onClick={toggleDensity}
              title={`切換視覺密度（目前：${isCompact ? '緊湊' : '舒適'}）`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:border-matcha/40 hover:text-ink sm:px-2.5"
            >
              <Columns2 size={14} strokeWidth={1.75} />
              <span className="hidden md:inline">{isCompact ? '緊湊' : '舒適'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="切換淺色／深色護眼模式"
              title={isDark ? '切換至淺色和紙模式' : '切換至東京深夜咖啡館深色模式'}
              className="inline-flex items-center justify-center rounded-xl border border-line bg-card p-1.5 text-muted transition-colors hover:border-matcha/40 hover:text-ink"
            >
              {isDark ? (
                <Sun size={15} strokeWidth={1.75} className="text-matcha" />
              ) : (
                <Moon size={15} strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={() => openSettings('appearance')}
              aria-label="開啟設定"
              title="設定、同步與備份"
              className="inline-flex items-center justify-center rounded-xl border border-line bg-card p-1.5 text-muted transition-colors hover:border-matcha/40 hover:text-ink"
            >
              <Settings size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Second Row: Daily Quote + Star Favorite + Personalized 98/9/23 GanZhi & WuXing Advice */}
        <div className="flex flex-col gap-1 border-t border-line/60 pt-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:pt-2">
          <div className="relative flex min-w-0 flex-1 items-center gap-1.5">
            {addingQuote ? (
              <form onSubmit={handleSaveCustomQuote} className="flex flex-1 items-center gap-2">
                <input
                  type="text"
                  value={quoteDraft}
                  onChange={(e) => setQuoteDraft(e.target.value)}
                  placeholder="輸入屬於自己嘅每日一句..."
                  autoFocus
                  className="w-full max-w-md rounded-lg border border-matcha/60 bg-card px-2.5 py-1 text-xs text-ink outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-matcha px-2.5 py-1 text-xs font-medium text-paper transition-opacity hover:opacity-90"
                >
                  儲存
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingQuote(false);
                    setQuoteDraft('');
                  }}
                  className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-subtle"
                >
                  取消
                </button>
              </form>
            ) : (
              <>
                <p className="truncate text-[11px] leading-relaxed text-muted sm:text-[13px]">
                  「{activeQuote}」
                </p>
                <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                  <button
                    type="button"
                    onClick={() => toggleFavoriteQuote(activeQuote)}
                    aria-label="收藏喜愛句子"
                    title={isQuoteFavorited ? '已收藏（點擊移除）' : '按星收藏呢句句子'}
                    className={[
                      'rounded-lg p-1 transition-colors',
                      isQuoteFavorited
                        ? 'bg-terracotta/12 text-terracotta hover:bg-terracotta/20'
                        : 'text-muted hover:bg-subtle hover:text-terracotta',
                    ].join(' ')}
                  >
                    <Star
                      size={13}
                      strokeWidth={1.75}
                      fill={isQuoteFavorited ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFavQuotesOpen((v) => !v);
                      setToneMenuOpen(false);
                      setGanZhiOpen(false);
                    }}
                    title="瀏覽已收藏句子"
                    className="tabular-nums inline-flex items-center gap-1 rounded-lg border border-line/80 bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted transition-colors hover:border-matcha/40 hover:text-ink"
                  >
                    <span>收藏</span>
                    <span className="text-terracotta">{favoriteQuotes.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={cycleQuote}
                    title="換一句每日短句"
                    className="rounded-lg p-1 text-muted transition-colors hover:bg-subtle hover:text-ink"
                  >
                    <RefreshCw size={12} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingQuote(true)}
                    title="自訂新短句"
                    className="rounded-lg p-1 text-muted transition-colors hover:bg-subtle hover:text-ink"
                  >
                    <Plus size={12} strokeWidth={1.75} />
                  </button>
                </div>

                {favQuotesOpen && (
                  <div className="animate-fade-in absolute left-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-3 shadow-float">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">
                        已收藏嘅句子 ({favoriteQuotes.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setFavQuotesOpen(false)}
                        className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <X size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                    {favoriteQuotes.length === 0 ? (
                      <p className="py-2 text-xs text-muted">
                        未有收藏句子，點擊句子旁邊嘅 ★ 即可保存！
                      </p>
                    ) : (
                      <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                        {favoriteQuotes.map((q) => (
                          <li
                            key={q}
                            className="flex items-start justify-between gap-2 rounded-xl border border-line/70 bg-paper px-2.5 py-1.5 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectFavoriteQuote(q)}
                              className="min-w-0 flex-1 text-left leading-relaxed text-ink hover:text-matcha"
                            >
                              「{q}」
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteQuote(q)}
                              title="取消收藏"
                              className="shrink-0 rounded p-1 text-terracotta hover:bg-terracotta/12"
                            >
                              <Star size={12} strokeWidth={1.75} fill="currentColor" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right side: GanZhi + 98/9/23 Personalized Advice Pill & WuXing tag */}
          <div className="relative flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setGanZhiOpen((v) => !v);
                setToneMenuOpen(false);
                setFavQuotesOpen(false);
              }}
              title="點擊查看對 1998-09-23 出世者嘅今日專屬流日建議"
              className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] text-muted transition-colors hover:border-terracotta/50 hover:text-ink"
            >
              <Sparkles size={11} strokeWidth={1.75} className="shrink-0 text-terracotta" />
              <span className="hidden sm:inline">
                {ganZhi.yearPillar} {ganZhi.monthPillar}
              </span>
              <span className="font-semibold text-ink">{ganZhi.dayPillar}</span>
              <span className="rounded bg-subtle px-1 text-[10px] text-muted">
                {ganZhi.dayElement}
              </span>
              <span className="text-terracotta font-medium">· {advice.shortTip}</span>
            </button>

            <div className="hidden items-center rounded-full border border-line bg-subtle/60 px-2 py-0.5 text-muted sm:inline-flex">
              <InlineEditable
                value={data.preferences.wuxingNote}
                onSave={setWuxingNote}
                placeholder="五行喜用備註"
                maxLength={32}
                className="text-[11px]"
                inputClassName="w-36 text-[11px]"
              />
            </div>

            {ganZhiOpen && (
              <div className="animate-fade-in absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-3.5 shadow-float">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Compass size={14} strokeWidth={1.75} className="text-terracotta" />
                      <span>個人流日建議（{advice.birthLabel}）</span>
                    </div>
                    <p className="tabular-nums mt-0.5 text-[11px] font-medium text-matcha">
                      {advice.natalShort}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGanZhiOpen(false)}
                    className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                </div>

                <p className="mt-2 rounded-xl bg-subtle/60 px-2.5 py-1.5 text-[11px] leading-relaxed text-muted">
                  {advice.natalTraits}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink">
                  {advice.detailTip}
                </p>

                <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[11px]">
                  <span className="truncate text-muted">
                    備註：{data.preferences.wuxingNote || '未設定'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGanZhiOpen(false);
                      openSettings('appearance');
                    }}
                    className="shrink-0 font-medium text-matcha hover:underline"
                  >
                    改出生日期 →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Gentle 7-Day Offline Backup Reminder */}
        {backupReminder.shouldRemind && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-terracotta/30 bg-terracotta/8 px-3 py-1.5 text-xs">
            <span className="tabular-nums text-ink">
              🌿 目前為純本機模式，距離上次備份已過{' '}
              <strong className="text-terracotta">{backupReminder.daysSince}</strong> 天，建議定期保存一份 JSON 備份。
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportManualBackup}
                className="inline-flex items-center gap-1 rounded-lg bg-terracotta px-2.5 py-1 text-[11px] font-medium text-paper transition-opacity hover:opacity-90"
              >
                <Download size={12} strokeWidth={1.75} />
                立即匯出備份
              </button>
              <button
                type="button"
                onClick={() => openSettings('sync')}
                className="text-[11px] font-medium text-matcha hover:underline"
              >
                或設定雲端同步
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
