import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const initiative = db.prepare(`
    SELECT
      i.*,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id) as project_count,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id AND status = 'completed') as completed_project_count,
      u.name as owner_name,
      u.email as owner_email
    FROM initiatives i
    LEFT JOIN users u ON i.owner_id = u.id
    WHERE i.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!initiative) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
  }

  // Get all projects belonging to this initiative
  const projects = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id) as milestone_count,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id AND completed_at IS NOT NULL) as completed_milestone_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id) as issue_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id AND status = 'done') as completed_issue_count,
      u.name as lead_name,
      u.email as lead_email
    FROM projects p
    LEFT JOIN users u ON p.lead_id = u.id
    WHERE p.initiative_id = ?
    ORDER BY p.created_at DESC
  `).all(id) as Array<Record<string, unknown>>;

  const transformedProjects = projects.map(project => ({
    ...project,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
    } : null,
  }));

  const transformed = {
    ...initiative,
    owner: initiative.owner_id ? {
      id: initiative.owner_id,
      name: initiative.owner_name,
      email: initiative.owner_email,
    } : null,
    projects: transformedProjects,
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

  const current = db.prepare('SELECT * FROM initiatives WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!current) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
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
  if (body.color !== undefined) {
    updates.push('color = ?');
    updateParams.push(body.color);
  }
  if (body.status !== undefined) {
    updates.push('status = ?');
    updateParams.push(body.status);
  }
  if ('owner_id' in body) {
    updates.push('owner_id = ?');
    updateParams.push(body.owner_id || null);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(id);

    db.prepare(`UPDATE initiatives SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  const initiative = db.prepare(`
    SELECT
      i.*,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id) as project_count,
      (SELECT COUNT(*) FROM projects WHERE initiative_id = i.id AND status = 'completed') as completed_project_count,
      u.name as owner_name,
      u.email as owner_email
    FROM initiatives i
    LEFT JOIN users u ON i.owner_id = u.id
    WHERE i.id = ?
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...initiative,
    owner: initiative.owner_id ? {
      id: initiative.owner_id,
      name: initiative.owner_name,
      email: initiative.owner_email,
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

  const initiative = db.prepare('SELECT id FROM initiatives WHERE id = ?').get(id);
  if (!initiative) {
    return NextResponse.json({ error: 'Initiative not found' }, { status: 404 });
  }

  // Remove initiative assignment from projects before deleting
  db.prepare('UPDATE projects SET initiative_id = NULL WHERE initiative_id = ?').run(id);

  db.prepare('DELETE FROM initiatives WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
