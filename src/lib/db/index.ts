import Database, { type Database as DatabaseType } from 'better-sqlite3';
import { homedir } from 'os';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';

const DATA_DIR = join(homedir(), '.linear-clone');
const DB_PATH = join(DATA_DIR, 'data.db');

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

// Singleton database instance
let dbInstance: DatabaseType | null = null;

export function getDb(): DatabaseType {
  if (!dbInstance) {
    dbInstance = new Database(DB_PATH);
    dbInstance.pragma('journal_mode = WAL');
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

// Check if migration is needed for enhanced projects schema
function checkNeedsMigration(db: DatabaseType): boolean {
  try {
    // Check if projects table has the new columns
    const tableInfo = db.prepare("PRAGMA table_info(projects)").all() as Array<{ name: string }>;
    const columnNames = tableInfo.map(col => col.name);

    // If projects table exists but doesn't have the new columns, we need to migrate
    if (tableInfo.length > 0 && !columnNames.includes('status')) {
      return true;
    }

    // Check if initiatives table exists
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='initiatives'").get();
    if (!tables && tableInfo.length > 0) {
      return true;
    }

    // Check if comments table has parent_id column for threaded comments
    const commentsTableInfo = db.prepare("PRAGMA table_info(comments)").all() as Array<{ name: string }>;
    const commentsColumnNames = commentsTableInfo.map(col => col.name);
    if (commentsTableInfo.length > 0 && !commentsColumnNames.includes('parent_id')) {
      return true;
    }

    // Check if issue_relations table exists
    const issueRelationsTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='issue_relations'").get();
    if (!issueRelationsTable && tableInfo.length > 0) {
      return true;
    }

    // Check if github_repos table exists
    const githubReposTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='github_repos'").get();
    if (!githubReposTable && tableInfo.length > 0) {
      return true;
    }

    // Check if asks table exists
    const asksTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='asks'").get();
    if (!asksTable && tableInfo.length > 0) {
      return true;
    }

    // Check if project_documents table exists
    const projectDocumentsTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='project_documents'").get();
    if (!projectDocumentsTable && tableInfo.length > 0) {
      return true;
    }

    // Check if issue_status_history table exists (for Linear Insights)
    const issueStatusHistoryTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='issue_status_history'").get();
    if (!issueStatusHistoryTable && tableInfo.length > 0) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

// Run migration for enhanced projects schema (development only - drops and recreates)
function runMigration(db: DatabaseType) {
  console.log('Running migration for enhanced projects schema...');

  // For development, we drop all tables and recreate them
  // In production, you would use ALTER TABLE statements
  db.exec(`
    -- Drop tables in reverse dependency order
    DROP TABLE IF EXISTS dashboard_widgets;
    DROP TABLE IF EXISTS dashboards;
    DROP TABLE IF EXISTS issue_status_history;
    DROP TABLE IF EXISTS project_documents;
    DROP TABLE IF EXISTS ask_comments;
    DROP TABLE IF EXISTS ask_channels;
    DROP TABLE IF EXISTS asks;
    DROP TABLE IF EXISTS activities;
    DROP TABLE IF EXISTS comments;
    DROP TABLE IF EXISTS issue_labels;
    DROP TABLE IF EXISTS issue_relations;
    DROP TABLE IF EXISTS github_commits;
    DROP TABLE IF EXISTS github_pull_requests;
    DROP TABLE IF EXISTS github_automations;
    DROP TABLE IF EXISTS github_repos;
    DROP TABLE IF EXISTS issues;
    DROP TABLE IF EXISTS milestones;
    DROP TABLE IF EXISTS project_dependencies;
    DROP TABLE IF EXISTS projects;
    DROP TABLE IF EXISTS initiatives;
    DROP TABLE IF EXISTS labels;
    DROP TABLE IF EXISTS cycles;
    DROP TABLE IF EXISTS issue_counters;
    DROP TABLE IF EXISTS team_members;
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS teams;
  `);

  console.log('Migration complete. Tables will be recreated with new schema.');
}

function initializeSchema(db: DatabaseType) {
  // Check if we need to run migration for enhanced projects schema
  const needsMigration = checkNeedsMigration(db);

  if (needsMigration) {
    runMigration(db);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key TEXT NOT NULL UNIQUE,
      icon TEXT,
      color TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      avatar TEXT,
      password_hash TEXT,
      settings TEXT DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS team_members (
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, user_id)
    );

    -- Initiatives table for grouping related projects
    CREATE TABLE IF NOT EXISTS initiatives (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      owner_id TEXT REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Enhanced projects table with status tracking and initiative grouping
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      color TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      start_date TEXT,
      target_date TEXT,
      health TEXT DEFAULT 'on_track',
      progress INTEGER DEFAULT 0,
      lead_id TEXT REFERENCES users(id),
      team_id TEXT REFERENCES teams(id),
      initiative_id TEXT REFERENCES initiatives(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Milestones for tracking project progress
    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      target_date TEXT,
      completed_at TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Project dependencies for tracking blockers
    CREATE TABLE IF NOT EXISTS project_dependencies (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      depends_on_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(project_id, depends_on_id)
    );

    CREATE TABLE IF NOT EXISTS labels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      team_id TEXT REFERENCES teams(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY,
      identifier TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'backlog',
      priority TEXT NOT NULL DEFAULT 'none',
      assignee_id TEXT REFERENCES users(id),
      project_id TEXT REFERENCES projects(id),
      cycle_id TEXT REFERENCES cycles(id),
      team_id TEXT NOT NULL REFERENCES teams(id),
      parent_id TEXT REFERENCES issues(id),
      due_date TEXT,
      estimate INTEGER,
      sort_order REAL NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS issue_labels (
      issue_id TEXT REFERENCES issues(id) ON DELETE CASCADE,
      label_id TEXT REFERENCES labels(id) ON DELETE CASCADE,
      PRIMARY KEY (issue_id, label_id)
    );

    -- Issue relations for tracking blocking/blocked-by relationships
    CREATE TABLE IF NOT EXISTS issue_relations (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      related_issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      type TEXT NOT NULL, -- 'blocks', 'blocked_by', 'relates_to', 'duplicate'
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(issue_id, related_issue_id, type)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id),
      parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id),
      action TEXT NOT NULL,
      field TEXT,
      old_value TEXT,
      new_value TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming',
      team_id TEXT NOT NULL REFERENCES teams(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS issue_counters (
      team_id TEXT PRIMARY KEY REFERENCES teams(id),
      counter INTEGER NOT NULL DEFAULT 0
    );

    -- GitHub Integration tables
    CREATE TABLE IF NOT EXISTS github_repos (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      repo_owner TEXT NOT NULL,
      repo_name TEXT NOT NULL,
      installation_id TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_id, repo_owner, repo_name)
    );

    CREATE TABLE IF NOT EXISTS github_pull_requests (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      repo_id TEXT NOT NULL REFERENCES github_repos(id) ON DELETE CASCADE,
      pr_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'open',
      branch TEXT,
      url TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS github_commits (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      repo_id TEXT NOT NULL REFERENCES github_repos(id) ON DELETE CASCADE,
      sha TEXT NOT NULL,
      message TEXT NOT NULL,
      author TEXT,
      url TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS github_automations (
      team_id TEXT PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
      auto_assign_on_branch INTEGER NOT NULL DEFAULT 0,
      auto_progress_on_branch INTEGER NOT NULL DEFAULT 0,
      auto_done_on_merge INTEGER NOT NULL DEFAULT 0
    );

    -- Project Documents table for rich text documents
    CREATE TABLE IF NOT EXISTS project_documents (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL DEFAULT 'Untitled',
      content TEXT DEFAULT '',
      created_by TEXT REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Linear Asks tables for intake/triage
    CREATE TABLE IF NOT EXISTS asks (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      source TEXT NOT NULL DEFAULT 'form', -- 'slack', 'email', 'form'
      source_id TEXT,
      requester_name TEXT NOT NULL,
      requester_email TEXT,
      status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'accepted', 'declined', 'snoozed'
      priority TEXT NOT NULL DEFAULT 'none',
      snoozed_until TEXT,
      issue_id TEXT REFERENCES issues(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ask_channels (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL, -- 'slack', 'email'
      channel_id TEXT,
      auto_create INTEGER NOT NULL DEFAULT 0,
      template TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ask_comments (
      id TEXT PRIMARY KEY,
      ask_id TEXT NOT NULL REFERENCES asks(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id),
      body TEXT NOT NULL,
      is_external INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Track status change history for cycle/lead time calculations
    CREATE TABLE IF NOT EXISTS issue_status_history (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
      from_status TEXT,
      to_status TEXT NOT NULL,
      changed_at TEXT DEFAULT CURRENT_TIMESTAMP,
      changed_by TEXT REFERENCES users(id)
    );

    -- Custom dashboards
    CREATE TABLE IF NOT EXISTS dashboards (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      owner_id TEXT REFERENCES users(id),
      team_id TEXT REFERENCES teams(id),
      is_shared INTEGER DEFAULT 0,
      layout TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Dashboard widgets
    CREATE TABLE IF NOT EXISTS dashboard_widgets (
      id TEXT PRIMARY KEY,
      dashboard_id TEXT NOT NULL REFERENCES dashboards(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'chart',
      chart_type TEXT DEFAULT 'bar',
      metric TEXT NOT NULL DEFAULT 'issue_count',
      title TEXT,
      filters TEXT DEFAULT '{}',
      group_by TEXT,
      time_range TEXT DEFAULT '30d',
      position_x INTEGER DEFAULT 0,
      position_y INTEGER DEFAULT 0,
      width INTEGER DEFAULT 6,
      height INTEGER DEFAULT 4,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_issues_team ON issues(team_id);
    CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
    CREATE INDEX IF NOT EXISTS idx_issues_assignee ON issues(assignee_id);
    CREATE INDEX IF NOT EXISTS idx_issues_project ON issues(project_id);
    CREATE INDEX IF NOT EXISTS idx_issues_cycle ON issues(cycle_id);
    CREATE INDEX IF NOT EXISTS idx_comments_issue ON comments(issue_id);
    CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);
    CREATE INDEX IF NOT EXISTS idx_activities_issue ON activities(issue_id);
    CREATE INDEX IF NOT EXISTS idx_cycles_team ON cycles(team_id);
    CREATE INDEX IF NOT EXISTS idx_projects_initiative ON projects(initiative_id);
    CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
    CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
    CREATE INDEX IF NOT EXISTS idx_project_dependencies_project ON project_dependencies(project_id);
    CREATE INDEX IF NOT EXISTS idx_project_dependencies_depends_on ON project_dependencies(depends_on_id);
    CREATE INDEX IF NOT EXISTS idx_initiatives_status ON initiatives(status);
    CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
    CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_issue_relations_issue ON issue_relations(issue_id);
    CREATE INDEX IF NOT EXISTS idx_issue_relations_related ON issue_relations(related_issue_id);
    CREATE INDEX IF NOT EXISTS idx_github_repos_team ON github_repos(team_id);
    CREATE INDEX IF NOT EXISTS idx_github_pull_requests_issue ON github_pull_requests(issue_id);
    CREATE INDEX IF NOT EXISTS idx_github_pull_requests_repo ON github_pull_requests(repo_id);
    CREATE INDEX IF NOT EXISTS idx_github_commits_issue ON github_commits(issue_id);
    CREATE INDEX IF NOT EXISTS idx_github_commits_repo ON github_commits(repo_id);
    CREATE INDEX IF NOT EXISTS idx_asks_team ON asks(team_id);
    CREATE INDEX IF NOT EXISTS idx_asks_status ON asks(status);
    CREATE INDEX IF NOT EXISTS idx_asks_issue ON asks(issue_id);
    CREATE INDEX IF NOT EXISTS idx_ask_channels_team ON ask_channels(team_id);
    CREATE INDEX IF NOT EXISTS idx_ask_comments_ask ON ask_comments(ask_id);
    CREATE INDEX IF NOT EXISTS idx_project_documents_project ON project_documents(project_id);
    CREATE INDEX IF NOT EXISTS idx_issue_status_history_issue ON issue_status_history(issue_id);
    CREATE INDEX IF NOT EXISTS idx_issue_status_history_changed_at ON issue_status_history(changed_at);
    CREATE INDEX IF NOT EXISTS idx_dashboards_owner ON dashboards(owner_id);
    CREATE INDEX IF NOT EXISTS idx_dashboards_team ON dashboards(team_id);
    CREATE INDEX IF NOT EXISTS idx_dashboard_widgets_dashboard ON dashboard_widgets(dashboard_id);
  `);

  const teamCount = db.prepare('SELECT COUNT(*) as count FROM teams').get() as { count: number };

  if (teamCount.count === 0) {
    seedInitialData(db);
  }
}

function seedInitialData(db: DatabaseType) {
  db.prepare(`INSERT INTO teams (id, name, key, color) VALUES (?, ?, ?, ?)`).run('team-1', 'Engineering', 'ENG', '#6366f1');
  db.prepare(`INSERT INTO issue_counters (team_id, counter) VALUES (?, ?)`).run('team-1', 8);

  const insertUser = db.prepare(`INSERT INTO users (id, name, email) VALUES (?, ?, ?)`);
  insertUser.run('user-1', 'Alex Chen', 'alex@example.com');
  insertUser.run('user-2', 'Sarah Miller', 'sarah@example.com');
  insertUser.run('user-3', 'James Wilson', 'james@example.com');

  // Insert team members
  const insertTeamMember = db.prepare(`INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, ?)`);
  insertTeamMember.run('team-1', 'user-1', 'owner');
  insertTeamMember.run('team-1', 'user-2', 'admin');
  insertTeamMember.run('team-1', 'user-3', 'member');

  // Insert initiatives
  const insertInitiative = db.prepare(`
    INSERT INTO initiatives (id, name, description, color, status, owner_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertInitiative.run(
    'init-1',
    'Q1 Product Launch',
    'Launch the new product suite including web, mobile, and API components',
    '#6366f1',
    'active',
    'user-1'
  );
  insertInitiative.run(
    'init-2',
    'Platform Modernization',
    'Modernize the technology stack and improve developer experience',
    '#22c55e',
    'active',
    'user-3'
  );

  // Insert enhanced projects with status, dates, health, and progress
  const today = new Date();
  const formatDate = (d: Date) => d.toISOString().split('T')[0];

  // Calculate dates relative to today
  const threeMonthsAgo = new Date(today);
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const twoWeeksAgo = new Date(today);
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const oneMonthFromNow = new Date(today);
  oneMonthFromNow.setMonth(oneMonthFromNow.getMonth() + 1);

  const twoMonthsFromNow = new Date(today);
  twoMonthsFromNow.setMonth(twoMonthsFromNow.getMonth() + 2);

  const threeMonthsFromNow = new Date(today);
  threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);

  const insertProject = db.prepare(`
    INSERT INTO projects (id, name, description, color, status, start_date, target_date, health, progress, lead_id, team_id, initiative_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertProject.run(
    'proj-1',
    'Web App',
    'Main web application with full feature parity',
    '#6366f1',
    'in_progress',
    formatDate(threeMonthsAgo),
    formatDate(oneMonthFromNow),
    'on_track',
    65,
    'user-1',
    'team-1',
    'init-1'
  );

  insertProject.run(
    'proj-2',
    'Mobile App',
    'iOS and Android apps with native experience',
    '#8b5cf6',
    'in_progress',
    formatDate(oneMonthAgo),
    formatDate(twoMonthsFromNow),
    'at_risk',
    30,
    'user-2',
    'team-1',
    'init-1'
  );

  insertProject.run(
    'proj-3',
    'API',
    'Backend API services with GraphQL and REST support',
    '#ec4899',
    'in_progress',
    formatDate(threeMonthsAgo),
    formatDate(twoWeeksAgo),
    'off_track',
    85,
    'user-3',
    'team-1',
    'init-1'
  );

  insertProject.run(
    'proj-4',
    'DevOps Pipeline',
    'CI/CD pipeline modernization and infrastructure as code',
    '#f59e0b',
    'planned',
    formatDate(oneMonthFromNow),
    formatDate(threeMonthsFromNow),
    'on_track',
    0,
    'user-3',
    'team-1',
    'init-2'
  );

  // Insert milestones for projects
  const insertMilestone = db.prepare(`
    INSERT INTO milestones (id, project_id, name, description, target_date, completed_at, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // Web App milestones
  insertMilestone.run(
    'mile-1',
    'proj-1',
    'Alpha Release',
    'Internal testing release with core features',
    formatDate(oneMonthAgo),
    formatDate(oneMonthAgo),
    1
  );
  insertMilestone.run(
    'mile-2',
    'proj-1',
    'Beta Release',
    'Public beta with full feature set',
    formatDate(today),
    null,
    2
  );
  insertMilestone.run(
    'mile-3',
    'proj-1',
    'GA Release',
    'General availability release',
    formatDate(oneMonthFromNow),
    null,
    3
  );

  // Mobile App milestones
  insertMilestone.run(
    'mile-4',
    'proj-2',
    'iOS Prototype',
    'Working iOS prototype with core flows',
    formatDate(twoWeeksAgo),
    formatDate(twoWeeksAgo),
    1
  );
  insertMilestone.run(
    'mile-5',
    'proj-2',
    'Android Prototype',
    'Working Android prototype with core flows',
    formatDate(today),
    null,
    2
  );
  insertMilestone.run(
    'mile-6',
    'proj-2',
    'App Store Submission',
    'Submit to iOS App Store and Google Play',
    formatDate(twoMonthsFromNow),
    null,
    3
  );

  // API milestones
  insertMilestone.run(
    'mile-7',
    'proj-3',
    'API v2 Design',
    'Complete API v2 specification and documentation',
    formatDate(threeMonthsAgo),
    formatDate(threeMonthsAgo),
    1
  );
  insertMilestone.run(
    'mile-8',
    'proj-3',
    'API v2 Implementation',
    'Implement all API v2 endpoints',
    formatDate(oneMonthAgo),
    formatDate(twoWeeksAgo),
    2
  );
  insertMilestone.run(
    'mile-9',
    'proj-3',
    'API Migration',
    'Migrate all clients to API v2',
    formatDate(twoWeeksAgo),
    null,
    3
  );

  // Insert project dependencies
  const insertDependency = db.prepare(`
    INSERT INTO project_dependencies (id, project_id, depends_on_id)
    VALUES (?, ?, ?)
  `);

  // Mobile App depends on API
  insertDependency.run('dep-1', 'proj-2', 'proj-3');
  // Web App depends on API
  insertDependency.run('dep-2', 'proj-1', 'proj-3');
  // DevOps Pipeline depends on API being completed
  insertDependency.run('dep-3', 'proj-4', 'proj-3');

  const insertLabel = db.prepare(`INSERT INTO labels (id, name, color, team_id) VALUES (?, ?, ?, ?)`);
  insertLabel.run('label-1', 'Bug', '#ef4444', 'team-1');
  insertLabel.run('label-2', 'Feature', '#22c55e', 'team-1');
  insertLabel.run('label-3', 'Enhancement', '#6366f1', 'team-1');
  insertLabel.run('label-4', 'Documentation', '#8b5cf6', 'team-1');
  insertLabel.run('label-5', 'Performance', '#f59e0b', 'team-1');

  // Insert cycles (reusing today and formatDate from above)
  const insertCycle = db.prepare(`INSERT INTO cycles (id, name, description, start_date, end_date, status, team_id) VALUES (?, ?, ?, ?, ?, ?, ?)`);

  // Current sprint (started 1 week ago, ends in 1 week)
  const currentStart = new Date(today);
  currentStart.setDate(currentStart.getDate() - 7);
  const currentEnd = new Date(today);
  currentEnd.setDate(currentEnd.getDate() + 7);
  insertCycle.run('cycle-1', 'Sprint 1', 'Current development sprint', formatDate(currentStart), formatDate(currentEnd), 'active', 'team-1');

  // Next sprint (starts in 1 week, ends in 3 weeks)
  const nextStart = new Date(currentEnd);
  nextStart.setDate(nextStart.getDate() + 1);
  const nextEnd = new Date(nextStart);
  nextEnd.setDate(nextEnd.getDate() + 14);
  insertCycle.run('cycle-2', 'Sprint 2', 'Upcoming sprint', formatDate(nextStart), formatDate(nextEnd), 'upcoming', 'team-1');

  // Past sprint (2 weeks ago)
  const pastEnd = new Date(currentStart);
  pastEnd.setDate(pastEnd.getDate() - 1);
  const pastStart = new Date(pastEnd);
  pastStart.setDate(pastStart.getDate() - 14);
  insertCycle.run('cycle-3', 'Sprint 0', 'Completed sprint', formatDate(pastStart), formatDate(pastEnd), 'completed', 'team-1');

  const insertIssue = db.prepare(`
    INSERT INTO issues (id, identifier, title, description, status, priority, assignee_id, project_id, cycle_id, team_id, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertIssueLabel = db.prepare(`INSERT INTO issue_labels (issue_id, label_id) VALUES (?, ?)`);

  const issues = [
    { id: 'issue-1', identifier: 'ENG-1', title: 'Implement user authentication flow', description: 'Add login, signup, and password reset functionality with OAuth support.', status: 'in_progress', priority: 'high', assigneeId: 'user-1', projectId: 'proj-1', cycleId: 'cycle-1', labels: ['label-2'] },
    { id: 'issue-2', identifier: 'ENG-2', title: 'Fix sidebar navigation collapse bug', description: 'The sidebar collapses unexpectedly when clicking on nested menu items.', status: 'todo', priority: 'medium', assigneeId: 'user-2', projectId: 'proj-1', cycleId: 'cycle-1', labels: ['label-1'] },
    { id: 'issue-3', identifier: 'ENG-3', title: 'Add dark mode support', description: 'Implement system-wide dark mode with user preference persistence.', status: 'backlog', priority: 'low', assigneeId: null, projectId: 'proj-1', cycleId: null, labels: ['label-3'] },
    { id: 'issue-4', identifier: 'ENG-4', title: 'Optimize database queries for dashboard', description: 'Dashboard load time is slow due to unoptimized queries.', status: 'in_review', priority: 'high', assigneeId: 'user-3', projectId: 'proj-3', cycleId: 'cycle-1', labels: ['label-5'] },
    { id: 'issue-5', identifier: 'ENG-5', title: 'Write API documentation', description: 'Document all public API endpoints with examples.', status: 'done', priority: 'medium', assigneeId: 'user-1', projectId: 'proj-3', cycleId: 'cycle-3', labels: ['label-4'] },
    { id: 'issue-6', identifier: 'ENG-6', title: 'Implement push notifications for mobile', description: 'Add push notification support for iOS and Android.', status: 'todo', priority: 'high', assigneeId: 'user-2', projectId: 'proj-2', cycleId: 'cycle-2', labels: ['label-2'] },
    { id: 'issue-7', identifier: 'ENG-7', title: 'Add keyboard shortcuts', description: 'Implement keyboard shortcuts for common actions.', status: 'backlog', priority: 'medium', assigneeId: null, projectId: null, cycleId: null, labels: ['label-3'] },
    { id: 'issue-8', identifier: 'ENG-8', title: 'Fix memory leak in real-time sync', description: 'Memory usage grows over time due to websocket handlers.', status: 'in_progress', priority: 'urgent', assigneeId: 'user-3', projectId: 'proj-1', cycleId: 'cycle-1', labels: ['label-1', 'label-5'] },
  ];

  const now = new Date().toISOString();
  issues.forEach((issue, index) => {
    insertIssue.run(issue.id, issue.identifier, issue.title, issue.description, issue.status, issue.priority, issue.assigneeId, issue.projectId, issue.cycleId, 'team-1', index, now, now);
    issue.labels.forEach(labelId => insertIssueLabel.run(issue.id, labelId));
  });

  // Seed issue status history for cycle/lead time calculations
  const insertStatusHistory = db.prepare(`
    INSERT INTO issue_status_history (id, issue_id, from_status, to_status, changed_at, changed_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Issue 1: backlog -> todo -> in_progress
  const issue1Created = new Date(today);
  issue1Created.setDate(issue1Created.getDate() - 10);
  const issue1Todo = new Date(today);
  issue1Todo.setDate(issue1Todo.getDate() - 5);
  const issue1InProgress = new Date(today);
  issue1InProgress.setDate(issue1InProgress.getDate() - 2);
  insertStatusHistory.run('sh-1', 'issue-1', null, 'backlog', issue1Created.toISOString(), 'user-1');
  insertStatusHistory.run('sh-2', 'issue-1', 'backlog', 'todo', issue1Todo.toISOString(), 'user-1');
  insertStatusHistory.run('sh-3', 'issue-1', 'todo', 'in_progress', issue1InProgress.toISOString(), 'user-1');

  // Issue 4: backlog -> todo -> in_progress -> in_review
  const issue4Created = new Date(today);
  issue4Created.setDate(issue4Created.getDate() - 14);
  const issue4Todo = new Date(today);
  issue4Todo.setDate(issue4Todo.getDate() - 10);
  const issue4InProgress = new Date(today);
  issue4InProgress.setDate(issue4InProgress.getDate() - 6);
  const issue4InReview = new Date(today);
  issue4InReview.setDate(issue4InReview.getDate() - 1);
  insertStatusHistory.run('sh-4', 'issue-4', null, 'backlog', issue4Created.toISOString(), 'user-3');
  insertStatusHistory.run('sh-5', 'issue-4', 'backlog', 'todo', issue4Todo.toISOString(), 'user-3');
  insertStatusHistory.run('sh-6', 'issue-4', 'todo', 'in_progress', issue4InProgress.toISOString(), 'user-3');
  insertStatusHistory.run('sh-7', 'issue-4', 'in_progress', 'in_review', issue4InReview.toISOString(), 'user-3');

  // Issue 5: backlog -> todo -> in_progress -> in_review -> done
  const issue5Created = new Date(today);
  issue5Created.setDate(issue5Created.getDate() - 21);
  const issue5Todo = new Date(today);
  issue5Todo.setDate(issue5Todo.getDate() - 18);
  const issue5InProgress = new Date(today);
  issue5InProgress.setDate(issue5InProgress.getDate() - 14);
  const issue5InReview = new Date(today);
  issue5InReview.setDate(issue5InReview.getDate() - 10);
  const issue5Done = new Date(today);
  issue5Done.setDate(issue5Done.getDate() - 7);
  insertStatusHistory.run('sh-8', 'issue-5', null, 'backlog', issue5Created.toISOString(), 'user-1');
  insertStatusHistory.run('sh-9', 'issue-5', 'backlog', 'todo', issue5Todo.toISOString(), 'user-1');
  insertStatusHistory.run('sh-10', 'issue-5', 'todo', 'in_progress', issue5InProgress.toISOString(), 'user-1');
  insertStatusHistory.run('sh-11', 'issue-5', 'in_progress', 'in_review', issue5InReview.toISOString(), 'user-1');
  insertStatusHistory.run('sh-12', 'issue-5', 'in_review', 'done', issue5Done.toISOString(), 'user-1');

  // Issue 8: backlog -> in_progress (urgent bug)
  const issue8Created = new Date(today);
  issue8Created.setDate(issue8Created.getDate() - 3);
  const issue8InProgress = new Date(today);
  issue8InProgress.setDate(issue8InProgress.getDate() - 3);
  insertStatusHistory.run('sh-13', 'issue-8', null, 'backlog', issue8Created.toISOString(), 'user-3');
  insertStatusHistory.run('sh-14', 'issue-8', 'backlog', 'in_progress', issue8InProgress.toISOString(), 'user-3');

  // Seed default "Team Overview" dashboard
  const insertDashboard = db.prepare(`
    INSERT INTO dashboards (id, name, description, owner_id, team_id, is_shared, layout, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDashboard.run(
    'dash-1',
    'Team Overview',
    'Overview of team performance and issue metrics',
    'user-1',
    'team-1',
    1,
    JSON.stringify([
      { i: 'widget-1', x: 0, y: 0, w: 6, h: 4 },
      { i: 'widget-2', x: 6, y: 0, w: 6, h: 4 },
      { i: 'widget-3', x: 0, y: 4, w: 12, h: 4 }
    ]),
    now,
    now
  );

  // Seed sample widgets
  const insertWidget = db.prepare(`
    INSERT INTO dashboard_widgets (id, dashboard_id, type, chart_type, metric, title, filters, group_by, time_range, position_x, position_y, width, height, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Widget 1: Issue count by status (bar chart)
  insertWidget.run(
    'widget-1',
    'dash-1',
    'chart',
    'bar',
    'issue_count',
    'Issues by Status',
    JSON.stringify({ team_id: 'team-1' }),
    'status',
    '30d',
    0,
    0,
    6,
    4,
    now
  );

  // Widget 2: Issue count by priority (pie chart)
  insertWidget.run(
    'widget-2',
    'dash-1',
    'chart',
    'pie',
    'issue_count',
    'Issues by Priority',
    JSON.stringify({ team_id: 'team-1' }),
    'priority',
    '30d',
    6,
    0,
    6,
    4,
    now
  );

  // Widget 3: Cycle time trend (line chart)
  insertWidget.run(
    'widget-3',
    'dash-1',
    'chart',
    'line',
    'cycle_time',
    'Cycle Time Trend',
    JSON.stringify({ team_id: 'team-1' }),
    'week',
    '90d',
    0,
    4,
    12,
    4,
    now
  );
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function getNextIdentifier(teamId: string): string {
  const db = getDb();
  const team = db.prepare('SELECT key FROM teams WHERE id = ?').get(teamId) as { key: string } | undefined;
  if (!team) throw new Error('Team not found');

  const result = db.prepare(`UPDATE issue_counters SET counter = counter + 1 WHERE team_id = ? RETURNING counter`).get(teamId) as { counter: number };
  return `${team.key}-${result.counter}`;
}
