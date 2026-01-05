import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  // Build WHERE clause with filters
  let whereClause = '1=1';
  const params: unknown[] = [];

  const teamId = searchParams.get('teamId');
  if (teamId) {
    whereClause += ' AND i.team_id = ?';
    params.push(teamId);
  }

  const projectId = searchParams.get('projectId');
  if (projectId) {
    whereClause += ' AND i.project_id = ?';
    params.push(projectId);
  }

  const assigneeId = searchParams.get('assigneeId');
  if (assigneeId) {
    whereClause += ' AND i.assignee_id = ?';
    params.push(assigneeId);
  }

  const startDate = searchParams.get('startDate');
  if (startDate) {
    whereClause += ' AND i.created_at >= ?';
    params.push(startDate);
  }

  const endDate = searchParams.get('endDate');
  if (endDate) {
    whereClause += ' AND i.created_at <= ?';
    params.push(endDate);
  }

  const labels = searchParams.get('labels');
  if (labels) {
    const labelIds = labels.split(',');
    whereClause += ` AND i.id IN (SELECT issue_id FROM issue_labels WHERE label_id IN (${labelIds.map(() => '?').join(',')}))`;
    params.push(...labelIds);
  }

  // Query issues with joined data for export
  const query = `
    SELECT
      i.id,
      i.identifier,
      i.title,
      i.status,
      i.priority,
      u.name as assignee,
      p.name as project,
      i.created_at,
      completed.completed_at,
      started.started_at
    FROM issues i
    LEFT JOIN users u ON i.assignee_id = u.id
    LEFT JOIN projects p ON i.project_id = p.id
    LEFT JOIN (
      SELECT issue_id, MAX(created_at) as completed_at
      FROM activities
      WHERE field = 'status' AND new_value = 'done'
      GROUP BY issue_id
    ) completed ON completed.issue_id = i.id
    LEFT JOIN (
      SELECT issue_id, MIN(created_at) as started_at
      FROM activities
      WHERE field = 'status' AND new_value = 'in_progress'
      GROUP BY issue_id
    ) started ON started.issue_id = i.id
    WHERE ${whereClause}
    ORDER BY i.created_at DESC
  `;

  const issues = db.prepare(query).all(...params) as Array<{
    id: string;
    identifier: string;
    title: string;
    status: string;
    priority: string;
    assignee: string | null;
    project: string | null;
    created_at: string;
    completed_at: string | null;
    started_at: string | null;
  }>;

  // Calculate cycle time and lead time for each issue
  const csvRows: string[] = [];

  // Add CSV header
  csvRows.push('id,identifier,title,status,priority,assignee,project,created_at,completed_at,cycle_time,lead_time');

  for (const issue of issues) {
    let cycleTime: string = '';
    let leadTime: string = '';

    if (issue.completed_at) {
      // Lead time = completed_at - created_at (in days)
      const createdDate = new Date(issue.created_at);
      const completedDate = new Date(issue.completed_at);
      const leadTimeDays = (completedDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24);
      leadTime = leadTimeDays.toFixed(2);

      // Cycle time = completed_at - started_at (in days)
      if (issue.started_at) {
        const startedDate = new Date(issue.started_at);
        const cycleTimeDays = (completedDate.getTime() - startedDate.getTime()) / (1000 * 60 * 60 * 24);
        cycleTime = cycleTimeDays.toFixed(2);
      }
    }

    // Escape fields that might contain commas or quotes
    const escapeCSV = (value: string | null | undefined): string => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    csvRows.push([
      escapeCSV(issue.id),
      escapeCSV(issue.identifier),
      escapeCSV(issue.title),
      escapeCSV(issue.status),
      escapeCSV(issue.priority),
      escapeCSV(issue.assignee),
      escapeCSV(issue.project),
      escapeCSV(issue.created_at),
      escapeCSV(issue.completed_at),
      cycleTime,
      leadTime,
    ].join(','));
  }

  const csvContent = csvRows.join('\n');

  // Return CSV response with appropriate headers
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="issues-export-${new Date().toISOString().split('T')[0]}.csv"`,
    },
  });
}
