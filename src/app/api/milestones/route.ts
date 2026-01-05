import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `
    SELECT
      m.*,
      p.name as project_name,
      p.color as project_color
    FROM milestones m
    LEFT JOIN projects p ON m.project_id = p.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  const projectId = searchParams.get('project_id');
  if (projectId) {
    query += ` AND m.project_id = ?`;
    params.push(projectId);
  }

  const completed = searchParams.get('completed');
  if (completed === 'true') {
    query += ` AND m.completed_at IS NOT NULL`;
  } else if (completed === 'false') {
    query += ` AND m.completed_at IS NULL`;
  }

  query += ` ORDER BY m.sort_order ASC, m.target_date ASC`;

  const milestones = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

  const transformed = milestones.map(milestone => ({
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  if (!body.project_id) {
    return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
  }

  // Verify the project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(body.project_id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date().toISOString();

  // Get the max sort order for this project
  const maxOrder = db.prepare(
    'SELECT MAX(sort_order) as max FROM milestones WHERE project_id = ?'
  ).get(body.project_id) as { max: number | null };
  const sortOrder = body.sort_order ?? ((maxOrder.max ?? -1) + 1);

  db.prepare(`
    INSERT INTO milestones (
      id, project_id, name, description, target_date, completed_at, sort_order, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.project_id,
    body.name,
    body.description || null,
    body.target_date || null,
    body.completed_at || null,
    sortOrder,
    now,
    now
  );

  const milestone = db.prepare(`
    SELECT
      m.*,
      p.name as project_name,
      p.color as project_color
    FROM milestones m
    LEFT JOIN projects p ON m.project_id = p.id
    WHERE m.id = ?
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  };

  return NextResponse.json(transformed, { status: 201 });
}
