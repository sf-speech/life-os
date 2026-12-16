import { migrateData } from '../store/migration';
import { getDaysSince, getLocalDateStr } from './date';

/**
 * Trigger a clean JSON download of Life OS data (strictly excludes BYOK credentials).
 * @param {object} data
 */
export function exportDataToJson(data) {
  const cleanData = migrateData(data);
  const blob = new Blob([JSON.stringify(cleanData, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `life-os-backup-${getLocalDateStr()}.json`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 150);
}

/**
 * Compute lightweight record counts for Conflict Modal & JSON Import confirmation.
 * @param {object} data
 */
export function summarizeDataCounts(data) {
  if (!data || typeof data !== 'object') {
    return {
      todos: 0,
      books: 0,
      transactions: 0,
      notes: 0,
      highlights: 0,
      friends: 0,
      ideas: 0,
    };
  }
  return {
    todos: Array.isArray(data.focus?.todos) ? data.focus.todos.length : 0,
    books: Array.isArray(data.library?.books) ? data.library.books.length : 0,
    transactions: Array.isArray(data.money?.transactions) ? data.money.transactions.length : 0,
    notes: Array.isArray(data.notes?.items) ? data.notes.items.length : 0,
    highlights: Array.isArray(data.highlights?.items) ? data.highlights.items.length : 0,
    friends: Array.isArray(data.social?.friends) ? data.social.friends.length : 0,
    ideas: Array.isArray(data.vault?.items) ? data.vault.items.length : 0,
  };
}

/**
 * Validate and migrate a JSON string from manual offline backup upload.
 * @param {string} jsonText
 */
export function parseAndMigrateBackup(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('檔案內容唔係有效嘅 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('備份檔格式不正確');
  }

  const hasKnownKey =
    typeof parsed.schemaVersion === 'number' ||
    Boolean(parsed.focus || parsed.rhythms || parsed.library || parsed.money || parsed.notes);
  if (!hasKnownKey) {
    throw new Error('呢個 JSON 檔案似乎唔係 Life OS 備份檔');
  }

  const migrated = migrateData(parsed);
  return {
    data: migrated,
    summary: summarizeDataCounts(migrated),
  };
}

/**
 * Check whether to show the gentle 7-day offline backup reminder.
 * Shown only when cloud sync is NOT configured and >= 7 days elapsed since
 * lastManualBackupAt (or firstSeenAt if never manually exported).
 */
export function getBackupReminderInfo(data, syncConfigured, firstSeenAt) {
  if (syncConfigured) {
    return { shouldRemind: false, daysSince: 0 };
  }
  const refTimestamp = data?.lastManualBackupAt || firstSeenAt;
  const daysSince = getDaysSince(refTimestamp);
  if (daysSince === null || daysSince < 7) {
    return { shouldRemind: false, daysSince: daysSince ?? 0 };
  }
  return { shouldRemind: true, daysSince };
}
