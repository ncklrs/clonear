import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const project = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id) as milestone_count,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id AND completed_at IS NOT NULL) as completed_milestone_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id) as issue_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id AND status = 'done') as completed_issue_count,
      (SELECT COUNT(*) FROM project_documents WHERE project_id = p.id) as document_count,
      i.name as initiative_name,
      i.color as initiative_color,
      u.name as lead_name,
      u.email as lead_email
    FROM projects p
    LEFT JOIN initiatives i ON p.initiative_id = i.id
    LEFT JOIN users u ON p.lead_id = u.id
    WHERE p.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Get milestones for the project
  const milestones = db.prepare(`
    SELECT * FROM milestones
    WHERE project_id = ?
    ORDER BY sort_order ASC, target_date ASC
  `).all(id);

  // Get dependencies (projects this project depends on)
  const dependencies = db.prepare(`
    SELECT
      pd.*,
      p.name as depends_on_name,
      p.status as depends_on_status,
      p.color as depends_on_color
    FROM project_dependencies pd
    JOIN projects p ON pd.depends_on_id = p.id
    WHERE pd.project_id = ?
  `).all(id) as Array<Record<string, unknown>>;

  // Get dependents (projects that depend on this project)
  const dependents = db.prepare(`
    SELECT
      pd.*,
      p.name as project_name,
      p.status as project_status,
      p.color as project_color
    FROM project_dependencies pd
    JOIN projects p ON pd.project_id = p.id
    WHERE pd.depends_on_id = ?
  `).all(id) as Array<Record<string, unknown>>;

  const transformed = {
    ...project,
    initiative: project.initiative_id ? {
      id: project.initiative_id,
      name: project.initiative_name,
      color: project.initiative_color,
    } : null,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
    } : null,
    milestones,
    dependencies: dependencies.map(dep => ({
      id: dep.id,
      depends_on_id: dep.depends_on_id,
      depends_on_name: dep.depends_on_name,
      depends_on_status: dep.depends_on_status,
      depends_on_color: dep.depends_on_color,
    })),
    dependents: dependents.map(dep => ({
      id: dep.id,
      project_id: dep.project_id,
      project_name: dep.project_name,
      project_status: dep.project_status,
      project_color: dep.project_color,
    })),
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

  const current = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!current) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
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
  if (body.icon !== undefined) {
    updates.push('icon = ?');
    updateParams.push(body.icon);
  }
  if (body.color !== undefined) {
    updates.push('color = ?');
    updateParams.push(body.color);
  }
  if (body.status !== undefined) {
    updates.push('status = ?');
    updateParams.push(body.status);
  }
  if (body.health !== undefined) {
    updates.push('health = ?');
    updateParams.push(body.health);
  }
  if (body.progress !== undefined) {
    updates.push('progress = ?');
    updateParams.push(body.progress);
  }
  if ('start_date' in body) {
    updates.push('start_date = ?');
    updateParams.push(body.start_date || null);
  }
  if ('target_date' in body) {
    updates.push('target_date = ?');
    updateParams.push(body.target_date || null);
  }
  if ('lead_id' in body) {
    updates.push('lead_id = ?');
    updateParams.push(body.lead_id || null);
  }
  if ('team_id' in body) {
    updates.push('team_id = ?');
    updateParams.push(body.team_id || null);
  }
  if ('initiative_id' in body) {
    updates.push('initiative_id = ?');
    updateParams.push(body.initiative_id || null);
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    updateParams.push(new Date().toISOString());
    updateParams.push(id);

    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...updateParams);
  }

  // Handle dependencies update if provided
  if (body.dependencies !== undefined && Array.isArray(body.dependencies)) {
    // Remove existing dependencies
    db.prepare('DELETE FROM project_dependencies WHERE project_id = ?').run(id);

    // Add new dependencies
    const insertDep = db.prepare(
      'INSERT INTO project_dependencies (id, project_id, depends_on_id) VALUES (?, ?, ?)'
    );
    for (const depId of body.dependencies) {
      const depEntryId = Math.random().toString(36).substring(2, 15);
      insertDep.run(depEntryId, id, depId);
    }
  }

  const project = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id) as milestone_count,
      (SELECT COUNT(*) FROM milestones WHERE project_id = p.id AND completed_at IS NOT NULL) as completed_milestone_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id) as issue_count,
      (SELECT COUNT(*) FROM issues WHERE project_id = p.id AND status = 'done') as completed_issue_count,
      (SELECT COUNT(*) FROM project_documents WHERE project_id = p.id) as document_count,
      i.name as initiative_name,
      i.color as initiative_color,
      u.name as lead_name,
      u.email as lead_email
    FROM projects p
    LEFT JOIN initiatives i ON p.initiative_id = i.id
    LEFT JOIN users u ON p.lead_id = u.id
    WHERE p.id = ?
  `).get(id) as Record<string, unknown>;

  const transformed = {
    ...project,
    initiative: project.initiative_id ? {
      id: project.initiative_id,
      name: project.initiative_name,
      color: project.initiative_color,
    } : null,
    lead: project.lead_id ? {
      id: project.lead_id,
      name: project.lead_name,
      email: project.lead_email,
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

  // Check if project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Remove project assignment from issues before deleting
  db.prepare('UPDATE issues SET project_id = NULL WHERE project_id = ?').run(id);

  // Milestones and dependencies will be cascade deleted
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);

  return NextResponse.json({ success: true });
}
