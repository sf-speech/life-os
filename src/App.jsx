import { useEffect, useState } from 'react';
import { ToastProvider } from './store/ToastContext';
import { LifeOSProvider, useLifeOS } from './store/LifeOSContext';
import { DailyPulseBar } from './components/layout/DailyPulseBar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { MobileMoreDrawer } from './components/layout/MobileMoreDrawer';
import { SettingsModal } from './components/modals/SettingsModal';
import { WeeklyReviewModal } from './components/modals/WeeklyReviewModal';
import { QuickAddModal } from './components/modals/QuickAddModal';
import { SyncConflictModal } from './components/modals/SyncConflictModal';
import { ConfirmModal } from './components/modals/ConfirmModal';
import { QuickAddFab } from './components/ui/QuickAddFab';
import { UndoToastContainer } from './components/ui/UndoToast';

import { TodayFocusModule } from './modules/today-focus/TodayFocusModule';
import { GoalTrackingModule } from './modules/goal-tracking/GoalTrackingModule';
import { InsightsModule } from './modules/insights/InsightsModule';
import { FinancialStatusModule } from './modules/financial-status/FinancialStatusModule';
import { QuickNotesModule } from './modules/quick-notes/QuickNotesModule';
import { HighlightsModule } from './modules/highlights/HighlightsModule';
import { LoveModule } from './modules/love/LoveModule';
import { SocialCircleModule } from './modules/social-circle/SocialCircleModule';
import { IdeasModule } from './modules/ideas/IdeasModule';

function ActiveModuleView() {
  const { activeHash } = useLifeOS();

  switch (activeHash) {
    case '#/goals':
      return <GoalTrackingModule />;
    case '#/insights':
      return <InsightsModule />;
    case '#/finance':
      return <FinancialStatusModule />;
    case '#/notes':
      return <QuickNotesModule />;
    case '#/highlights':
      return <HighlightsModule />;
    case '#/love':
      return <LoveModule />;
    case '#/social':
      return <SocialCircleModule />;
    case '#/ideas':
      return <IdeasModule />;
    case '#/':
    default:
      return <TodayFocusModule />;
  }
}

function AppShell() {
  const [moreOpen, setMoreOpen] = useState(false);
  const {
    isQuickAddOpen,
    setIsQuickAddOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isWeeklyReviewOpen,
    setIsWeeklyReviewOpen,
    isConflictModalOpen,
    setIsConflictModalOpen,
    confirmState,
    closeConfirm,
  } = useLifeOS();

  // Global keyboard shortcuts: Cmd/Ctrl + K, '/', and Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickAddOpen((v) => !v);
        return;
      }

      if (
        e.key === '/' &&
        !isTyping &&
        !isQuickAddOpen &&
        !isSettingsOpen &&
        !isWeeklyReviewOpen &&
        !isConflictModalOpen &&
        !confirmState
      ) {
        e.preventDefault();
        setIsQuickAddOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (confirmState) {
          closeConfirm();
        } else if (isConflictModalOpen) {
          setIsConflictModalOpen(false);
        } else if (isQuickAddOpen) {
          setIsQuickAddOpen(false);
        } else if (isWeeklyReviewOpen) {
          setIsWeeklyReviewOpen(false);
        } else if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else if (moreOpen) {
          setMoreOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isQuickAddOpen,
    setIsQuickAddOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isWeeklyReviewOpen,
    setIsWeeklyReviewOpen,
    isConflictModalOpen,
    setIsConflictModalOpen,
    confirmState,
    closeConfirm,
    moreOpen,
  ]);

  return (
    <div className="hobonichi-canvas min-h-screen bg-paper text-ink">
      <DailyPulseBar />

      <div className="mx-auto flex max-w-7xl">
        <Sidebar />

        <main className="safe-bottom-pad min-w-0 flex-1 px-4 py-6 lg:px-8 lg:py-7">
          <ActiveModuleView />
        </main>
      </div>

      <MobileTabBar
        isMoreOpen={moreOpen}
        onOpenMore={() => setMoreOpen((v) => !v)}
      />
      <MobileMoreDrawer open={moreOpen} onClose={() => setMoreOpen(false)} />

      <QuickAddFab />
      <QuickAddModal />
      <SettingsModal />
      <WeeklyReviewModal />
      <SyncConflictModal />
      <ConfirmModal />
      <UndoToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <LifeOSProvider>
        <AppShell />
      </LifeOSProvider>
    </ToastProvider>
  );
}
