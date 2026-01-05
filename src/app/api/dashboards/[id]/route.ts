import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, and, sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

interface DashboardRow {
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
}

interface WidgetRow {
  id: string;
  dashboard_id: string;
  type: string;
  chart_type: string | null;
  metric: string;
  title: string | null;
  filters: string;
  group_by: string | null;
  time_range: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  created_at: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

  const dashboard = (result as unknown as DashboardRow[])[0];

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Get widgets for the dashboard
  const widgets = await db
    .select()
    .from(schema.dashboardWidgets)
    .where(eq(schema.dashboardWidgets.dashboard_id, id))
    .orderBy(schema.dashboardWidgets.position_y, schema.dashboardWidgets.position_x);

  const transformedWidgets = widgets.map(widget => ({
    id: widget.id,
    dashboardId: widget.dashboard_id,
    type: widget.type,
    chartType: widget.chart_type,
    metric: widget.metric,
    title: widget.title,
    filters: widget.filters,
    groupBy: widget.group_by,
    timeRange: widget.time_range,
    positionX: widget.position_x,
    positionY: widget.position_y,
    width: widget.width,
    height: widget.height,
    createdAt: widget.created_at,
  }));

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
    widgets: transformedWidgets,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const current = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, id),
  });

  if (!current) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const updates: Partial<typeof schema.dashboards.$inferInsert> = {};

  if (body.name !== undefined) {
    updates.name = body.name;
  }
  if (body.description !== undefined) {
    updates.description = body.description;
  }
  if (body.isShared !== undefined) {
    updates.is_shared = body.isShared;
  }
  if (body.layout !== undefined) {
    updates.layout = body.layout;
  }
  if ('ownerId' in body) {
    updates.owner_id = body.ownerId || null;
  }
  if ('teamId' in body) {
    updates.team_id = body.teamId || null;
  }

  if (Object.keys(updates).length > 0) {
    updates.updated_at = new Date();

    await db
      .update(schema.dashboards)
      .set(updates)
      .where(eq(schema.dashboards.id, id));
  }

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

  const dashboard = (result as unknown as DashboardRow[])[0];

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
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, id),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Delete the dashboard (widgets will be cascade deleted due to foreign key constraint)
  await db.delete(schema.dashboards).where(eq(schema.dashboards.id, id));

  return NextResponse.json({ success: true });
}
