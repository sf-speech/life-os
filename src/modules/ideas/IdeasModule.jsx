import { useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Gift,
  Instagram,
  MapPin,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import { IDEAS_STATUS_OPTIONS, IDEAS_TABS } from '../../types/schema';
import { getLocalISOString } from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { IdeaFormModal } from './IdeaFormModal';

const TAB_ICONS = {
  posts: Instagram,
  gifts: Gift,
  restaurants: Utensils,
  jotdowns: NotebookPen,
};

export function IdeasModule() {
  const { data, updateData, mutateWithUndo } = useLifeOS();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('restaurants');
  const [statusFilter, setStatusFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [cuisineFilter, setCuisineFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);

  const partnerName = data.preferences.partnerName || '另一半';
  const friendsById = useMemo(
    () => Object.fromEntries(data.social.friends.map((f) => [f.id, f.name])),
    [data.social.friends]
  );

  const tabItems = useMemo(
    () => data.vault.items.filter((i) => i.tab === activeTab),
    [data.vault.items, activeTab]
  );

  const districts = useMemo(() => {
    if (activeTab !== 'restaurants') return [];
    return Array.from(new Set(tabItems.map((i) => i.district).filter(Boolean)));
  }, [activeTab, tabItems]);

  const cuisines = useMemo(() => {
    if (activeTab !== 'restaurants') return [];
    return Array.from(new Set(tabItems.map((i) => i.cuisine).filter(Boolean)));
  }, [activeTab, tabItems]);

  const filteredItems = useMemo(() => {
    return tabItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (activeTab === 'restaurants') {
        if (districtFilter !== 'all' && item.district !== districtFilter) return false;
        if (cuisineFilter !== 'all' && item.cuisine !== cuisineFilter) return false;
      }
      return true;
    });
  }, [tabItems, statusFilter, activeTab, districtFilter, cuisineFilter]);

  const statusOptions = IDEAS_STATUS_OPTIONS[activeTab] || [];

  const handleSwitchTab = (tabId) => {
    setActiveTab(tabId);
    setStatusFilter('all');
    setDistrictFilter('all');
    setCuisineFilter('all');
  };

  const renderTargetLabel = (linkedTarget) => {
    if (!linkedTarget) return null;
    if (linkedTarget.type === 'partner') return `給 ${partnerName}`;
    if (linkedTarget.type === 'friend' && friendsById[linkedTarget.friendId]) {
      return `給 ${friendsById[linkedTarget.friendId]}`;
    }
    return null;
  };

  const handleSaveIdea = (payload) => {
    const nowIso = getLocalISOString();
    if (editingIdea) {
      updateData((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          items: prev.vault.items.map((v) =>
            v.id === editingIdea.id ? { ...v, ...payload, updatedAt: nowIso } : v
          ),
        },
      }));
      showToast({ message: `已更新「${payload.title}」`, tone: 'success' });
    } else {
      updateData((prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          items: [
            {
              id: createId('v'),
              ...payload,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
            ...prev.vault.items,
          ],
        },
      }));
      showToast({ message: `已收藏「${payload.title}」`, tone: 'success' });
    }
    setActiveTab(payload.tab);
    setEditingIdea(null);
  };

  const handleCycleStatus = (item) => {
    const opts = IDEAS_STATUS_OPTIONS[item.tab] || [];
    if (opts.length === 0) return;
    const idx = opts.findIndex((o) => o.value === item.status);
    const next = opts[(idx + 1) % opts.length];
    updateData((prev) => ({
      ...prev,
      vault: {
        ...prev.vault,
        items: prev.vault.items.map((v) =>
          v.id === item.id ? { ...v, status: next.value, updatedAt: getLocalISOString() } : v
        ),
      },
    }));
  };

  const handleDeleteIdea = (item) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        vault: {
          ...prev.vault,
          items: prev.vault.items.filter((v) => v.id !== item.id),
        },
      }),
      `已從靈感庫移除「${item.title}」`
    );
  };

  return (
    <div className="section-stack animate-fade-in">
      {/* Header + Add CTA */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            09 · Ideas
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            靈感庫
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingIdea(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
        >
          <Plus size={14} strokeWidth={2} />
          新增收藏
        </button>
      </div>

      {/* Fixed 4 Sub-tabs */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {IDEAS_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id] || Bookmark;
          const active = activeTab === tab.id;
          const count = data.vault.items.filter((i) => i.tab === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSwitchTab(tab.id)}
              className={[
                'inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all',
                active
                  ? 'border-matcha bg-matcha text-paper shadow-card'
                  : 'border-line bg-card text-muted hover:text-ink',
              ].join(' ')}
            >
              <Icon size={14} strokeWidth={1.75} />
              <span>{tab.label}</span>
              <span className={`tabular-nums text-[11px] ${active ? 'opacity-90' : 'opacity-70'}`}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={[
              'rounded-full border px-3 py-1 text-xs transition-colors',
              statusFilter === 'all'
                ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                : 'border-line bg-card text-muted hover:text-ink',
            ].join(' ')}
          >
            全部狀態
          </button>
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={[
                'rounded-full border px-3 py-1 text-xs transition-colors',
                statusFilter === opt.value
                  ? 'border-matcha bg-matcha/15 font-medium text-matcha'
                  : 'border-line bg-card text-muted hover:text-ink',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {activeTab === 'restaurants' && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="按地區篩選"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
            >
              <option value="all">所有地區</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="按菜式篩選"
              value={cuisineFilter}
              onChange={(e) => setCuisineFilter(e.target.value)}
              className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink outline-none focus:border-matcha"
            >
              <option value="all">所有菜式</option>
              {cuisines.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Items Grid */}
      {filteredItems.length > 0 ? (
        <div className="bento-gap grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const stMeta =
              statusOptions.find((s) => s.value === item.status) || {
                label: item.status,
                tone: 'neutral',
              };
            const targetLabel = renderTargetLabel(item.linkedTarget);

            return (
              <BentoCard key={item.id} className="group flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCycleStatus(item)}
                        title="點擊切換狀態"
                        className="transition-transform active:scale-95"
                      >
                        <Badge tone={stMeta.tone}>{stMeta.label}</Badge>
                      </button>
                      {targetLabel && (
                        <Badge tone="terracotta">
                          <UserCheck size={11} strokeWidth={1.75} />
                          {targetLabel}
                        </Badge>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIdea(item);
                          setModalOpen(true);
                        }}
                        aria-label="編輯收藏"
                        className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
                      >
                        <Pencil size={13} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteIdea(item)}
                        aria-label="刪除收藏"
                        className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-terracotta"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold leading-snug text-ink">
                    {item.title}
                  </h3>

                  {activeTab === 'restaurants' && (item.district || item.cuisine) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      {item.district && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} strokeWidth={1.75} />
                          {item.district}
                        </span>
                      )}
                      {item.cuisine && <span>· {item.cuisine}</span>}
                    </div>
                  )}

                  <p className="mt-2.5 rounded-xl bg-paper/80 p-3 text-xs leading-relaxed text-muted">
                    <strong className="text-ink">收藏原因：</strong>
                    {item.reason || '—'}
                  </p>
                </div>

                {item.url && (
                  <div className="mt-3 border-t border-line/60 pt-2.5">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-mist hover:underline"
                    >
                      <ExternalLink size={12} strokeWidth={1.75} />
                      開啟參考連結
                    </a>
                  </div>
                )}
              </BentoCard>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="此篩選條件下未有收藏項目"
          description="點擊右上角「+ 新增收藏」，或調整篩選條件。"
        />
      )}

      <IdeaFormModal
        open={modalOpen}
        defaultTab={activeTab}
        initialIdea={editingIdea}
        partnerName={partnerName}
        friends={data.social.friends}
        onClose={() => {
          setModalOpen(false);
          setEditingIdea(null);
        }}
        onSave={handleSaveIdea}
      />
    </div>
  );
}
