# Database Schema Reference

Clonear uses PostgreSQL with Drizzle ORM for type-safe database access. The schema is defined in `src/lib/db/schema.ts`.

## Table of Contents

- [Core Tables](#core-tables)
- [Project Planning](#project-planning)
- [Issue Management](#issue-management)
- [Comments & Activity](#comments--activity)
- [GitHub Integration](#github-integration)
- [Asks (External Requests)](#asks-external-requests)
- [Analytics](#analytics)
- [Entity Relationships](#entity-relationships)

---

## Core Tables

### teams

Team workspaces that organize all work.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Team display name |
| `key` | text | NOT NULL, UNIQUE | Short key for issue prefixes (e.g., "ENG") |
| `icon` | text | | Team icon |
| `color` | text | NOT NULL | Theme color (hex) |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

### users

User accounts in the system.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Display name |
| `email` | text | NOT NULL, UNIQUE | Email address |
| `avatar` | text | | Avatar URL |
| `password_hash` | text | | Hashed password |
| `settings` | text | DEFAULT '{}' | JSON user preferences |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

### team_members

Many-to-many relationship between teams and users.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `team_id` | text | PK, FK → teams.id | Team reference |
| `user_id` | text | PK, FK → users.id | User reference |
| `role` | text | NOT NULL, DEFAULT 'member' | Role: owner, admin, member |
| `created_at` | timestamp | DEFAULT now() | Join timestamp |

### issue_counters

Auto-incrementing counters for issue identifiers per team.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `team_id` | text | PRIMARY KEY, FK → teams.id | Team reference |
| `counter` | integer | NOT NULL, DEFAULT 0 | Current counter value |

---

## Project Planning

### initiatives

Strategic initiatives that group related projects.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Initiative name |
| `description` | text | | Description |
| `color` | text | | Theme color |
| `status` | text | NOT NULL, DEFAULT 'active' | Status: active, completed, cancelled |
| `owner_id` | text | FK → users.id | Owner user |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### projects

Projects organize work with timelines and progress tracking.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Project name |
| `description` | text | | Description |
| `icon` | text | | Project icon |
| `color` | text | NOT NULL | Theme color |
| `status` | text | NOT NULL, DEFAULT 'planned' | Status: planned, in_progress, completed, cancelled |
| `start_date` | text | | Start date (ISO string) |
| `target_date` | text | | Target completion date |
| `health` | text | DEFAULT 'on_track' | Health: on_track, at_risk, off_track |
| `progress` | integer | DEFAULT 0 | Progress percentage (0-100) |
| `lead_id` | text | FK → users.id | Project lead |
| `team_id` | text | FK → teams.id | Owning team |
| `initiative_id` | text | FK → initiatives.id | Parent initiative |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### milestones

Project milestones with target dates.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `project_id` | text | NOT NULL, FK → projects.id | Parent project |
| `name` | text | NOT NULL | Milestone name |
| `description` | text | | Description |
| `target_date` | text | | Target date |
| `completed_at` | text | | Completion date |
| `sort_order` | integer | DEFAULT 0 | Display order |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### project_dependencies

Dependencies between projects.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `project_id` | text | NOT NULL, FK → projects.id | Dependent project |
| `depends_on_id` | text | NOT NULL, FK → projects.id | Dependency project |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

**Unique constraint:** `(project_id, depends_on_id)`

### project_documents

Rich text documents attached to projects.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `project_id` | text | NOT NULL, FK → projects.id | Parent project |
| `title` | text | NOT NULL, DEFAULT 'Untitled' | Document title |
| `content` | text | DEFAULT '' | Document content (HTML/Markdown) |
| `created_by` | text | FK → users.id | Author |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### cycles

Sprint cycles for time-boxed work.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Cycle name |
| `description` | text | | Description |
| `start_date` | text | NOT NULL | Start date |
| `end_date` | text | NOT NULL | End date |
| `status` | text | NOT NULL, DEFAULT 'upcoming' | Status: upcoming, active, completed |
| `team_id` | text | NOT NULL, FK → teams.id | Owning team |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### labels

Labels for categorizing issues.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Label name |
| `color` | text | NOT NULL | Color (hex) |
| `team_id` | text | FK → teams.id | Owning team |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

---

## Issue Management

### issues

Core issue tracking table.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `identifier` | text | NOT NULL, UNIQUE | Human-readable ID (e.g., "ENG-123") |
| `title` | text | NOT NULL | Issue title |
| `description` | text | | Issue description |
| `status` | text | NOT NULL, DEFAULT 'backlog' | Status: backlog, todo, in_progress, in_review, done, cancelled |
| `priority` | text | NOT NULL, DEFAULT 'none' | Priority: urgent, high, medium, low, none |
| `assignee_id` | text | FK → users.id | Assigned user |
| `project_id` | text | FK → projects.id | Parent project |
| `cycle_id` | text | FK → cycles.id | Sprint cycle |
| `team_id` | text | NOT NULL, FK → teams.id | Owning team |
| `parent_id` | text | FK → issues.id | Parent issue (for sub-issues) |
| `due_date` | text | | Due date |
| `estimate` | integer | | Story points |
| `sort_order` | real | NOT NULL, DEFAULT 0 | Display order |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### issue_labels

Many-to-many relationship between issues and labels.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `issue_id` | text | PK, FK → issues.id | Issue reference |
| `label_id` | text | PK, FK → labels.id | Label reference |

### issue_relations

Relationships between issues (blocks, duplicates, etc.).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Source issue |
| `related_issue_id` | text | NOT NULL, FK → issues.id | Related issue |
| `type` | text | NOT NULL | Type: blocks, blocked_by, relates_to, duplicates |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

**Unique constraint:** `(issue_id, related_issue_id, type)`

### issue_status_history

Audit trail of status changes for analytics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Issue reference |
| `from_status` | text | | Previous status |
| `to_status` | text | NOT NULL | New status |
| `changed_at` | timestamp | DEFAULT now() | Change timestamp |
| `changed_by` | text | FK → users.id | User who made change |

---

## Comments & Activity

### comments

Threaded comments on issues.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Parent issue |
| `user_id` | text | FK → users.id | Author |
| `parent_id` | text | FK → comments.id | Parent comment (for replies) |
| `body` | text | NOT NULL | Comment text |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### activities

Activity feed entries for issues.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Related issue |
| `user_id` | text | FK → users.id | Actor |
| `action` | text | NOT NULL | Action type: created, updated, commented, etc. |
| `field` | text | | Field that changed |
| `old_value` | text | | Previous value |
| `new_value` | text | | New value |
| `created_at` | timestamp | DEFAULT now() | Action timestamp |

---

## GitHub Integration

### github_repos

Connected GitHub repositories.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `team_id` | text | NOT NULL, FK → teams.id | Owning team |
| `repo_owner` | text | NOT NULL | Repository owner |
| `repo_name` | text | NOT NULL | Repository name |
| `installation_id` | text | | GitHub App installation ID |
| `created_at` | timestamp | DEFAULT now() | Connection timestamp |

**Unique constraint:** `(team_id, repo_owner, repo_name)`

### github_pull_requests

Linked pull requests from connected repositories.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Linked issue |
| `repo_id` | text | NOT NULL, FK → github_repos.id | Repository |
| `pr_number` | integer | NOT NULL | PR number |
| `title` | text | NOT NULL | PR title |
| `state` | text | NOT NULL, DEFAULT 'open' | State: open, closed, merged |
| `branch` | text | | Source branch |
| `url` | text | NOT NULL | PR URL |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### github_commits

Linked commits from connected repositories.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `issue_id` | text | NOT NULL, FK → issues.id | Linked issue |
| `repo_id` | text | NOT NULL, FK → github_repos.id | Repository |
| `sha` | text | NOT NULL | Commit SHA |
| `message` | text | NOT NULL | Commit message |
| `author` | text | | Commit author |
| `url` | text | NOT NULL | Commit URL |
| `created_at` | timestamp | DEFAULT now() | Commit timestamp |

### github_automations

Team-level automation settings for GitHub integration.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `team_id` | text | PRIMARY KEY, FK → teams.id | Team reference |
| `auto_assign_on_branch` | boolean | NOT NULL, DEFAULT false | Auto-assign issue when branch created |
| `auto_progress_on_branch` | boolean | NOT NULL, DEFAULT false | Auto-move to in_progress on branch |
| `auto_done_on_merge` | boolean | NOT NULL, DEFAULT false | Auto-complete on PR merge |

---

## Asks (External Requests)

### asks

External request intake from various sources.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `team_id` | text | NOT NULL, FK → teams.id | Receiving team |
| `title` | text | NOT NULL | Request title |
| `description` | text | | Request details |
| `source` | text | NOT NULL, DEFAULT 'form' | Source: form, slack, email |
| `source_id` | text | | External source ID |
| `requester_name` | text | NOT NULL | Requester name |
| `requester_email` | text | | Requester email |
| `status` | text | NOT NULL, DEFAULT 'pending' | Status: pending, accepted, declined, snoozed |
| `priority` | text | NOT NULL, DEFAULT 'none' | Priority level |
| `snoozed_until` | text | | Snooze date |
| `issue_id` | text | FK → issues.id | Linked issue (if accepted) |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### ask_channels

Configured intake channels for asks.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `team_id` | text | NOT NULL, FK → teams.id | Owning team |
| `name` | text | NOT NULL | Channel name |
| `type` | text | NOT NULL | Type: slack, email, form |
| `channel_id` | text | | External channel ID |
| `auto_create` | boolean | NOT NULL, DEFAULT false | Auto-create issues |
| `template` | text | | Issue template |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

### ask_comments

Comments on ask requests.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `ask_id` | text | NOT NULL, FK → asks.id | Parent ask |
| `user_id` | text | FK → users.id | Author |
| `body` | text | NOT NULL | Comment text |
| `is_external` | boolean | NOT NULL, DEFAULT false | From external requester |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

---

## Analytics

### dashboards

Custom analytics dashboards.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `name` | text | NOT NULL | Dashboard name |
| `description` | text | | Description |
| `owner_id` | text | FK → users.id | Owner |
| `team_id` | text | FK → teams.id | Team (if team-wide) |
| `is_shared` | boolean | DEFAULT false | Shared with team |
| `layout` | text | DEFAULT '[]' | Widget layout JSON |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |
| `updated_at` | timestamp | DEFAULT now() | Last update |

### dashboard_widgets

Widget configurations for dashboards.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | text | PRIMARY KEY | Unique identifier |
| `dashboard_id` | text | NOT NULL, FK → dashboards.id | Parent dashboard |
| `type` | text | NOT NULL, DEFAULT 'chart' | Widget type |
| `chart_type` | text | DEFAULT 'bar' | Chart type: bar, line, pie, area |
| `metric` | text | NOT NULL, DEFAULT 'issue_count' | Metric: issue_count, cycle_time, etc. |
| `title` | text | | Widget title |
| `filters` | text | DEFAULT '{}' | Filter JSON |
| `group_by` | text | | Grouping field |
| `time_range` | text | DEFAULT '30d' | Time range |
| `position_x` | integer | DEFAULT 0 | Grid X position |
| `position_y` | integer | DEFAULT 0 | Grid Y position |
| `width` | integer | DEFAULT 6 | Grid width |
| `height` | integer | DEFAULT 4 | Grid height |
| `created_at` | timestamp | DEFAULT now() | Creation timestamp |

---

## Entity Relationships

```
teams
  ├── team_members ←→ users
  ├── issue_counters
  ├── projects ← initiatives
  │     ├── milestones
  │     ├── project_documents
  │     └── project_dependencies
  ├── cycles
  ├── labels
  ├── issues
  │     ├── issue_labels ←→ labels
  │     ├── issue_relations
  │     ├── issue_status_history
  │     ├── comments (self-referencing)
  │     ├── activities
  │     ├── github_pull_requests
  │     └── github_commits
  ├── github_repos
  │     ├── github_pull_requests
  │     └── github_commits
  ├── github_automations
  ├── asks
  │     └── ask_comments
  ├── ask_channels
  └── dashboards
        └── dashboard_widgets
```

## Database Commands

```bash
# Generate migrations from schema changes
bun run db:generate

# Run pending migrations
bun run db:migrate

# Push schema directly (development)
bun run db:push

# Open Drizzle Studio GUI
bun run db:studio

# Seed with sample data
bun run db:seed
```
