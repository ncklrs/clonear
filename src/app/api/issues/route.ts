import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId, getNextIdentifier } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `
    SELECT i.*, GROUP_CONCAT(il.label_id) as label_ids
    FROM issues i
    LEFT JOIN issue_labels il ON i.id = il.issue_id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  const status = searchParams.get('status');
  if (status) {
    const statuses = status.split(',');
    query += ` AND i.status IN (${statuses.map(() => '?').join(',')})`;
    params.push(...statuses);
  }

  const priority = searchParams.get('priority');
  if (priority) {
    const priorities = priority.split(',');
    query += ` AND i.priority IN (${priorities.map(() => '?').join(',')})`;
    params.push(...priorities);
  }

  const assigneeId = searchParams.get('assignee_id');
  if (assigneeId) {
    query += ` AND i.assignee_id = ?`;
    params.push(assigneeId);
  }

  const projectId = searchParams.get('project_id');
  if (projectId) {
    query += ` AND i.project_id = ?`;
    params.push(projectId);
  }

  const search = searchParams.get('search');
  if (search) {
    query += ` AND (i.title LIKE ? OR i.description LIKE ? OR i.identifier LIKE ?)`;
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ` GROUP BY i.id ORDER BY i.sort_order ASC`;

  const issues = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

  const transformed = issues.map(issue => ({
    ...issue,
    labels: issue.label_ids ? (issue.label_ids as string).split(',') : [],
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const identifier = getNextIdentifier(body.team_id || 'team-1');
  const now = new Date().toISOString();

  const maxOrder = db.prepare('SELECT MAX(sort_order) as max FROM issues').get() as { max: number | null };
  const sortOrder = (maxOrder.max ?? -1) + 1;

  db.prepare(`
    INSERT INTO issues (id, identifier, title, description, status, priority, assignee_id, project_id, team_id, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    identifier,
    body.title,
    body.description || null,
    body.status || 'backlog',
    body.priority || 'none',
    body.assignee_id || null,
    body.project_id || null,
    body.team_id || 'team-1',
    sortOrder,
    now,
    now
  );

  // Add labels
  if (body.labels && Array.isArray(body.labels)) {
    const insertLabel = db.prepare('INSERT INTO issue_labels (issue_id, label_id) VALUES (?, ?)');
    for (const labelId of body.labels) {
      insertLabel.run(id, labelId);
    }
  }

  const created = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Record<string, unknown>;
  return NextResponse.json({ ...created, labels: body.labels || [] });
}
