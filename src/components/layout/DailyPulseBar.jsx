import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Columns2,
  Download,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { formatChineseDate, getDailyGanZhi } from '../../utils/date';
import { InlineEditable } from '../ui/InlineEditable';

export function DailyPulseBar() {
  const {
    data,
    todayStr,
    syncState,
    toggleTheme,
    toggleDensity,
    setDayTone,
    cycleQuote,
    addCustomQuote,
    setWuxingNote,
    openSettings,
    setIsConflictModalOpen,
    backupReminder,
    exportManualBackup,
  } = useLifeOS();

  const [addingQuote, setAddingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');

  const todayLabel = useMemo(() => formatChineseDate(todayStr), [todayStr]);
  const ganZhi = useMemo(() => getDailyGanZhi(new Date()), [todayStr]);

  const dayTone = data.dailyPulse.logsByDate[todayStr]?.dayTone ?? '';
  const quotes = data.preferences.customQuotes || [];
  const activeQuote =
    quotes[(data.preferences.activeQuoteIndex || 0) % Math.max(1, quotes.length)] ||
    '慢慢來，比較快。';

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
    <header className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 lg:px-6 lg:py-3">
        {/* Top Row: Day Tone + Right Utility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="tabular-nums rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-medium text-muted">
              {todayLabel}
            </span>
            <div className="flex flex-wrap items-center text-sm font-medium text-ink sm:text-base">
              <span>今天是一個</span>
              <InlineEditable
                value={dayTone}
                onSave={setDayTone}
                placeholder="平靜、有方向"
                maxLength={24}
                className="mx-1 border-b border-dashed border-matcha/60 font-semibold text-matcha"
                inputClassName="mx-1 w-32 text-sm font-medium sm:w-36"
              />
              <span>的一天</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5">
            {renderSyncPill()}

            <button
              type="button"
              onClick={toggleDensity}
              title={`切換視覺密度（目前：${isCompact ? '緊湊' : '舒適'}）`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-matcha/40 hover:text-ink"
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
                <Sun size={16} strokeWidth={1.75} className="text-matcha" />
              ) : (
                <Moon size={16} strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={() => openSettings('appearance')}
              aria-label="開啟設定"
              title="設定、同步與備份"
              className="inline-flex items-center justify-center rounded-xl border border-line bg-card p-1.5 text-muted transition-colors hover:border-matcha/40 hover:text-ink"
            >
              <Settings size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Second Row: Daily Quote + Lightweight GanZhi & WuXing Tag */}
        <div className="flex flex-col gap-1.5 border-t border-line/60 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2">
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
                <p className="truncate text-xs leading-relaxed text-muted sm:text-[13px]">
                  「{activeQuote}」
                </p>
                <div className="flex shrink-0 items-center gap-1">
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
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <div
              title={`流日參考：${ganZhi.fullLabel}（日干屬${ganZhi.dayElement}・日支屬${ganZhi.branchElement}）`}
              className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-muted"
            >
              <Sparkles size={12} strokeWidth={1.75} className="text-terracotta" />
              <span>
                {ganZhi.yearPillar} {ganZhi.monthPillar}
              </span>
              <span className="font-semibold text-ink">{ganZhi.dayPillar}</span>
              <span className="rounded bg-subtle px-1.5 text-[11px] text-muted">
                {ganZhi.dayElement}
              </span>
            </div>

            <div className="inline-flex items-center rounded-full border border-line bg-subtle/60 px-2 py-0.5 text-muted">
              <InlineEditable
                value={data.preferences.wuxingNote}
                onSave={setWuxingNote}
                placeholder="五行喜用備註"
                maxLength={32}
                className="text-[11px]"
                inputClassName="w-36 text-[11px]"
              />
            </div>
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
