import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';
import type { DistributionDataPoint } from '@/types';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const metric = searchParams.get('metric') || 'issue_count';
  const groupBy = searchParams.get('groupBy') || 'status';
  const teamId = searchParams.get('teamId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  // Build WHERE clause with filters
  const conditions: string[] = ['1=1'];
  const params: Record<string, unknown> = {};

  if (teamId) {
    conditions.push('i.team_id = ${teamId}');
    params.teamId = teamId;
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
  let results: Array<{ name: string; value: string; color?: string | null }>;

  // Helper to replace placeholders
  const interpolate = (q: string) => q.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  });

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
      results = (await db.execute(sql.raw(interpolate(query)))) as unknown as Array<{ name: string; value: string }>;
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
      results = (await db.execute(sql.raw(interpolate(query)))) as unknown as Array<{ name: string; value: string }>;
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
        GROUP BY i.assignee_id, u.name
        ORDER BY value DESC
      `;
      results = (await db.execute(sql.raw(interpolate(query)))) as unknown as Array<{ name: string; value: string }>;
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
        GROUP BY i.project_id, p.name, p.color
        ORDER BY value DESC
      `;
      results = (await db.execute(sql.raw(interpolate(query)))) as unknown as Array<{ name: string; value: string; color?: string | null }>;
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
        GROUP BY l.id, l.name, l.color
        ORDER BY value DESC
      `;
      results = (await db.execute(sql.raw(interpolate(query)))) as unknown as Array<{ name: string; value: string; color?: string | null }>;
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
