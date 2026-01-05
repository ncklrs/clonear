// Core types for the Linear clone

export type IssueStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';

export type IssuePriority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

export type IssueLabel = {
  id: string;
  name: string;
  color: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  settings?: UserSettings;
};

export type UserSettings = {
  theme?: 'light' | 'dark' | 'system';
  compactMode?: boolean;
  showAvatars?: boolean;
  notifications?: {
    desktop?: boolean;
    sound?: boolean;
  };
  keyboardShortcuts?: boolean;
};

export type TeamMemberRole = 'owner' | 'admin' | 'member';

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: TeamMemberRole;
  createdAt: string;
};

// Project-related types for Linear Plan
export type ProjectStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled' | 'paused';

export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';

export type Project = {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  leadId?: string;
  status: ProjectStatus;
  startDate?: Date;
  targetDate?: Date;
  health?: ProjectHealth;
  progress?: number;
  initiativeId?: string;
};

export type Milestone = {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  targetDate?: Date;
  completedAt?: Date;
  sortOrder: number;
};

export type ProjectDependency = {
  id: string;
  projectId: string;
  dependsOnId: string;
};

export type Initiative = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'completed' | 'cancelled';
  ownerId?: string;
};

export type ProjectUpdate = {
  id: string;
  projectId: string;
  health: ProjectHealth;
  body: string;
  createdAt: Date;
  userId: string;
};

export type Team = {
  id: string;
  name: string;
  key: string; // e.g., "ENG", "DES"
  icon?: string;
  color: string;
};

export type CycleStatus = 'upcoming' | 'active' | 'completed';

export type Cycle = {
  id: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  status: CycleStatus;
  teamId: string;
  issueCount?: number;
  completedCount?: number;
};

export type Issue = {
  id: string;
  identifier: string; // e.g., "ENG-123"
  title: string;
  description?: string;
  status: IssueStatus;
  priority: IssuePriority;
  assigneeId?: string;
  projectId?: string;
  cycleId?: string;
  teamId: string;
  labels: string[];
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
  estimate?: number;
  parentId?: string;
  sortOrder: number;
};

// Issue relation types
export type IssueRelationType = 'blocks' | 'blocked_by' | 'relates_to' | 'duplicate';

export type IssueRelation = {
  id: string;
  issueId: string;
  relatedIssueId: string;
  type: IssueRelationType;
  createdAt: string;
  relatedIssue?: {
    id: string;
    identifier: string;
    title: string;
    status: string;
    priority: string;
  };
};

export type View = {
  id: string;
  name: string;
  icon: string;
  filter?: IssueFilter;
};

export type IssueFilter = {
  status?: IssueStatus[];
  priority?: IssuePriority[];
  assigneeId?: string[];
  projectId?: string[];
  labels?: string[];
  search?: string;
};

// Status configuration
export const STATUS_CONFIG: Record<IssueStatus, { label: string; color: string; icon: string }> = {
  backlog: { label: 'Backlog', color: '#6b7280', icon: 'circle-dashed' },
  todo: { label: 'Todo', color: '#6366f1', icon: 'circle' },
  in_progress: { label: 'In Progress', color: '#f59e0b', icon: 'circle-dot' },
  in_review: { label: 'In Review', color: '#8b5cf6', icon: 'circle-dot' },
  done: { label: 'Done', color: '#22c55e', icon: 'check-circle-2' },
  cancelled: { label: 'Cancelled', color: '#ef4444', icon: 'x-circle' },
};

export const PRIORITY_CONFIG: Record<IssuePriority, { label: string; color: string; icon: string }> = {
  urgent: { label: 'Urgent', color: '#ef4444', icon: 'signal' },
  high: { label: 'High', color: '#f97316', icon: 'signal' },
  medium: { label: 'Medium', color: '#eab308', icon: 'signal' },
  low: { label: 'Low', color: '#6b7280', icon: 'signal' },
  none: { label: 'No Priority', color: '#9ca3af', icon: 'minus' },
};

export const PROJECT_STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; icon: string }> = {
  planned: { label: 'Planned', color: '#6b7280', icon: 'calendar' },
  in_progress: { label: 'In Progress', color: '#3b82f6', icon: 'play-circle' },
  completed: { label: 'Completed', color: '#22c55e', icon: 'check-circle-2' },
  cancelled: { label: 'Cancelled', color: '#ef4444', icon: 'x-circle' },
  paused: { label: 'Paused', color: '#f59e0b', icon: 'pause-circle' },
};

export const PROJECT_HEALTH_CONFIG: Record<ProjectHealth, { label: string; color: string; icon: string }> = {
  on_track: { label: 'On Track', color: '#22c55e', icon: 'check-circle' },
  at_risk: { label: 'At Risk', color: '#f59e0b', icon: 'alert-triangle' },
  off_track: { label: 'Off Track', color: '#ef4444', icon: 'alert-circle' },
};

