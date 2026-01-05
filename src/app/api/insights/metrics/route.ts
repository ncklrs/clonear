import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sql } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';
import type { InsightMetrics } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // Build the base WHERE clause with filters
  const conditions: string[] = ['1=1'];
  const params: Record<string, unknown> = {};

  const teamId = searchParams.get('teamId');
  if (teamId) {
    conditions.push('i.team_id = ${teamId}');
    params.teamId = teamId;
  }

  const projectId = searchParams.get('projectId');
  if (projectId) {
    conditions.push('i.project_id = ${projectId}');
    params.projectId = projectId;
  }

  const assigneeId = searchParams.get('assigneeId');
  if (assigneeId) {
    conditions.push('i.assignee_id = ${assigneeId}');
    params.assigneeId = assigneeId;
  }

  const startDate = searchParams.get('startDate');
  if (startDate) {
    conditions.push('i.created_at >= ${startDate}::timestamp');
    params.startDate = startDate;
  }

  const endDate = searchParams.get('endDate');
  if (endDate) {
    conditions.push('i.created_at <= ${endDate}::timestamp');
    params.endDate = endDate;
  }

  const labels = searchParams.get('labels');
  if (labels) {
    const labelIds = labels.split(',');
    conditions.push(`i.id IN (SELECT issue_id FROM issue_labels WHERE label_id = ANY(${sql.raw(`ARRAY[${labelIds.map(id => `'${id}'`).join(',')}]`)}))`);
  }

  const whereClause = conditions.join(' AND ');

  // Query for basic counts and effort
  const countsResult = await db.execute(sql.raw(`
    SELECT
      COUNT(*) as issue_count,
      SUM(CASE WHEN i.status = 'done' THEN 1 ELSE 0 END) as completed_count,
      COALESCE(SUM(i.estimate), 0) as effort
    FROM issues i
    WHERE ${whereClause}
  `.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  })));

  const counts = countsResult[0] as {
    issue_count: string;
    completed_count: string;
    effort: string;
  };

  // Query for cycle time (completed_at - started_at) using activity history
  // Cycle time = time from when issue moved to in_progress to when it was completed
  const cycleTimeResult = await db.execute(sql.raw(`
    SELECT AVG(
      EXTRACT(EPOCH FROM (completed.created_at - started.created_at)) / 86400
    ) as avg_cycle_time
    FROM issues i
    INNER JOIN activities completed ON completed.issue_id = i.id
      AND completed.field = 'status'
      AND completed.new_value = 'done'
    INNER JOIN activities started ON started.issue_id = i.id
      AND started.field = 'status'
      AND started.new_value = 'in_progress'
      AND started.created_at < completed.created_at
    WHERE ${whereClause} AND i.status = 'done'
  `.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  })));

  const cycleTimeData = cycleTimeResult[0] as { avg_cycle_time: string | null };

  // Query for lead time (completed_at - created_at)
  // For issues that are done, calculate time from creation to completion
  const leadTimeResult = await db.execute(sql.raw(`
    SELECT AVG(
      EXTRACT(EPOCH FROM (a.created_at - i.created_at)) / 86400
    ) as avg_lead_time
    FROM issues i
    INNER JOIN activities a ON a.issue_id = i.id
      AND a.field = 'status'
      AND a.new_value = 'done'
    WHERE ${whereClause} AND i.status = 'done'
  `.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  })));

  const leadTimeData = leadTimeResult[0] as { avg_lead_time: string | null };

  // Query for triage time (time spent in backlog status)
  // Time from creation (assuming backlog) to when it moved out of backlog
  const triageTimeResult = await db.execute(sql.raw(`
    SELECT AVG(
      EXTRACT(EPOCH FROM (a.created_at - i.created_at)) / 86400
    ) as avg_triage_time
    FROM issues i
    INNER JOIN activities a ON a.issue_id = i.id
      AND a.field = 'status'
      AND a.old_value = 'backlog'
    WHERE ${whereClause}
  `.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  })));

  const triageTimeData = triageTimeResult[0] as { avg_triage_time: string | null };

  // Query for average issue age (for incomplete issues)
  const issueAgeResult = await db.execute(sql.raw(`
    SELECT AVG(
      EXTRACT(EPOCH FROM (NOW() - i.created_at)) / 86400
    ) as avg_issue_age
    FROM issues i
    WHERE ${whereClause} AND i.status NOT IN ('done', 'cancelled')
  `.replace(/\$\{(\w+)\}/g, (_, key) => {
    const value = params[key];
    if (typeof value === 'string') return `'${value}'`;
    return String(value);
  })));

  const issueAgeData = issueAgeResult[0] as { avg_issue_age: string | null };

  const metrics: InsightMetrics = {
    issueCount: Number(counts.issue_count),
    completedCount: Number(counts.completed_count),
    effort: Number(counts.effort),
    avgCycleTime: cycleTimeData.avg_cycle_time ? Number(cycleTimeData.avg_cycle_time) : null,
    avgLeadTime: leadTimeData.avg_lead_time ? Number(leadTimeData.avg_lead_time) : null,
    avgTriageTime: triageTimeData.avg_triage_time ? Number(triageTimeData.avg_triage_time) : null,
    avgIssueAge: issueAgeData.avg_issue_age ? Number(issueAgeData.avg_issue_age) : null,
  };

  return NextResponse.json(metrics);
}
