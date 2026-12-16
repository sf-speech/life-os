import { getLocalISOString } from '../utils/date';

export const SCHEMA_VERSION = 1;

/**
 * Exact 9-Module Registry (Bilingual titles per user specification)
 */
export const MODULES = [
  {
    id: 'today-focus',
    hash: '#/',
    titleZh: '今日焦點',
    titleEn: "Today's Focus",
    shortZh: '今日焦點',
    iconName: 'Compass',
    mobilePrimary: true,
  },
  {
    id: 'goal-tracking',
    hash: '#/goals',
    titleZh: '目標追蹤',
    titleEn: 'Goal Tracking',
    shortZh: '目標追蹤',
    iconName: 'Target',
    mobilePrimary: true,
  },
  {
    id: 'insights',
    hash: '#/insights',
    titleZh: '日常洞察',
    titleEn: 'Insights',
    shortZh: '日常洞察',
    iconName: 'BookOpen',
    mobilePrimary: false,
  },
  {
    id: 'financial-status',
    hash: '#/finance',
    titleZh: '財務狀況',
    titleEn: 'Financial Status',
    shortZh: '財務狀況',
    iconName: 'Wallet',
    mobilePrimary: false,
  },
  {
    id: 'quick-notes',
    hash: '#/notes',
    titleZh: '思緒碎片',
    titleEn: 'Quick Notes',
    shortZh: '思緒碎片',
    iconName: 'Feather',
    mobilePrimary: true,
  },
  {
    id: 'highlights',
    hash: '#/highlights',
    titleZh: '高光時刻',
    titleEn: 'Highlights',
    shortZh: '高光時刻',
    iconName: 'Sparkles',
    mobilePrimary: true,
  },
  {
    id: 'love',
    hash: '#/love',
    titleZh: '愛情',
    titleEn: 'Love',
    shortZh: '愛情',
    iconName: 'Heart',
    mobilePrimary: false,
  },
  {
    id: 'social-circle',
    hash: '#/social',
    titleZh: '友情',
    titleEn: 'Social Circle',
    shortZh: '友情',
    iconName: 'Users',
    mobilePrimary: false,
  },
  {
    id: 'ideas',
    hash: '#/ideas',
    titleZh: '靈感庫',
    titleEn: 'Ideas',
    shortZh: '靈感庫',
    iconName: 'Bookmark',
    mobilePrimary: false,
  },
];

// Desired Mobile Bottom Tab order: 今日焦點、目標追蹤、高光時刻、思緒碎片
export const MOBILE_PRIMARY_IDS = ['today-focus', 'goal-tracking', 'highlights', 'quick-notes'];

export const BOOK_STATUS_META = {
  want_to_read: { label: '想讀', tone: 'mist' },
  reading: { label: '閱讀中', tone: 'matcha' },
  completed: { label: '已完成', tone: 'sage' },
};

export const HIGHLIGHT_CATEGORIES = {
  adventure: { label: '冒險', emoji: '⛰️', tone: 'matcha' },
  play: { label: '玩樂', emoji: '☕', tone: 'mist' },
  gathering: { label: '聚會', emoji: '🥂', tone: 'terracotta' },
  new_try: { label: '新嘗試', emoji: '🌱', tone: 'sage' },
};

export const LOVE_SECTIONS = {
  gratitude: { label: '感恩事項', subtitle: 'Gratitude', tone: 'matcha' },
  leave_words: { label: '心底話', subtitle: 'Leave words', tone: 'mist' },
  reflection: { label: '情緒與反思', subtitle: 'Emotions & Reflection', tone: 'neutral' },
  grievance: { label: '小氣簿', subtitle: '附釋懷開關', tone: 'terracotta' },
};

export const IDEAS_TABS = [
  { id: 'posts', label: 'IG / Threads 貼文', shortLabel: '貼文' },
  { id: 'gifts', label: '禮物靈感', shortLabel: '禮物' },
  { id: 'restaurants', label: '餐廳清單', shortLabel: '餐廳' },
  { id: 'jotdowns', label: '隨手記', shortLabel: '隨手記' },
];

