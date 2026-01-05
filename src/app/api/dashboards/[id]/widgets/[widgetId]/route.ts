import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; widgetId: string }> }
) {
  const { id: dashboardId, widgetId } = await params;

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, dashboardId),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  const widget = await db.query.dashboardWidgets.findFirst({
    where: and(
      eq(schema.dashboardWidgets.id, widgetId),
      eq(schema.dashboardWidgets.dashboard_id, dashboardId)
    ),
  });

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

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, dashboardId),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Check if widget exists
  const current = await db.query.dashboardWidgets.findFirst({
    where: and(
      eq(schema.dashboardWidgets.id, widgetId),
      eq(schema.dashboardWidgets.dashboard_id, dashboardId)
    ),
  });

  if (!current) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  const updates: Partial<typeof schema.dashboardWidgets.$inferInsert> = {};

  // Validate and update type
  if (body.type !== undefined) {
    const validTypes = ['chart', 'metric', 'table'];
    if (!validTypes.includes(body.type)) {
      return NextResponse.json({ error: 'Invalid widget type' }, { status: 400 });
    }
    updates.type = body.type;
  }

  // Validate and update chartType
  if (body.chartType !== undefined) {
    const validChartTypes = ['bar', 'line', 'pie', 'area'];
    if (body.chartType !== null && !validChartTypes.includes(body.chartType)) {
      return NextResponse.json({ error: 'Invalid chart type' }, { status: 400 });
    }
    updates.chart_type = body.chartType;
  }

  // Validate and update metric
  if (body.metric !== undefined) {
    const validMetrics = ['issue_count', 'completed', 'effort', 'cycle_time', 'lead_time', 'triage_time', 'issue_age'];
    if (!validMetrics.includes(body.metric)) {
      return NextResponse.json({ error: 'Invalid metric type' }, { status: 400 });
    }
    updates.metric = body.metric;
  }

  if (body.title !== undefined) {
    updates.title = body.title;
  }

  // Handle filters
  if (body.filters !== undefined) {
    let filters: string;
    if (typeof body.filters === 'string') {
      filters = body.filters;
    } else {
      filters = JSON.stringify(body.filters);
    }
    updates.filters = filters;
  }

  // Validate and update groupBy
  if (body.groupBy !== undefined) {
    const validGroupBy = ['status', 'priority', 'assignee', 'project', 'label', 'team'];
    if (body.groupBy !== null && !validGroupBy.includes(body.groupBy)) {
      return NextResponse.json({ error: 'Invalid groupBy value' }, { status: 400 });
    }
    updates.group_by = body.groupBy;
  }

  // Validate and update timeRange
  if (body.timeRange !== undefined) {
    const validTimeRanges = ['7d', '14d', '30d', '90d', '365d', 'all'];
    if (!validTimeRanges.includes(body.timeRange)) {
      return NextResponse.json({ error: 'Invalid time range' }, { status: 400 });
    }
    updates.time_range = body.timeRange;
  }

  // Position updates
  if (body.positionX !== undefined) {
    updates.position_x = body.positionX;
  }
  if (body.positionY !== undefined) {
    updates.position_y = body.positionY;
  }
  if (body.width !== undefined) {
    updates.width = body.width;
  }
  if (body.height !== undefined) {
    updates.height = body.height;
  }

  if (Object.keys(updates).length > 0) {
    await db
      .update(schema.dashboardWidgets)
      .set(updates)
      .where(and(
        eq(schema.dashboardWidgets.id, widgetId),
        eq(schema.dashboardWidgets.dashboard_id, dashboardId)
      ));

    // Update the dashboard's updated_at timestamp
    const now = new Date();
    await db
      .update(schema.dashboards)
      .set({ updated_at: now })
      .where(eq(schema.dashboards.id, dashboardId));
  }

  const widget = await db.query.dashboardWidgets.findFirst({
    where: and(
      eq(schema.dashboardWidgets.id, widgetId),
      eq(schema.dashboardWidgets.dashboard_id, dashboardId)
    ),
  });

  return NextResponse.json({
    id: widget!.id,
    dashboardId: widget!.dashboard_id,
    type: widget!.type,
    chartType: widget!.chart_type,
    metric: widget!.metric,
    title: widget!.title,
    filters: widget!.filters,
    groupBy: widget!.group_by,
    timeRange: widget!.time_range,
    positionX: widget!.position_x,
    positionY: widget!.position_y,
    width: widget!.width,
    height: widget!.height,
    createdAt: widget!.created_at,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; widgetId: string }> }
) {
  const { id: dashboardId, widgetId } = await params;

  // Check if dashboard exists
  const dashboard = await db.query.dashboards.findFirst({
    where: eq(schema.dashboards.id, dashboardId),
    columns: { id: true },
  });

  if (!dashboard) {
    return NextResponse.json({ error: 'Dashboard not found' }, { status: 404 });
  }

  // Check if widget exists
  const widget = await db.query.dashboardWidgets.findFirst({
    where: and(
      eq(schema.dashboardWidgets.id, widgetId),
      eq(schema.dashboardWidgets.dashboard_id, dashboardId)
    ),
    columns: { id: true },
  });

  if (!widget) {
    return NextResponse.json({ error: 'Widget not found' }, { status: 404 });
  }

  await db
    .delete(schema.dashboardWidgets)
    .where(and(
      eq(schema.dashboardWidgets.id, widgetId),
      eq(schema.dashboardWidgets.dashboard_id, dashboardId)
    ));

  // Update the dashboard's updated_at timestamp
  const now = new Date();
  await db
    .update(schema.dashboards)
    .set({ updated_at: now })
    .where(eq(schema.dashboards.id, dashboardId));

  return NextResponse.json({ success: true });
}
