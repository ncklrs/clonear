import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { DistributionDataPoint } from '@/types';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/types';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  const metric = searchParams.get('metric') || 'issue_count';
  const groupBy = searchParams.get('groupBy') || 'status';
  const teamId = searchParams.get('teamId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  // Build WHERE clause with filters
  let whereClause = '1=1';
  const params: unknown[] = [];

  if (teamId) {
    whereClause += ' AND i.team_id = ?';
    params.push(teamId);
  }

  if (startDate) {
    whereClause += ' AND i.created_at >= ?';
    params.push(startDate);
  }

  if (endDate) {
    whereClause += ' AND i.created_at <= ?';
    params.push(endDate);
  }

  // Build the metric selection
  let metricSelect: string;
  switch (metric) {
    case 'effort':
      metricSelect = 'COALESCE(SUM(i.estimate), 0)';
      break;
    case 'completed':
      metricSelect = "SUM(CASE WHEN i.status = 'done' THEN 1 ELSE 0 END)";
      break;
    case 'issue_count':
    default:
      metricSelect = 'COUNT(*)';
      break;
  }

  let query: string;
  let results: Array<{ name: string; value: number; color?: string | null }>;

  switch (groupBy) {
    case 'status':
      query = `
        SELECT
          i.status as name,
          ${metricSelect} as value
        FROM issues i
        WHERE ${whereClause}
        GROUP BY i.status
        ORDER BY value DESC
      `;
      results = db.prepare(query).all(...params) as Array<{ name: string; value: number }>;
      // Add colors from STATUS_CONFIG
      results = results.map(row => ({
        ...row,
        name: STATUS_CONFIG[row.name as keyof typeof STATUS_CONFIG]?.label || row.name,
        color: STATUS_CONFIG[row.name as keyof typeof STATUS_CONFIG]?.color,
      }));
      break;

    case 'priority':
      query = `
        SELECT
          i.priority as name,
          ${metricSelect} as value
        FROM issues i
        WHERE ${whereClause}
        GROUP BY i.priority
        ORDER BY value DESC
      `;
      results = db.prepare(query).all(...params) as Array<{ name: string; value: number }>;
      // Add colors from PRIORITY_CONFIG
      results = results.map(row => ({
        ...row,
        name: PRIORITY_CONFIG[row.name as keyof typeof PRIORITY_CONFIG]?.label || row.name,
        color: PRIORITY_CONFIG[row.name as keyof typeof PRIORITY_CONFIG]?.color,
      }));
      break;

    case 'assignee':
      query = `
        SELECT
          COALESCE(u.name, 'Unassigned') as name,
          ${metricSelect} as value
        FROM issues i
        LEFT JOIN users u ON i.assignee_id = u.id
        WHERE ${whereClause}
        GROUP BY i.assignee_id
        ORDER BY value DESC
      `;
      results = db.prepare(query).all(...params) as Array<{ name: string; value: number }>;
      break;

    case 'project':
      query = `
        SELECT
          COALESCE(p.name, 'No Project') as name,
          p.color as color,
          ${metricSelect} as value
        FROM issues i
        LEFT JOIN projects p ON i.project_id = p.id
        WHERE ${whereClause}
        GROUP BY i.project_id
        ORDER BY value DESC
      `;
      results = db.prepare(query).all(...params) as Array<{ name: string; value: number; color?: string | null }>;
      break;

    case 'label':
      query = `
        SELECT
          COALESCE(l.name, 'No Label') as name,
          l.color as color,
          ${metricSelect} as value
        FROM issues i
        LEFT JOIN issue_labels il ON i.id = il.issue_id
        LEFT JOIN labels l ON il.label_id = l.id
        WHERE ${whereClause}
        GROUP BY l.id
        ORDER BY value DESC
      `;
      results = db.prepare(query).all(...params) as Array<{ name: string; value: number; color?: string | null }>;
      break;

    default:
      return NextResponse.json({ error: 'Invalid groupBy parameter' }, { status: 400 });
  }

  // Transform results to ensure proper typing
  const dataPoints: DistributionDataPoint[] = results.map(row => ({
    name: row.name,
    value: Number(row.value),
    ...(row.color ? { color: row.color } : {}),
  }));

  return NextResponse.json(dataPoints);
}
