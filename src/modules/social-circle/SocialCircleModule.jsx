import { useMemo, useState } from 'react';
import {
  Cake,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  HeartHandshake,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useLifeOS } from '../../store/LifeOSContext';
import { useToast } from '../../store/ToastContext';
import {
  getLocalDateStr,
  getLocalISOString,
  getLocalYear,
  monthsSince,
} from '../../utils/date';
import { createId } from '../../utils/id';
import { BentoCard } from '../../components/ui/BentoCard';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FriendFormModal } from './FriendFormModal';

export function SocialCircleModule() {
  const { data, updateData, mutateWithUndo } = useLifeOS();
  const { showToast } = useToast();

  const today = getLocalDateStr();
  const [selectedYear, setSelectedYear] = useState(() => getLocalYear());
  const [groupFilter, setGroupFilter] = useState('all');
  const [selectedFriendId, setSelectedFriendId] = useState(null);
  const [selectedMeetupKey, setSelectedMeetupKey] = useState(null);
  const [popCellKey, setPopCellKey] = useState(null);

  const [friendModalOpen, setFriendModalOpen] = useState(false);
  const [editingFriend, setEditingFriend] = useState(null);

  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const overdueKeyFriends = useMemo(() => {
    return data.social.friends
      .filter((f) => f.isKeyContact)
      .map((f) => {
        const latest = data.social.meetups
          .filter((m) => m.friendId === f.id)
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        const mDiff = latest ? monthsSince(latest.date, today) : 99;
        return { friend: f, latest, monthsAgo: mDiff };
      })
      .filter((row) => row.monthsAgo > 3);
  }, [data.social.friends, data.social.meetups, today]);

  const filteredFriends = useMemo(() => {
    if (groupFilter === 'all') return data.social.friends;
    return data.social.friends.filter((f) => f.group === groupFilter);
  }, [data.social.friends, groupFilter]);

  const meetupsByFriendMonth = useMemo(() => {
    const map = {};
    for (const m of data.social.meetups) {
      if (m.year !== selectedYear) continue;
      const key = `${m.friendId}_${m.month}`;
      if (!map[key]) map[key] = [];
      map[key].push(m);
    }
    return map;
  }, [data.social.meetups, selectedYear]);

  const yearMeetupStats = useMemo(() => {
    const inYear = data.social.meetups.filter((m) => m.year === selectedYear);
    const uniqueFriends = new Set(inYear.map((m) => m.friendId)).size;
    return { total: inYear.length, uniqueFriends };
  }, [data.social.meetups, selectedYear]);

  const quickYears = useMemo(() => {
    const set = new Set([2024, 2025, 2026, 2027, selectedYear]);
    return Array.from(set).sort((a, b) => a - b);
  }, [selectedYear]);

  const friendCountByGroup = useMemo(() => {
    const map = {};
    for (const f of data.social.friends) {
      map[f.group] = (map[f.group] || 0) + 1;
    }
    return map;
  }, [data.social.friends]);

  const matrixSections = useMemo(() => {
    if (groupFilter !== 'all') {
      return [{ group: groupFilter, friends: filteredFriends }];
    }
    const orderedGroups = [
      ...data.social.groups,
      ...Array.from(
        new Set(filteredFriends.map((f) => f.group).filter((g) => !data.social.groups.includes(g)))
      ),
    ];
    return orderedGroups
      .map((grp) => ({
        group: grp,
        friends: filteredFriends.filter((f) => f.group === grp),
      }))
      .filter((sec) => sec.friends.length > 0);
  }, [groupFilter, filteredFriends, data.social.groups]);

  const selectedFriend =
    data.social.friends.find((f) => f.id === selectedFriendId) || null;
  const selectedFriendIdeas = useMemo(() => {
    if (!selectedFriend) return [];
    return data.vault.items.filter(
      (v) =>
        v.linkedTarget &&
        v.linkedTarget.type === 'friend' &&
        v.linkedTarget.friendId === selectedFriend.id
    );
  }, [data.vault.items, selectedFriend]);

  const selectedMeetupList = selectedMeetupKey
    ? meetupsByFriendMonth[selectedMeetupKey] || []
    : [];

  const handleQuickSwitchGroup = (friend, nextGroup) => {
    if (!friend || friend.group === nextGroup) return;
    updateData((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        groups: prev.social.groups.includes(nextGroup)
          ? prev.social.groups
          : [...prev.social.groups, nextGroup],
        friends: prev.social.friends.map((f) =>
          f.id === friend.id ? { ...f, group: nextGroup } : f
        ),
      },
    }));
    showToast({ message: `已將 ${friend.name} 歸類至「${nextGroup}」`, tone: 'success' });
  };

  // === Friend CRUD ===
  const handleSaveFriend = (payload) => {
    updateData((prev) => {
      const nextGroups = prev.social.groups.includes(payload.group)
        ? prev.social.groups
        : [...prev.social.groups, payload.group];

      if (editingFriend) {
        return {
          ...prev,
          social: {
            ...prev.social,
            groups: nextGroups,
            friends: prev.social.friends.map((f) =>
              f.id === editingFriend.id ? { ...f, ...payload } : f
            ),
          },
        };
      }
      const newId = createId('fr');
      return {
        ...prev,
        social: {
          ...prev.social,
          groups: nextGroups,
          friends: [
            {
              id: newId,
              ...payload,
              createdAt: getLocalISOString(),
            },
            ...prev.social.friends,
          ],
        },
      };
    });

    showToast({
      message: editingFriend
        ? `已更新 ${payload.name} 小檔案`
        : `已新增朋友 ${payload.name}`,
      tone: 'success',
    });
    setEditingFriend(null);
  };

  const handleDeleteFriend = (friend) => {
    setSelectedFriendId(null);
    mutateWithUndo(
      (prev) => ({
        ...prev,
        social: {
          ...prev.social,
          friends: prev.social.friends.filter((f) => f.id !== friend.id),
          meetups: prev.social.meetups.filter((m) => m.friendId !== friend.id),
        },
      }),
      `已從名單移除 ${friend.name}`
    );
  };

  // === Matrix Meetup Cell Click ===
  const makeDefaultDateForYearMonth = (yr, mo) => {
    const curYr = Number(today.slice(0, 4));
    const curMo = Number(today.slice(5, 7));
    if (yr === curYr && mo === curMo) return today;
    return `${yr}-${String(mo).padStart(2, '0')}-15`;
  };

  const handleCellClick = (friend, month) => {
    const key = `${friend.id}_${month}`;
    const existing = meetupsByFriendMonth[key] || [];

    if (existing.length === 0) {
      // Light up immediately & open meetup detail card for optional location/note
      setPopCellKey(key);
      setTimeout(() => setPopCellKey((c) => (c === key ? null : c)), 280);

      const newMeetup = {
        id: createId('mp'),
        friendId: friend.id,
        year: selectedYear,
        month,
        date: makeDefaultDateForYearMonth(selectedYear, month),
        location: '',
        note: '',
      };

      updateData((prev) => ({
        ...prev,
        social: {
          ...prev.social,
          meetups: [...prev.social.meetups, newMeetup],
        },
      }));
      setSelectedMeetupKey(key);
      showToast({
        message: `已點亮 ${friend.name} · ${month}月見面燈！可於下方補寫地點同備註`,
        tone: 'success',
      });
    } else {
      setSelectedMeetupKey((cur) => (cur === key ? null : key));
    }
  };

  const handleUpdateMeetup = (meetupId, patch) => {
    updateData((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        meetups: prev.social.meetups.map((m) => {
          if (m.id !== meetupId) return m;
          const nextDate = patch.date ?? m.date;
          const nextYear = nextDate ? Number(nextDate.slice(0, 4)) : m.year;
          const nextMonth = nextDate ? Number(nextDate.slice(5, 7)) : m.month;
          return { ...m, ...patch, year: nextYear, month: nextMonth };
        }),
      },
    }));
  };

  const handleAddAnotherMeetupInCell = () => {
    if (!selectedMeetupKey) return;
    const sep = selectedMeetupKey.lastIndexOf('_');
    const friendId = selectedMeetupKey.slice(0, sep);
    const mNum = Number(selectedMeetupKey.slice(sep + 1));
    updateData((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        meetups: [
          ...prev.social.meetups,
          {
            id: createId('mp'),
            friendId,
            year: selectedYear,
            month: mNum,
            date: makeDefaultDateForYearMonth(selectedYear, mNum),
            location: '',
            note: '',
          },
        ],
      },
    }));
  };

  const handleDeleteMeetup = (meetupId) => {
    mutateWithUndo(
      (prev) => ({
        ...prev,
        social: {
          ...prev.social,
          meetups: prev.social.meetups.filter((m) => m.id !== meetupId),
        },
      }),
      '已取消該次見面打卡'
    );
  };

  const selectedCellMeta = useMemo(() => {
    if (!selectedMeetupKey) return { friendName: '', month: '' };
    const sep = selectedMeetupKey.lastIndexOf('_');
    const fId = selectedMeetupKey.slice(0, sep);
    const mo = selectedMeetupKey.slice(sep + 1);
    return {
      friendName: data.social.friends.find((f) => f.id === fId)?.name || '',
      month: mo,
    };
  }, [selectedMeetupKey, data.social.friends]);

  return (
    <div className="section-stack animate-fade-in">
      {/* Header + Year Switcher + Add Friend */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-muted uppercase">
            08 · Social Circle
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            友情
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-card px-1.5 py-1">
            <button
              type="button"
              onClick={() => {
                setSelectedYear((y) => y - 1);
                setSelectedMeetupKey(null);
              }}
              aria-label="上一年"
              className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
            >
              <ChevronLeft size={15} strokeWidth={1.75} />
            </button>
            {quickYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setSelectedYear(yr);
                  setSelectedMeetupKey(null);
                }}
                className={[
                  'tabular-nums rounded-lg px-2 py-1 text-xs font-medium transition-colors',
                  selectedYear === yr
                    ? 'bg-matcha text-paper shadow-card'
                    : 'text-muted hover:bg-subtle hover:text-ink',
                ].join(' ')}
              >
                {yr}年
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSelectedYear((y) => y + 1);
                setSelectedMeetupKey(null);
              }}
              aria-label="下一年"
              className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
            >
              <ChevronRight size={15} strokeWidth={1.75} />
            </button>
          </div>

          <span className="tabular-nums rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-muted">
            {selectedYear} 年共見面 <strong className="text-ink">{yearMeetupStats.total}</strong> 次 ·{' '}
            <strong className="text-matcha">{yearMeetupStats.uniqueFriends}</strong> 位朋友
          </span>

          <button
            type="button"
            onClick={() => {
              setEditingFriend(null);
              setFriendModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-matcha px-3.5 py-2 text-xs font-medium text-paper transition-opacity hover:opacity-90"
          >
            <Plus size={14} strokeWidth={2} />
            新增朋友
          </button>
        </div>
      </div>

      {/* Gentle Reminder Strip (> 3 months since last meetup) */}
      {overdueKeyFriends.length > 0 && (
        <BentoCard className="border-terracotta/30 bg-terracotta/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock size={16} strokeWidth={1.75} className="text-terracotta" />
              <span className="text-sm font-semibold text-ink">
                久未聯絡溫和提醒（超過 3 個月未見面）
              </span>
            </div>
            <span className="text-xs text-muted">點擊姓名查看喜好約食飯</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {overdueKeyFriends.map(({ friend, latest, monthsAgo }) => (
              <button
                key={friend.id}
                type="button"
                onClick={() => setSelectedFriendId(friend.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-terracotta/30 bg-card px-3 py-1.5 text-xs transition-colors hover:border-terracotta"
              >
                <span className="font-semibold text-ink">{friend.name}</span>
                <span className="tabular-nums text-terracotta">
                  {latest ? `約 ${Math.floor(monthsAgo)} 個月前` : '未有紀錄'}
                </span>
              </button>
            ))}
          </div>
        </BentoCard>
      )}

      {/* Group Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setGroupFilter('all')}
          className={[
            'tabular-nums rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            groupFilter === 'all'
              ? 'border-matcha bg-matcha/15 text-matcha'
              : 'border-line bg-card text-muted hover:text-ink',
          ].join(' ')}
        >
          全部朋友 ({data.social.friends.length})
        </button>
        {data.social.groups.map((grp) => (
          <button
            key={grp}
            type="button"
            onClick={() => setGroupFilter(grp)}
            className={[
              'tabular-nums rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              groupFilter === grp
                ? 'border-matcha bg-matcha/15 text-matcha'
                : 'border-line bg-card text-muted hover:text-ink',
            ].join(' ')}
          >
            {grp} ({friendCountByGroup[grp] || 0})
          </button>
        ))}
      </div>

      {/* Friends x 1-12 Months Cross-tab Matrix (split into 較親近 / 較疏) */}
      {filteredFriends.length > 0 ? (
        <BentoCard noPad className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-paper/70 text-muted">
                  <th className="sticky left-0 z-10 min-w-[140px] border-r border-line/60 bg-paper px-3 py-3 font-semibold text-ink sm:px-4">
                    朋友姓名
                  </th>
                  {months.map((m) => (
                    <th
                      key={m}
                      className="tabular-nums px-2 py-3 text-center font-medium"
                    >
                      {m}月
                    </th>
                  ))}
                </tr>
              </thead>
              {matrixSections.map((section) => (
                <tbody key={section.group} className="divide-y divide-line/60">
                  <tr className="border-y border-line/70 bg-subtle/60">
                    <td
                      colSpan={13}
                      className="px-3 py-2 text-[11px] font-semibold tracking-wide text-muted sm:px-4"
                    >
                      <span
                        className={[
                          'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px]',
                          section.group === '較親近'
                            ? 'bg-matcha/15 text-matcha'
                            : 'bg-card text-muted border border-line',
                        ].join(' ')}
                      >
                        {section.group}
                        <span className="tabular-nums opacity-80">({section.friends.length})</span>
                      </span>
                    </td>
                  </tr>
                  {section.friends.map((friend) => (
                    <tr key={friend.id} className="hover:bg-subtle/35">
                      <td className="sticky left-0 z-10 min-w-[140px] border-r border-line/60 bg-card px-3 py-2.5 sm:px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedFriendId(friend.id)}
                          className="flex items-center gap-2 text-left hover:text-matcha"
                        >
                          <span className="font-semibold text-ink">{friend.name}</span>
                          {friend.isKeyContact && (
                            <span
                              title="重點聯絡"
                              className="text-[10px] text-terracotta"
                            >
                              ★
                            </span>
                          )}
                        </button>
                      </td>

                      {months.map((m) => {
                        const key = `${friend.id}_${m}`;
                        const list = meetupsByFriendMonth[key] || [];
                        const lit = list.length > 0;
                        const isSelectedCell = selectedMeetupKey === key;

                        return (
                          <td key={m} className="px-1.5 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleCellClick(friend, m)}
                              title={
                                lit
                                  ? `${friend.name} · ${selectedYear}年${m}月見面（點擊查看／編輯詳情）`
                                  : `點擊點亮 ${friend.name} ${selectedYear}年${m}月見面燈`
                              }
                              className={[
                                'mx-auto flex h-7 w-7 items-center justify-center rounded-full transition-all',
                                lit
                                  ? 'bg-matcha text-paper shadow-card hover:scale-105'
                                  : 'bg-subtle/60 text-muted/40 hover:bg-matcha/20 hover:text-matcha',
                                isSelectedCell ? 'ring-2 ring-terracotta ring-offset-1 ring-offset-card' : '',
                                popCellKey === key ? 'animate-check-pop' : '',
                              ].join(' ')}
                            >
                              {lit ? (
                                <span className="tabular-nums text-[11px] font-semibold">
                                  {list.length > 1 ? list.length : '✓'}
                                </span>
                              ) : (
                                '·'
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </BentoCard>
      ) : (
        <EmptyState
          icon={Users}
          title="此分組未有朋友名單"
          description="點擊右上角「+ 新增朋友」建立人脈檔案。"
        />
      )}

      {/* Selected Meetup Detail & Inline Editor Card */}
      {selectedMeetupKey && selectedMeetupList.length > 0 && (
        <BentoCard className="border-matcha/40">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                {selectedCellMeta.friendName} · {selectedYear}年{selectedCellMeta.month}月 見面紀錄
              </h3>
              <p className="text-[11px] text-muted">可隨時補寫日期、地點或見面小記</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddAnotherMeetupInCell}
                className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-matcha"
              >
                <Plus size={12} strokeWidth={2} />
                呢月再約多一次
              </button>
              <button
                type="button"
                onClick={() => setSelectedMeetupKey(null)}
                aria-label="關閉見面詳情"
                className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-ink"
              >
                <X size={15} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            {selectedMeetupList.map((mp) => (
              <div
                key={mp.id}
                className="grid grid-cols-1 items-center gap-2 rounded-xl bg-paper p-3 sm:grid-cols-12"
              >
                <input
                  type="date"
                  value={mp.date}
                  onChange={(e) => handleUpdateMeetup(mp.id, { date: e.target.value })}
                  className="tabular-nums rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-3"
                />
                <div className="flex items-center gap-1.5 sm:col-span-4">
                  <MapPin size={14} strokeWidth={1.75} className="shrink-0 text-terracotta" />
                  <input
                    type="text"
                    value={mp.location || ''}
                    onChange={(e) => handleUpdateMeetup(mp.id, { location: e.target.value })}
                    placeholder="見面地點（如：大坑咖啡店）"
                    className="w-full rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha"
                  />
                </div>
                <input
                  type="text"
                  value={mp.note || ''}
                  onChange={(e) => handleUpdateMeetup(mp.id, { note: e.target.value })}
                  placeholder="傾咗啲咩／備註..."
                  className="rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink outline-none focus:border-matcha sm:col-span-4"
                />
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => handleDeleteMeetup(mp.id)}
                    aria-label="刪除見面紀錄"
                    className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-terracotta"
                  >
                    <Trash2 size={14} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </BentoCard>
      )}

      {/* Friend Profile Drawer */}
      {selectedFriend && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-[1px]"
            onClick={() => setSelectedFriendId(null)}
          />
          <aside className="animate-fade-in relative h-full w-full max-w-md overflow-y-auto border-l border-line bg-card p-6 shadow-float">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-semibold text-ink">{selectedFriend.name}</h3>
                  <Badge tone="matcha">{selectedFriend.group}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted">歸類：</span>
                  {['較親近', '較疏'].map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => handleQuickSwitchGroup(selectedFriend, grp)}
                      className={[
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                        selectedFriend.group === grp
                          ? 'border-matcha bg-matcha/15 text-matcha'
                          : 'border-line bg-paper text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
                {selectedFriend.isKeyContact && (
                  <p className="mt-1.5 text-xs text-terracotta">
                    ★ 重點聯絡朋友（超過 3 個月會溫和提醒）
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingFriend(selectedFriend);
                    setFriendModalOpen(true);
                  }}
                  aria-label="編輯朋友資料"
                  className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-ink"
                >
                  <Pencil size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFriend(selectedFriend)}
                  aria-label="刪除朋友"
                  className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-terracotta"
                >
                  <Trash2 size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFriendId(null)}
                  aria-label="關閉檔案"
                  className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-ink"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-paper p-3.5 text-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <Cake size={13} strokeWidth={1.75} />
                  <span>生日</span>
                </div>
                <p className="tabular-nums mt-1 font-medium text-ink">
                  {selectedFriend.birthday || '未記錄'}
                </p>
              </div>

              <div className="rounded-xl bg-paper p-3.5 text-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <HeartHandshake size={13} strokeWidth={1.75} />
                  <span>對方喜好與話題</span>
                </div>
                <p className="mt-1 leading-relaxed text-ink">
                  {selectedFriend.likes || '未記錄'}
                </p>
              </div>

              <div className="rounded-xl bg-paper p-3.5 text-sm">
                <span className="text-xs font-semibold text-muted">近況備註</span>
                <p className="mt-1 leading-relaxed text-ink">
                  {selectedFriend.recentStatus || '未記錄'}
                </p>
              </div>

              {/* Cross-module Linked Ideas */}
              <div className="border-t border-line pt-4">
                <h4 className="text-xs font-semibold text-muted">
                  《靈感庫》關聯點子（禮物 / 餐廳）
                </h4>
                <div className="mt-2.5 space-y-2">
                  {selectedFriendIdeas.map((idea) => (
                    <div
                      key={idea.id}
                      className="flex items-start gap-2.5 rounded-xl border border-line bg-paper/70 p-3 text-xs"
                    >
                      <span className="mt-0.5 text-matcha">
                        {idea.tab === 'gifts' ? (
                          <Gift size={14} strokeWidth={1.75} />
                        ) : (
                          <Utensils size={14} strokeWidth={1.75} />
                        )}
                      </span>
                      <div>
                        <div className="font-semibold text-ink">{idea.title}</div>
                        <p className="mt-0.5 text-muted">{idea.reason}</p>
                      </div>
                    </div>
                  ))}
                  {selectedFriendIdeas.length === 0 && (
                    <p className="text-xs text-muted">暫無關聯禮物或餐廳點子。</p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      <FriendFormModal
        open={friendModalOpen}
        groups={data.social.groups}
        initialFriend={editingFriend}
        onClose={() => {
          setFriendModalOpen(false);
          setEditingFriend(null);
        }}
        onSave={handleSaveFriend}
      />
    </div>
  );
}
