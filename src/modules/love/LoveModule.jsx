import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gift,
  Heart,
  MessageCircleHeart,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { IDEAS_STATUS_OPTIONS, LOVE_SECTIONS } from '../../types/schema';
import {
  formatFullChineseDate,
  getLocalDateStr,
  getLocalISOString,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { InlineEditable } from '../../components/ui/InlineEditable';

export function LoveModule() {
  const { data, updateData, mutateWithUndo, navigate } = useLifeOS();
  const { showToast } = useToast();

  const [showResolvedHistory, setShowResolvedHistory] = useState(false);
  const [section, setSection] = useState('gratitude');
  const [date, setDate] = useState(() => getLocalDateStr());
  const [content, setContent] = useState('');

  const partnerName = data.preferences.partnerName || '另一半';

  const gratitudeEntries = useMemo(
    () =>
      data.love.entries
        .filter((e) => e.section === 'gratitude')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.love.entries]
  );
  const leaveWordsEntries = useMemo(
    () =>
      data.love.entries
        .filter((e) => e.section === 'leave_words')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.love.entries]
  );
  const reflectionEntries = useMemo(
    () =>
      data.love.entries
        .filter((e) => e.section === 'reflection')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.love.entries]
  );
  const activeGrievances = useMemo(
    () =>
      data.love.entries
        .filter((e) => e.section === 'grievance' && !e.resolved)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.love.entries]
  );
  const resolvedGrievances = useMemo(
    () =>
      data.love.entries
        .filter((e) => e.section === 'grievance' && e.resolved)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.love.entries]
  );

  // Cross-module integration: Ideas linked to partner
  const partnerIdeas = useMemo(
    () =>
      data.vault.items.filter(
        (v) => v.linkedTarget && v.linkedTarget.type === 'partner'
      ),
    [data.vault.items]
  );

  const handleAddEntry = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    const nowIso = getLocalISOString();
    updateData((prev) => ({
      ...prev,
      love: {
        ...prev.love,
        entries: [
          {
            id: createId('love'),
            section,
            date: date || getLocalDateStr(),
            content: content.trim(),
            resolved: false,
            resolvedAt: null,
            createdAt: nowIso,
          },
          ...prev.love.entries,
        ],
      },
    }));
    setContent('');
    showToast({
      message: `已記錄至「${LOVE_SECTIONS[section]?.label || '愛情'}」`,
      tone: 'success',
    });
  };

  const handleUpdateEntry = (entryId, nextContent) => {
    if (!nextContent.trim()) return;
    updateData((prev) => ({
      ...prev,
      love: {
        ...prev.love,
        entries: prev.love.entries.map((item) =>
          item.id === entryId ? { ...item, content: nextContent.trim() } : item
        ),
      },
    }));
  };

  const handleDeleteEntry = (entryId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        love: {
          ...prev.love,
          entries: prev.love.entries.filter((item) => item.id !== entryId),
        },
      }),
      '已刪除愛情紀錄'
    );
  };

  const handleResolveGrievance = (entryId, resolved) => {
    const nowIso = getLocalISOString();
    mutateWithUndo(
      (prev) => ({
        ...prev,
        love: {
          ...prev.love,
          entries: prev.love.entries.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  resolved,
                  resolvedAt: resolved ? nowIso : null,
                }
              : item
          ),
        },
      }),
      resolved ? '已標記釋懷並溫和歸檔至歷史區' : '已移回待處理小氣簿'
    );
  };

  const handleCycleIdeaStatus = (idea) => {
    const opts = IDEAS_STATUS_OPTIONS[idea.tab] || [];
    if (opts.length === 0) return;
    const curIdx = opts.findIndex((o) => o.value === idea.status);
    const nextStatus = opts[(curIdx + 1) % opts.length].value;
    updateData((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        items: prev.vault.items.map((v) =>
          v.id === idea.id ? { ...v, status: nextStatus, updatedAt: getLocalISOString() } : v
        ),
      },
    }));
  };

  const renderEntryCard = (item) => (
    <div key={item.id} className="group rounded-xl bg-paper/80 p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <InlineEditable
            value={item.content}
            onSave={(val) => handleUpdateEntry(item.id, val)}
            showIcon={false}
            maxLength={200}
            className="w-full px-0 py-0 text-sm leading-relaxed"
            inputClassName="w-full text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => handleDeleteEntry(item.id)}
          aria-label="刪除紀錄"
          className="rounded p-1 text-muted opacity-70 transition-opacity hover:text-terracotta sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Trash2 size={12} strokeWidth={1.75} />
        </button>
      </div>
      <span className="tabular-nums mt-1.5 block text-[11px] text-muted">
        {formatFullChineseDate(item.date)}
      </span>
    </div>
  );

  return (
    <div className="section-stack animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            07 · Love
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            愛情
          </h2>
        </div>
        <Badge tone="matcha">
          <Heart size={12} strokeWidth={1.75} />
          與 {partnerName} 嘅日常點滴
        </Badge>
      </div>

      {/* Quick Entry Bar */}
      <BentoCard>
        <form onSubmit={handleAddEntry} className="grid gap-2.5 sm:grid-cols-12">
          <select
            value={section}
            onChange={(e) => setSection(e.target.value)}
            aria-label="選擇分區"
            className="rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha sm:col-span-3"
          >
            <option value="gratitude">💛 感恩事項</option>
            <option value="leave_words">💬 心底話</option>
            <option value="reflection">🌿 情緒與反思</option>
            <option value="grievance">🫧 小氣簿（附釋懷開關）</option>
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="tabular-nums rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink outline-none focus:border-matcha sm:col-span-2"
          />

          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`記低想同 ${partnerName} 講嘅說話、感恩或感受...`}
            className="rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink outline-none focus:border-matcha sm:col-span-5"
          />

          <button
            type="submit"
            disabled={!content.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-45 sm:col-span-2"
          >
            <Plus size={14} strokeWidth={2} />
            記低
          </button>
        </form>
      </BentoCard>

      {/* Main 3 Positive / Reflective Sections */}
      <div className="bento-gap grid grid-cols-1 lg:grid-cols-3">
        <BentoCard>
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                {LOVE_SECTIONS.gratitude.label}
              </h3>
              <p className="text-[11px] text-muted">{LOVE_SECTIONS.gratitude.subtitle}</p>
            </div>
            <Heart size={16} strokeWidth={1.75} className="text-matcha" />
          </div>
          <div className="mt-3 space-y-2.5">
            {gratitudeEntries.map(renderEntryCard)}
            {gratitudeEntries.length === 0 && (
              <p className="py-4 text-center text-xs text-muted">暫無感恩紀錄。</p>
            )}
          </div>
        </BentoCard>

        <BentoCard>
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                {LOVE_SECTIONS.leave_words.label}
              </h3>
              <p className="text-[11px] text-muted">{LOVE_SECTIONS.leave_words.subtitle}</p>
            </div>
            <MessageCircleHeart size={16} strokeWidth={1.75} className="text-mist" />
          </div>
          <div className="mt-3 space-y-2.5">
            {leaveWordsEntries.map(renderEntryCard)}
            {leaveWordsEntries.length === 0 && (
              <p className="py-4 text-center text-xs text-muted">暫無心底話紀錄。</p>
            )}
          </div>
        </BentoCard>

        <BentoCard>
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                {LOVE_SECTIONS.reflection.label}
              </h3>
              <p className="text-[11px] text-muted">{LOVE_SECTIONS.reflection.subtitle}</p>
            </div>
            <Sparkles size={16} strokeWidth={1.75} className="text-muted" />
          </div>
          <div className="mt-3 space-y-2.5">
            {reflectionEntries.map(renderEntryCard)}
            {reflectionEntries.length === 0 && (
              <p className="py-4 text-center text-xs text-muted">暫無情緒反思紀錄。</p>
            )}
          </div>
        </BentoCard>
      </div>

      {/* Bottom: Grievance Book (with Resolve Switch) + Partner Ideas Integration */}
      <div className="bento-gap grid grid-cols-1 lg:grid-cols-12">
        <BentoCard className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">小氣簿（只顯示待處理項目）</h3>
              <p className="text-[11px] text-muted">
                釋懷後即刻歸檔至歷史區，主畫面長保平靜正向
              </p>
            </div>
            <Badge tone={activeGrievances.length > 0 ? 'terracotta' : 'sage'}>
              待傾談 {activeGrievances.length} 項
            </Badge>
          </div>

          <div className="mt-3 space-y-2.5">
            {activeGrievances.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-terracotta/25 bg-terracotta/5 p-3.5 text-sm"
              >
                <InlineEditable
                  value={item.content}
                  onSave={(val) => handleUpdateEntry(item.id, val)}
                  showIcon={false}
                  maxLength={200}
                  className="w-full px-0 py-0 text-sm leading-relaxed"
                  inputClassName="w-full text-xs"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums text-[11px] text-muted">
                    {formatFullChineseDate(item.date)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleResolveGrievance(item.id, true)}
                      className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-3 py-1 text-[11px] font-medium text-sage transition-colors hover:bg-sage/25"
                    >
                      <CheckCircle2 size={12} strokeWidth={2} />
                      已釋懷／已解決
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(item.id)}
                      aria-label="刪除小氣簿項目"
                      className="rounded-lg p-1 text-muted hover:text-terracotta"
                    >
                      <Trash2 size={12} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {activeGrievances.length === 0 && (
              <p className="py-4 text-center text-xs text-muted">
                目前沒有未釋懷嘅事項，保持坦誠溝通就最好。
              </p>
            )}
          </div>

          {/* Collapsible Resolved History */}
          {resolvedGrievances.length > 0 && (
            <div className="mt-4 border-t border-line/60 pt-3">
              <button
                type="button"
                onClick={() => setShowResolvedHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
              >
                <Archive size={13} strokeWidth={1.75} />
                <span>已釋懷歷史紀錄（{resolvedGrievances.length}）</span>
                {showResolvedHistory ? (
                  <ChevronUp size={13} strokeWidth={1.75} />
                ) : (
                  <ChevronDown size={13} strokeWidth={1.75} />
                )}
              </button>

              {showResolvedHistory && (
                <div className="mt-2.5 space-y-2">
                  {resolvedGrievances.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-xl bg-subtle/50 p-3 text-xs text-muted"
                    >
                      <div className="flex items-start gap-2">
                        <CheckCircle2
                          size={14}
                          strokeWidth={1.75}
                          className="mt-0.5 shrink-0 text-sage"
                        />
                        <div>
                          <p className="leading-relaxed">{item.content}</p>
                          <span className="tabular-nums mt-1 block text-[10px]">
                            記錄於 {formatFullChineseDate(item.date)} · 已釋懷
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleResolveGrievance(item.id, false)}
                          title="移回待處理"
                          className="rounded p-1 text-muted hover:bg-card hover:text-ink"
                        >
                          <RotateCcw size={12} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(item.id)}
                          aria-label="刪除紀錄"
                          className="rounded p-1 text-muted hover:bg-card hover:text-terracotta"
                        >
                          <Trash2 size={12} strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </BentoCard>

        {/* Cross-Module Integration: Partner Ideas from Vault */}
        <BentoCard className="lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                為 {partnerName} 收藏的點子
              </h3>
              <p className="text-[11px] text-muted">跨模組自動連動自《靈感庫》</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('#/ideas')}
              className="text-xs font-medium text-matcha hover:underline"
            >
              前往靈感庫 →
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {partnerIdeas.map((idea) => {
              const stMeta =
                (IDEAS_STATUS_OPTIONS[idea.tab] || []).find((s) => s.value === idea.status) || {
                  label: idea.status,
                  tone: 'neutral',
                };
              return (
                <div
                  key={idea.id}
                  className="flex items-start justify-between gap-2.5 rounded-xl border border-line/70 bg-paper/70 p-3"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="mt-0.5 rounded-lg bg-subtle p-1.5 text-matcha">
                      {idea.tab === 'gifts' ? (
                        <Gift size={14} strokeWidth={1.75} />
                      ) : (
                        <Utensils size={14} strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-ink">{idea.title}</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {idea.reason || '—'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCycleIdeaStatus(idea)}
                    title="點擊切換狀態"
                    className="shrink-0"
                  >
                    <Badge tone={stMeta.tone}>{stMeta.label}</Badge>
                  </button>
                </div>
              );
            })}
            {partnerIdeas.length === 0 && (
              <p className="py-6 text-center text-xs text-muted">
                喺《靈感庫》新增餐廳或禮物並關聯 {partnerName}，就會自動顯示喺呢度。
              </p>
            )}
          </div>
        </BentoCard>
      </div>
    </div>
  );
}
