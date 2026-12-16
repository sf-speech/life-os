import { SCHEMA_VERSION, createEmptyData } from '../types/schema';
import { getLocalISOString } from '../utils/date';

/**
 * Safely migrates raw JSON data from localStorage, GitHub sync, or manual import
 * up to the current SCHEMA_VERSION, ensuring missing fields never crash the UI.
 * @param {any} raw
 */
export function migrateData(raw) {
  const base = createEmptyData();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  let working = { ...raw };
  const incomingVersion = typeof working.schemaVersion === 'number' ? working.schemaVersion : 0;

  // Step-by-step schema migration chain (v0 -> v1)
  if (incomingVersion < 1) {
    working.schemaVersion = 1;
  }

  // Deep-merge sections defensively onto schema defaults
  return {
    schemaVersion: SCHEMA_VERSION,
    demoDataVersion: working.demoDataVersion ?? base.demoDataVersion,
    lastUpdated: working.lastUpdated || getLocalISOString(),
    isDemoData: Boolean(working.isDemoData),
    lastManualBackupAt: working.lastManualBackupAt ?? null,
    preferences: {
      ...base.preferences,
      ...(working.preferences || {}),
      customQuotes:
        Array.isArray(working.preferences?.customQuotes) && working.preferences.customQuotes.length > 0
          ? working.preferences.customQuotes
          : base.preferences.customQuotes,
      favoriteQuotes: Array.isArray(working.preferences?.favoriteQuotes)
        ? working.preferences.favoriteQuotes
        : base.preferences.favoriteQuotes,
      customHighlightEmojis: Array.isArray(working.preferences?.customHighlightEmojis)
        ? working.preferences.customHighlightEmojis
        : [],
    },
    dailyPulse: {
      logsByDate: {
        ...(working.dailyPulse?.logsByDate || {}),
      },
    },
    focus: {
      todos: Array.isArray(working.focus?.todos) ? working.focus.todos : [],
      accomplishments: Array.isArray(working.focus?.accomplishments) ? working.focus.accomplishments : [],
      expectations: Array.isArray(working.focus?.expectations) ? working.focus.expectations : [],
      weeklyReviews: Array.isArray(working.focus?.weeklyReviews) ? working.focus.weeklyReviews : [],
    },
    rhythms: {
      ultimateGoal: typeof working.rhythms?.ultimateGoal === 'string' ? working.rhythms.ultimateGoal : '',
      yearlyGoals: Array.isArray(working.rhythms?.yearlyGoals) ? working.rhythms.yearlyGoals : [],
      weeklyChallenges:
        working.rhythms?.weeklyChallenges && typeof working.rhythms.weeklyChallenges === 'object'
          ? working.rhythms.weeklyChallenges
          : {},
      habits: Array.isArray(working.rhythms?.habits) ? working.rhythms.habits : [],
      habitLogs: Array.isArray(working.rhythms?.habitLogs) ? working.rhythms.habitLogs : [],
    },
    library: {
      books: Array.isArray(working.library?.books) ? working.library.books : [],
      growthItems: Array.isArray(working.library?.growthItems) ? working.library.growthItems : [],
    },
    money: {
      savingsBaseline: {
        ...base.money.savingsBaseline,
        ...(working.money?.savingsBaseline || {}),
      },
      budgets:
        Array.isArray(working.money?.budgets) && working.money.budgets.length > 0
          ? working.money.budgets
          : base.money.budgets,
      transactions: Array.isArray(working.money?.transactions) ? working.money.transactions : [],
    },
    notes: {
      items: Array.isArray(working.notes?.items) ? working.notes.items : [],
    },
    highlights: {
      items: Array.isArray(working.highlights?.items) ? working.highlights.items : [],
    },
    love: {
      entries: Array.isArray(working.love?.entries) ? working.love.entries : [],
    },
    social: {
      groups:
        Array.isArray(working.social?.groups) && working.social.groups.length > 0
          ? working.social.groups
          : base.social.groups,
      friends: Array.isArray(working.social?.friends) ? working.social.friends : [],
      meetups: Array.isArray(working.social?.meetups) ? working.social.meetups : [],
    },
    vault: {
      items: Array.isArray(working.vault?.items) ? working.vault.items : [],
    },
  };
}
