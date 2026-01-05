import { db } from './index';
import {
  teams,
  users,
  teamMembers,
  issueCounters,
  initiatives,
  projects,
  milestones,
  projectDependencies,
  labels,
  cycles,
  issues,
  issueLabels,
  issueStatusHistory,
  dashboards,
  dashboardWidgets,
} from './schema';

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

export async function seedDatabase() {
  const today = new Date();
  const now = new Date();

  // Teams
  await db.insert(teams).values({
    id: 'team-1',
    name: 'Engineering',
    key: 'ENG',
    color: '#6366f1',
  });

  // Users
  await db.insert(users).values([
    { id: 'user-1', name: 'Alex Chen', email: 'alex@example.com' },
    { id: 'user-2', name: 'Sarah Miller', email: 'sarah@example.com' },
    { id: 'user-3', name: 'James Wilson', email: 'james@example.com' },
  ]);

  // Team Members
  await db.insert(teamMembers).values([
    { team_id: 'team-1', user_id: 'user-1', role: 'owner' },
    { team_id: 'team-1', user_id: 'user-2', role: 'admin' },
    { team_id: 'team-1', user_id: 'user-3', role: 'member' },
  ]);

  // Issue Counter
  await db.insert(issueCounters).values({
    team_id: 'team-1',
    counter: 8,
  });

  // Initiatives
  await db.insert(initiatives).values([
    {
      id: 'init-1',
      name: 'Q1 Product Launch',
      description: 'Launch the new product suite including web, mobile, and API components',
      color: '#6366f1',
      status: 'active',
      owner_id: 'user-1',
    },
    {
      id: 'init-2',
      name: 'Platform Modernization',
      description: 'Modernize the technology stack and improve developer experience',
      color: '#22c55e',
      status: 'active',
      owner_id: 'user-3',
    },
  ]);

  // Calculate relative dates
  const threeMonthsAgo = addMonths(today, -3);
  const oneMonthAgo = addMonths(today, -1);
  const twoWeeksAgo = addDays(today, -14);
  const oneMonthFromNow = addMonths(today, 1);
  const twoMonthsFromNow = addMonths(today, 2);
  const threeMonthsFromNow = addMonths(today, 3);

  // Projects
  await db.insert(projects).values([
    {
      id: 'proj-1',
      name: 'Web App',
      description: 'Main web application with full feature parity',
      color: '#6366f1',
      status: 'in_progress',
      start_date: formatDate(threeMonthsAgo),
      target_date: formatDate(oneMonthFromNow),
      health: 'on_track',
      progress: 65,
      lead_id: 'user-1',
      team_id: 'team-1',
      initiative_id: 'init-1',
    },
    {
      id: 'proj-2',
      name: 'Mobile App',
      description: 'iOS and Android apps with native experience',
      color: '#8b5cf6',
      status: 'in_progress',
      start_date: formatDate(oneMonthAgo),
      target_date: formatDate(twoMonthsFromNow),
      health: 'at_risk',
      progress: 30,
      lead_id: 'user-2',
      team_id: 'team-1',
      initiative_id: 'init-1',
    },
    {
      id: 'proj-3',
      name: 'API',
      description: 'Backend API services with GraphQL and REST support',
      color: '#ec4899',
      status: 'in_progress',
      start_date: formatDate(threeMonthsAgo),
      target_date: formatDate(twoWeeksAgo),
      health: 'off_track',
      progress: 85,
      lead_id: 'user-3',
      team_id: 'team-1',
      initiative_id: 'init-1',
    },
    {
      id: 'proj-4',
      name: 'DevOps Pipeline',
      description: 'CI/CD pipeline modernization and infrastructure as code',
      color: '#f59e0b',
      status: 'planned',
      start_date: formatDate(oneMonthFromNow),
      target_date: formatDate(threeMonthsFromNow),
      health: 'on_track',
      progress: 0,
      lead_id: 'user-3',
      team_id: 'team-1',
      initiative_id: 'init-2',
    },
  ]);

  // Labels
  await db.insert(labels).values([
    { id: 'label-1', name: 'Bug', color: '#ef4444', team_id: 'team-1' },
    { id: 'label-2', name: 'Feature', color: '#22c55e', team_id: 'team-1' },
    { id: 'label-3', name: 'Enhancement', color: '#6366f1', team_id: 'team-1' },
    { id: 'label-4', name: 'Documentation', color: '#8b5cf6', team_id: 'team-1' },
    { id: 'label-5', name: 'Performance', color: '#f59e0b', team_id: 'team-1' },
  ]);

  // Cycles
  const currentSprintStart = addDays(today, -7);
  const currentSprintEnd = addDays(today, 7);
  const nextSprintStart = addDays(currentSprintEnd, 1);
  const nextSprintEnd = addDays(nextSprintStart, 14);
  const pastSprintEnd = addDays(currentSprintStart, -1);
  const pastSprintStart = addDays(pastSprintEnd, -14);

  await db.insert(cycles).values([
    {
      id: 'cycle-0',
      name: 'Sprint 0',
      description: 'Completed sprint',
      start_date: formatDate(pastSprintStart),
      end_date: formatDate(pastSprintEnd),
      status: 'completed',
      team_id: 'team-1',
    },
    {
      id: 'cycle-1',
      name: 'Sprint 1',
      description: 'Current development sprint',
      start_date: formatDate(currentSprintStart),
      end_date: formatDate(currentSprintEnd),
      status: 'active',
      team_id: 'team-1',
    },
    {
      id: 'cycle-2',
      name: 'Sprint 2',
      description: 'Upcoming sprint',
      start_date: formatDate(nextSprintStart),
      end_date: formatDate(nextSprintEnd),
      status: 'upcoming',
      team_id: 'team-1',
    },
  ]);

  // Issues
  await db.insert(issues).values([
    {
      id: 'issue-1',
      identifier: 'ENG-1',
      title: 'Implement user authentication flow',
      description: 'Add login, signup, and password reset functionality with OAuth support.',
      status: 'in_progress',
      priority: 'high',
      assignee_id: 'user-1',
      project_id: 'proj-1',
      cycle_id: 'cycle-1',
      team_id: 'team-1',
      sort_order: 0,
    },
    {
      id: 'issue-2',
      identifier: 'ENG-2',
      title: 'Fix sidebar navigation collapse bug',
      description: 'The sidebar collapses unexpectedly when clicking on nested menu items.',
      status: 'todo',
      priority: 'medium',
      assignee_id: 'user-2',
      project_id: 'proj-1',
      cycle_id: 'cycle-1',
      team_id: 'team-1',
      sort_order: 1,
    },
    {
      id: 'issue-3',
      identifier: 'ENG-3',
      title: 'Add dark mode support',
      description: 'Implement system-wide dark mode with user preference persistence.',
      status: 'backlog',
      priority: 'low',
      assignee_id: null,
      project_id: 'proj-1',
      cycle_id: null,
      team_id: 'team-1',
      sort_order: 2,
    },
    {
      id: 'issue-4',
      identifier: 'ENG-4',
      title: 'Optimize database queries for dashboard',
      description: 'Dashboard load time is slow due to unoptimized queries.',
      status: 'in_review',
      priority: 'high',
      assignee_id: 'user-3',
      project_id: 'proj-3',
      cycle_id: 'cycle-1',
      team_id: 'team-1',
      sort_order: 3,
    },
    {
      id: 'issue-5',
      identifier: 'ENG-5',
      title: 'Write API documentation',
      description: 'Document all public API endpoints with examples.',
      status: 'done',
      priority: 'medium',
      assignee_id: 'user-1',
      project_id: 'proj-3',
      cycle_id: 'cycle-0',
      team_id: 'team-1',
      sort_order: 4,
    },
    {
      id: 'issue-6',
      identifier: 'ENG-6',
      title: 'Implement push notifications for mobile',
      description: 'Add push notification support for iOS and Android.',
      status: 'todo',
      priority: 'high',
      assignee_id: 'user-2',
      project_id: 'proj-2',
      cycle_id: 'cycle-2',
      team_id: 'team-1',
      sort_order: 5,
    },
    {
      id: 'issue-7',
      identifier: 'ENG-7',
      title: 'Add keyboard shortcuts',
      description: 'Implement keyboard shortcuts for common actions.',
      status: 'backlog',
      priority: 'medium',
      assignee_id: null,
      project_id: null,
      cycle_id: null,
      team_id: 'team-1',
      sort_order: 6,
    },
    {
      id: 'issue-8',
      identifier: 'ENG-8',
      title: 'Fix memory leak in real-time sync',
      description: 'Memory usage grows over time due to websocket handlers.',
      status: 'in_progress',
      priority: 'urgent',
      assignee_id: 'user-3',
      project_id: 'proj-1',
      cycle_id: 'cycle-1',
      team_id: 'team-1',
      sort_order: 7,
    },
  ]);

  // Issue Labels
  await db.insert(issueLabels).values([
    { issue_id: 'issue-1', label_id: 'label-2' },
    { issue_id: 'issue-2', label_id: 'label-1' },
    { issue_id: 'issue-3', label_id: 'label-3' },
    { issue_id: 'issue-4', label_id: 'label-5' },
    { issue_id: 'issue-5', label_id: 'label-4' },
    { issue_id: 'issue-6', label_id: 'label-2' },
    { issue_id: 'issue-7', label_id: 'label-3' },
    { issue_id: 'issue-8', label_id: 'label-1' },
    { issue_id: 'issue-8', label_id: 'label-5' },
  ]);

  // Milestones
  await db.insert(milestones).values([
    // Web App milestones
    {
      id: 'mile-1',
      project_id: 'proj-1',
      name: 'Alpha Release',
      description: 'Internal testing release with core features',
      target_date: formatDate(oneMonthAgo),
      completed_at: formatDate(oneMonthAgo),
      sort_order: 1,
    },
    {
      id: 'mile-2',
      project_id: 'proj-1',
      name: 'Beta Release',
      description: 'Public beta with full feature set',
      target_date: formatDate(today),
      completed_at: null,
      sort_order: 2,
    },
    {
      id: 'mile-3',
      project_id: 'proj-1',
      name: 'GA Release',
      description: 'General availability release',
      target_date: formatDate(oneMonthFromNow),
      completed_at: null,
      sort_order: 3,
    },
    // Mobile App milestones
    {
      id: 'mile-4',
      project_id: 'proj-2',
      name: 'iOS Prototype',
      description: 'Working iOS prototype with core flows',
      target_date: formatDate(twoWeeksAgo),
      completed_at: formatDate(twoWeeksAgo),
      sort_order: 1,
    },
    {
      id: 'mile-5',
      project_id: 'proj-2',
      name: 'Android Prototype',
      description: 'Working Android prototype with core flows',
      target_date: formatDate(today),
      completed_at: null,
      sort_order: 2,
    },
    {
      id: 'mile-6',
      project_id: 'proj-2',
      name: 'App Store Submission',
      description: 'Submit to iOS App Store and Google Play',
      target_date: formatDate(twoMonthsFromNow),
      completed_at: null,
      sort_order: 3,
    },
    // API milestones
    {
      id: 'mile-7',
      project_id: 'proj-3',
      name: 'API v2 Design',
      description: 'Complete API v2 specification and documentation',
      target_date: formatDate(threeMonthsAgo),
      completed_at: formatDate(threeMonthsAgo),
      sort_order: 1,
    },
    {
      id: 'mile-8',
      project_id: 'proj-3',
      name: 'API v2 Implementation',
      description: 'Implement all API v2 endpoints',
      target_date: formatDate(oneMonthAgo),
      completed_at: formatDate(twoWeeksAgo),
      sort_order: 2,
    },
    {
      id: 'mile-9',
      project_id: 'proj-3',
      name: 'API Migration',
      description: 'Migrate all clients to API v2',
      target_date: formatDate(twoWeeksAgo),
      completed_at: null,
      sort_order: 3,
    },
    // DevOps Pipeline milestones
    {
      id: 'mile-10',
      project_id: 'proj-4',
      name: 'CI Pipeline Setup',
      description: 'Configure continuous integration with automated testing',
      target_date: formatDate(addDays(oneMonthFromNow, 14)),
      completed_at: null,
      sort_order: 1,
    },
    {
      id: 'mile-11',
      project_id: 'proj-4',
      name: 'CD Pipeline Setup',
      description: 'Configure continuous deployment to staging and production',
      target_date: formatDate(twoMonthsFromNow),
      completed_at: null,
      sort_order: 2,
    },
    {
      id: 'mile-12',
      project_id: 'proj-4',
      name: 'Infrastructure as Code',
      description: 'Complete Terraform/Pulumi configuration for all environments',
      target_date: formatDate(threeMonthsFromNow),
      completed_at: null,
      sort_order: 3,
    },
  ]);

  // Project Dependencies
  await db.insert(projectDependencies).values([
    { id: 'dep-1', project_id: 'proj-2', depends_on_id: 'proj-3' }, // Mobile App depends on API
    { id: 'dep-2', project_id: 'proj-1', depends_on_id: 'proj-3' }, // Web App depends on API
    { id: 'dep-3', project_id: 'proj-4', depends_on_id: 'proj-3' }, // DevOps Pipeline depends on API
  ]);

  // Issue Status History
  const issue1Created = addDays(today, -10);
  const issue1Todo = addDays(today, -5);
  const issue1InProgress = addDays(today, -2);

  const issue4Created = addDays(today, -14);
  const issue4Todo = addDays(today, -10);
  const issue4InProgress = addDays(today, -6);
  const issue4InReview = addDays(today, -1);

  const issue5Created = addDays(today, -21);
  const issue5Todo = addDays(today, -18);
  const issue5InProgress = addDays(today, -14);
  const issue5InReview = addDays(today, -10);
  const issue5Done = addDays(today, -7);

  const issue8Created = addDays(today, -3);
  const issue8InProgress = addDays(today, -3);

  await db.insert(issueStatusHistory).values([
    // Issue 1: backlog -> todo -> in_progress
    { id: 'sh-1', issue_id: 'issue-1', from_status: null, to_status: 'backlog', changed_at: issue1Created, changed_by: 'user-1' },
    { id: 'sh-2', issue_id: 'issue-1', from_status: 'backlog', to_status: 'todo', changed_at: issue1Todo, changed_by: 'user-1' },
    { id: 'sh-3', issue_id: 'issue-1', from_status: 'todo', to_status: 'in_progress', changed_at: issue1InProgress, changed_by: 'user-1' },
    // Issue 4: backlog -> todo -> in_progress -> in_review
    { id: 'sh-4', issue_id: 'issue-4', from_status: null, to_status: 'backlog', changed_at: issue4Created, changed_by: 'user-3' },
    { id: 'sh-5', issue_id: 'issue-4', from_status: 'backlog', to_status: 'todo', changed_at: issue4Todo, changed_by: 'user-3' },
    { id: 'sh-6', issue_id: 'issue-4', from_status: 'todo', to_status: 'in_progress', changed_at: issue4InProgress, changed_by: 'user-3' },
    { id: 'sh-7', issue_id: 'issue-4', from_status: 'in_progress', to_status: 'in_review', changed_at: issue4InReview, changed_by: 'user-3' },
    // Issue 5: backlog -> todo -> in_progress -> in_review -> done
    { id: 'sh-8', issue_id: 'issue-5', from_status: null, to_status: 'backlog', changed_at: issue5Created, changed_by: 'user-1' },
    { id: 'sh-9', issue_id: 'issue-5', from_status: 'backlog', to_status: 'todo', changed_at: issue5Todo, changed_by: 'user-1' },
    { id: 'sh-10', issue_id: 'issue-5', from_status: 'todo', to_status: 'in_progress', changed_at: issue5InProgress, changed_by: 'user-1' },
    { id: 'sh-11', issue_id: 'issue-5', from_status: 'in_progress', to_status: 'in_review', changed_at: issue5InReview, changed_by: 'user-1' },
    { id: 'sh-12', issue_id: 'issue-5', from_status: 'in_review', to_status: 'done', changed_at: issue5Done, changed_by: 'user-1' },
    // Issue 8: backlog -> in_progress (urgent bug)
    { id: 'sh-13', issue_id: 'issue-8', from_status: null, to_status: 'backlog', changed_at: issue8Created, changed_by: 'user-3' },
    { id: 'sh-14', issue_id: 'issue-8', from_status: 'backlog', to_status: 'in_progress', changed_at: issue8InProgress, changed_by: 'user-3' },
  ]);

  // Dashboard
  await db.insert(dashboards).values({
    id: 'dash-1',
    name: 'Team Overview',
    description: 'Overview of team performance and issue metrics',
    owner_id: 'user-1',
    team_id: 'team-1',
    is_shared: true,
    layout: JSON.stringify([
      { i: 'widget-1', x: 0, y: 0, w: 6, h: 4 },
      { i: 'widget-2', x: 6, y: 0, w: 6, h: 4 },
      { i: 'widget-3', x: 0, y: 4, w: 12, h: 4 },
    ]),
  });

  // Dashboard Widgets
  await db.insert(dashboardWidgets).values([
    {
      id: 'widget-1',
      dashboard_id: 'dash-1',
      type: 'chart',
      chart_type: 'bar',
      metric: 'issue_count',
      title: 'Issues by Status',
      filters: JSON.stringify({ team_id: 'team-1' }),
      group_by: 'status',
      time_range: '30d',
      position_x: 0,
      position_y: 0,
      width: 6,
      height: 4,
    },
    {
      id: 'widget-2',
      dashboard_id: 'dash-1',
      type: 'chart',
      chart_type: 'pie',
      metric: 'issue_count',
      title: 'Issues by Priority',
      filters: JSON.stringify({ team_id: 'team-1' }),
      group_by: 'priority',
      time_range: '30d',
      position_x: 6,
      position_y: 0,
      width: 6,
      height: 4,
    },
    {
      id: 'widget-3',
      dashboard_id: 'dash-1',
      type: 'chart',
      chart_type: 'line',
      metric: 'cycle_time',
      title: 'Cycle Time Trend',
      filters: JSON.stringify({ team_id: 'team-1' }),
      group_by: 'week',
      time_range: '90d',
      position_x: 0,
      position_y: 4,
      width: 12,
      height: 4,
    },
  ]);

  console.log('Database seeded successfully!');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Error seeding database:', error);
      process.exit(1);
    });
}
