import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const cycle = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id) as issue_count,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id AND status = 'done') as completed_count
       FROM cycles c
       WHERE c.id = ?`
    )
    .get(id);

  if (!cycle) {
    return NextResponse.json({ error: 'Cycle not found' }, { status: 404 });
  }

  return NextResponse.json(cycle);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const db = getDb();

  const updates: string[] = [];
  const updateParams: unknown[] = [];

  if (body.name !== undefined) {
    updates.push('name = ?');
    updateParams.push(body.name);
  }
  if (body.description !== undefined) {
    updates.push('description = ?');
    updateParams.push(body.description);
  }
  if (body.start_date !== undefined) {
    updates.push('start_date = ?');
    updateParams.push(body.start_date);
  }
  if (body.end_date !== undefined) {
    updates.push('end_date = ?');
    updateParams.push(body.end_date);
  }
  if (body.status !== undefined) {
    updates.push('status = ?');
    updateParams.push(body.status);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(id);

    db.prepare(`UPDATE cycles SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  const cycle = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id) as issue_count,
        (SELECT COUNT(*) FROM issues WHERE cycle_id = c.id AND status = 'done') as completed_count
       FROM cycles c
       WHERE c.id = ?`
    )
    .get(id);

  return NextResponse.json(cycle);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  // Remove cycle assignment from issues before deleting
  db.prepare('UPDATE issues SET cycle_id = NULL WHERE cycle_id = ?').run(id);
  db.prepare('DELETE FROM cycles WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
