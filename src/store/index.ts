import { create } from 'zustand';
import { Issue, IssueStatus, IssuePriority, Team, User, Project, IssueFilter, IssueLabel, Cycle, CycleStatus, Ask, AskStatus, AskSource, UserSettings } from '@/types';
import { tabSync } from '@/lib/sync';

// Default preferences
const defaultPreferences: UserSettings = {
  theme: 'dark',
  compactMode: false,
  showAvatars: true,
  notifications: {
    desktop: true,
    sound: false,
  },
  keyboardShortcuts: true,
};

// Apply theme to document
function applyTheme(theme: 'light' | 'dark' | 'system') {
  if (typeof window === 'undefined') return;

  let effectiveTheme: 'light' | 'dark' = 'dark';

  if (theme === 'system') {
    effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } else {
    effectiveTheme = theme;
  }

  document.documentElement.setAttribute('data-theme', effectiveTheme);
}

// Apply compact mode to document
function applyCompactMode(compact: boolean) {
  if (typeof window === 'undefined') return;
  document.documentElement.setAttribute('data-compact', compact.toString());
}

interface AppState {
  // Data
  issues: Issue[];
  teams: Team[];
  users: User[];
  projects: Project[];
  labels: IssueLabel[];
  cycles: Cycle[];
  asks: Ask[];
  asksLoading: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // User Preferences
  preferences: UserSettings;
  currentUserId: string | null;

  // UI State
  selectedIssueId: string | null;
  selectedAskId: string | null;
  sidebarCollapsed: boolean;
  activeView: string;
  filter: IssueFilter;
  searchQuery: string;
  isCreateModalOpen: boolean;
  isCreateAskModalOpen: boolean;

  // Actions
  initialize: () => Promise<void>;
  setSelectedIssue: (id: string | null) => void;
  setSelectedAsk: (id: string | null) => void;
  toggleSidebar: () => void;
  setActiveView: (view: string) => void;
  setFilter: (filter: IssueFilter) => void;
  setSearchQuery: (query: string) => void;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  openCreateAskModal: () => void;
  closeCreateAskModal: () => void;

  // Issue CRUD
  createIssue: (issue: Omit<Issue, 'id' | 'identifier' | 'createdAt' | 'updatedAt' | 'sortOrder'>) => Promise<Issue>;
  updateIssue: (id: string, updates: Partial<Issue>) => Promise<void>;
  deleteIssue: (id: string) => Promise<void>;
  refreshIssues: () => Promise<void>;

  // User CRUD
  fetchUsers: () => Promise<void>;

  // Labels
  refreshLabels: () => Promise<void>;
  createLabel: (label: { name: string; color: string; teamId?: string }) => Promise<IssueLabel>;
  updateLabel: (id: string, updates: { name?: string; color?: string }) => Promise<void>;
  deleteLabel: (id: string) => Promise<void>;

  // Cycle CRUD
  refreshCycles: () => Promise<void>;
  getCycleById: (id: string) => Cycle | undefined;

