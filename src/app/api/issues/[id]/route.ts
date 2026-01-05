import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  const issue = db.prepare(`
    SELECT i.*, GROUP_CONCAT(il.label_id) as label_ids
    FROM issues i
    LEFT JOIN issue_labels il ON i.id = il.issue_id
    WHERE i.id = ?
    GROUP BY i.id
  `).get(id) as Record<string, unknown> | undefined;

  if (!issue) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  const transformed = {
    ...issue,
    labels: issue.label_ids ? (issue.label_ids as string).split(',') : [],
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();

  // Get current issue state for activity tracking
  const current = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!current) {
    return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  }

  const updates: string[] = [];
  const updateParams: unknown[] = [];
  const activities: { field: string; oldValue: string | null; newValue: string | null }[] = [];
  const now = new Date().toISOString();

  // Get first user as default actor (in a real app, this would come from the session)
  const defaultUser = db.prepare('SELECT id FROM users LIMIT 1').get() as { id: string } | undefined;
  const userId = defaultUser?.id;

  if (body.title !== undefined && body.title !== current.title) {
    updates.push('title = ?');
    updateParams.push(body.title);
    activities.push({ field: 'title', oldValue: current.title as string, newValue: body.title });
  }
  if (body.description !== undefined && body.description !== current.description) {
    updates.push('description = ?');
    updateParams.push(body.description);
    activities.push({ field: 'description', oldValue: current.description as string | null, newValue: body.description });
  }
  if (body.status !== undefined && body.status !== current.status) {
    updates.push('status = ?');
    updateParams.push(body.status);
    activities.push({ field: 'status', oldValue: current.status as string, newValue: body.status });
  }
  if (body.priority !== undefined && body.priority !== current.priority) {
    updates.push('priority = ?');
    updateParams.push(body.priority);
    activities.push({ field: 'priority', oldValue: current.priority as string, newValue: body.priority });
  }
  if ('assignee_id' in body && body.assignee_id !== current.assignee_id) {
    updates.push('assignee_id = ?');
    updateParams.push(body.assignee_id || null);
    activities.push({ field: 'assignee', oldValue: current.assignee_id as string | null, newValue: body.assignee_id || null });
  }
  if ('project_id' in body && body.project_id !== current.project_id) {
    updates.push('project_id = ?');
    updateParams.push(body.project_id || null);
    activities.push({ field: 'project', oldValue: current.project_id as string | null, newValue: body.project_id || null });
  }
  if ('cycle_id' in body && body.cycle_id !== current.cycle_id) {
    updates.push('cycle_id = ?');
    updateParams.push(body.cycle_id || null);
    activities.push({ field: 'cycle', oldValue: current.cycle_id as string | null, newValue: body.cycle_id || null });
  }
  if (body.sort_order !== undefined) {
    updates.push('sort_order = ?');
    updateParams.push(body.sort_order);
    // Don't track sort order changes in activity
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(now);
    updateParams.push(id);

    db.prepare(`UPDATE issues SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  // Record activities
  const insertActivity = db.prepare(
    `INSERT INTO activities (id, issue_id, user_id, action, field, old_value, new_value, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const activity of activities) {
    insertActivity.run(generateId(), id, userId, 'updated', activity.field, activity.oldValue, activity.newValue, now);
  }

  // Update labels if provided
  if (body.labels !== undefined && Array.isArray(body.labels)) {
    db.prepare('DELETE FROM issue_labels WHERE issue_id = ?').run(id);
    const insertLabel = db.prepare('INSERT INTO issue_labels (issue_id, label_id) VALUES (?, ?)');
    for (const labelId of body.labels) {
      insertLabel.run(id, labelId);
    }
  }

  const updated = db.prepare(`
    SELECT i.*, GROUP_CONCAT(il.label_id) as label_ids
    FROM issues i
    LEFT JOIN issue_labels il ON i.id = il.issue_id
    WHERE i.id = ?
    GROUP BY i.id
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...updated,
    labels: updated.label_ids ? (updated.label_ids as string).split(',') : [],
  };

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM issues WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
