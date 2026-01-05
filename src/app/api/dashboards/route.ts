import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, and, sql, count } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const teamId = searchParams.get('teamId');
  const ownerId = searchParams.get('ownerId');
  const isShared = searchParams.get('isShared');

  // Build conditions array
  const conditions = [];

  if (teamId) {
    conditions.push(eq(schema.dashboards.team_id, teamId));
  }

  if (ownerId) {
    conditions.push(eq(schema.dashboards.owner_id, ownerId));
  }

  if (isShared === 'true') {
    conditions.push(eq(schema.dashboards.is_shared, true));
  } else if (isShared === 'false') {
    conditions.push(eq(schema.dashboards.is_shared, false));
  }

  // Using raw SQL for the complex query with widget count subquery
  const whereClause = conditions.length > 0 ? sql`WHERE ${and(...conditions)}` : sql``;

  const dashboards = await db.execute(sql`
    SELECT
      d.*,
      (SELECT COUNT(*) FROM dashboard_widgets WHERE dashboard_id = d.id) as widget_count,
      u.name as owner_name,
      u.email as owner_email,
      t.name as team_name
    FROM dashboards d
    LEFT JOIN users u ON d.owner_id = u.id
    LEFT JOIN teams t ON d.team_id = t.id
    ${whereClause}
    ORDER BY d.updated_at DESC
  `);

  const transformed = (dashboards as unknown as Array<{
    id: string;
    name: string;
    description: string | null;
    owner_id: string | null;
    team_id: string | null;
    is_shared: boolean;
    layout: string;
    created_at: string;
    updated_at: string;
    widget_count: string;
    owner_name: string | null;
    owner_email: string | null;
    team_name: string | null;
  }>).map(dashboard => ({
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ownerId: dashboard.owner_id,
    teamId: dashboard.team_id,
    isShared: dashboard.is_shared,
    layout: dashboard.layout,
    createdAt: dashboard.created_at,
    updatedAt: dashboard.updated_at,
    widgetCount: Number(dashboard.widget_count),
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
  const body = await request.json();

  const id = generateId();
  const now = new Date();

  const [inserted] = await db.insert(schema.dashboards).values({
    id,
    name: body.name,
    description: body.description || null,
    owner_id: body.ownerId || null,
    team_id: body.teamId || null,
    is_shared: body.isShared || false,
    layout: body.layout || '[]',
    created_at: now,
    updated_at: now,
  }).returning();

  // Fetch the dashboard with related data
  const result = await db.execute(sql`
    SELECT
      d.*,
      (SELECT COUNT(*) FROM dashboard_widgets WHERE dashboard_id = d.id) as widget_count,
      u.name as owner_name,
      u.email as owner_email,
      t.name as team_name
    FROM dashboards d
    LEFT JOIN users u ON d.owner_id = u.id
    LEFT JOIN teams t ON d.team_id = t.id
    WHERE d.id = ${id}
  `);

  const dashboard = (result as unknown as Array<{
    id: string;
    name: string;
    description: string | null;
    owner_id: string | null;
    team_id: string | null;
    is_shared: boolean;
    layout: string;
    created_at: string;
    updated_at: string;
    widget_count: string;
    owner_name: string | null;
    owner_email: string | null;
    team_name: string | null;
  }>)[0];

  return NextResponse.json({
    id: dashboard.id,
    name: dashboard.name,
    description: dashboard.description,
    ownerId: dashboard.owner_id,
    teamId: dashboard.team_id,
    isShared: dashboard.is_shared,
    layout: dashboard.layout,
    createdAt: dashboard.created_at,
    updatedAt: dashboard.updated_at,
    widgetCount: Number(dashboard.widget_count),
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