export const RELATION_TYPE_CONFIG: Record<IssueRelationType, { label: string; color: string; icon: string }> = {
  blocks: { label: 'Blocks', color: '#ef4444', icon: 'octagon' },
  blocked_by: { label: 'Blocked by', color: '#f97316', icon: 'octagon' },
  relates_to: { label: 'Relates to', color: '#6366f1', icon: 'link' },
  duplicate: { label: 'Duplicate of', color: '#8b5cf6', icon: 'copy' },
};

// GitHub Integration types
export type GitHubRepo = {
  id: string;
  teamId: string;
  repoOwner: string;
  repoName: string;
  installationId?: string;
  createdAt: string;
};

export type GitHubPRState = 'open' | 'merged' | 'closed';

export type GitHubPullRequest = {
  id: string;
  issueId: string;
  repoId: string;
  prNumber: number;
  title: string;
  state: GitHubPRState;
  branch?: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  repo?: GitHubRepo;
};

export type GitHubCommit = {
  id: string;
  issueId: string;
  repoId: string;
  sha: string;
  message: string;
  author?: string;
  url: string;
  createdAt: string;
  repo?: GitHubRepo;
};

export type GitHubAutomation = {
  teamId: string;
  autoAssignOnBranch: boolean;
  autoProgressOnBranch: boolean;
  autoDoneOnMerge: boolean;
};

export const GITHUB_PR_STATE_CONFIG: Record<GitHubPRState, { label: string; color: string; bgColor: string }> = {
  open: { label: 'Open', color: '#22c55e', bgColor: '#22c55e20' },
  merged: { label: 'Merged', color: '#8b5cf6', bgColor: '#8b5cf620' },
  closed: { label: 'Closed', color: '#ef4444', bgColor: '#ef444420' },
};

// Linear Asks types
export type AskStatus = 'pending' | 'accepted' | 'declined' | 'snoozed';

export type AskSource = 'slack' | 'email' | 'form';

export type Ask = {
  id: string;
  teamId: string;
  title: string;
  description?: string;
  source: AskSource;
  sourceId?: string;
  requesterName: string;
  requesterEmail?: string;
  status: AskStatus;
  priority: IssuePriority;
  snoozedUntil?: Date;
  issueId?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AskChannel = {
  id: string;
  teamId: string;
  name: string;
  type: 'slack' | 'email';
  channelId?: string;
  autoCreate: boolean;
  template?: string;
  createdAt: Date;
};

export type AskComment = {
  id: string;
  askId: string;
  userId?: string;
  body: string;
  isExternal: boolean;
  createdAt: Date;
};

export const ASK_STATUS_CONFIG: Record<AskStatus, { label: string; color: string; icon: string }> = {
  pending: { label: 'Pending', color: '#f59e0b', icon: 'clock' },
  accepted: { label: 'Accepted', color: '#22c55e', icon: 'check-circle' },
  declined: { label: 'Declined', color: '#ef4444', icon: 'x-circle' },
  snoozed: { label: 'Snoozed', color: '#6366f1', icon: 'alarm-clock' },
};

export const ASK_SOURCE_CONFIG: Record<AskSource, { label: string; color: string; icon: string }> = {
  slack: { label: 'Slack', color: '#4A154B', icon: 'slack' },
  email: { label: 'Email', color: '#EA4335', icon: 'mail' },
  form: { label: 'Form', color: '#6366f1', icon: 'file-text' },
};

// Project Documents types
export type ProjectDocument = {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
};

// Insights types
export type InsightMetrics = {
  issueCount: number;
  completedCount: number;
  effort: number;
  avgCycleTime: number | null;
  avgLeadTime: number | null;
  avgTriageTime: number | null;
  avgIssueAge: number | null;
};

export type TimeSeriesDataPoint = {
  date: string;
  value: number;
};

export type DistributionDataPoint = {
  name: string;
  value: number;
  color?: string;
};

// Dashboard types
export type Dashboard = {
  id: string;
  name: string;
  description?: string;
  ownerId?: string;
  teamId?: string;
  isShared: boolean;
  layout: string;
  createdAt: Date;
  updatedAt: Date;
  widgetCount?: number;
};

export type WidgetType = 'chart' | 'metric' | 'table';
export type ChartType = 'bar' | 'line' | 'pie' | 'area';
export type MetricType = 'issue_count' | 'completed' | 'effort' | 'cycle_time' | 'lead_time' | 'triage_time' | 'issue_age';

export type DashboardWidget = {
  id: string;
  dashboardId: string;
  type: WidgetType;
  chartType?: ChartType;
  metric: MetricType;
  title?: string;
  filters: string;
  groupBy?: string;
  timeRange: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
  createdAt: Date;
};
