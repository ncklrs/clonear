import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  real,
  primaryKey,
  unique,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Teams
export const teams = pgTable('teams', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  key: text('key').notNull().unique(),
  icon: text('icon'),
  color: text('color').notNull(),
  created_at: timestamp('created_at').defaultNow(),
});

// Users
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  avatar: text('avatar'),
  password_hash: text('password_hash'),
  settings: text('settings').default('{}'),
  created_at: timestamp('created_at').defaultNow(),
});

// Team Members
export const teamMembers = pgTable(
  'team_members',
  {
    team_id: text('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    user_id: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('member'),
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.team_id, table.user_id] })]
);

// Issue Counters
export const issueCounters = pgTable('issue_counters', {
  team_id: text('team_id')
    .primaryKey()
    .references(() => teams.id),
  counter: integer('counter').notNull().default(0),
});

// Initiatives
export const initiatives = pgTable('initiatives', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  color: text('color'),
  status: text('status').notNull().default('active'),
  owner_id: text('owner_id').references(() => users.id),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Projects
export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  icon: text('icon'),
  color: text('color').notNull(),
  status: text('status').notNull().default('planned'),
  start_date: text('start_date'),
  target_date: text('target_date'),
  health: text('health').default('on_track'),
  progress: integer('progress').default(0),
  lead_id: text('lead_id').references(() => users.id),
  team_id: text('team_id').references(() => teams.id),
  initiative_id: text('initiative_id').references(() => initiatives.id),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Milestones
export const milestones = pgTable('milestones', {
  id: text('id').primaryKey(),
  project_id: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  target_date: text('target_date'),
  completed_at: text('completed_at'),
  sort_order: integer('sort_order').default(0),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Project Dependencies
export const projectDependencies = pgTable(
  'project_dependencies',
  {
    id: text('id').primaryKey(),
    project_id: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    depends_on_id: text('depends_on_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => [unique().on(table.project_id, table.depends_on_id)]
);

// Labels
export const labels = pgTable('labels', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color').notNull(),
  team_id: text('team_id').references(() => teams.id),
  created_at: timestamp('created_at').defaultNow(),
});

// Cycles
export const cycles = pgTable('cycles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  start_date: text('start_date').notNull(),
  end_date: text('end_date').notNull(),
  status: text('status').notNull().default('upcoming'),
  team_id: text('team_id')
    .notNull()
    .references(() => teams.id),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Issues
export const issues = pgTable('issues', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('backlog'),
  priority: text('priority').notNull().default('none'),
  assignee_id: text('assignee_id').references(() => users.id),
  project_id: text('project_id').references(() => projects.id),
  cycle_id: text('cycle_id').references(() => cycles.id),
  team_id: text('team_id')
    .notNull()
    .references(() => teams.id),
  parent_id: text('parent_id'),
  due_date: text('due_date'),
  estimate: integer('estimate'),
  sort_order: real('sort_order').notNull().default(0),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Issue Labels
export const issueLabels = pgTable(
  'issue_labels',
  {
    issue_id: text('issue_id')
      .notNull()
      .references(() => issues.id, { onDelete: 'cascade' }),
    label_id: text('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.issue_id, table.label_id] })]
);

// Issue Relations
export const issueRelationsTable = pgTable(
  'issue_relations',
  {
    id: text('id').primaryKey(),
    issue_id: text('issue_id')
      .notNull()
      .references(() => issues.id, { onDelete: 'cascade' }),
    related_issue_id: text('related_issue_id')
      .notNull()
      .references(() => issues.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => [unique().on(table.issue_id, table.related_issue_id, table.type)]
);

// Comments
export const comments = pgTable('comments', {
  id: text('id').primaryKey(),
  issue_id: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  user_id: text('user_id').references(() => users.id),
  parent_id: text('parent_id'),
  body: text('body').notNull(),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Activities
export const activities = pgTable('activities', {
  id: text('id').primaryKey(),
  issue_id: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  user_id: text('user_id').references(() => users.id),
  action: text('action').notNull(),
  field: text('field'),
  old_value: text('old_value'),
  new_value: text('new_value'),
  created_at: timestamp('created_at').defaultNow(),
});

// GitHub Repos
export const githubRepos = pgTable(
  'github_repos',
  {
    id: text('id').primaryKey(),
    team_id: text('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    repo_owner: text('repo_owner').notNull(),
    repo_name: text('repo_name').notNull(),
    installation_id: text('installation_id'),
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => [unique().on(table.team_id, table.repo_owner, table.repo_name)]
);

// GitHub Pull Requests
export const githubPullRequests = pgTable('github_pull_requests', {
  id: text('id').primaryKey(),
  issue_id: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  repo_id: text('repo_id')
    .notNull()
    .references(() => githubRepos.id, { onDelete: 'cascade' }),
  pr_number: integer('pr_number').notNull(),
  title: text('title').notNull(),
  state: text('state').notNull().default('open'),
  branch: text('branch'),
  url: text('url').notNull(),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// GitHub Commits
export const githubCommits = pgTable('github_commits', {
  id: text('id').primaryKey(),
  issue_id: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  repo_id: text('repo_id')
    .notNull()
    .references(() => githubRepos.id, { onDelete: 'cascade' }),
  sha: text('sha').notNull(),
  message: text('message').notNull(),
  author: text('author'),
  url: text('url').notNull(),
  created_at: timestamp('created_at').defaultNow(),
});

// GitHub Automations
export const githubAutomations = pgTable('github_automations', {
  team_id: text('team_id')
    .primaryKey()
    .references(() => teams.id, { onDelete: 'cascade' }),
  auto_assign_on_branch: boolean('auto_assign_on_branch').notNull().default(false),
  auto_progress_on_branch: boolean('auto_progress_on_branch').notNull().default(false),
  auto_done_on_merge: boolean('auto_done_on_merge').notNull().default(false),
});

// Project Documents
export const projectDocuments = pgTable('project_documents', {
  id: text('id').primaryKey(),
  project_id: text('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default('Untitled'),
  content: text('content').default(''),
  created_by: text('created_by').references(() => users.id),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Asks
export const asks = pgTable('asks', {
  id: text('id').primaryKey(),
  team_id: text('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  source: text('source').notNull().default('form'),
  source_id: text('source_id'),
  requester_name: text('requester_name').notNull(),
  requester_email: text('requester_email'),
  status: text('status').notNull().default('pending'),
  priority: text('priority').notNull().default('none'),
  snoozed_until: text('snoozed_until'),
  issue_id: text('issue_id').references(() => issues.id),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Ask Channels
export const askChannels = pgTable('ask_channels', {
  id: text('id').primaryKey(),
  team_id: text('team_id')
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: text('type').notNull(),
  channel_id: text('channel_id'),
  auto_create: boolean('auto_create').notNull().default(false),
  template: text('template'),
  created_at: timestamp('created_at').defaultNow(),
});

// Ask Comments
export const askComments = pgTable('ask_comments', {
  id: text('id').primaryKey(),
  ask_id: text('ask_id')
    .notNull()
    .references(() => asks.id, { onDelete: 'cascade' }),
  user_id: text('user_id').references(() => users.id),
  body: text('body').notNull(),
  is_external: boolean('is_external').notNull().default(false),
  created_at: timestamp('created_at').defaultNow(),
});

// Issue Status History
export const issueStatusHistory = pgTable('issue_status_history', {
  id: text('id').primaryKey(),
  issue_id: text('issue_id')
    .notNull()
    .references(() => issues.id, { onDelete: 'cascade' }),
  from_status: text('from_status'),
  to_status: text('to_status').notNull(),
  changed_at: timestamp('changed_at').defaultNow(),
  changed_by: text('changed_by').references(() => users.id),
});

// Dashboards
export const dashboards = pgTable('dashboards', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  owner_id: text('owner_id').references(() => users.id),
  team_id: text('team_id').references(() => teams.id),
  is_shared: boolean('is_shared').default(false),
  layout: text('layout').default('[]'),
  created_at: timestamp('created_at').defaultNow(),
  updated_at: timestamp('updated_at').defaultNow(),
});

// Dashboard Widgets
export const dashboardWidgets = pgTable('dashboard_widgets', {
  id: text('id').primaryKey(),
  dashboard_id: text('dashboard_id')
    .notNull()
    .references(() => dashboards.id, { onDelete: 'cascade' }),
  type: text('type').notNull().default('chart'),
  chart_type: text('chart_type').default('bar'),
  metric: text('metric').notNull().default('issue_count'),
  title: text('title'),
  filters: text('filters').default('{}'),
  group_by: text('group_by'),
  time_range: text('time_range').default('30d'),
  position_x: integer('position_x').default(0),
  position_y: integer('position_y').default(0),
  width: integer('width').default(6),
  height: integer('height').default(4),
  created_at: timestamp('created_at').defaultNow(),
});

// Relations

export const teamsRelations = relations(teams, ({ many, one }) => ({
  members: many(teamMembers),
  projects: many(projects),
  labels: many(labels),
  cycles: many(cycles),
  issues: many(issues),
  issueCounter: one(issueCounters),
  githubRepos: many(githubRepos),
  githubAutomations: one(githubAutomations),
  asks: many(asks),
  askChannels: many(askChannels),
  dashboards: many(dashboards),
}));

export const usersRelations = relations(users, ({ many }) => ({
  teamMemberships: many(teamMembers),
  assignedIssues: many(issues),
  comments: many(comments),
  activities: many(activities),
  ownedInitiatives: many(initiatives),
  ledProjects: many(projects),
  createdDocuments: many(projectDocuments),
  askComments: many(askComments),
  statusChanges: many(issueStatusHistory),
  ownedDashboards: many(dashboards),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, {
    fields: [teamMembers.team_id],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [teamMembers.user_id],
    references: [users.id],
  }),
}));

export const issueCountersRelations = relations(issueCounters, ({ one }) => ({
  team: one(teams, {
    fields: [issueCounters.team_id],
    references: [teams.id],
  }),
}));

export const initiativesRelations = relations(initiatives, ({ one, many }) => ({
  owner: one(users, {
    fields: [initiatives.owner_id],
    references: [users.id],
  }),
  projects: many(projects),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  lead: one(users, {
    fields: [projects.lead_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [projects.team_id],
    references: [teams.id],
  }),
  initiative: one(initiatives, {
    fields: [projects.initiative_id],
    references: [initiatives.id],
  }),
  milestones: many(milestones),
  issues: many(issues),
  documents: many(projectDocuments),
  dependencies: many(projectDependencies, { relationName: 'projectDependencies' }),
  dependents: many(projectDependencies, { relationName: 'projectDependents' }),
}));

export const milestonesRelations = relations(milestones, ({ one }) => ({
  project: one(projects, {
    fields: [milestones.project_id],
    references: [projects.id],
  }),
}));

export const projectDependenciesRelations = relations(projectDependencies, ({ one }) => ({
  project: one(projects, {
    fields: [projectDependencies.project_id],
    references: [projects.id],
    relationName: 'projectDependencies',
  }),
  dependsOn: one(projects, {
    fields: [projectDependencies.depends_on_id],
    references: [projects.id],
    relationName: 'projectDependents',
  }),
}));

export const labelsRelations = relations(labels, ({ one, many }) => ({
  team: one(teams, {
    fields: [labels.team_id],
    references: [teams.id],
  }),
  issueLabels: many(issueLabels),
}));

export const cyclesRelations = relations(cycles, ({ one, many }) => ({
  team: one(teams, {
    fields: [cycles.team_id],
    references: [teams.id],
  }),
  issues: many(issues),
}));

export const issuesRelations = relations(issues, ({ one, many }) => ({
  assignee: one(users, {
    fields: [issues.assignee_id],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [issues.project_id],
    references: [projects.id],
  }),
  cycle: one(cycles, {
    fields: [issues.cycle_id],
    references: [cycles.id],
  }),
  team: one(teams, {
    fields: [issues.team_id],
    references: [teams.id],
  }),
  parent: one(issues, {
    fields: [issues.parent_id],
    references: [issues.id],
    relationName: 'parentChild',
  }),
  children: many(issues, { relationName: 'parentChild' }),
  labels: many(issueLabels),
  relations: many(issueRelationsTable, { relationName: 'issueRelations' }),
  relatedTo: many(issueRelationsTable, { relationName: 'relatedIssueRelations' }),
  comments: many(comments),
  activities: many(activities),
  githubPullRequests: many(githubPullRequests),
  githubCommits: many(githubCommits),
  asks: many(asks),
  statusHistory: many(issueStatusHistory),
}));

export const issueLabelsRelations = relations(issueLabels, ({ one }) => ({
  issue: one(issues, {
    fields: [issueLabels.issue_id],
    references: [issues.id],
  }),
  label: one(labels, {
    fields: [issueLabels.label_id],
    references: [labels.id],
  }),
}));

export const issueRelationsTableRelations = relations(issueRelationsTable, ({ one }) => ({
  issue: one(issues, {
    fields: [issueRelationsTable.issue_id],
    references: [issues.id],
    relationName: 'issueRelations',
  }),
  relatedIssue: one(issues, {
    fields: [issueRelationsTable.related_issue_id],
    references: [issues.id],
    relationName: 'relatedIssueRelations',
  }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  issue: one(issues, {
    fields: [comments.issue_id],
    references: [issues.id],
  }),
  user: one(users, {
    fields: [comments.user_id],
    references: [users.id],
  }),
  parent: one(comments, {
    fields: [comments.parent_id],
    references: [comments.id],
    relationName: 'commentReplies',
  }),
  replies: many(comments, { relationName: 'commentReplies' }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  issue: one(issues, {
    fields: [activities.issue_id],
    references: [issues.id],
  }),
  user: one(users, {
    fields: [activities.user_id],
    references: [users.id],
  }),
}));

export const githubReposRelations = relations(githubRepos, ({ one, many }) => ({
  team: one(teams, {
    fields: [githubRepos.team_id],
    references: [teams.id],
  }),
  pullRequests: many(githubPullRequests),
  commits: many(githubCommits),
}));

export const githubPullRequestsRelations = relations(githubPullRequests, ({ one }) => ({
  issue: one(issues, {
    fields: [githubPullRequests.issue_id],
    references: [issues.id],
  }),
  repo: one(githubRepos, {
    fields: [githubPullRequests.repo_id],
    references: [githubRepos.id],
  }),
}));

export const githubCommitsRelations = relations(githubCommits, ({ one }) => ({
  issue: one(issues, {
    fields: [githubCommits.issue_id],
    references: [issues.id],
  }),
  repo: one(githubRepos, {
    fields: [githubCommits.repo_id],
    references: [githubRepos.id],
  }),
}));

export const githubAutomationsRelations = relations(githubAutomations, ({ one }) => ({
  team: one(teams, {
    fields: [githubAutomations.team_id],
    references: [teams.id],
  }),
}));

export const projectDocumentsRelations = relations(projectDocuments, ({ one }) => ({
  project: one(projects, {
    fields: [projectDocuments.project_id],
    references: [projects.id],
  }),
  createdBy: one(users, {
    fields: [projectDocuments.created_by],
    references: [users.id],
  }),
}));

export const asksRelations = relations(asks, ({ one, many }) => ({
  team: one(teams, {
    fields: [asks.team_id],
    references: [teams.id],
  }),
  issue: one(issues, {
    fields: [asks.issue_id],
    references: [issues.id],
  }),
  comments: many(askComments),
}));

export const askChannelsRelations = relations(askChannels, ({ one }) => ({
  team: one(teams, {
    fields: [askChannels.team_id],
    references: [teams.id],
  }),
}));

export const askCommentsRelations = relations(askComments, ({ one }) => ({
  ask: one(asks, {
    fields: [askComments.ask_id],
    references: [asks.id],
  }),
  user: one(users, {
    fields: [askComments.user_id],
    references: [users.id],
  }),
}));

export const issueStatusHistoryRelations = relations(issueStatusHistory, ({ one }) => ({
  issue: one(issues, {
    fields: [issueStatusHistory.issue_id],
    references: [issues.id],
  }),
  changedByUser: one(users, {
    fields: [issueStatusHistory.changed_by],
    references: [users.id],
  }),
}));

export const dashboardsRelations = relations(dashboards, ({ one, many }) => ({
  owner: one(users, {
    fields: [dashboards.owner_id],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [dashboards.team_id],
    references: [teams.id],
  }),
  widgets: many(dashboardWidgets),
}));

export const dashboardWidgetsRelations = relations(dashboardWidgets, ({ one }) => ({
  dashboard: one(dashboards, {
    fields: [dashboardWidgets.dashboard_id],
    references: [dashboards.id],
  }),
}));
