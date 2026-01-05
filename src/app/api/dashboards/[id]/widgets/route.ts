import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: dashboardId } = await params;

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, dashboardId),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const widgets = await db
    .select()
    .from(schema.dashboardWidgets)
    .where(eq(schema.dashboardWidgets.dashboard_id, dashboardId))
    .orderBy(schema.dashboardWidgets.position_y, schema.dashboardWidgets.position_x);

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

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, dashboardId),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const id = generateId();
  const now = new Date();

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

  const [widget] = await db.insert(schema.dashboardWidgets).values({
    id,
    dashboard_id: dashboardId,
    type,
    chart_type: type === 'chart' ? chartType : null,
    metric,
    title: body.title || null,
    filters,
    group_by: body.groupBy || null,
    time_range: timeRange,
    position_x: positionX,
    position_y: positionY,
    width,
    height,
    created_at: now,
  }).returning();

  // Update the dashboard's updated_at timestamp
  await db
    .update(schema.dashboards)
    .set({ updated_at: now })
    .where(eq(schema.dashboards.id, dashboardId));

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