  // Ask CRUD
  fetchAsks: () => Promise<void>;
  createAsk: (ask: Omit<Ask, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Ask>;
  acceptAsk: (id: string, options?: { assigneeId?: string; projectId?: string }) => Promise<{ ask: Ask; issue: Issue }>;
  declineAsk: (id: string) => Promise<void>;
  snoozeAsk: (id: string, until: Date) => Promise<void>;
  getAskById: (id: string) => Ask | undefined;
  getPendingAsksCount: () => number;

  // Preferences
  updatePreferences: (updates: Partial<UserSettings>) => Promise<void>;
  setTheme: (theme: 'light' | 'dark' | 'system') => Promise<void>;
  setCompactMode: (enabled: boolean) => Promise<void>;
  setShowAvatars: (enabled: boolean) => Promise<void>;
  setDesktopNotifications: (enabled: boolean) => Promise<void>;
  setSoundNotifications: (enabled: boolean) => Promise<void>;
  setKeyboardShortcuts: (enabled: boolean) => Promise<void>;

  // Computed
  getFilteredIssues: () => Issue[];
  getIssueById: (id: string) => Issue | undefined;
  getUserById: (id: string) => User | undefined;
  getProjectById: (id: string) => Project | undefined;
  getLabelById: (id: string) => IssueLabel | undefined;
}

// Transform API response to our Cycle type
function transformCycle(data: Record<string, unknown>): Cycle {
  return {
    id: data.id as string,
    name: data.name as string,
    description: data.description as string | undefined,
    startDate: new Date(data.start_date as string),
    endDate: new Date(data.end_date as string),
    status: data.status as CycleStatus,
    teamId: data.team_id as string,
    issueCount: data.issue_count as number | undefined,
    completedCount: data.completed_count as number | undefined,
  };
}

// Transform API response to our Issue type
function transformIssue(data: Record<string, unknown>): Issue {
  return {
    id: data.id as string,
    identifier: data.identifier as string,
    title: data.title as string,
    description: data.description as string | undefined,
    status: data.status as IssueStatus,
    priority: data.priority as IssuePriority,
    assigneeId: data.assignee_id as string | undefined,
    projectId: data.project_id as string | undefined,
    cycleId: data.cycle_id as string | undefined,
    teamId: data.team_id as string,
    labels: (data.labels as string[]) || [],
    createdAt: new Date(data.created_at as string),
    updatedAt: new Date(data.updated_at as string),
    dueDate: data.due_date ? new Date(data.due_date as string) : undefined,
    estimate: data.estimate as number | undefined,
    parentId: data.parent_id as string | undefined,
    sortOrder: data.sort_order as number,
  };
}

// Transform API response to our Ask type
function transformAsk(data: Record<string, unknown>): Ask {
  return {
    id: data.id as string,
    teamId: data.team_id as string,
    title: data.title as string,
    description: data.description as string | undefined,
    source: data.source as AskSource,
    sourceId: data.source_id as string | undefined,
    requesterName: data.requester_name as string,
    requesterEmail: data.requester_email as string | undefined,
    status: data.status as AskStatus,
    priority: data.priority as IssuePriority,
    snoozedUntil: data.snoozed_until ? new Date(data.snoozed_until as string) : undefined,
    issueId: data.issue_id as string | undefined,
    createdAt: new Date(data.created_at as string),
    updatedAt: new Date(data.updated_at as string),
  };
}

export const useStore = create<AppState>((set, get) => ({
  // Initial Data
  issues: [],
  teams: [],
  users: [],
  projects: [],
  labels: [],
  cycles: [],
  asks: [],
  asksLoading: false,
  isLoading: false,
  isInitialized: false,

  // User Preferences
  preferences: defaultPreferences,
  currentUserId: null,

  // Initial UI State
  selectedIssueId: null,
  selectedAskId: null,
  sidebarCollapsed: false,
  activeView: 'all',
  filter: {},
  searchQuery: '',
  isCreateModalOpen: false,
  isCreateAskModalOpen: false,

  // Initialize - fetch all data from API
  initialize: async () => {
    if (get().isInitialized) return;

    set({ isLoading: true });
    try {
      const [issuesRes, teamsRes, usersRes, projectsRes, labelsRes, cyclesRes] = await Promise.all([
        fetch('/api/issues'),
        fetch('/api/teams'),
        fetch('/api/users'),
        fetch('/api/projects'),
        fetch('/api/labels'),
        fetch('/api/cycles'),
      ]);

      const [issuesData, teamsData, usersData, projectsData, labelsData, cyclesData] = await Promise.all([
        issuesRes.json(),
        teamsRes.json(),
        usersRes.json(),
        projectsRes.json(),
        labelsRes.json(),
        cyclesRes.json(),
      ]);

      // For demo purposes, use first user as current user
      const currentUser = usersData[0];
      const currentUserId = currentUser?.id || null;

      // Load user preferences if available
      let userPreferences = defaultPreferences;
      if (currentUserId) {
        try {
          const userRes = await fetch(`/api/users/${currentUserId}`);
          const userData = await userRes.json();
          if (userData.settings) {
            userPreferences = { ...defaultPreferences, ...userData.settings };
          }
        } catch (error) {
          console.error('Failed to load user preferences:', error);
        }
      }

      // Apply theme and compact mode
      applyTheme(userPreferences.theme || 'dark');
      applyCompactMode(userPreferences.compactMode || false);

      // Listen for system theme changes
      if (typeof window !== 'undefined' && userPreferences.theme === 'system') {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
          const prefs = get().preferences;
          if (prefs.theme === 'system') {
            applyTheme('system');
          }
        });
      }

      set({
        issues: issuesData.map(transformIssue),
        teams: teamsData.map((t: Record<string, unknown>) => ({
          id: t.id,
          name: t.name,
          key: t.key,
          icon: t.icon,
          color: t.color,
        })),
        users: usersData.map((u: Record<string, unknown>) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          avatar: u.avatar,
        })),
        projects: projectsData.map((p: Record<string, unknown>) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          icon: p.icon,
          color: p.color,
          leadId: p.lead_id,
        })),
        labels: labelsData.map((l: Record<string, unknown>) => ({
          id: l.id,
          name: l.name,
          color: l.color,
        })),
        cycles: cyclesData.map(transformCycle),
        currentUserId,
        preferences: userPreferences,
        isInitialized: true,
        isLoading: false,
      });

      // Initialize tab sync and listen for updates from other tabs
      tabSync.initialize();
      tabSync.subscribe((event) => {
        switch (event.type) {
          case 'issues_updated':
          case 'issue_created':
          case 'issue_deleted':
            get().refreshIssues();
            break;
          case 'cycles_updated':
            get().refreshCycles();
            break;
        }
      });
    } catch (error) {
      console.error('Failed to initialize:', error);
      set({ isLoading: false });
    }
  },

  // Actions
  setSelectedIssue: (id) => set({ selectedIssueId: id }),
  setSelectedAsk: (id) => set({ selectedAskId: id }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setActiveView: (view) => set({ activeView: view, filter: {} }),
  setFilter: (filter) => set({ filter }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  openCreateModal: () => set({ isCreateModalOpen: true }),
  closeCreateModal: () => set({ isCreateModalOpen: false }),
  openCreateAskModal: () => set({ isCreateAskModalOpen: true }),
  closeCreateAskModal: () => set({ isCreateAskModalOpen: false }),

  // Issue CRUD
  createIssue: async (issueData) => {
    const response = await fetch('/api/issues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: issueData.title,
        description: issueData.description,
        status: issueData.status,
        priority: issueData.priority,
        assignee_id: issueData.assigneeId,
        project_id: issueData.projectId,
        team_id: issueData.teamId,
        labels: issueData.labels,
      }),
    });

    const data = await response.json();
    const newIssue = transformIssue(data);

    set((state) => ({
      issues: [newIssue, ...state.issues],
      isCreateModalOpen: false,
    }));

    // Broadcast to other tabs
    tabSync.broadcast('issue_created', { id: newIssue.id });

    return newIssue;
  },

  updateIssue: async (id, updates) => {
    // Optimistic update
    set((state) => ({
      issues: state.issues.map((issue) =>
        issue.id === id
          ? { ...issue, ...updates, updatedAt: new Date() }
          : issue
      ),
    }));

    // API call
    await fetch(`/api/issues/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: updates.title,
        description: updates.description,
        status: updates.status,
        priority: updates.priority,
        assignee_id: updates.assigneeId,
        project_id: updates.projectId,
        cycle_id: updates.cycleId,
        labels: updates.labels,
        sort_order: updates.sortOrder,
      }),
    });

    // Broadcast to other tabs
    tabSync.broadcast('issues_updated', { id });
  },

  deleteIssue: async (id) => {
    // Optimistic update
    set((state) => ({
      issues: state.issues.filter((issue) => issue.id !== id),
      selectedIssueId: state.selectedIssueId === id ? null : state.selectedIssueId,
    }));

    // API call
    await fetch(`/api/issues/${id}`, { method: 'DELETE' });

    // Broadcast to other tabs
    tabSync.broadcast('issue_deleted', { id });
  },

  refreshIssues: async () => {
    const response = await fetch('/api/issues');
    const data = await response.json();
    set({ issues: data.map(transformIssue) });
  },

  // User CRUD
  fetchUsers: async () => {
    const response = await fetch('/api/users');
    const data = await response.json();
    set({
      users: data.map((u: Record<string, unknown>) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        avatar: u.avatar,
      })),
    });
  },

  // Labels
  refreshLabels: async () => {
    const response = await fetch('/api/labels');
    const data = await response.json();
    set({
      labels: data.map((l: Record<string, unknown>) => ({
        id: l.id,
        name: l.name,
        color: l.color,
      })),
    });
  },

  createLabel: async (labelData) => {
    const response = await fetch('/api/labels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: labelData.name,
        color: labelData.color,
        team_id: labelData.teamId,
      }),
    });

    const data = await response.json();
    const newLabel: IssueLabel = {
      id: data.id,
      name: data.name,
      color: data.color,
    };

    set((state) => ({
      labels: [...state.labels, newLabel],
    }));

    return newLabel;
  },

  updateLabel: async (id, updates) => {
    // Optimistic update
    set((state) => ({
      labels: state.labels.map((label) =>
        label.id === id ? { ...label, ...updates } : label
      ),
    }));

    await fetch(`/api/labels/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
  },

  deleteLabel: async (id) => {
    // Optimistic update
    set((state) => ({
      labels: state.labels.filter((label) => label.id !== id),
    }));

    await fetch(`/api/labels/${id}`, { method: 'DELETE' });
  },

  // Cycle CRUD
  refreshCycles: async () => {
    const response = await fetch('/api/cycles');
    const data = await response.json();
    set({ cycles: data.map(transformCycle) });
  },

  getCycleById: (id) => get().cycles.find((c) => c.id === id),

  // Ask CRUD
  fetchAsks: async () => {
    set({ asksLoading: true });
    try {
      const response = await fetch('/api/asks');
      const data = await response.json();
      set({ asks: data.map(transformAsk), asksLoading: false });
    } catch (error) {
      console.error('Failed to fetch asks:', error);
      set({ asksLoading: false });
    }
  },

  createAsk: async (askData) => {
    const response = await fetch('/api/asks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: askData.title,
        description: askData.description,
        source: askData.source,
        source_id: askData.sourceId,
        requester_name: askData.requesterName,
        requester_email: askData.requesterEmail,
        priority: askData.priority,
        team_id: askData.teamId,
      }),
    });

    const data = await response.json();
    const newAsk = transformAsk(data);

    set((state) => ({
      asks: [newAsk, ...state.asks],
      isCreateAskModalOpen: false,
    }));

    return newAsk;
  },

  acceptAsk: async (id, options = {}) => {
    const response = await fetch(`/api/asks/${id}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assignee_id: options.assigneeId,
        project_id: options.projectId,
      }),
    });

    const data = await response.json();
    const updatedAsk = transformAsk(data.ask);
    const newIssue = transformIssue(data.issue);

    set((state) => ({
      asks: state.asks.map((a) => (a.id === id ? updatedAsk : a)),
      issues: [newIssue, ...state.issues],
    }));

    // Broadcast to other tabs
    tabSync.broadcast('issue_created', { id: newIssue.id });

    return { ask: updatedAsk, issue: newIssue };
  },

  declineAsk: async (id) => {
    await fetch(`/api/asks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'declined' }),
    });

    set((state) => ({
      asks: state.asks.map((a) =>
        a.id === id ? { ...a, status: 'declined' as AskStatus, updatedAt: new Date() } : a
      ),
    }));
  },

  snoozeAsk: async (id, until) => {
    await fetch(`/api/asks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'snoozed',
        snoozed_until: until.toISOString(),
      }),
    });

    set((state) => ({
      asks: state.asks.map((a) =>
        a.id === id ? { ...a, status: 'snoozed' as AskStatus, snoozedUntil: until, updatedAt: new Date() } : a
      ),
    }));
  },

  getAskById: (id) => get().asks.find((a) => a.id === id),

  getPendingAsksCount: () => get().asks.filter((a) => a.status === 'pending').length,

  // Preferences
  updatePreferences: async (updates) => {
    const state = get();
    const newPreferences = { ...state.preferences, ...updates };

    // Update local state immediately
    set({ preferences: newPreferences });

    // Apply visual changes
    if (updates.theme !== undefined) {
      applyTheme(updates.theme);
    }
    if (updates.compactMode !== undefined) {
      applyCompactMode(updates.compactMode);
    }

    // Persist to API if we have a current user
    if (state.currentUserId) {
      try {
        await fetch(`/api/users/${state.currentUserId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: newPreferences }),
        });
      } catch (error) {
        console.error('Failed to save preferences:', error);
      }
    }
  },

  setTheme: async (theme) => {
    await get().updatePreferences({ theme });
  },

  setCompactMode: async (enabled) => {
    await get().updatePreferences({ compactMode: enabled });
  },

  setShowAvatars: async (enabled) => {
    await get().updatePreferences({ showAvatars: enabled });
  },

  setDesktopNotifications: async (enabled) => {
    const state = get();
    await get().updatePreferences({
      notifications: { ...state.preferences.notifications, desktop: enabled },
    });
  },

  setSoundNotifications: async (enabled) => {
    const state = get();
    await get().updatePreferences({
      notifications: { ...state.preferences.notifications, sound: enabled },
    });
  },

  setKeyboardShortcuts: async (enabled) => {
    await get().updatePreferences({ keyboardShortcuts: enabled });
  },

  // Computed
  getFilteredIssues: () => {
    const state = get();
    let filtered = [...state.issues];

    // Apply view filter
    if (state.activeView === 'active') {
      filtered = filtered.filter((i) =>
        i.status === 'in_progress' || i.status === 'in_review'
      );
    } else if (state.activeView === 'backlog') {
      filtered = filtered.filter((i) => i.status === 'backlog');
    }

    // Apply search
    if (state.searchQuery) {
      const query = state.searchQuery.toLowerCase();
      filtered = filtered.filter((i) =>
        i.title.toLowerCase().includes(query) ||
        i.identifier.toLowerCase().includes(query) ||
        i.description?.toLowerCase().includes(query)
      );
    }

    // Apply filters
    const { filter } = state;
    if (filter.status?.length) {
      filtered = filtered.filter((i) => filter.status!.includes(i.status));
    }
    if (filter.priority?.length) {
      filtered = filtered.filter((i) => filter.priority!.includes(i.priority));
    }
    if (filter.assigneeId?.length) {
      filtered = filtered.filter((i) => i.assigneeId && filter.assigneeId!.includes(i.assigneeId));
    }
    if (filter.projectId?.length) {
      filtered = filtered.filter((i) => i.projectId && filter.projectId!.includes(i.projectId));
    }

    // Sort by sortOrder
    return filtered.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  getIssueById: (id) => get().issues.find((i) => i.id === id),
  getUserById: (id) => get().users.find((u) => u.id === id),
  getProjectById: (id) => get().projects.find((p) => p.id === id),
  getLabelById: (id) => get().labels.find((l) => l.id === id),
}));
