import { getLocalISOString } from '../utils/date';

/**
 * LocalStorage persistence with strict key isolation:
 * - DATA_KEY (`lifeos_data_v1`): synced to GitHub `data.json` & JSON backups
 * - SYNC_KEY (`lifeos_sync_config_v1`): device-only BYOK credentials (NEVER synced)
 * - FIRST_SEEN_KEY (`lifeos_first_seen_v1`): local baseline timestamp for 7-day backup reminder
 */

export const DATA_STORAGE_KEY = 'lifeos_data_v1';
export const SYNC_CONFIG_STORAGE_KEY = 'lifeos_sync_config_v1';
export const FIRST_SEEN_STORAGE_KEY = 'lifeos_first_seen_v1';

export function loadStoredData() {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to parse stored Life OS data:', err);
    return null;
  }
}

export function saveStoredData(data) {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save Life OS data:', err);
  }
}

export function getOrInitFirstSeenAt() {
  try {
    const existing = localStorage.getItem(FIRST_SEEN_STORAGE_KEY);
    if (existing) return existing;
    const nowIso = getLocalISOString();
    localStorage.setItem(FIRST_SEEN_STORAGE_KEY, nowIso);
    return nowIso;
  } catch {
    return getLocalISOString();
  }
}

export function getDefaultSyncConfig() {
  return {
    enabled: false,
    username: '',
    repo: '',
    branch: 'main',
    filePath: 'data.json',
    pat: '',
    lastSyncedSha: null,
    lastSyncedAt: null,
  };
}

export function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return getDefaultSyncConfig();
    return {
      ...getDefaultSyncConfig(),
      ...JSON.parse(raw),
    };
  } catch {
    return getDefaultSyncConfig();
  }
}

export function saveSyncConfig(config) {
  try {
    localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('Failed to save sync config:', err);
  }
}

export function clearSyncConfig() {
  const empty = getDefaultSyncConfig();
  try {
    localStorage.removeItem(SYNC_CONFIG_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to clear sync config:', err);
  }
  return empty;
}
