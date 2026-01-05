import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

interface DashboardRow {
  id: string;
  name: string;
  description: string | null;
  owner_id: string | null;
  team_id: string | null;
  is_shared: number;
  layout: string;
  created_at: string;
  updated_at: string;
  widget_count?: number;
  owner_name?: string;
  owner_email?: string;
  team_name?: string;
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  let query = `
    SELECT
      d.*,
      (SELECT COUNT(*) FROM dashboard_widgets WHERE dashboard_id = d.id) as widget_count,
      u.name as owner_name,
      u.email as owner_email,
      t.name as team_name
    FROM dashboards d
    LEFT JOIN users u ON d.owner_id = u.id
    LEFT JOIN teams t ON d.team_id = t.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  const teamId = searchParams.get('teamId');
  if (teamId) {
    query += ` AND d.team_id = ?`;
    params.push(teamId);
  }

  const ownerId = searchParams.get('ownerId');
  if (ownerId) {
    query += ` AND d.owner_id = ?`;
    params.push(ownerId);
  }

  const isShared = searchParams.get('isShared');
  if (isShared === 'true') {
    query += ` AND d.is_shared = 1`;
  } else if (isShared === 'false') {
    query += ` AND d.is_shared = 0`;
  }

  query += ` ORDER BY d.updated_at DESC`;

  const dashboards = db.prepare(query).all(...params) as DashboardRow[];

  const transformed = dashboards.map(dashboard => ({
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ownerId: dashboard.owner_id,
    teamId: dashboard.team_id,
    isShared: dashboard.is_shared === 1,
    layout: dashboard.layout,
    createdAt: dashboard.created_at,
    updatedAt: dashboard.updated_at,
    widgetCount: dashboard.widget_count,
    owner: dashboard.owner_id ? {
      id: dashboard.owner_id,
      name: dashboard.owner_name,
      email: dashboard.owner_email,
    } : null,
    team: dashboard.team_id ? {
      id: dashboard.team_id,
      name: dashboard.team_name,
    } : null,
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();

  const id = generateId();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO dashboards (
      id, name, description, owner_id, team_id, is_shared, layout, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.name,
    body.description || null,
    body.ownerId || null,
    body.teamId || null,
    body.isShared ? 1 : 0,
    body.layout || '[]',
    now,
    now
  );

  const dashboard = db.prepare(`
    SELECT
      d.*,
      (SELECT COUNT(*) FROM dashboard_widgets WHERE dashboard_id = d.id) as widget_count,
      u.name as owner_name,
      u.email as owner_email,
      t.name as team_name
    FROM dashboards d
    LEFT JOIN users u ON d.owner_id = u.id
    LEFT JOIN teams t ON d.team_id = t.id
    WHERE d.id = ?
  `).get(id) as DashboardRow;

  return NextResponse.json({
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ownerId: dashboard.owner_id,
    teamId: dashboard.team_id,
    isShared: dashboard.is_shared === 1,
    layout: dashboard.layout,
    createdAt: dashboard.created_at,
    updatedAt: dashboard.updated_at,
    widgetCount: dashboard.widget_count,
    owner: dashboard.owner_id ? {
      id: dashboard.owner_id,
      name: dashboard.owner_name,
      email: dashboard.owner_email,
    } : null,
    team: dashboard.team_id ? {
      id: dashboard.team_id,
      name: dashboard.team_name,
    } : null,
  }, { status: 201 });
}
