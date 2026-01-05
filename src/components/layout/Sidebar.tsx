'use client';

import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import {
  LayoutGrid,
  Inbox,
  Circle,
  CircleDot,
  CheckCircle2,
  FolderKanban,
  Settings,
  Search,
  Plus,
  ChevronDown,
  Layers,
  Users,
  Archive,
  Kanban,
  Folder,
  MessageSquarePlus,
  BarChart3,
} from 'lucide-react';

const navigation = [
  { id: 'inbox', name: 'Inbox', icon: Inbox },
  { id: 'my-issues', name: 'My Issues', icon: Circle },
  { id: 'asks', name: 'Asks', icon: MessageSquarePlus, hasBadge: true },
];

const views = [
  { id: 'all', name: 'All Issues', icon: LayoutGrid },
  { id: 'kanban', name: 'Board', icon: Kanban },
  { id: 'active', name: 'Active', icon: CircleDot },
  { id: 'backlog', name: 'Backlog', icon: Archive },
  { id: 'cycles', name: 'Cycles', icon: FolderKanban },
  { id: 'projects', name: 'Projects', icon: Folder },
  { id: 'insights', name: 'Insights', icon: BarChart3 },
];

export function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
    activeView,
    setActiveView,
    openCreateModal,
    teams,
    projects,
    getPendingAsksCount,
  } = useStore();

  const pendingAsksCount = getPendingAsksCount();

  const team = teams[0] || { id: '', name: 'Loading', key: 'L', color: '#6366f1' };

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-[var(--card)] border-r border-[var(--border)] transition-all duration-200',
        sidebarCollapsed ? 'w-14' : 'w-60'
      )}
    >
      {/* Header */}
      <div className="flex items-center h-12 px-3 border-b border-[var(--border)]">
        <button
          onClick={toggleSidebar}
          className="flex items-center gap-2 hover:bg-[var(--card-hover)] rounded px-2 py-1 transition-colors"
        >
          <div
            className="w-5 h-5 rounded flex items-center justify-center text-xs font-semibold text-white"
            style={{ backgroundColor: team.color }}
          >
            {team.key[0]}
          </div>
          {!sidebarCollapsed && (
            <>
              <span className="text-sm font-medium truncate">{team.name}</span>
              <ChevronDown className="w-3 h-3 text-[var(--muted)]" />
            </>
          )}
        </button>
      </div>

      {/* Search */}
      {!sidebarCollapsed && (
        <div className="px-3 py-2">
          <button className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-[var(--muted)] bg-[var(--background)] rounded border border-[var(--border)] hover:border-[var(--muted)] transition-colors">
            <Search className="w-4 h-4" />
            <span>Search...</span>
            <kbd className="ml-auto kbd">⌘K</kbd>
          </button>
        </div>
      )}

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto py-2">
        <div className="px-2 space-y-0.5">
          {navigation.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.name}
              collapsed={sidebarCollapsed}
              active={activeView === item.id}
              onClick={() => setActiveView(item.id)}
              badge={item.hasBadge && pendingAsksCount > 0 ? pendingAsksCount : undefined}
            />
          ))}
        </div>

        {/* Views Section */}
        <div className="mt-4">
          {!sidebarCollapsed && (
            <div className="px-4 py-1.5 text-xs font-medium text-[var(--muted)] uppercase tracking-wide">
              Views
            </div>
          )}
          <div className="px-2 space-y-0.5">
            {views.map((view) => (
              <SidebarItem
                key={view.id}
                icon={view.icon}
                label={view.name}
                collapsed={sidebarCollapsed}
                active={activeView === view.id}
                onClick={() => setActiveView(view.id)}
              />
            ))}
          </div>
        </div>

        {/* Projects Section */}
        <div className="mt-4">
          {!sidebarCollapsed && (
            <div className="px-4 py-1.5 text-xs font-medium text-[var(--muted)] uppercase tracking-wide flex items-center justify-between">
              <span>Projects</span>
              <button className="hover:text-[var(--foreground)] transition-colors">
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}
          <div className="px-2 space-y-0.5">
            {projects.map((project) => (
              <SidebarItem
                key={project.id}
                icon={FolderKanban}
                label={project.name}
                collapsed={sidebarCollapsed}
                iconColor={project.color}
                onClick={() => {}}
              />
            ))}
          </div>
        </div>

        {/* Teams Section */}
        <div className="mt-4">
          {!sidebarCollapsed && (
            <div className="px-4 py-1.5 text-xs font-medium text-[var(--muted)] uppercase tracking-wide">
              Your Teams
            </div>
          )}
          <div className="px-2 space-y-0.5">
            <SidebarItem
              icon={Layers}
              label={team.name}
              collapsed={sidebarCollapsed}
              iconColor={team.color}
            />
          </div>
        </div>
      </nav>

      {/* Create Button */}
      <div className="p-2 border-t border-[var(--border)]">
        <button
          onClick={openCreateModal}
          className={cn(
            'flex items-center gap-2 w-full rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors',
            sidebarCollapsed ? 'p-2 justify-center' : 'px-3 py-2'
          )}
        >
          <Plus className="w-4 h-4" />
          {!sidebarCollapsed && <span className="text-sm font-medium">New Issue</span>}
        </button>
      </div>

      {/* Settings */}
      <div className="p-2 border-t border-[var(--border)]">
        <SidebarItem
          icon={Settings}
          label="Settings"
          collapsed={sidebarCollapsed}
          active={activeView === 'settings'}
          onClick={() => setActiveView('settings')}
        />
      </div>
    </aside>
  );
}

interface SidebarItemProps {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  collapsed?: boolean;
  active?: boolean;
  iconColor?: string;
  badge?: number;
  onClick?: () => void;
}

function SidebarItem({ icon: Icon, label, collapsed, active, iconColor, badge, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 w-full rounded px-2 py-1.5 text-sm transition-colors',
        active
          ? 'bg-[var(--accent)] text-white'
          : 'text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)]',
        collapsed && 'justify-center'
      )}
    >
      <Icon
        className="w-4 h-4 flex-shrink-0"
        style={iconColor ? { color: iconColor } : undefined}
      />
      {!collapsed && (
        <>
          <span className="truncate flex-1 text-left">{label}</span>
          {badge !== undefined && badge > 0 && (
            <span className={cn(
              'px-1.5 py-0.5 text-[10px] font-medium rounded-full',
              active
                ? 'bg-white/20 text-white'
                : 'bg-[var(--accent)] text-white'
            )}>
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </>
      )}
    </button>
  );
}
