import { AlertTriangle, CloudDownload, Laptop, UploadCloud, X } from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { summarizeDataCounts } from '../../utils/backup';
import { formatLocalDateTime } from '../../utils/date';

const REASON_LABELS = {
  HTTP_409: '雲端檔案啱啱有新版本寫入（409 衝突）',
  SHA_MISMATCH: '雲端版本 SHA 與本機記錄不一致（可能喺其他裝置更新過）',
  REMOTE_NEWER: '雲端 data.json 更新時間比本機記錄更新',
  REMOTE_CHANGED: '偵測到雲端資料與本機不同步',
};

function CountPills({ summary }) {
  return (
    <div className="tabular-nums mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] text-muted">
      <span>待辦：{summary.todos}</span>
      <span>書庫：{summary.books}</span>
      <span>收支：{summary.transactions}</span>
      <span>隨筆：{summary.notes}</span>
      <span>高光：{summary.highlights}</span>
      <span>靈感：{summary.ideas}</span>
    </div>
  );
}

export function SyncConflictModal() {
  const {
    data,
    conflictState,
    isConflictModalOpen,
    setIsConflictModalOpen,
    resolveConflictUseCloud,
    resolveConflictUseLocal,
    syncState,
  } = useLifeOS();

  if (!isConflictModalOpen || !conflictState) return null;

  const localSummary = summarizeDataCounts(data);
  const remoteSummary = summarizeDataCounts(conflictState.remoteData);
  const reasonText =
    REASON_LABELS[conflictState.reason] || '偵測到本機與雲端版本差異';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]"
        onClick={() => setIsConflictModalOpen(false)}
      />
      <div className="animate-fade-in relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-card p-6 shadow-float">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta/15 text-terracotta">
              <AlertTriangle size={18} strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">偵測到雲端同步版本差異</h2>
              <p className="mt-0.5 text-xs text-muted">{reasonText}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsConflictModalOpen(false)}
            aria-label="稍後處理"
            className="rounded-xl p-1 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          為免誤覆蓋任何裝置嘅寶貴紀錄，請比較以下兩個版本並決定保留邊一份：
        </p>

        {/* Side-by-side comparison */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-paper p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Laptop size={14} strokeWidth={1.75} className="text-terracotta" />
              <span>本機版本（此裝置）</span>
            </div>
            <div className="tabular-nums mt-1.5 text-[11px] text-muted">
              最後更新：{formatLocalDateTime(data.lastUpdated) || '未知'}
            </div>
            <CountPills summary={localSummary} />
          </div>

          <div className="rounded-2xl border border-matcha/40 bg-matcha/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <CloudDownload size={14} strokeWidth={1.75} className="text-matcha" />
              <span>雲端版本（GitHub）</span>
            </div>
            <div className="tabular-nums mt-1.5 text-[11px] text-muted">
              最後更新：{formatLocalDateTime(conflictState.remoteData?.lastUpdated) || '未知'}
            </div>
            <CountPills summary={remoteSummary} />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => setIsConflictModalOpen(false)}
            className="rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
          >
            稍後決定
          </button>
          <button
            type="button"
            disabled={syncState === 'syncing'}
            onClick={resolveConflictUseLocal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/40 bg-terracotta/12 px-4 py-2 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta/20 disabled:opacity-50"
          >
            <UploadCloud size={14} strokeWidth={1.75} />
            以本機覆蓋雲端
          </button>
          <button
            type="button"
            disabled={syncState === 'syncing'}
            onClick={resolveConflictUseCloud}
            className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <CloudDownload size={14} strokeWidth={1.75} />
            載入雲端版本
          </button>
        </div>
      </div>
    </div>
  );
}
