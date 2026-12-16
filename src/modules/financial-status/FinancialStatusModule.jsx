import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PiggyBank,
  Plus,
  SlidersHorizontal,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { INCOME_CATEGORIES } from '../../types/schema';
import {
  formatMonthLabel,
  getLocalDateStr,
  getLocalISOString,
  getLocalMonthStr,
  shiftMonth,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { InlineEditable } from '../../components/ui/InlineEditable';

const QUICK_TX_PRESETS = [
  { label: '☕ 咖啡 $48', type: 'expense', amount: '48', catMatch: '飲食', fallbackCat: 'food', note: '手沖咖啡' },
  { label: '🍜 茶記 $68', type: 'expense', amount: '68', catMatch: '餐飲', fallbackCat: 'food', note: '茶餐廳午餐' },
  { label: '🚇 八達通 $250', type: 'expense', amount: '250', catMatch: '交通', fallbackCat: 'transport', note: '八達通增值' },
  { label: '🛒 超市 $180', type: 'expense', amount: '180', catMatch: '購物', fallbackCat: 'shopping', note: '日常用品採購' },
  { label: '💼 副業 +$1,500', type: 'income', amount: '1500', catMatch: 'side', fallbackCat: 'side', note: '週末自由接案' },
];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2 text-xs shadow-float">
      <div className="tabular-nums font-semibold text-ink">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="tabular-nums mt-1 flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-muted">{entry.name}：</span>
          <span className="font-medium text-ink">
            HK${Number(entry.value).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export function FinancialStatusModule() {
  const { data, updateData, mutateWithUndo } = useLifeOS();
  const { showToast } = useToast();

  const curMonth = getLocalMonthStr();
  const today = getLocalDateStr();
  const [selectedMonth, setSelectedMonth] = useState(curMonth);

  // Savings calibration panel
  const [calibrating, setCalibrating] = useState(false);
  const [calAmount, setCalAmount] = useState(
    String(data.money.savingsBaseline?.amount ?? 0)
  );
  const [calMonth, setCalMonth] = useState(
    data.money.savingsBaseline?.calibratedMonth || shiftMonth(curMonth, -1)
  );
  const [calAutoAdd, setCalAutoAdd] = useState(
    Boolean(data.money.savingsBaseline?.autoAddMonthlySavings)
  );

  // Budget edit mode
  const [editingBudgets, setEditingBudgets] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatLimit, setNewCatLimit] = useState('1000');

  // Quick transaction form
  const [txType, setTxType] = useState('expense'); // 'expense' | 'income'
  const [txAmount, setTxAmount] = useState('');
  const [txCategoryId, setTxCategoryId] = useState(
    () => data.money.budgets[0]?.id || 'food'
  );
  const [txDate, setTxDate] = useState(today);
  const [txNote, setTxNote] = useState('');

  // Inline transaction editor
  const [editingTxId, setEditingTxId] = useState(null);
  const [editTxDraft, setEditTxDraft] = useState(null);

  const txAmountInputRef = useRef(null);

  useEffect(() => {
    if (selectedMonth === curMonth) {
      setTxDate(today);
    } else {
      setTxDate(`${selectedMonth}-01`);
    }
  }, [selectedMonth, curMonth, today]);

  useEffect(() => {
    if (txType === 'income') {
      setTxCategoryId(INCOME_CATEGORIES[0].id);
    } else {
      setTxCategoryId(data.money.budgets[0]?.id || 'food');
    }
  }, [txType, data.money.budgets]);

  const isDark = data.preferences.theme === 'dark';
  const incomeColor = isDark ? '#D4A373' : '#6D8B74';
  const expenseColor = isDark ? '#D68B74' : '#C97B63';
  const axisColor = isDark ? '#A2988E' : '#8A8177';
  const gridColor = isDark ? '#3E3834' : '#E6DFD3';

  const categoryNameMap = useMemo(() => {
    const map = {};
    for (const b of data.money.budgets) map[b.id] = b.name;
    for (const inc of INCOME_CATEGORIES) map[inc.id] = inc.name;
    return map;
  }, [data.money.budgets]);

  const monthTransactions = useMemo(
    () =>
      [...data.money.transactions]
        .filter((t) => t.date.startsWith(selectedMonth))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [data.money.transactions, selectedMonth]
  );

  const monthIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpense = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthSavings = monthIncome - monthExpense;
  const savingsRate = monthIncome > 0 ? Math.round((monthSavings / monthIncome) * 100) : 0;

  const totalSavings = useMemo(() => {
    const base = data.money.savingsBaseline?.amount || 0;
    const baselineMonth = data.money.savingsBaseline?.calibratedMonth || '';
    if (!data.money.savingsBaseline?.autoAddMonthlySavings || !baselineMonth) {
      return base;
    }
    const deltaAfterCal = data.money.transactions
      .filter((t) => t.date.slice(0, 7) > baselineMonth && t.date.slice(0, 7) <= selectedMonth)
      .reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0);
    return base + deltaAfterCal;
  }, [data.money.savingsBaseline, data.money.transactions, selectedMonth]);

  const budgetRows = useMemo(() => {
    return data.money.budgets.map((b) => {
      const spent = monthTransactions
        .filter((t) => t.type === 'expense' && t.categoryId === b.id)
        .reduce((sum, t) => sum + t.amount, 0);
      const ratio = b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : 0;
      const isWarning = ratio >= 85;
      const isOver = spent > b.monthlyLimit;
      return { ...b, spent, ratio, isWarning, isOver };
    });
  }, [data.money.budgets, monthTransactions]);

  const trendData = useMemo(() => {
    const months = [
      shiftMonth(selectedMonth, -3),
      shiftMonth(selectedMonth, -2),
      shiftMonth(selectedMonth, -1),
      selectedMonth,
    ];
    return months.map((m) => {
      const txs = data.money.transactions.filter((t) => t.date.startsWith(m));
      const inc = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const exp = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      return {
        month: `${Number(m.slice(5))}月`,
        收入: inc,
        支出: exp,
      };
    });
  }, [data.money.transactions, selectedMonth]);

  // === Handlers ===
  const handleSaveCalibration = (e) => {
    e.preventDefault();
    const amt = Math.max(0, Number(calAmount) || 0);
    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        savingsBaseline: {
          amount: amt,
          calibratedMonth: calMonth || shiftMonth(curMonth, -1),
          autoAddMonthlySavings: calAutoAdd,
        },
      },
    }));
    setCalibrating(false);
    showToast({ message: '已更新總積蓄基準值', tone: 'success' });
  };

  const handleUpdateBudgetLimit = (catId, limit) => {
    const numeric = Math.max(0, Number(limit) || 0);
    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        budgets: prev.money.budgets.map((b) =>
          b.id === catId ? { ...b, monthlyLimit: numeric } : b
        ),
      },
    }));
  };

  const handleAddBudgetCategory = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        budgets: [
          ...prev.money.budgets,
          {
            id: createId('cat'),
            name: newCatName.trim(),
            monthlyLimit: Math.max(0, Number(newCatLimit) || 0),
          },
        ],
      },
    }));
    setNewCatName('');
    setNewCatLimit('1000');
  };

  const handleDeleteBudgetCategory = (cat) => {
    if (data.money.budgets.length <= 1) {
      showToast({ message: '至少保留一個開支預算分類', tone: 'warning' });
      return;
    }
    mutateWithUndo(
      (prev) => ({
        ...prev,
        money: {
          ...prev.money,
          budgets: prev.money.budgets.filter((b) => b.id !== cat.id),
        },
      }),
      `已刪除預算分類「${cat.name}」`
    );
  };

  const jumpToQuickEntry = (targetType) => {
    setTxType(targetType);
    if (targetType === 'expense') {
      setTxCategoryId(data.money.budgets[0]?.id || 'food');
    } else {
      setTxCategoryId(INCOME_CATEGORIES[0]?.id || 'salary');
    }
    setTimeout(() => {
      txAmountInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      txAmountInputRef.current?.focus();
    }, 40);
  };

  const applyPresetTx = (preset) => {
    setTxType(preset.type);
    setTxAmount(preset.amount);
    setTxNote(preset.note);
    if (preset.type === 'expense') {
      const found =
        data.money.budgets.find((b) => b.name.includes(preset.catMatch)) ||
        data.money.budgets[0];
      setTxCategoryId(found?.id || preset.fallbackCat);
    } else {
      setTxCategoryId(preset.fallbackCat);
    }
    txAmountInputRef.current?.focus();
  };

  const handleAddTransaction = (e) => {
    e.preventDefault();
    const amount = Number(txAmount);
    if (!amount || amount <= 0) return;

    const entry = {
      id: createId('tx'),
      date: txDate || today,
      type: txType,
      amount,
      categoryId: txCategoryId,
      note: txNote.trim() || categoryNameMap[txCategoryId] || '日常紀錄',
      createdAt: getLocalISOString(),
    };

    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        transactions: [entry, ...prev.money.transactions],
      },
    }));

    setTxAmount('');
    setTxNote('');
    if (entry.date.slice(0, 7) !== selectedMonth) {
      setSelectedMonth(entry.date.slice(0, 7));
    }
    showToast({
      message: `已記錄${txType === 'income' ? '收入' : '支出'} HK$${amount.toLocaleString()}`,
      tone: 'success',
    });
  };

  const handleStartEditTx = (tx) => {
    setEditingTxId(tx.id);
    setEditTxDraft({
      date: tx.date || today,
      type: tx.type || 'expense',
      categoryId:
        tx.categoryId ||
        (tx.type === 'income'
          ? INCOME_CATEGORIES[0].id
          : data.money.budgets[0]?.id || 'food'),
      note: tx.note || '',
      amount: String(tx.amount ?? ''),
    });
  };

  const handleSaveEditTx = (e) => {
    e.preventDefault();
    if (!editingTxId || !editTxDraft) return;
    const numericAmount = Number(editTxDraft.amount);
    if (!numericAmount || numericAmount <= 0) {
      showToast({ message: '請輸入大於 0 嘅金額', tone: 'warning' });
      return;
    }

    const updatedDate = editTxDraft.date || today;
    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        transactions: prev.money.transactions.map((t) =>
          t.id === editingTxId
            ? {
                ...t,
                date: updatedDate,
                type: editTxDraft.type,
                categoryId: editTxDraft.categoryId,
                note:
                  editTxDraft.note.trim() ||
                  categoryNameMap[editTxDraft.categoryId] ||
                  '日常紀錄',
                amount: numericAmount,
              }
            : t
        ),
      },
    }));

    if (updatedDate.slice(0, 7) !== selectedMonth) {
      setSelectedMonth(updatedDate.slice(0, 7));
    }
    setEditingTxId(null);
    setEditTxDraft(null);
    showToast({ message: '已更新收支紀錄', tone: 'success' });
  };

  const handleEditTxNote = (txId, note) => {
    updateData((prev) => ({
      ...prev,
      money: {
        ...prev.money,
        transactions: prev.money.transactions.map((t) =>
          t.id === txId ? { ...t, note: note || t.note } : t
        ),
      },
    }));
  };

  const handleDeleteTransaction = (tx) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        money: {
          ...prev.money,
          transactions: prev.money.transactions.filter((t) => t.id !== tx.id),
        },
      }),
      `已刪除「${tx.note}」紀錄`
    );
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header + Month Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            04 · Financial Status
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            財務狀況
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-2 py-1">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
            aria-label="上一個月"
            className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </button>
          <span className="tabular-nums min-w-[96px] text-center text-sm font-semibold text-ink">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
            aria-label="下一個月"
            className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Top 4 KPI Bento Cards */}
      <div className="bento-gap grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <BentoCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">總積蓄</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCalAmount(String(data.money.savingsBaseline?.amount ?? 0));
                  setCalMonth(
                    data.money.savingsBaseline?.calibratedMonth || shiftMonth(curMonth, -1)
                  );
                  setCalAutoAdd(Boolean(data.money.savingsBaseline?.autoAddMonthlySavings));
                  setCalibrating((v) => !v);
                }}
                className="rounded-lg border border-line bg-paper px-2 py-0.5 text-[11px] font-medium text-muted hover:border-matcha hover:text-ink"
              >
                {calibrating ? '收起' : '校準'}
              </button>
              <PiggyBank size={16} strokeWidth={1.75} className="text-matcha" />
            </div>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-semibold text-ink">
            HK${totalSavings.toLocaleString()}
          </div>
          <p className="tabular-nums mt-1 text-[11px] text-muted">
            基準：{formatMonthLabel(data.money.savingsBaseline.calibratedMonth || selectedMonth)}
            {data.money.savingsBaseline.autoAddMonthlySavings ? ' · 自動累計儲蓄' : ' · 手動校準模式'}
          </p>

          {calibrating && (
            <form
              onSubmit={handleSaveCalibration}
              className="mt-3 space-y-2 border-t border-line pt-3 text-xs"
            >
              <div>
                <label className="text-[11px] text-muted">基準積蓄金額 (HK$)</label>
                <input
                  type="number"
                  min="0"
                  value={calAmount}
                  onChange={(e) => setCalAmount(e.target.value)}
                  className="tabular-nums mt-0.5 w-full rounded-lg border border-line bg-paper px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted">基準月份</label>
                <input
                  type="month"
                  value={calMonth}
                  onChange={(e) => setCalMonth(e.target.value)}
                  className="tabular-nums mt-0.5 w-full rounded-lg border border-line bg-paper px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink">
                <input
                  type="checkbox"
                  checked={calAutoAdd}
                  onChange={(e) => setCalAutoAdd(e.target.checked)}
                  className="accent-matcha"
                />
                <span>自動加上之後每月淨儲蓄</span>
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-matcha py-1.5 text-xs font-medium text-paper"
              >
                儲存校準
              </button>
            </form>
          )}
        </BentoCard>

        <BentoCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">本月收入</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => jumpToQuickEntry('income')}
                className="inline-flex items-center gap-0.5 rounded-lg border border-sage/40 bg-sage/10 px-2 py-0.5 text-[11px] font-medium text-sage transition-colors hover:bg-sage/20"
              >
                <Plus size={11} strokeWidth={2} />
                記收入
              </button>
              <ArrowDownLeft size={16} strokeWidth={1.75} className="text-sage" />
            </div>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-semibold text-ink">
            HK${monthIncome.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-muted">薪金、副業與被動收入</p>
        </BentoCard>

        <BentoCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">本月支出</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => jumpToQuickEntry('expense')}
                className="inline-flex items-center gap-0.5 rounded-lg border border-terracotta/40 bg-terracotta/10 px-2 py-0.5 text-[11px] font-medium text-terracotta transition-colors hover:bg-terracotta/20"
              >
                <Plus size={11} strokeWidth={2} />
                記支出
              </button>
              <ArrowUpRight size={16} strokeWidth={1.75} className="text-terracotta" />
            </div>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-semibold text-ink">
            HK${monthExpense.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-muted">
            共有 {monthTransactions.filter((t) => t.type === 'expense').length} 筆開支紀錄
          </p>
        </BentoCard>

        <BentoCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">本月儲蓄與儲蓄率</span>
            <Wallet size={16} strokeWidth={1.75} className="text-mist" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-semibold text-ink">
            HK${monthSavings.toLocaleString()}
          </div>
          <div className="mt-1">
            <Badge tone={savingsRate >= 30 ? 'sage' : 'terracotta'} className="tabular-nums">
              儲蓄率 {savingsRate}%
            </Badge>
          </div>
        </BentoCard>
      </div>

      {/* Middle: Category Budget Bars + Recharts Trend */}
      <div className="bento-gap grid grid-cols-1 lg:grid-cols-12">
        {/* Category Budget Progress Bars */}
        <BentoCard className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">分類預算與超支預警</h3>
              <p className="text-[11px] text-muted">接近 85% 或超支自動以赤陶橘標示</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingBudgets((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-matcha"
            >
              {editingBudgets ? (
                <>
                  <Check size={13} strokeWidth={2} className="text-sage" />
                  完成
                </>
              ) : (
                <>
                  <SlidersHorizontal size={13} strokeWidth={1.75} />
                  調整預算
                </>
              )}
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {budgetRows.map((row) => (
              <div key={row.id}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-ink">{row.name}</span>
                    {row.isWarning && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-terracotta/15 px-2 py-0.5 text-[10px] font-medium text-terracotta">
                        <AlertTriangle size={10} strokeWidth={1.75} />
                        {row.isOver ? '已超支' : '接近上限'}
                      </span>
                    )}
                  </div>
                  <div className="tabular-nums flex items-center gap-1 text-muted">
                    <strong className={row.isWarning ? 'text-terracotta' : 'text-ink'}>
                      HK${row.spent.toLocaleString()}
                    </strong>
                    <span>/</span>
                    {editingBudgets ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={row.monthlyLimit}
                          aria-label={`${row.name} 月度預算`}
                          onChange={(e) => handleUpdateBudgetLimit(row.id, e.target.value)}
                          className="tabular-nums w-20 rounded-lg border border-matcha/50 bg-paper px-2 py-0.5 text-right text-xs text-ink outline-none"
                        />
                        {data.money.budgets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBudgetCategory(row)}
                            aria-label={`刪除 ${row.name} 分類`}
                            className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-terracotta"
                          >
                            <Trash2 size={12} strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    ) : (
                      <span>HK${row.monthlyLimit.toLocaleString()}</span>
                    )}
                  </div>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className={[
                      'h-full rounded-full transition-all duration-300',
                      row.isWarning ? 'bg-terracotta' : 'bg-matcha',
                    ].join(' ')}
                    style={{ width: `${Math.min(100, row.ratio)}%` }}
                  />
                </div>
              </div>
            ))}

            {editingBudgets && (
              <form
                onSubmit={handleAddBudgetCategory}
                className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3"
              >
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="新增分類名稱..."
                  className="min-w-[120px] flex-1 rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                />
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={newCatLimit}
                  onChange={(e) => setNewCatLimit(e.target.value)}
                  className="tabular-nums w-24 rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                />
                <button
                  type="submit"
                  disabled={!newCatName.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-matcha px-3 py-1.5 text-xs font-medium text-paper disabled:opacity-45"
                >
                  <Plus size={13} strokeWidth={2} />
                  新增分類
                </button>
              </form>
            )}
          </div>
        </BentoCard>

        {/* Recharts Trend Chart */}
        <BentoCard className="flex flex-col lg:col-span-6">
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">近四個月收支趨勢</h3>
              <p className="text-[11px] text-muted">柔和曲線對比每月收入與支出</p>
            </div>
          </div>

          <div className="mt-4 h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={incomeColor} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={incomeColor} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={expenseColor} stopOpacity={0.26} />
                    <stop offset="95%" stopColor={expenseColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="收入"
                  stroke={incomeColor}
                  strokeWidth={2}
                  fill="url(#incomeGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="支出"
                  stroke={expenseColor}
                  strokeWidth={2}
                  fill="url(#expenseGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </BentoCard>
      </div>

      {/* Quick Record Form + Monthly Transactions List */}
      <BentoCard>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              {formatMonthLabel(selectedMonth)} 快速記帳與收支明細
            </h3>
            <p className="text-[11px] text-muted">支援預設快速填入，亦可點擊每筆紀錄旁嘅編輯圖示修改所有欄位</p>
          </div>
          <span className="text-xs text-muted">輸入金額即可極簡記一筆</span>
        </div>

        {/* 1-Tap Quick Maneuver Preset Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted">一鍵預填：</span>
          {QUICK_TX_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPresetTx(preset)}
              className="tabular-nums rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-matcha/60 hover:bg-matcha/10"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Quick Expense/Income Form */}
        <form
          onSubmit={handleAddTransaction}
          className="mt-2.5 grid grid-cols-1 gap-2 rounded-xl border border-line bg-paper/70 p-3 sm:grid-cols-12"
        >
          <div className="flex rounded-xl border border-line bg-card p-0.5 sm:col-span-2">
            {[
              { id: 'expense', label: '支出' },
              { id: 'income', label: '收入' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTxType(t.id)}
                className={[
                  'flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors',
                  txType === t.id
                    ? t.id === 'expense'
                      ? 'bg-terracotta text-paper'
                      : 'bg-sage text-paper'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            ref={txAmountInputRef}
            type="number"
            min="0.1"
            step="any"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="金額 (HK$)"
            className="tabular-nums rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
          />

          <select
            value={txCategoryId}
            onChange={(e) => setTxCategoryId(e.target.value)}
            aria-label="收支分類"
            className="rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
          >
            {txType === 'expense'
              ? data.money.budgets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))
              : INCOME_CATEGORIES.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.name}
                  </option>
                ))}
          </select>

          <input
            type="date"
            value={txDate}
            onChange={(e) => setTxDate(e.target.value)}
            className="tabular-nums rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
          />

          <input
            type="text"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            placeholder="備註（如：茶餐廳午餐）"
            className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-3"
          />

          <button
            type="submit"
            disabled={!txAmount || Number(txAmount) <= 0}
            className="rounded-xl bg-matcha px-3 py-1.5 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-45 sm:col-span-1"
          >
            記一筆
          </button>
        </form>

        <div className="mt-3 divide-y divide-line/60">
          {monthTransactions.map((tx) =>
            editingTxId === tx.id && editTxDraft ? (
              <form
                key={tx.id}
                onSubmit={handleSaveEditTx}
                className="animate-fade-in grid grid-cols-1 gap-2 rounded-xl border border-matcha/40 bg-paper/80 p-2.5 my-1.5 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="date"
                  value={editTxDraft.date}
                  onChange={(e) =>
                    setEditTxDraft((d) => ({ ...d, date: e.target.value }))
                  }
                  aria-label="修改日期"
                  className="tabular-nums rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
                />
                <select
                  value={editTxDraft.type}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    const nextCat =
                      nextType === 'income'
                        ? INCOME_CATEGORIES[0].id
                        : data.money.budgets[0]?.id || 'food';
                    setEditTxDraft((d) => ({ ...d, type: nextType, categoryId: nextCat }));
                  }}
                  aria-label="修改類型"
                  className="rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-matcha sm:col-span-1"
                >
                  <option value="expense">支出</option>
                  <option value="income">收入</option>
                </select>
                <select
                  value={editTxDraft.categoryId}
                  onChange={(e) =>
                    setEditTxDraft((d) => ({ ...d, categoryId: e.target.value }))
                  }
                  aria-label="修改分類"
                  className="rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
                >
                  {editTxDraft.type === 'expense'
                    ? data.money.budgets.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    : INCOME_CATEGORIES.map((inc) => (
                        <option key={inc.id} value={inc.id}>
                          {inc.name}
                        </option>
                      ))}
                </select>
                <input
                  type="text"
                  value={editTxDraft.note}
                  onChange={(e) =>
                    setEditTxDraft((d) => ({ ...d, note: e.target.value }))
                  }
                  placeholder="備註"
                  aria-label="修改備註"
                  className="rounded-lg border border-line bg-card px-2.5 py-1 text-xs text-ink outline-none focus:border-matcha sm:col-span-4"
                />
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={editTxDraft.amount}
                  onChange={(e) =>
                    setEditTxDraft((d) => ({ ...d, amount: e.target.value }))
                  }
                  aria-label="修改金額"
                  className="tabular-nums rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
                />
                <div className="flex items-center justify-end gap-1 sm:col-span-1">
                  <button
                    type="submit"
                    aria-label="儲存修改"
                    className="rounded-lg bg-matcha p-1.5 text-paper hover:opacity-90"
                  >
                    <Check size={13} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTxId(null);
                      setEditTxDraft(null);
                    }}
                    aria-label="取消修改"
                    className="rounded-lg border border-line bg-card p-1.5 text-muted hover:text-ink"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                </div>
              </form>
            ) : (
              <div
                key={tx.id}
                className="group item-py flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="tabular-nums w-12 shrink-0 text-xs text-muted">
                    {tx.date.slice(5)}
                  </span>
                  <Badge tone={tx.type === 'income' ? 'sage' : 'neutral'}>
                    {categoryNameMap[tx.categoryId] || '其他'}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <InlineEditable
                      value={tx.note}
                      onSave={(val) => handleEditTxNote(tx.id, val)}
                      showIcon={false}
                      className="max-w-full truncate px-0 py-0 text-sm"
                      inputClassName="w-full text-xs"
                    />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={[
                      'tabular-nums mr-1 font-semibold',
                      tx.type === 'income' ? 'text-sage' : 'text-ink',
                    ].join(' ')}
                  >
                    {tx.type === 'income' ? '+' : '-'}HK${tx.amount.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStartEditTx(tx)}
                    aria-label="編輯此筆收支"
                    title="修改日期、分類或金額"
                    className="rounded-lg p-1 text-muted opacity-70 transition-opacity hover:bg-subtle hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <Pencil size={13} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTransaction(tx)}
                    aria-label="刪除收支紀錄"
                    className="rounded-lg p-1 text-muted opacity-70 transition-opacity hover:bg-subtle hover:text-terracotta sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <Trash2 size={13} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            )
          )}
          {monthTransactions.length === 0 && (
            <p className="py-6 text-center text-xs text-muted">
              {formatMonthLabel(selectedMonth)} 暫無收支紀錄，用上方表單即可記低第一筆。
            </p>
          )}
        </div>
      </BentoCard>
    </div>
  );
}
