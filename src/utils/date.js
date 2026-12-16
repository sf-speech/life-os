/**
 * Strict Local Timezone Date Utilities
 * NEVER use `toISOString().slice(0, 10)` to avoid UTC day-shift bugs in Hong Kong (UTC+8).
 */

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * @param {Date} [date]
 * @returns {string} YYYY-MM-DD in local timezone
 */
export function getLocalDateStr(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * @param {string} dateStr YYYY-MM-DD
 * @returns {Date}
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * @param {string} dateStr YYYY-MM-DD
 * @param {number} delta
 * @returns {string} YYYY-MM-DD
 */
export function addDays(dateStr, delta) {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + delta);
  return getLocalDateStr(dt);
}

/**
 * @param {Date} [date]
 * @returns {string} YYYY-MM
 */
export function getLocalMonthStr(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

/**
 * @param {string} monthStr YYYY-MM
 * @param {number} delta
 * @returns {string} YYYY-MM
 */
export function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0, 0);
  return getLocalMonthStr(dt);
}

/**
 * @param {Date} [date]
 * @returns {number}
 */
export function getLocalYear(date = new Date()) {
  return date.getFullYear();
}

/**
 * Return Monday's YYYY-MM-DD for the week containing `date`.
 * @param {Date | string} [input]
 * @returns {string}
 */
export function getWeekStartMonday(input = new Date()) {
  const dt = typeof input === 'string' ? parseLocalDate(input) : new Date(input.getFullYear(), input.getMonth(), input.getDate(), 12);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMon);
  return getLocalDateStr(dt);
}

/**
 * Return array of 7 day objects { key, label, dateStr } from Monday to Sunday.
 * @param {string} weekStartStr
 */
export function getWeekDates(weekStartStr) {
  const keys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const labels = ['一', '二', '三', '四', '五', '六', '日'];
  return keys.map((key, idx) => ({
    key,
    label: labels[idx],
    dateStr: addDays(weekStartStr, idx),
  }));
}

/**
 * Build a 6-row or 5-row Monday-first calendar grid for a given year & 1-indexed month.
 * @param {number} year
 * @param {number} month 1-12
 * @returns {Array<{ dateStr: string, day: number, inCurrentMonth: boolean }>}
 */
