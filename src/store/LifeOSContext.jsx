import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEMO_DATA_VERSION, MODULES, createEmptyData } from '../types/schema';
import { createMockData } from '../types/mockData';
import { migrateData } from './migration';
import {
  getOrInitFirstSeenAt,
  loadStoredData,
  saveStoredData,
} from './storage';
import {
  clearSyncConfig,
  fetchRemoteFile,
  getSyncConfig,
  isSyncConfigured,
  pushRemoteFile,
  testConnection,
  updateSyncConfig,
} from '../services/githubSync';
import {
  exportDataToJson,
  getBackupReminderInfo,
} from '../utils/backup';
import { getLocalDateStr, getLocalISOString } from '../utils/date';
import { useToast } from './ToastContext';

const LifeOSContext = createContext(null);

function parseHashToRoute() {
  const hash = window.location.hash || '#/';
  const normalized = hash.startsWith('#') ? hash : `#${hash}`;
  const found = MODULES.find((m) => m.hash === normalized);
  return found ? found.hash : '#/';
}

export function LifeOSProvider({ children }) {
  const { showToast } = useToast();

  const [firstSeenAt] = useState(() => getOrInitFirstSeenAt());
  const [todayStr, setTodayStr] = useState(() => getLocalDateStr());

  const [data, setData] = useState(() => {
    const stored = loadStoredData();
    if (stored) {
      const migrated = migrateData(stored);
      if (migrated.isDemoData && (migrated.demoDataVersion || 1) < DEMO_DATA_VERSION) {
        const refreshed = createMockData();
        const merged = {
          ...refreshed,
          preferences: {
            ...refreshed.preferences,
            theme: migrated.preferences?.theme || refreshed.preferences.theme,
            density: migrated.preferences?.density || refreshed.preferences.density,
            paperTexture:
              migrated.preferences?.paperTexture || refreshed.preferences.paperTexture,
            partnerName:
              migrated.preferences?.partnerName || refreshed.preferences.partnerName,
            birthDate:
              migrated.preferences?.birthDate || refreshed.preferences.birthDate,
            favoriteQuotes:
              migrated.preferences?.favoriteQuotes?.length > 0
                ? migrated.preferences.favoriteQuotes
                : refreshed.preferences.favoriteQuotes,
            customHighlightEmojis:
              migrated.preferences?.customHighlightEmojis?.length > 0
                ? migrated.preferences.customHighlightEmojis
                : refreshed.preferences.customHighlightEmojis,
          },
        };
        saveStoredData(merged);
        return merged;
      }
      return migrated;
    }
    const demo = createMockData();
    saveStoredData(demo);
    return demo;
  });

  const dataRef = useRef(data);
  dataRef.current = data;

  const [syncConfig, setSyncConfig] = useState(() => getSyncConfig());
  const syncConfigRef = useRef(syncConfig);
  syncConfigRef.current = syncConfig;

  const [syncState, setSyncState] = useState(() =>
    isSyncConfigured(syncConfig) ? 'idle' : 'local_only'
  );
  const [syncError, setSyncError] = useState(null);
  const [conflictState, setConflictState] = useState(null);
  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);

  const [activeHash, setActiveHash] = useState(() => parseHashToRoute());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState('appearance');
  const [isWeeklyReviewOpen, setIsWeeklyReviewOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [focusedBookId, setFocusedBookId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const suppressNextPushRef = useRef(false);
  const debounceTimerRef = useRef(null);
  const isFirstMountRef = useRef(true);
  const isPushingRef = useRef(false);

  // Midnight local-date watcher (ensures Hong Kong 00:00 rollover updates UI cleanly)
  useEffect(() => {
    const checkDateRollover = () => {
      const current = getLocalDateStr();
      setTodayStr((prev) => (prev !== current ? current : prev));
    };
    const intervalId = setInterval(checkDateRollover, 60000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Sync HTML attributes for theme, density, and paper texture
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', data.preferences.theme || 'light');
    root.setAttribute('data-density', data.preferences.density || 'comfortable');
    root.setAttribute('data-texture', data.preferences.paperTexture || 'dots');
  }, [data.preferences.theme, data.preferences.density, data.preferences.paperTexture]);

  // Listen to browser hashchange
  useEffect(() => {
    const onHashChange = () => {
      setActiveHash(parseHashToRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((hash) => {
    const target = MODULES.find((m) => m.hash === hash)?.hash || '#/';
    if (window.location.hash !== target) {
      window.location.hash = target;
    }
    setActiveHash(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openBookReview = useCallback(
    (bookId) => {
      setFocusedBookId(bookId);
      navigate('#/insights');
    },
    [navigate]
  );

  const openSettings = useCallback((tab = 'appearance') => {
    setSettingsInitialTab(tab);
    setIsSettingsOpen(true);
  }, []);

  const activeModule = useMemo(
    () => MODULES.find((m) => m.hash === activeHash) || MODULES[0],
    [activeHash]
  );

  const updateData = useCallback((updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return {
        ...next,
        lastUpdated: getLocalISOString(),
      };
    });
  }, []);

  const mutateWithUndo = useCallback(
    (updater, message, undoLabel = '撤銷') => {
      const snapshot = dataRef.current;
      updateData(updater);
      showToast({
        message,
        tone: 'info',
        undoLabel,
        onUndo: () => setData(snapshot),
      });
    },
    [updateData, showToast]
  );

  // ============================================================
  // GitHub BYOK Cloud Sync Actions
  // ============================================================

  const pushToCloud = useCallback(
    async ({ force = false, silent = false, configOverride = null } = {}) => {
      const cfg = configOverride || syncConfigRef.current;
      if (!isSyncConfigured(cfg)) {
        setSyncState('local_only');
        return { status: 'local_only' };
      }
      if (isPushingRef.current) return { status: 'busy' };

      isPushingRef.current = true;
      setSyncState('syncing');
      setSyncError(null);

      try {
        const res = await pushRemoteFile(cfg, dataRef.current, {
          expectedSha: cfg.lastSyncedSha,
          force,
        });

        if (res.status === 'conflict') {
          setConflictState({
            reason: res.reason,
            remoteData: res.remoteData,
            remoteSha: res.remoteSha,
          });
          setSyncState('conflict');
          setIsConflictModalOpen(true);
          return res;
        }

        const updatedCfg = updateSyncConfig({
          ...cfg,
          lastSyncedSha: res.sha,
          lastSyncedAt: res.syncedAt,
        });
        setSyncConfig(updatedCfg);
        setSyncState('synced');
        setConflictState(null);
        setIsConflictModalOpen(false);

        if (!silent) {
          showToast({ message: '已成功同步至私人 GitHub Repo', tone: 'success' });
        }
        return res;
      } catch (err) {
        const msg = err?.message || '雲端同步失敗';
        setSyncError(msg);
        setSyncState('error');
        if (!silent) {
          showToast({ message: msg, tone: 'warning' });
        }
        return { status: 'error', error: msg };
      } finally {
        isPushingRef.current = false;
      }
    },
    [showToast]
  );

  const pullFromCloud = useCallback(
    async ({ silent = false, autoAcceptIfClean = false, configOverride = null } = {}) => {
      const cfg = configOverride || syncConfigRef.current;
      if (!isSyncConfigured(cfg)) {
        setSyncState('local_only');
        return { status: 'local_only' };
      }

      setSyncState('syncing');
      setSyncError(null);

      try {
        const remote = await fetchRemoteFile(cfg);
        if (!remote.exists) {
          setSyncState('idle');
          if (!silent) {
            showToast({
              message: '雲端尚未有 data.json，可按「立即推送」建立初始檔案',
              tone: 'info',
            });
          }
          return { status: 'not_found' };
        }

        if (cfg.lastSyncedSha && remote.sha === cfg.lastSyncedSha) {
          setSyncState('synced');
          if (!silent) {
            showToast({ message: '本機同雲端版本已經同步一致', tone: 'success' });
          }
          return { status: 'up_to_date' };
        }

        const local = dataRef.current;
        const lastSyncedTs = cfg.lastSyncedAt ? Date.parse(cfg.lastSyncedAt) : 0;
        const localUpdatedTs = local?.lastUpdated ? Date.parse(local.lastUpdated) : 0;
        const hasLocalOfflineEdits =
          !local?.isDemoData && lastSyncedTs > 0 && localUpdatedTs > lastSyncedTs + 2000;

        if (autoAcceptIfClean && (!hasLocalOfflineEdits || local?.isDemoData)) {
          suppressNextPushRef.current = true;
          setData(remote.data);
          const updatedCfg = updateSyncConfig({
            ...cfg,
            lastSyncedSha: remote.sha,
            lastSyncedAt: getLocalISOString(),
          });
          setSyncConfig(updatedCfg);
          setSyncState('synced');
          showToast({ message: '已自動從雲端載入最新手帳資料', tone: 'success' });
          return { status: 'pulled' };
        }

        // Otherwise surface explicit conflict resolution modal
        setConflictState({
          reason: 'REMOTE_CHANGED',
          remoteData: remote.data,
          remoteSha: remote.sha,
        });
        setSyncState('conflict');
        setIsConflictModalOpen(true);
        return { status: 'conflict' };
      } catch (err) {
        const msg = err?.message || '讀取雲端資料失敗';
        setSyncError(msg);
        setSyncState('error');
        if (!silent) {
          showToast({ message: msg, tone: 'warning' });
        }
        return { status: 'error', error: msg };
      }
    },
    [showToast]
  );

  // Initial mount pull check when BYOK sync is configured
  useEffect(() => {
    if (isSyncConfigured(syncConfigRef.current)) {
      pullFromCloud({ silent: true, autoAcceptIfClean: true });
    }
  }, [pullFromCloud]);

  // Persist to localStorage immediately + 1.5s Debounce GitHub Push
  useEffect(() => {
    saveStoredData(data);

    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    if (suppressNextPushRef.current) {
      suppressNextPushRef.current = false;
      return;
    }

    const cfg = syncConfigRef.current;
    if (!isSyncConfigured(cfg)) {
      setSyncState('local_only');
      return;
    }

    if (syncState === 'conflict') {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setSyncState('pending');
    debounceTimerRef.current = setTimeout(() => {
      pushToCloud({ force: false, silent: true });
    }, 1500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [data, pushToCloud, syncState]);

  const saveAndConfigureSync = useCallback((nextConfig) => {
    const saved = updateSyncConfig(nextConfig);
    setSyncConfig(saved);
    setSyncError(null);
    if (!isSyncConfigured(saved)) {
      setSyncState('local_only');
    } else {
      setSyncState('idle');
    }
    return saved;
  }, []);

  const resetSyncConfig = useCallback(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    const cleared = clearSyncConfig();
    setSyncConfig(cleared);
    setConflictState(null);
    setIsConflictModalOpen(false);
    setSyncError(null);
    setSyncState('local_only');
    showToast({ message: '已清除本機 GitHub 同步憑證，切回純本機模式', tone: 'info' });
  }, [showToast]);

  const testCloudConnection = useCallback(async (candidateConfig) => {
    return testConnection(candidateConfig);
  }, []);

  const resolveConflictUseCloud = useCallback(() => {
    if (!conflictState?.remoteData) return;
    const snapshot = dataRef.current;
    suppressNextPushRef.current = true;
    setData(migrateData(conflictState.remoteData));
    const updatedCfg = updateSyncConfig({
      ...syncConfigRef.current,
      lastSyncedSha: conflictState.remoteSha,
      lastSyncedAt: getLocalISOString(),
    });
    setSyncConfig(updatedCfg);
    setConflictState(null);
    setIsConflictModalOpen(false);
    setSyncError(null);
    setSyncState('synced');
    showToast({
      message: '已載入雲端版本（如需還原剛才本機內容可按撤銷）',
      tone: 'success',
      onUndo: () => setData(snapshot),
    });
  }, [conflictState, showToast]);

  const resolveConflictUseLocal = useCallback(async () => {
    return pushToCloud({ force: true, silent: false });
  }, [pushToCloud]);

  // ============================================================
  // Offline Manual Backup & 7-Day Reminder
  // ============================================================

  const exportManualBackup = useCallback(() => {
    const nowIso = getLocalISOString();
    const stamped = {
      ...dataRef.current,
      lastManualBackupAt: nowIso,
      lastUpdated: nowIso,
    };
    exportDataToJson(stamped);
    setData(stamped);
    showToast({ message: '已匯出本機 JSON 備份檔', tone: 'success' });
  }, [showToast]);

  const importManualBackup = useCallback(
    (migratedData) => {
      const snapshot = dataRef.current;
      setData({
        ...migrateData(migratedData),
        lastUpdated: getLocalISOString(),
        lastManualBackupAt: getLocalISOString(),
      });
      showToast({
        message: '已還原匯入嘅 JSON 備份資料',
        tone: 'success',
        onUndo: () => setData(snapshot),
      });
    },
    [showToast]
  );

  const backupReminder = useMemo(
    () => getBackupReminderInfo(data, isSyncConfigured(syncConfig), firstSeenAt),
    [data, syncConfig, firstSeenAt]
  );

  // ============================================================
  // Preferences & Demo Data Actions
  // ============================================================

  const setTheme = useCallback(
    (theme) => {
      updateData((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, theme },
      }));
    },
    [updateData]
  );

  const toggleTheme = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [updateData]);

  const setDensity = useCallback(
    (density) => {
      updateData((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, density },
      }));
    },
    [updateData]
  );

  const toggleDensity = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        density: prev.preferences.density === 'compact' ? 'comfortable' : 'compact',
      },
    }));
  }, [updateData]);

  const setPaperTexture = useCallback(
    (paperTexture) => {
      updateData((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, paperTexture },
      }));
    },
    [updateData]
  );

  const setDayTone = useCallback(
    (tone) => {
      const today = getLocalDateStr();
      updateData((prev) => {
        const existing = prev.dailyPulse.logsByDate[today] || { dayTone: '', quoteOverride: null };
        return {
          ...prev,
          dailyPulse: {
            ...prev.dailyPulse,
            logsByDate: {
              ...prev.dailyPulse.logsByDate,
              [today]: {
                ...existing,
                dayTone: tone.trim(),
              },
            },
          },
        };
      });
    },
    [updateData]
  );

  const cycleQuote = useCallback(() => {
    updateData((prev) => {
      const quotes = prev.preferences.customQuotes || [];
      if (quotes.length === 0) return prev;
      const nextIdx = ((prev.preferences.activeQuoteIndex || 0) + 1) % quotes.length;
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          activeQuoteIndex: nextIdx,
        },
      };
    });
  }, [updateData]);

  const addCustomQuote = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      updateData((prev) => {
        const quotes = [...(prev.preferences.customQuotes || []), trimmed];
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            customQuotes: quotes,
            activeQuoteIndex: quotes.length - 1,
          },
        };
      });
      showToast({ message: '已加入自訂每日一句', tone: 'success' });
    },
    [updateData, showToast]
  );

  const setWuxingNote = useCallback(
    (note) => {
      updateData((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          wuxingNote: note.trim(),
        },
      }));
    },
    [updateData]
  );

  const toggleFavoriteQuote = useCallback(
    (quoteText) => {
      const text = (quoteText || '').trim();
      if (!text) return;
      const existing = dataRef.current.preferences?.favoriteQuotes || [];
      const isFav = existing.includes(text);
      updateData((prev) => {
        const curr = prev.preferences?.favoriteQuotes || [];
        const next = isFav ? curr.filter((q) => q !== text) : [text, ...curr.filter((q) => q !== text)];
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            favoriteQuotes: next,
          },
        };
      });
      showToast({
        message: isFav ? '已從喜愛句子移除' : '已收藏呢句每日一句 ★',
        tone: isFav ? 'info' : 'success',
      });
    },
    [updateData, showToast]
  );

  const addCustomHighlightEmoji = useCallback(
    (emoji) => {
      const cleaned = (emoji || '').trim();
      if (!cleaned) return;
      updateData((prev) => {
        const curr = prev.preferences?.customHighlightEmojis || [];
        if (curr.includes(cleaned)) return prev;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            customHighlightEmojis: [cleaned, ...curr].slice(0, 16),
          },
        };
      });
    },
    [updateData]
  );

  const removeCustomHighlightEmoji = useCallback(
    (emoji) => {
      updateData((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          customHighlightEmojis: (prev.preferences?.customHighlightEmojis || []).filter(
            (e) => e !== emoji
          ),
        },
      }));
    },
    [updateData]
  );

  const setBirthDate = useCallback(
    (birthDate) => {
      updateData((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          birthDate: birthDate || '1998-09-23',
        },
      }));
      showToast({ message: '已更新個人流日出生日期設定', tone: 'success' });
    },
    [updateData, showToast]
  );

  const requestConfirm = useCallback((options) => {
    setConfirmState(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const clearDemoData = useCallback(() => {
    const snapshot = dataRef.current;
    setData((prev) => {
      const empty = createEmptyData();
      return {
        ...empty,
        preferences: {
          ...empty.preferences,
          theme: prev.preferences.theme,
          density: prev.preferences.density,
          paperTexture: prev.preferences.paperTexture,
          wuxingNote: prev.preferences.wuxingNote,
          partnerName: prev.preferences.partnerName,
          birthDate: prev.preferences.birthDate,
          favoriteQuotes: prev.preferences.favoriteQuotes || [],
          customHighlightEmojis: prev.preferences.customHighlightEmojis || [],
        },
      };
    });
    showToast({
      message: '已清空示範資料，還原為空白手帳',
      tone: 'info',
      onUndo: () => setData(snapshot),
    });
  }, [showToast]);

  const loadDemoData = useCallback(() => {
    const snapshot = dataRef.current;
    const demo = createMockData();
    setData((prev) => ({
      ...demo,
      preferences: {
        ...demo.preferences,
        theme: prev.preferences.theme,
        density: prev.preferences.density,
        paperTexture: prev.preferences.paperTexture,
      },
    }));
    showToast({
      message: '已重新載入香港真實示範資料',
      tone: 'success',
      onUndo: () => setData(snapshot),
    });
  }, [showToast]);

  const syncStatus = useMemo(() => {
    if (!isSyncConfigured(syncConfig)) return 'local_only';
    return 'configured';
  }, [syncConfig]);

  const value = {
    data,
    todayStr,
    updateData,
    mutateWithUndo,
    activeHash,
    activeModule,
    navigate,
    openBookReview,
    focusedBookId,
    setFocusedBookId,
    syncConfig,
    setSyncConfig,
    syncStatus,
    syncState,
    syncError,
    conflictState,
    isConflictModalOpen,
    setIsConflictModalOpen,
    saveAndConfigureSync,
    resetSyncConfig,
    testCloudConnection,
    pullFromCloud,
    pushToCloud,
    resolveConflictUseCloud,
    resolveConflictUseLocal,
    exportManualBackup,
    importManualBackup,
    backupReminder,
    setTheme,
    toggleTheme,
    setDensity,
    toggleDensity,
    setPaperTexture,
    setDayTone,
    cycleQuote,
    addCustomQuote,
    setWuxingNote,
    toggleFavoriteQuote,
    addCustomHighlightEmoji,
    removeCustomHighlightEmoji,
    setBirthDate,
    clearDemoData,
    loadDemoData,
    isSettingsOpen,
    setIsSettingsOpen,
    settingsInitialTab,
    openSettings,
    isWeeklyReviewOpen,
    setIsWeeklyReviewOpen,
    isQuickAddOpen,
    setIsQuickAddOpen,
    confirmState,
    requestConfirm,
    closeConfirm,
  };

  return <LifeOSContext.Provider value={value}>{children}</LifeOSContext.Provider>;
}

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used within LifeOSProvider');
  return ctx;
}
