'use client';

import { useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { IssueList } from '@/components/issues/IssueList';
import { IssueDetail } from '@/components/issues/IssueDetail';
import { KanbanBoard } from '@/components/issues/KanbanBoard';
import { CyclesView } from '@/components/cycles/CyclesView';
import { ProjectsView } from '@/components/projects/ProjectsView';
import { SettingsView } from '@/components/settings/SettingsView';
import { AsksView } from '@/components/asks/AsksView';
import { InsightsView } from '@/components/insights/InsightsView';
import { CreateIssueModal } from '@/components/modals/CreateIssueModal';
import { CreateAskModal } from '@/components/asks/CreateAskModal';
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';
import { useStore } from '@/store';
import { Loader2 } from 'lucide-react';

export default function Home() {
  useKeyboardNavigation();
  const { selectedIssueId, initialize, isLoading, isInitialized, activeView } = useStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (!isInitialized) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--background)]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
          <p className="text-sm text-[var(--muted)]">Loading...</p>
        </div>
      </div>
    );
  }

  const isKanbanView = activeView === 'kanban';
  const isCyclesView = activeView === 'cycles';
  const isProjectsView = activeView === 'projects';
  const isSettingsView = activeView === 'settings';
  const isAsksView = activeView === 'asks';
  const isInsightsView = activeView === 'insights';

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {isInsightsView ? (
          <div className="flex-1 min-w-0 overflow-auto">
            <InsightsView />
          </div>
        ) : isAsksView ? (
          <>
            {/* Asks View */}
            <div className="flex-1 min-w-0 overflow-auto">
              <AsksView />
            </div>
          </>
        ) : isSettingsView ? (
          <>
            {/* Settings View */}
            <div className="flex-1 min-w-0 overflow-auto">
              <SettingsView />
            </div>
          </>
        ) : isProjectsView ? (
          <>
            {/* Projects View */}
            <div className="flex-1 min-w-0 overflow-auto">
              <ProjectsView />
            </div>
          </>
        ) : isCyclesView ? (
          <>
            {/* Cycles View */}
            <div className={`flex-1 min-w-0 ${selectedIssueId ? 'hidden md:block' : ''}`}>
              <CyclesView />
            </div>

            {/* Issue Detail Panel */}
            {selectedIssueId && (
              <div className="w-full md:w-96 lg:w-[480px] flex-shrink-0">
                <IssueDetail />
              </div>
            )}
          </>
        ) : isKanbanView ? (
          <>
            {/* Kanban Board */}
            <div className={`flex-1 min-w-0 ${selectedIssueId ? 'hidden lg:block' : ''}`}>
              <KanbanBoard />
            </div>

            {/* Issue Detail Panel */}
            {selectedIssueId && (
              <div className="w-full lg:w-96 xl:w-[480px] flex-shrink-0">
                <IssueDetail />
              </div>
            )}
          </>
        ) : (
          <>
            {/* Issue List */}
            <div className={`flex-1 min-w-0 ${selectedIssueId ? 'hidden md:block' : ''}`}>
              <IssueList />
            </div>

            {/* Issue Detail Panel */}
            {selectedIssueId && (
              <div className="w-full md:w-96 lg:w-[480px] flex-shrink-0">
                <IssueDetail />
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <CreateIssueModal />
      <CreateAskModal />
    </div>
  );
}
