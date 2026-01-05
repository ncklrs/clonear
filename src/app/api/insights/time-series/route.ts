import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';
import type { TimeSeriesDataPoint } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const metric = searchParams.get('metric') || 'issue_count';
  const interval = searchParams.get('interval') || 'day';
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const teamId = searchParams.get('teamId');
  const projectId = searchParams.get('projectId');

  // Build WHERE clause with filters
  const conditions: string[] = ['1=1'];
  const params: Record<string, unknown> = {};

  if (teamId) {
    conditions.push('i.team_id = ${teamId}');
    params.teamId = teamId;
  }

  if (projectId) {
    conditions.push('i.project_id = ${projectId}');
    params.projectId = projectId;
  }

  if (startDate) {
    conditions.push('i.created_at >= ${startDate}::timestamp');
    params.startDate = startDate;
  }

  if (endDate) {
    conditions.push('i.created_at <= ${endDate}::timestamp');
    params.endDate = endDate;
  }

  const whereClause = conditions.join(' AND ');

  // Determine the date grouping format based on interval (PostgreSQL format)
  let dateFormat: string;
  switch (interval) {
    case 'week':
      dateFormat = 'IYYY-"W"IW'; // ISO week format
      break;
    case 'month':
      dateFormat = 'YYYY-MM';
      break;
    case 'day':
    default:
      dateFormat = 'YYYY-MM-DD';
      break;
  }

  // Build the metric selection
  let metricSelect: string;
  let additionalWhere = '';
  let dateColumn = 'i.created_at';

  switch (metric) {
    case 'completed':
      // For completed issues, we need to join with activities to get completion date
      metricSelect = 'COUNT(*)';
      additionalWhere = " AND i.status = 'done'";
      // Use the activity timestamp for completion date if available
      dateColumn = 'COALESCE(a.created_at, i.updated_at)';
      break;
    case 'effort':
      metricSelect = 'COALESCE(SUM(i.estimate), 0)';
      break;
    case 'issue_count':
    default:
      metricSelect = 'COUNT(*)';
      break;
  }

  let query: string;

  if (metric === 'completed') {
    // Special query for completed issues that uses activity timestamp
    query = `
      SELECT
        TO_CHAR(${dateColumn}, '${dateFormat}') as date,
        ${metricSelect} as value
      FROM issues i
      LEFT JOIN activities a ON a.issue_id = i.id
        AND a.field = 'status'
        AND a.new_value = 'done'
      WHERE ${whereClause}${additionalWhere}
      GROUP BY TO_CHAR(${dateColumn}, '${dateFormat}')
      ORDER BY date ASC
    `;
  } else {
    query = `
      SELECT
        TO_CHAR(${dateColumn}, '${dateFormat}') as date,
        ${metricSelect} as value
      FROM issues i
      WHERE ${whereClause}${additionalWhere}
      GROUP BY TO_CHAR(${dateColumn}, '${dateFormat}')
      ORDER BY date ASC
    `;
  }

  // Replace placeholders with values
  const finalQuery = query.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  });

  const results = await db.execute(sql.raw(finalQuery));

  // Transform results to ensure proper typing
  const dataPoints: TimeSeriesDataPoint[] = (results as unknown as Array<{ date: string; value: string }>).map(row => ({
    date: row.date,
    value: Number(row.value),
  }));

  return NextResponse.json(dataPoints);
}
