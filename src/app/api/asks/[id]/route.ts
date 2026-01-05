import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  const ask = db.prepare('SELECT * FROM asks WHERE id = ?').get(id);

  if (!ask) {
    return NextResponse.json({ error: 'Ask not found' }, { status: 404 });
  }

  return NextResponse.json(ask);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();
  const now = new Date().toISOString();

  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.title !== undefined) {
    updates.push('title = ?');
    values.push(body.title);
  }
  if (body.description !== undefined) {
    updates.push('description = ?');
    values.push(body.description);
  }
  if (body.status !== undefined) {
    updates.push('status = ?');
    values.push(body.status);
  }
  if (body.priority !== undefined) {
    updates.push('priority = ?');
    values.push(body.priority);
  }
  if (body.snoozed_until !== undefined) {
    updates.push('snoozed_until = ?');
    values.push(body.snoozed_until);
  }
  if (body.issue_id !== undefined) {
    updates.push('issue_id = ?');
    values.push(body.issue_id);
  }

  updates.push('updated_at = ?');
  values.push(now);
  values.push(id);

  db.prepare(`UPDATE asks SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const updated = db.prepare('SELECT * FROM asks WHERE id = ?').get(id);
  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;

  db.prepare('DELETE FROM asks WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
