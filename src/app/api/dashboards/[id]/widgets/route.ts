import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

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
  const { id: dashboardId } = await params;
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(dashboardId);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const widgets = db.prepare(`
    SELECT * FROM dashboard_widgets
    WHERE dashboard_id = ?
    ORDER BY position_y ASC, position_x ASC
  `).all(dashboardId) as WidgetRow[];

  const transformed = widgets.map(widget => ({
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

  return NextResponse.json(transformed);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: dashboardId } = await params;
  const body = await request.json();
  const db = getDb();

  // Check if dashboard exists
  const dashboard = db.prepare('SELECT id FROM dashboards WHERE id = ?').get(dashboardId);
  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date().toISOString();

  // Validate widget type
  const validTypes = ['chart', 'metric', 'table'];
  const type = body.type || 'chart';
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: 'Invalid widget type' }, { status: 400 });
  }

  // Validate chart type if provided
  const validChartTypes = ['bar', 'line', 'pie', 'area'];
  const chartType = body.chartType || 'bar';
  if (type === 'chart' && !validChartTypes.includes(chartType)) {
    return NextResponse.json({ error: 'Invalid chart type' }, { status: 400 });
  }

  // Validate metric type
  const validMetrics = ['issue_count', 'completed', 'effort', 'cycle_time', 'lead_time', 'triage_time', 'issue_age'];
  const metric = body.metric || 'issue_count';
  if (!validMetrics.includes(metric)) {
    return NextResponse.json({ error: 'Invalid metric type' }, { status: 400 });
  }

  // Validate groupBy if provided
  const validGroupBy = ['status', 'priority', 'assignee', 'project', 'label', 'team'];
  if (body.groupBy && !validGroupBy.includes(body.groupBy)) {
    return NextResponse.json({ error: 'Invalid groupBy value' }, { status: 400 });
  }

  // Validate timeRange
  const validTimeRanges = ['7d', '14d', '30d', '90d', '365d', 'all'];
  const timeRange = body.timeRange || '30d';
  if (!validTimeRanges.includes(timeRange)) {
    return NextResponse.json({ error: 'Invalid time range' }, { status: 400 });
  }

  // Process filters - ensure it's a valid JSON string
  let filters = '{}';
  if (body.filters) {
    if (typeof body.filters === 'string') {
      filters = body.filters;
    } else {
      filters = JSON.stringify(body.filters);
    }
  }

  // Position defaults
  const positionX = body.positionX ?? body.position?.x ?? 0;
  const positionY = body.positionY ?? body.position?.y ?? 0;
  const width = body.width ?? 6;
  const height = body.height ?? 4;

  db.prepare(`
    INSERT INTO dashboard_widgets (
      id, dashboard_id, type, chart_type, metric, title, filters, group_by, time_range,
      position_x, position_y, width, height, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    dashboardId,
    type,
    type === 'chart' ? chartType : null,
    metric,
    body.title || null,
    filters,
    body.groupBy || null,
    timeRange,
    positionX,
    positionY,
    width,
    height,
    now
  );

  // Update the dashboard's updated_at timestamp
  db.prepare('UPDATE dashboards SET updated_at = ? WHERE id = ?').run(now, dashboardId);

  const widget = db.prepare('SELECT * FROM dashboard_widgets WHERE id = ?').get(id) as WidgetRow;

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
  }, { status: 201 });
}
