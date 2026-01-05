import { NextRequest, NextResponse } from 'next/server';
import { db, generateId, getNextIdentifier } from '@/lib/db';
import { eq, and, or, like, asc, sql, inArray } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // Build where conditions
  const conditions: ReturnType<typeof eq>[] = [];

  const status = searchParams.get('status');
  if (status) {
    const statuses = status.split(',');
    conditions.push(inArray(schema.issues.status, statuses));
  }

  const priority = searchParams.get('priority');
  if (priority) {
    const priorities = priority.split(',');
    conditions.push(inArray(schema.issues.priority, priorities));
  }

  const assigneeId = searchParams.get('assignee_id');
  if (assigneeId) {
    conditions.push(eq(schema.issues.assignee_id, assigneeId));
  }

  const projectId = searchParams.get('project_id');
  if (projectId) {
    conditions.push(eq(schema.issues.project_id, projectId));
  }

  const search = searchParams.get('search');
  if (search) {
    const searchTerm = `%${search}%`;
    conditions.push(
      or(
        like(schema.issues.title, searchTerm),
        like(schema.issues.description, searchTerm),
        like(schema.issues.identifier, searchTerm)
      )!
    );
  }

  // Query issues with labels
  const issues = await db
    .select({
      id: schema.issues.id,
      identifier: schema.issues.identifier,
      title: schema.issues.title,
      description: schema.issues.description,
      status: schema.issues.status,
      priority: schema.issues.priority,
      assignee_id: schema.issues.assignee_id,
      project_id: schema.issues.project_id,
      cycle_id: schema.issues.cycle_id,
      team_id: schema.issues.team_id,
      parent_id: schema.issues.parent_id,
      due_date: schema.issues.due_date,
      estimate: schema.issues.estimate,
      sort_order: schema.issues.sort_order,
      created_at: schema.issues.created_at,
      updated_at: schema.issues.updated_at,
    })
    .from(schema.issues)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(schema.issues.sort_order));

  // Get labels for all issues
  const issueIds = issues.map(i => i.id);
  const issueLabelsData = issueIds.length > 0
    ? await db
        .select({
          issue_id: schema.issueLabels.issue_id,
          label_id: schema.issueLabels.label_id,
        })
        .from(schema.issueLabels)
        .where(inArray(schema.issueLabels.issue_id, issueIds))
    : [];

  // Group labels by issue
  const labelsByIssue = new Map<string, string[]>();
  for (const il of issueLabelsData) {
    const labels = labelsByIssue.get(il.issue_id) || [];
    labels.push(il.label_id);
    labelsByIssue.set(il.issue_id, labels);
  }

  const transformed = issues.map(issue => ({
    ...issue,
    labels: labelsByIssue.get(issue.id) || [],
  }));

  return NextResponse.json(transformed);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const id = generateId();
  const identifier = await getNextIdentifier(body.team_id || 'team-1');
  const now = new Date();

  // Get max sort order
  const maxOrderResult = await db
    .select({ max: sql<number>`MAX(${schema.issues.sort_order})` })
    .from(schema.issues);
  const sortOrder = (maxOrderResult[0]?.max ?? -1) + 1;

  const [created] = await db
    .insert(schema.issues)
    .values({
      id,
      identifier,
      title: body.title,
      description: body.description || null,
      status: body.status || 'backlog',
      priority: body.priority || 'none',
      assignee_id: body.assignee_id || null,
      project_id: body.project_id || null,
      team_id: body.team_id || 'team-1',
      sort_order: sortOrder,
      created_at: now,
      updated_at: now,
    })
    .returning();

  // Add labels
  if (body.labels && Array.isArray(body.labels) && body.labels.length > 0) {
    await db.insert(schema.issueLabels).values(
      body.labels.map((labelId: string) => ({
        issue_id: id,
        label_id: labelId,
      }))
    );
  }

  return NextResponse.json({ ...created, labels: body.labels || [] });
}
