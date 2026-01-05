import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { TimeSeriesDataPoint } from '@/types';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  const metric = searchParams.get('metric') || 'issue_count';
  const interval = searchParams.get('interval') || 'day';
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const teamId = searchParams.get('teamId');
  const projectId = searchParams.get('projectId');

  // Build WHERE clause with filters
  let whereClause = '1=1';
  const params: unknown[] = [];

  if (teamId) {
    whereClause += ' AND i.team_id = ?';
    params.push(teamId);
  }

  if (projectId) {
    whereClause += ' AND i.project_id = ?';
    params.push(projectId);
  }

  if (startDate) {
    whereClause += ' AND i.created_at >= ?';
    params.push(startDate);
  }

  if (endDate) {
    whereClause += ' AND i.created_at <= ?';
    params.push(endDate);
  }

  // Determine the date grouping format based on interval
  let dateFormat: string;
  switch (interval) {
    case 'week':
      dateFormat = '%Y-W%W';
      break;
    case 'month':
      dateFormat = '%Y-%m';
      break;
    case 'day':
    default:
      dateFormat = '%Y-%m-%d';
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
        strftime('${dateFormat}', ${dateColumn}) as date,
        ${metricSelect} as value
      FROM issues i
      LEFT JOIN activities a ON a.issue_id = i.id
        AND a.field = 'status'
        AND a.new_value = 'done'
      WHERE ${whereClause}${additionalWhere}
      GROUP BY strftime('${dateFormat}', ${dateColumn})
      ORDER BY date ASC
    `;
  } else {
    query = `
      SELECT
        strftime('${dateFormat}', ${dateColumn}) as date,
        ${metricSelect} as value
      FROM issues i
      WHERE ${whereClause}${additionalWhere}
      GROUP BY strftime('${dateFormat}', ${dateColumn})
      ORDER BY date ASC
    `;
  }

  const results = db.prepare(query).all(...params) as Array<{ date: string; value: number }>;

  // Transform results to ensure proper typing
  const dataPoints: TimeSeriesDataPoint[] = results.map(row => ({
    date: row.date,
    value: Number(row.value),
  }));

  return NextResponse.json(dataPoints);
}
