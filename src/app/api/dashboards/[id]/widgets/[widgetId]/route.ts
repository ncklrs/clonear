import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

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
  { params }: { params: Promise<{ id: string; widgetId: string }> }
) {
  const { id: dashboardId, widgetId } = await params;
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(dashboardId);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const widget = db.prepare(`
    SELECT * FROM dashboard_widgets
    WHERE id = ? AND dashboard_id = ?
  `).get(widgetId, dashboardId) as WidgetRow | undefined;

  if (!widget) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  return NextResponse.json({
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
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; widgetId: string }> }
) {
  const { id: dashboardId, widgetId } = await params;
  const body = await request.json();
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(dashboardId);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Check if widget exists
  const current = db.prepare(`
    SELECT * FROM dashboard_widgets WHERE id = ? AND dashboard_id = ?
  `).get(widgetId, dashboardId) as WidgetRow | undefined;

  if (!current) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  const updates: string[] = [];
  const updateParams: unknown[] = [];

  // Validate and update type
  if (body.type !== undefined) {
    const validTypes = ['chart', 'metric', 'table'];
    if (!validTypes.includes(body.type)) {
      return NextResponse.json({ error: 'Invalid widget type' }, { status: 400 });
    }
    updates.push('type = ?');
    updateParams.push(body.type);
  }

  // Validate and update chartType
  if (body.chartType !== undefined) {
    const validChartTypes = ['bar', 'line', 'pie', 'area'];
    if (body.chartType !== null && !validChartTypes.includes(body.chartType)) {
      return NextResponse.json({ error: 'Invalid chart type' }, { status: 400 });
    }
    updates.push('chart_type = ?');
    updateParams.push(body.chartType);
  }

  // Validate and update metric
  if (body.metric !== undefined) {
    const validMetrics = ['issue_count', 'completed', 'effort', 'cycle_time', 'lead_time', 'triage_time', 'issue_age'];
    if (!validMetrics.includes(body.metric)) {
      return NextResponse.json({ error: 'Invalid metric type' }, { status: 400 });
    }
    updates.push('metric = ?');
    updateParams.push(body.metric);
  }

  if (body.title !== undefined) {
    updates.push('title = ?');
    updateParams.push(body.title);
  }

  // Handle filters
  if (body.filters !== undefined) {
    let filters: string;
    if (typeof body.filters === 'string') {
      filters = body.filters;
    } else {
      filters = JSON.stringify(body.filters);
    }
    updates.push('filters = ?');
    updateParams.push(filters);
  }

  // Validate and update groupBy
  if (body.groupBy !== undefined) {
    const validGroupBy = ['status', 'priority', 'assignee', 'project', 'label', 'team'];
    if (body.groupBy !== null && !validGroupBy.includes(body.groupBy)) {
      return NextResponse.json({ error: 'Invalid groupBy value' }, { status: 400 });
    }
    updates.push('group_by = ?');
    updateParams.push(body.groupBy);
  }

  // Validate and update timeRange
  if (body.timeRange !== undefined) {
    const validTimeRanges = ['7d', '14d', '30d', '90d', '365d', 'all'];
    if (!validTimeRanges.includes(body.timeRange)) {
      return NextResponse.json({ error: 'Invalid time range' }, { status: 400 });
    }
    updates.push('time_range = ?');
    updateParams.push(body.timeRange);
  }

  // Position updates
  if (body.positionX !== undefined) {
    updates.push('position_x = ?');
    updateParams.push(body.positionX);
  }
  if (body.positionY !== undefined) {
    updates.push('position_y = ?');
    updateParams.push(body.positionY);
  }
  if (body.width !== undefined) {
    updates.push('width = ?');
    updateParams.push(body.width);
  }
  if (body.height !== undefined) {
    updates.push('height = ?');
    updateParams.push(body.height);
  }

  if (updates.length > 0) {
    updateParams.push(widgetId);
    updateParams.push(dashboardId);

    db.prepare(`UPDATE dashboard_widgets SET ${updates.join(', ')} WHERE id = ? AND dashboard_id = ?`).run(...updateParams);

    // Update the dashboard's updated_at timestamp
    const now = new Date().toISOString();
    db.prepare('UPDATE dashboards SET updated_at = ? WHERE id = ?').run(now, dashboardId);
  }

  const widget = db.prepare(`
    SELECT * FROM dashboard_widgets WHERE id = ? AND dashboard_id = ?
  `).get(widgetId, dashboardId) as WidgetRow;

  return NextResponse.json({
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
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; widgetId: string }> }
) {
  const { id: dashboardId, widgetId } = await params;
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(dashboardId);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Check if widget exists
  const widget = db.prepare(`
    SELECT id FROM dashboard_widgets WHERE id = ? AND dashboard_id = ?
  `).get(widgetId, dashboardId);

  if (!widget) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  db.prepare('DELETE FROM dashboard_widgets WHERE id = ? AND dashboard_id = ?').run(widgetId, dashboardId);

  // Update the dashboard's updated_at timestamp
  const now = new Date().toISOString();
  db.prepare('UPDATE dashboards SET updated_at = ? WHERE id = ?').run(now, dashboardId);

  return NextResponse.json({ success: true });
}