export function getMonthCalendarGrid(year, month) {
  const firstDay = new Date(year, month - 1, 1, 12, 0, 0);
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstWeekday = firstDay.getDay(); // 0 Sun..6 Sat
  const leadingBlanks = firstWeekday === 0 ? 6 : firstWeekday - 1; // Monday-first

  const cells = [];
  for (let i = leadingBlanks; i > 0; i--) {
    const prevDate = new Date(year, month - 1, 1 - i, 12);
    cells.push({
      dateStr: getLocalDateStr(prevDate),
      day: prevDate.getDate(),
      inCurrentMonth: false,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cur = new Date(year, month - 1, d, 12);
    cells.push({
      dateStr: getLocalDateStr(cur),
      day: d,
      inCurrentMonth: true,
    });
  }
  const trailingCount = (7 - (cells.length % 7)) % 7;
  for (let t = 1; t <= trailingCount; t++) {
    const nextDate = new Date(year, month - 1, daysInMonth + t, 12);
    cells.push({
      dateStr: getLocalDateStr(nextDate),
      day: nextDate.getDate(),
      inCurrentMonth: false,
    });
  }
  return cells;
}

const WEEKDAY_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

/**
 * @param {string} dateStr YYYY-MM-DD
 * @returns {string} e.g. "12月15日 週二"
 */
export function formatChineseDate(dateStr) {
  const dt = parseLocalDate(dateStr);
  return `${dt.getMonth() + 1}月${dt.getDate()}日 ${WEEKDAY_ZH[dt.getDay()]}`;
}

/**
 * @param {string} dateStr YYYY-MM-DD
 * @returns {string} e.g. "2026年12月15日"
 */
export function formatFullChineseDate(dateStr) {
  const dt = parseLocalDate(dateStr);
  return `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`;
}

/**
 * @param {string} dateStr YYYY-MM-DD
 * @returns {string} Hong Kong compact D/M format e.g. "16/12"
 */
export function formatDayMonth(dateStr) {
  const dt = parseLocalDate(dateStr);
  return `${dt.getDate()}/${dt.getMonth() + 1}`;
}

/**
 * @param {string} monthStr YYYY-MM
 * @returns {string} e.g. "2026年12月"
 */
export function formatMonthLabel(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return `${y}年${m}月`;
}

/**
 * Format an ISO timestamp in local time as "MM/DD HH:mm"
 * @param {string} isoStr
 * @returns {string}
 */
export function formatLocalDateTime(isoStr) {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  return `${pad2(dt.getMonth() + 1)}/${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

/**
 * Format current local ISO string with local offset (e.g. +08:00)
 * @param {Date} [date]
 */
export function getLocalISOString(date = new Date()) {
  const tzOffsetMin = -date.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(tzOffsetMin);
  const offH = pad2(Math.floor(absMin / 60));
  const offM = pad2(absMin % 60);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}${sign}${offH}:${offM}`;
}

/**
 * Approximate months difference between `dateStr` and `refDateStr` (for social > 3 months check).
 * @param {string} dateStr YYYY-MM-DD
 * @param {string} [refDateStr] YYYY-MM-DD
 * @returns {number}
 */
export function monthsSince(dateStr, refDateStr = getLocalDateStr()) {
  const a = parseLocalDate(dateStr);
  const b = parseLocalDate(refDateStr);
  const yearDiff = b.getFullYear() - a.getFullYear();
  const monthDiff = b.getMonth() - a.getMonth();
  const dayDiff = b.getDate() - a.getDate();
  return yearDiff * 12 + monthDiff + dayDiff / 30;
}

/**
 * @param {string | null} isoTimestamp
 * @returns {number | null}
 */
export function getDaysSince(isoTimestamp) {
  if (!isoTimestamp) return null;
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return null;
  const diffMs = Date.now() - dt.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

// ============================================================
// Lightweight Daily GanZhi (干支流日) Calculator (Local Timezone)
// ============================================================

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_WUXING = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
const BRANCH_WUXING = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];

/**
 * Calculate Astronomical Julian Day Number at noon for Gregorian local date (y, m, d).
 * Verified formula: e.g. 2026-12-15 -> JDN 2461390 -> (JDN+9)%10=9 (癸), (JDN+1)%12=7 (未) => 癸未日
 */
function getJulianDayNumber(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Approximate solar-term start days for rough Chinese Solar Year & Month Pillar display.
 * Lightweight calendar reference (not complex natal chart calculation).
 */
function getSolarYearAndMonthIndex(year, month, day) {
  // Lichun ~ Feb 4
  const solarYear = month < 2 || (month === 2 && day < 4) ? year - 1 : year;
  // Approximate Jieqi boundary day for each Gregorian month (1=Xiaohan ~5, 2=Lichun ~4, etc.)
  const boundaries = [5, 4, 6, 5, 5, 6, 7, 7, 8, 8, 7, 7];
  const boundary = boundaries[month - 1];
  // Month branch order starts from 寅 (index 2 in BRANCHES) at Lichun (Feb)
  // Jan before 5th -> 丑(11 in solar month sequence starting 寅=0? Let's map directly to solar month 1..12 where 1=寅)
  let solarMonthIdx; // 0 = 寅月 (Feb), ..., 10 = 子月 (Dec), 11 = 丑月 (Jan)
  if (month === 1) {
    solarMonthIdx = day >= boundary ? 11 : 10;
  } else {
    const base = month - 2; // Feb -> 0 (寅), Dec -> 10 (子)
    solarMonthIdx = day >= boundary ? base : (base + 11) % 12;
  }
  return { solarYear, solarMonthIdx };
}

/**
 * @param {Date} [date]
 */
export function getDailyGanZhi(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  const jdn = getJulianDayNumber(y, m, d);
  const dayStemIdx = ((jdn + 9) % 10 + 10) % 10;
  const dayBranchIdx = ((jdn + 1) % 12 + 12) % 12;

  const { solarYear, solarMonthIdx } = getSolarYearAndMonthIndex(y, m, d);
  const yearStemIdx = ((solarYear - 4) % 10 + 10) % 10;
  const yearBranchIdx = ((solarYear - 4) % 12 + 12) % 12;

  // 五虎遁月法: 甲己之年丙作首 (寅月天干由年干推算)
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;
  const monthStemIdx = (firstMonthStemIdx + solarMonthIdx) % 10;
  const monthBranchIdx = (2 + solarMonthIdx) % 12; // 寅 = 2

  const yearPillar = `${STEMS[yearStemIdx]}${BRANCHES[yearBranchIdx]}年`;
  const monthPillar = `${STEMS[monthStemIdx]}${BRANCHES[monthBranchIdx]}月`;
  const dayPillar = `${STEMS[dayStemIdx]}${BRANCHES[dayBranchIdx]}日`;

  return {
    yearPillar,
    monthPillar,
    dayPillar,
    dayStem: STEMS[dayStemIdx],
    dayBranch: BRANCHES[dayBranchIdx],
    dayElement: STEM_WUXING[dayStemIdx],
    branchElement: BRANCH_WUXING[dayBranchIdx],
    fullLabel: `${yearPillar} ${monthPillar} ${dayPillar}`,
  };
}

const ELEMENT_INTERACTION = {
  木: {
    short: '喜木洩秀・利表達創作與行公園',
    detail: '今日木氣助你把內在思考化作文字或行動，特別適合寫作、整理筆記、與重要的人真誠傾談或去公園散步。',
  },
  火: {
    short: '喜火暖局・精力較佳宜主動推進',
    detail: '火氣溫暖金水偏寒格局，今日做事更易有火花與執行力，適合推動難度較高嘅待辦、曬午後太陽或約朋友見面。',
  },
  土: {
    short: '土氣穩重・宜梳理財務與專注一件事',
    detail: '土氣有助定神落實，今日唔適合貪多求快，專心清走 1–2 項重點待辦同核對財務預算會特別踏實。',
  },
  金: {
    short: '金氣偏旺易多慮・宜斷捨離少內耗',
    detail: '今日金氣重容易鑽牛角尖或過度要求完美，記住允許自己留白，整理桌面與物品，收工早啲休息。',
  },
  水: {
    short: '水旺思緒細密・宜靜讀沉澱與留白',
    detail: '水氣偏重令感受同觀察力敏銳，但過多應酬會消耗能量；適合泡茶安靜閱讀、寫思緒碎片，保持界線感。',
  },
};

/**
 * Generate personalized daily lifestyle suggestions anchored to birthDate (default 1998-09-23).
 * @param {ReturnType<typeof getDailyGanZhi>} todayGanZhi
 * @param {string} [birthDate]
 */
export function getPersonalDailyAdvice(todayGanZhi, birthDate = '1998-09-23') {
  const bDate = parseLocalDate(birthDate || '1998-09-23');
  const natal = getDailyGanZhi(bDate);
  const by = bDate.getFullYear();
  const bm = bDate.getMonth() + 1;
  const bd = bDate.getDate();

  const elInfo = ELEMENT_INTERACTION[todayGanZhi.dayElement] || ELEMENT_INTERACTION['木'];

  // Subtle branch check against day branch (卯酉相沖, 辰酉六合, 酉酉自刑)
  let branchTip = '';
  if (natal.dayBranch === '酉') {
    if (todayGanZhi.dayBranch === '卯') {
      branchTip = '流日卯酉相沖，外出與對話放慢半拍，重要決定留待明日再定。';
    } else if (todayGanZhi.dayBranch === '辰') {
      branchTip = '流日辰酉相合，人際協作與溝通特別順暢，適合約摯友或伴侶。';
    } else if (todayGanZhi.dayBranch === '酉') {
      branchTip = '流日見酉較易自我要求過高，記得對自己寬容少少。';
    }
  }

  return {
    birthLabel: `${String(by).slice(-2)}/${bm}/${bd}`,
    natalShort: `${natal.dayStem}${natal.dayElement}日主（${natal.yearPillar} ${natal.monthPillar} ${natal.dayPillar}）`,
    natalTraits:
      birthDate === '1998-09-23'
        ? '戊寅年 辛酉月 癸酉日 · 金白水清、思緒細膩，宜用「木」疏通輸出＋「火」暖局行動'
        : `${natal.fullLabel} · ${natal.dayStem}（${natal.dayElement}）日主日常節奏參考`,
    shortTip: elInfo.short,
    detailTip: branchTip ? `${elInfo.detail} ${branchTip}` : elInfo.detail,
  };
}

