import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const issue = await db.query.issues.findFirst({
    where: eq(schema.issues.id, id),
  });

  if (!issue) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  // Get labels for this issue
  const issueLabelsData = await db
    .select({ label_id: schema.issueLabels.label_id })
    .from(schema.issueLabels)
    .where(eq(schema.issueLabels.issue_id, id));

  const transformed = {
    ...issue,
    labels: issueLabelsData.map(il => il.label_id),
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  // Get current issue state for activity tracking
  const current = await db.query.issues.findFirst({
    where: eq(schema.issues.id, id),
  });

  if (!current) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  const updates: Partial<typeof schema.issues.$inferInsert> = {};
  const activities: { field: string; oldValue: string | null; newValue: string | null }[] = [];
  const now = new Date();

  // Get first user as default actor (in a real app, this would come from the session)
  const defaultUser = await db.query.users.findFirst({
    columns: { id: true },
  });
  const userId = defaultUser?.id;

  if (body.title !== undefined && body.title !== current.title) {
    updates.title = body.title;
    activities.push({ field: 'title', oldValue: current.title, newValue: body.title });
  }
  if (body.description !== undefined && body.description !== current.description) {
    updates.description = body.description;
    activities.push({ field: 'description', oldValue: current.description, newValue: body.description });
  }
  if (body.status !== undefined && body.status !== current.status) {
    updates.status = body.status;
    activities.push({ field: 'status', oldValue: current.status, newValue: body.status });
  }
  if (body.priority !== undefined && body.priority !== current.priority) {
    updates.priority = body.priority;
    activities.push({ field: 'priority', oldValue: current.priority, newValue: body.priority });
  }
  if ('assignee_id' in body && body.assignee_id !== current.assignee_id) {
    updates.assignee_id = body.assignee_id || null;
    activities.push({ field: 'assignee', oldValue: current.assignee_id, newValue: body.assignee_id || null });
  }
  if ('project_id' in body && body.project_id !== current.project_id) {
    updates.project_id = body.project_id || null;
    activities.push({ field: 'project', oldValue: current.project_id, newValue: body.project_id || null });
  }
  if ('cycle_id' in body && body.cycle_id !== current.cycle_id) {
    updates.cycle_id = body.cycle_id || null;
    activities.push({ field: 'cycle', oldValue: current.cycle_id, newValue: body.cycle_id || null });
  }
  if (body.sort_order !== undefined) {
    updates.sort_order = body.sort_order;
    // Don't track sort order changes in activity
  }

  if (Object.keys(updates).length > 0) {
    updates.updated_at = now;
    await db
      .update(schema.issues)
      .set(updates)
      .where(eq(schema.issues.id, id));
  }

  // Record activities
  if (activities.length > 0 && userId) {
    await db.insert(schema.activities).values(
      activities.map(activity => ({
        id: generateId(),
        issue_id: id,
        user_id: userId,
        action: 'updated',
        field: activity.field,
        old_value: activity.oldValue,
        new_value: activity.newValue,
        created_at: now,
      }))
    );
  }

  // Update labels if provided
  if (body.labels !== undefined && Array.isArray(body.labels)) {
    await db
      .delete(schema.issueLabels)
      .where(eq(schema.issueLabels.issue_id, id));

    if (body.labels.length > 0) {
      await db.insert(schema.issueLabels).values(
        body.labels.map((labelId: string) => ({
          issue_id: id,
          label_id: labelId,
        }))
      );
    }
  }

  const updated = await db.query.issues.findFirst({
    where: eq(schema.issues.id, id),
  });

  // Get labels for this issue
  const issueLabelsData = await db
    .select({ label_id: schema.issueLabels.label_id })
    .from(schema.issueLabels)
    .where(eq(schema.issueLabels.issue_id, id));

  const transformed = {
    ...updated,
    labels: issueLabelsData.map(il => il.label_id),
  };

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await db.delete(schema.issues).where(eq(schema.issues.id, id));
  return NextResponse.json({ success: true });
}
