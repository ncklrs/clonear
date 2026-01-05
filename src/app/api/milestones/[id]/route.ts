import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const milestone = db.prepare(`
    SELECT
      m.*,
      p.name as project_name,
      p.color as project_color
    FROM milestones m
    LEFT JOIN projects p ON m.project_id = p.id
    WHERE m.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!milestone) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

  const transformed = {
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  };

  return NextResponse.json(transformed);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const db = getDb();

  const current = db.prepare('SELECT * FROM milestones WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!current) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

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
  if ('target_date' in body) {
    updates.push('target_date = ?');
    updateParams.push(body.target_date || null);
  }
  if ('completed_at' in body) {
    updates.push('completed_at = ?');
    updateParams.push(body.completed_at || null);
  }
  if (body.sort_order !== undefined) {
    updates.push('sort_order = ?');
    updateParams.push(body.sort_order);
  }
  if ('project_id' in body) {
    // Verify the project exists if changing
    if (body.project_id) {
      const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(body.project_id);
      if (!project) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
    }
    updates.push('project_id = ?');
    updateParams.push(body.project_id);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(id);

    db.prepare(`UPDATE milestones SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  const milestone = db.prepare(`
    SELECT
      m.*,
      p.name as project_name,
      p.color as project_color
    FROM milestones m
    LEFT JOIN projects p ON m.project_id = p.id
    WHERE m.id = ?
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...milestone,
    project: milestone.project_id ? {
      id: milestone.project_id,
      name: milestone.project_name,
      color: milestone.project_color,
    } : null,
  };

  return NextResponse.json(transformed);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const milestone = db.prepare('SELECT id FROM milestones WHERE id = ?').get(id);
  if (!milestone) {
    return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  }

  db.prepare('DELETE FROM milestones WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
