import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { InsightMetrics } from '@/types';

export async function GET(request: NextRequest) {
  const db = getDb();
  const searchParams = request.nextUrl.searchParams;

  // Build the base WHERE clause with filters
  let whereClause = '1=1';
  const params: unknown[] = [];

  const teamId = searchParams.get('teamId');
  if (teamId) {
    whereClause += ' AND i.team_id = ?';
    params.push(teamId);
  }

  const projectId = searchParams.get('projectId');
  if (projectId) {
    whereClause += ' AND i.project_id = ?';
    params.push(projectId);
  }

  const assigneeId = searchParams.get('assigneeId');
  if (assigneeId) {
    whereClause += ' AND i.assignee_id = ?';
    params.push(assigneeId);
  }

  const startDate = searchParams.get('startDate');
  if (startDate) {
    whereClause += ' AND i.created_at >= ?';
    params.push(startDate);
  }

  const endDate = searchParams.get('endDate');
  if (endDate) {
    whereClause += ' AND i.created_at <= ?';
    params.push(endDate);
  }

  const labels = searchParams.get('labels');
  if (labels) {
    const labelIds = labels.split(',');
    whereClause += ` AND i.id IN (SELECT issue_id FROM issue_labels WHERE label_id IN (${labelIds.map(() => '?').join(',')}))`;
    params.push(...labelIds);
  }

  // Query for basic counts and effort
  const countsQuery = `
    SELECT
      COUNT(*) as issue_count,
      SUM(CASE WHEN i.status = 'done' THEN 1 ELSE 0 END) as completed_count,
      COALESCE(SUM(i.estimate), 0) as effort
    FROM issues i
    WHERE ${whereClause}
  `;
  const counts = db.prepare(countsQuery).get(...params) as {
    issue_count: number;
    completed_count: number;
    effort: number;
  };

  // Query for cycle time (completed_at - started_at) using activity history
  // Cycle time = time from when issue moved to in_progress to when it was completed
  const cycleTimeQuery = `
    SELECT AVG(
      (julianday(completed.created_at) - julianday(started.created_at))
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
  `;
  const cycleTimeResult = db.prepare(cycleTimeQuery).get(...params) as { avg_cycle_time: number | null };

  // Query for lead time (completed_at - created_at)
  // For issues that are done, calculate time from creation to completion
  const leadTimeQuery = `
    SELECT AVG(
      julianday(a.created_at) - julianday(i.created_at)
    ) as avg_lead_time
    FROM issues i
    INNER JOIN activities a ON a.issue_id = i.id
      AND a.field = 'status'
      AND a.new_value = 'done'
    WHERE ${whereClause} AND i.status = 'done'
  `;
  const leadTimeResult = db.prepare(leadTimeQuery).get(...params) as { avg_lead_time: number | null };

  // Query for triage time (time spent in backlog status)
  // Time from creation (assuming backlog) to when it moved out of backlog
  const triageTimeQuery = `
    SELECT AVG(
      julianday(a.created_at) - julianday(i.created_at)
    ) as avg_triage_time
    FROM issues i
    INNER JOIN activities a ON a.issue_id = i.id
      AND a.field = 'status'
      AND a.old_value = 'backlog'
    WHERE ${whereClause}
  `;
  const triageTimeResult = db.prepare(triageTimeQuery).get(...params) as { avg_triage_time: number | null };

  // Query for average issue age (for incomplete issues)
  const issueAgeQuery = `
    SELECT AVG(
      julianday('now') - julianday(i.created_at)
    ) as avg_issue_age
    FROM issues i
    WHERE ${whereClause} AND i.status NOT IN ('done', 'cancelled')
  `;
  const issueAgeResult = db.prepare(issueAgeQuery).get(...params) as { avg_issue_age: number | null };

  const metrics: InsightMetrics = {
    issueCount: counts.issue_count,
    completedCount: counts.completed_count,
    effort: counts.effort,
    avgCycleTime: cycleTimeResult.avg_cycle_time,
    avgLeadTime: leadTimeResult.avg_lead_time,
    avgTriageTime: triageTimeResult.avg_triage_time,
    avgIssueAge: issueAgeResult.avg_issue_age,
  };

  return NextResponse.json(metrics);
}
