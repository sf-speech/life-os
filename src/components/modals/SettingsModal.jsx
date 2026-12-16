import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudDownload,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  HardDriveDownload,
  KeyRound,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import {
  decodePairingString,
  encodePairingString,
  isSyncConfigured,
} from '../../services/githubSync';
import { parseAndMigrateBackup } from '../../utils/backup';
import { formatLocalDateTime } from '../../utils/date';

export function SettingsModal() {
  const {
    data,
    updateData,
    isSettingsOpen,
    setIsSettingsOpen,
    settingsInitialTab,
    setTheme,
    setDensity,
    setPaperTexture,
    setBirthDate,
    clearDemoData,
    loadDemoData,
    requestConfirm,
    syncConfig,
    syncState,
    syncError,
    saveAndConfigureSync,
    resetSyncConfig,
    testCloudConnection,
    pullFromCloud,
    pushToCloud,
    setIsConflictModalOpen,
    exportManualBackup,
    importManualBackup,
  } = useLifeOS();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('appearance'); // 'appearance' | 'sync' | 'backup'
  const [draftSync, setDraftSync] = useState(() => ({ ...syncConfig }));
  const [showPat, setShowPat] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connFeedback, setConnFeedback] = useState(null);
  const [pairingInput, setPairingInput] = useState('');
  const [patGuideOpen, setPatGuideOpen] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isSettingsOpen) {
      setActiveTab(settingsInitialTab || 'appearance');
      setDraftSync({ ...syncConfig });
      setConnFeedback(null);
    }
  }, [isSettingsOpen, settingsInitialTab, syncConfig]);

  if (!isSettingsOpen) return null;

  const { theme, density, paperTexture, partnerName, wuxingNote, birthDate } = data.preferences;

  const handleClearDemo = () => {
    requestConfirm({
      title: '清空所有示範資料？',
      description:
        '會將 9 個模組還原為乾淨空白手帳，保留你嘅深淺模式、密度與個人設定。清空後亦可用 Toast 撤銷。',
      confirmLabel: '確定清空',
      onConfirm: () => {
        clearDemoData();
        setIsSettingsOpen(false);
      },
    });
  };

  const handleLoadDemo = () => {
    requestConfirm({
      title: '重新載入香港示範資料？',
      description: '會載入貼近香港日常生活嘅繁體中文示範紀錄，方便體驗跨模組連動。',
      confirmLabel: '載入示範資料',
      tone: 'matcha',
      onConfirm: () => {
        loadDemoData();
        setIsSettingsOpen(false);
      },
    });
  };

  const handleSaveAndTestSync = async (e) => {
    e.preventDefault();
    const candidate = {
      ...syncConfig,
      ...draftSync,
      username: (draftSync.username || '').trim(),
      repo: (draftSync.repo || '').trim(),
      branch: (draftSync.branch || 'main').trim() || 'main',
      filePath: (draftSync.filePath || 'data.json').trim() || 'data.json',
      pat: (draftSync.pat || '').trim(),
    };

    const saved = saveAndConfigureSync(candidate);

    if (!candidate.enabled) {
      setConnFeedback({
        ok: true,
        message: '已儲存設定並暫停自動同步（目前維持本機模式）。',
      });
      return;
    }

    setTestingConn(true);
    setConnFeedback(null);
    try {
      const res = await testCloudConnection(saved);
      setConnFeedback({
        ok: true,
        message: res.fileExists
          ? `連線成功（${res.privateRepo ? '私人' : '公開'} Repo）！雲端已存在 ${saved.filePath}。`
          : `連線成功（${res.privateRepo ? '私人' : '公開'} Repo）！雲端尚未有 ${saved.filePath}，可立即推送建立。`,
      });
      if (!res.fileExists) {
        await pushToCloud({ force: false, silent: true, configOverride: saved });
      }
    } catch (err) {
      setConnFeedback({
        ok: false,
        message: err?.message || '無法連接 GitHub Repo，請檢查欄位或 Token 權限。',
      });
    } finally {
      setTestingConn(false);
    }
  };

  const handleCopyPairingString = async () => {
    try {
      const code = encodePairingString(draftSync);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast({
        message: '已複製新裝置配對字串（含 PAT 憑證，請妥善保管）',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        message: err?.message || '產生配對字串失敗',
        tone: 'warning',
      });
    }
  };

  const handleImportPairingString = () => {
    try {
      const parsed = decodePairingString(pairingInput);
      const nextCfg = {
        ...syncConfig,
        ...parsed,
        lastSyncedSha: null,
        lastSyncedAt: null,
      };
      setDraftSync(nextCfg);
      const saved = saveAndConfigureSync(nextCfg);
      setPairingInput('');
      setConnFeedback({
        ok: true,
        message: '已匯入配對設定！可點擊「立即從雲端拉取」或「儲存並測試連線」。',
      });
      showToast({ message: '已套用新裝置配對設定', tone: 'success' });
      if (isSyncConfigured(saved)) {
        pullFromCloud({ silent: false, autoAcceptIfClean: false, configOverride: saved });
      }
    } catch (err) {
      showToast({ message: err?.message || '配對字串解析失敗', tone: 'warning' });
    }
  };

  const handleResetCredentials = () => {
    requestConfirm({
      title: '清除本機 GitHub 同步憑證？',
      description:
        '只會清除儲存在這部裝置 localStorage 嘅 Token 同連線設定，唔會刪除你私人 Repo 內嘅 data.json。',
      confirmLabel: '確定清除',
      onConfirm: () => {
        resetSyncConfig();
        setDraftSync((prev) => ({
          ...prev,
          enabled: false,
          username: '',
          repo: '',
          branch: 'main',
          filePath: 'data.json',
          pat: '',
          lastSyncedSha: null,
          lastSyncedAt: null,
        }));
        setConnFeedback(null);
      },
    });
  };

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const { data: migrated, summary } = parseAndMigrateBackup(text);

      requestConfirm({
        title: '還原 JSON 備份檔案？',
        description: `檔案內含：待辦 ${summary.todos} 項、書庫 ${summary.books} 本、收支 ${summary.transactions} 筆、隨筆 ${summary.notes} 則、高光 ${summary.highlights} 次、朋友 ${summary.friends} 位、靈感 ${summary.ideas} 項。匯入後可用 Toast 撤銷。`,
        confirmLabel: '確認還原備份',
        tone: 'matcha',
        onConfirm: () => {
          importManualBackup(migrated);
          setIsSettingsOpen(false);
        },
      });
    } catch (err) {
      showToast({ message: err?.message || '讀取備份檔失敗', tone: 'warning' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/35 backdrop-blur-[1px]"
        onClick={() => setIsSettingsOpen(false)}
      />
      <div className="animate-fade-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-card p-5 shadow-float sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">手帳設定與雲端同步</h2>
            <p className="text-xs text-muted">
              外觀偏好、GitHub Private Repo (BYOK) 同步與離線 JSON 備份
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            aria-label="關閉設定"
            className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* 3 Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-line bg-paper p-1">
          {[
            { id: 'appearance', label: '外觀與個人', icon: Palette },
            { id: 'sync', label: '雲端同步', icon: Cloud },
            { id: 'backup', label: '離線備份', icon: HardDriveDownload },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all',
                  active
                    ? 'bg-matcha text-paper shadow-card'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <Icon size={14} strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Appearance & Personal */}
        {activeTab === 'appearance' && (
          <div className="mt-5 space-y-5">
            <div>
              <label className="text-xs font-semibold tracking-wide text-muted">
                配色模式（Theme）
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={[
                    'flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-all',
                    theme === 'light'
                      ? 'border-matcha bg-matcha/10 font-semibold text-ink'
                      : 'border-line bg-paper text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Sun size={16} strokeWidth={1.75} className="text-matcha" />
                  <div>
                    <div>淺色和紙</div>
                    <div className="text-[11px] font-normal text-muted">午後木漏日</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={[
                    'flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-all',
                    theme === 'dark'
                      ? 'border-matcha bg-matcha/10 font-semibold text-ink'
                      : 'border-line bg-paper text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Moon size={16} strokeWidth={1.75} className="text-matcha" />
                  <div>
                    <div>東京深夜咖啡館</div>
                    <div className="text-[11px] font-normal text-muted">暖暗護眼調</div>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold tracking-wide text-muted">
                  視覺密度（Density）
                </label>
                <div className="mt-2 flex rounded-xl border border-line bg-paper p-1">
                  {[
                    { id: 'comfortable', label: '舒適' },
                    { id: 'compact', label: '緊湊' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDensity(opt.id)}
                      className={[
                        'flex-1 rounded-lg py-1.5 text-xs font-medium transition-all',
                        density === opt.id
                          ? 'bg-card text-ink shadow-card'
                          : 'text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold tracking-wide text-muted">
                  手帳紙張微紋理
                </label>
                <div className="mt-2 flex rounded-xl border border-line bg-paper p-1">
                  {[
                    { id: 'dots', label: '點陣' },
                    { id: 'grid', label: '方格' },
                    { id: 'none', label: '純淨' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaperTexture(opt.id)}
                      className={[
                        'flex-1 rounded-lg py-1.5 text-xs font-medium transition-all',
                        paperTexture === opt.id
                          ? 'bg-card text-ink shadow-card'
                          : 'text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-muted">
                  伴侶稱呼（用於愛情與靈感關聯）
                </label>
                <input
                  type="text"
                  value={partnerName || ''}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, partnerName: e.target.value },
                    }))
                  }
                  placeholder="例如：阿晴"
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted">個人五行喜用備註</label>
                <input
                  type="text"
                  value={wuxingNote || ''}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, wuxingNote: e.target.value },
                    }))
                  }
                  placeholder="例如：喜木火・多行公園"
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted">
                  出生日期（流日建議參考）
                </label>
                <input
                  type="date"
                  value={birthDate || '1998-09-23'}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="tabular-nums mt-1.5 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-matcha"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-subtle/40 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-ink">
                <Database size={16} strokeWidth={1.75} className="text-matcha" />
                <span>示範資料與清空</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {data.isDemoData
                  ? '目前載入了貼近香港日常生活嘅繁體中文示範資料，方便瀏覽所有版面與連動。'
                  : '目前使用你嘅個人手帳資料（或空白狀態）。'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleClearDemo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/40 bg-terracotta/10 px-3.5 py-2 text-xs font-medium text-terracotta transition-colors hover:bg-terracotta/20"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                  一鍵清空示範資料
                </button>
                <button
                  type="button"
                  onClick={handleLoadDemo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-matcha/40"
                >
                  <RotateCcw size={14} strokeWidth={1.75} />
                  載入香港示範資料
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GitHub BYOK Sync */}
        {activeTab === 'sync' && (
          <div className="mt-5 space-y-5">
            {/* Status Banner */}
            <div className="rounded-2xl border border-line bg-paper/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <KeyRound size={15} strokeWidth={1.75} className="text-matcha" />
                  <span>BYOK 安全原則：Token 僅儲存在本機 localStorage，絕不上傳或寫死於程式碼</span>
                </div>
                {syncConfig.lastSyncedAt && (
                  <span className="tabular-nums text-[11px] text-muted">
                    上次同步：{formatLocalDateTime(syncConfig.lastSyncedAt)}
                  </span>
                )}
              </div>

              {syncState === 'conflict' && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-xs text-terracotta">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle size={14} strokeWidth={1.75} />
                    偵測到版本衝突，已暫停自動推送以保護資料
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setIsConflictModalOpen(true);
                    }}
                    className="rounded-lg bg-terracotta px-2.5 py-1 text-[11px] font-medium text-paper"
                  >
                    立即選擇版本
                  </button>
                </div>
              )}

              {syncError && syncState === 'error' && (
                <p className="mt-2 text-xs text-terracotta">同步異常：{syncError}</p>
              )}
            </div>

            {/* Config Form */}
            <form onSubmit={handleSaveAndTestSync} className="space-y-3.5">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-paper px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-ink">
                    啟用 GitHub 私人 Repo 自動雲端同步
                  </div>
                  <div className="text-[11px] text-muted">
                    本地修改後 1.5 秒自動背景同步，並支援 SHA / 409 衝突檢查
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(draftSync.enabled)}
                  onChange={(e) =>
                    setDraftSync((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-matcha"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-muted">GitHub Username *</label>
                  <input
                    type="text"
                    value={draftSync.username || ''}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, username: e.target.value }))
                    }
                    placeholder="例如：alex-hk"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted">Private Repo Name *</label>
                  <input
                    type="text"
                    value={draftSync.repo || ''}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, repo: e.target.value }))
                    }
                    placeholder="例如：my-life-os-data"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted">Branch</label>
                  <input
                    type="text"
                    value={draftSync.branch || ''}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, branch: e.target.value }))
                    }
                    placeholder="main"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted">File Path</label>
                  <input
                    type="text"
                    value={draftSync.filePath || ''}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, filePath: e.target.value }))
                    }
                    placeholder="data.json"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted">
                  Fine-grained Personal Access Token (PAT) *
                </label>
                <div className="relative mt-1 flex items-center">
                  <input
                    type={showPat ? 'text' : 'password'}
                    value={draftSync.pat || ''}
                    onChange={(e) =>
                      setDraftSync((prev) => ({ ...prev, pat: e.target.value }))
                    }
                    placeholder="github_pat_..."
                    autoComplete="off"
                    className="w-full rounded-xl border border-line bg-paper py-2 pl-3 pr-9 text-xs text-ink outline-none focus:border-matcha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPat((v) => !v)}
                    aria-label={showPat ? '隱藏 Token' : '顯示 Token'}
                    className="absolute right-2.5 rounded p-1 text-muted hover:text-ink"
                  >
                    {showPat ? (
                      <EyeOff size={14} strokeWidth={1.75} />
                    ) : (
                      <Eye size={14} strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </div>

              {connFeedback && (
                <div
                  className={[
                    'flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
                    connFeedback.ok
                      ? 'border-sage/40 bg-sage/10 text-sage'
                      : 'border-terracotta/40 bg-terracotta/10 text-terracotta',
                  ].join(' ')}
                >
                  {connFeedback.ok ? (
                    <CheckCircle2 size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  ) : (
                    <ShieldAlert size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  )}
                  <span>{connFeedback.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={testingConn}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <RefreshCw
                    size={13}
                    strokeWidth={1.75}
                    className={testingConn ? 'animate-spin' : ''}
                  />
                  儲存並測試連線
                </button>

                <button
                  type="button"
                  disabled={!isSyncConfigured(syncConfig) || syncState === 'syncing'}
                  onClick={() => pullFromCloud({ silent: false, autoAcceptIfClean: false })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-medium text-ink hover:border-matcha disabled:opacity-40"
                >
                  <CloudDownload size={13} strokeWidth={1.75} />
                  立即拉取
                </button>

                <button
                  type="button"
                  disabled={!isSyncConfigured(syncConfig) || syncState === 'syncing'}
                  onClick={() => pushToCloud({ force: false, silent: false })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-medium text-ink hover:border-matcha disabled:opacity-40"
                >
                  <UploadCloud size={13} strokeWidth={1.75} />
                  立即推送
                </button>

                <button
                  type="button"
                  onClick={handleResetCredentials}
                  className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-muted hover:bg-subtle hover:text-terracotta"
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                  清除本機憑證
                </button>
              </div>
            </form>

            {/* One-Click New Device Pairing String */}
            <div className="rounded-2xl border border-line bg-paper/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone size={16} strokeWidth={1.75} className="text-mist" />
                  <span className="text-xs font-semibold text-ink">
                    新裝置快速配對（一鍵複製／匯入設定字串）
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPairingString}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-medium text-ink hover:border-matcha"
                >
                  <Copy size={13} strokeWidth={1.75} />
                  複製配對字串
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                方便手機 PWA 快速接入同一私人 Repo（字串內含你嘅 PAT，切勿貼於公開地方）。
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={pairingInput}
                  onChange={(e) => setPairingInput(e.target.value)}
                  placeholder="喺新裝置貼上 LIFEOS-SYNC-V1:... 字串"
                  className="min-w-[200px] flex-1 rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                />
                <button
                  type="button"
                  disabled={!pairingInput.trim()}
                  onClick={handleImportPairingString}
                  className="rounded-xl bg-mist px-3.5 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                >
                  匯入並套用設定
                </button>
              </div>
            </div>

            {/* Collapsible PAT Guide */}
            <div className="rounded-xl border border-line/80 bg-subtle/40 px-4 py-3">
              <button
                type="button"
                onClick={() => setPatGuideOpen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-medium text-ink"
              >
                <span>如何申請 GitHub Fine-grained PAT？（3 步完成）</span>
                {patGuideOpen ? (
                  <ChevronUp size={15} strokeWidth={1.75} />
                ) : (
                  <ChevronDown size={15} strokeWidth={1.75} />
                )}
              </button>
              {patGuideOpen && (
                <ol className="mt-2.5 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-muted">
                  <li>
                    喺 GitHub 建立一個全新 <strong>Private</strong> Repo（例如{' '}
                    <code>life-os-data</code>）。
                  </li>
                  <li>
                    前往 GitHub Settings → Developer settings → Personal access tokens →{' '}
                    <strong>Fine-grained tokens</strong> → Generate new token。
                  </li>
                  <li>
                    Repository access 揀選「Only select repositories」並選該私人 Repo；Permissions 只需將{' '}
                    <strong>Contents</strong> 設為 <strong>Read and write</strong>。
                  </li>
                </ol>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Offline JSON Backup */}
        {activeTab === 'backup' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-line bg-paper/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">手動 JSON 離線備份</h3>
                <span className="tabular-nums text-xs text-muted">
                  上次手動匯出：
                  {data.lastManualBackupAt
                    ? formatLocalDateTime(data.lastManualBackupAt)
                    : '尚未匯出'}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                匯出檔案只包含你嘅 9 大模組生活資料（<code>schemaVersion: 1</code>），絕對唔會包含 GitHub Token 憑證，可安心保存於 iCloud / Google Drive。
              </p>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={exportManualBackup}
                  className="inline-flex items-center gap-2 rounded-xl bg-matcha px-4 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
                >
                  <Download size={14} strokeWidth={1.75} />
                  匯出 JSON 備份檔
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleSelectBackupFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2 text-xs font-medium text-ink hover:border-matcha"
                >
                  <Upload size={14} strokeWidth={1.75} />
                  匯入 JSON 備份檔
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-subtle/50 px-4 py-3 text-xs leading-relaxed text-muted">
              溫和提示：若你選擇純離線使用（未啟用 GitHub 雲端同步），系統每隔 7 天會於頂部日常狀態列輕輕提醒你匯出備份一次。
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
