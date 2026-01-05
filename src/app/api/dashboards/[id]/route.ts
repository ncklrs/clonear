import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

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
  const db = getDb();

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
  `).get(id) as DashboardRow | undefined;

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Get widgets for the dashboard
  const widgets = db.prepare(`
    SELECT * FROM dashboard_widgets
    WHERE dashboard_id = ?
    ORDER BY position_y ASC, position_x ASC
  `).all(id) as WidgetRow[];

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
    widgets: transformedWidgets,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const db = getDb();

  const current = db.prepare('SELECT * FROM dashboards WHERE id = ?').get(id) as DashboardRow | undefined;
  if (!current) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const updates: string[] = [];
  const updateParams: unknown[] = [];

  if (body.name !== undefined) {
    updates.push('name = ?');
    updateParams.push(body.name);
  }
  if (body.description !== undefined) {
    updates.push('description = ?');
    updateParams.push(body.description);
  }
  if (body.isShared !== undefined) {
    updates.push('is_shared = ?');
    updateParams.push(body.isShared ? 1 : 0);
  }
  if (body.layout !== undefined) {
    updates.push('layout = ?');
    updateParams.push(body.layout);
  }
  if ('ownerId' in body) {
    updates.push('owner_id = ?');
    updateParams.push(body.ownerId || null);
  }
  if ('teamId' in body) {
    updates.push('team_id = ?');
    updateParams.push(body.teamId || null);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(id);

    db.prepare(`UPDATE dashboards SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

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
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(id);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Delete the dashboard (widgets will be cascade deleted due to foreign key constraint)
  db.prepare('DELETE FROM dashboards WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