export const IDEAS_STATUS_OPTIONS = {
  posts: [
    { value: 'to_read', label: '待看', tone: 'mist' },
    { value: 'digested', label: '已消化', tone: 'sage' },
  ],
  gifts: [
    { value: 'idea', label: '點子', tone: 'mist' },
    { value: 'bought', label: '已買', tone: 'terracotta' },
    { value: 'gifted', label: '已送', tone: 'sage' },
  ],
  restaurants: [
    { value: 'want_to_go', label: '想去', tone: 'mist' },
    { value: 'tried', label: '已試', tone: 'sage' },
    { value: 'revisit', label: '回訪', tone: 'matcha' },
  ],
  jotdowns: [
    { value: 'note', label: '備忘', tone: 'neutral' },
    { value: 'done', label: '已處理', tone: 'sage' },
  ],
};

export const DEFAULT_BUDGET_CATEGORIES = [
  { id: 'food', name: '餐飲', monthlyLimit: 4500 },
  { id: 'transport', name: '交通', monthlyLimit: 1200 },
  { id: 'shopping', name: '購物', monthlyLimit: 2000 },
  { id: 'entertainment', name: '娛樂', monthlyLimit: 1500 },
  { id: 'fixed', name: '固定開支', monthlyLimit: 11000 },
  { id: 'other', name: '其他', monthlyLimit: 1000 },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: '正職薪金' },
  { id: 'freelance', name: '副業／設計' },
  { id: 'dividend', name: '利息／股息' },
  { id: 'other_income', name: '其他收入' },
];

export const DEFAULT_QUOTES = [
  '慢慢來，比較快；今日做好一件小事已經足夠。',
  '允許自己有空白同留白，生活先會有呼吸感。',
  '真正長久嘅節奏，唔係靠燃燒意志力，而係靠溫柔嘅重複。',
  '把注意力收返去眼前呢一杯茶、呢一頁書。',
  '唔需要每日都滿分，有前行、有停頓，都算數。',
  '對重要嘅人講聲多謝，對自己講聲辛苦晒。',
  '陽光穿過樹葉嘅隙縫叫木漏日，忙裡偷閒都係一樣。',
  '記低唔係為咗交功課，係為咗提醒自己曾經認真生活過。',
];

/**
 * Create a clean, empty schemaVersion: 1 root object
 */
export function createEmptyData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    lastUpdated: getLocalISOString(),
    isDemoData: false,
    lastManualBackupAt: null,
    preferences: {
      theme: 'light',
      density: 'comfortable',
      paperTexture: 'dots',
      wuxingNote: '喜木火・多行公園與曬太陽',
      partnerName: '另一半',
      currency: 'HKD',
      customQuotes: [...DEFAULT_QUOTES],
      activeQuoteIndex: 0,
    },
    dailyPulse: {
      logsByDate: {},
    },
    focus: {
      todos: [],
      accomplishments: [],
      expectations: [],
      weeklyReviews: [],
    },
    rhythms: {
      ultimateGoal: '',
      yearlyGoals: [],
      weeklyChallenges: {},
      habits: [],
      habitLogs: [],
    },
    library: {
      books: [],
      growthItems: [],
    },
    money: {
      savingsBaseline: {
        amount: 0,
        calibratedMonth: '',
        autoAddMonthlySavings: true,
      },
      budgets: DEFAULT_BUDGET_CATEGORIES.map((b) => ({ ...b })),
      transactions: [],
    },
    notes: {
      items: [],
    },
    highlights: {
      items: [],
    },
    love: {
      entries: [],
    },
    social: {
      groups: ['摯友', '大學同學', '同事', '興趣圈', '家人'],
      friends: [],
      meetups: [],
    },
    vault: {
      items: [],
    },
  };
}
